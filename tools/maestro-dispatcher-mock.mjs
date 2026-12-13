// Mock isolado do maestro determinístico (13/12/2026).
// NÃO está ligado ao produto e NÃO chama IA real: fetchImpl é
// injetado pelo teste. Serve para provar, antes de qualquer fiação,
// que nenhuma chamada proibida acontece: orçamento, em voo,
// guardado, cooldown, Parar, restrito e classe sem permissão
// bloqueiam ANTES do fetch. Economia real continua NÃO MEDIDA.
export function createDispatcherMock({ policies = {}, fetchImpl } = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('dispatcher mock exige fetchImpl injetado');
  const state = new Map();
  for (const [name, policy] of Object.entries(policies)) {
    state.set(name, {
      budget: Math.max(0, Number(policy?.budget) || 0),
      permission: policy?.permission !== false,
      cooldownUntil: Number(policy?.cooldownUntil) || 0,
      deviceBudget: policy?.deviceBudget == null ? null : Math.max(0, Number(policy.deviceBudget) || 0),
    });
  }
  const inflight = new Map();
  const counters = {
    intentions: 0,
    aiCalls: 0,
    fetches: 0,
    candidates: 0,
    localDecisions: 0,
    avoided: { saved: 0, local: 0 },
    deferred: { budget: 0, cooldown: 0, stopped: 0, restricted: 0, permission: 0, device: 0 },
    deduplicated: 0,
  };
  let stopped = false;

  const blocked = (reason, kind) => {
    counters.localDecisions++;
    if (kind === 'avoided') counters.avoided[reason]++;
    else counters.deferred[reason]++;
    return { status: kind === 'avoided' ? 'avoided' : 'deferred', reason, fetches: 0 };
  };

  async function dispatch(job = {}) {
    counters.intentions++;
    counters.candidates++;
    const cls = String(job.class || '');
    const policy = state.get(cls);
    if (!policy || !policy.permission) return blocked('permission', 'deferred');
    if (!job.jobId) return blocked('permission', 'deferred');
    if (inflight.has(job.jobId)) {
      counters.deduplicated++;
      counters.localDecisions++;
      return inflight.get(job.jobId);
    }
    if (job.saved) return blocked('saved', 'avoided');
    if (job.localSufficient) return blocked('local', 'avoided');
    if (job.restricted && cls !== 'local-model') return blocked('restricted', 'deferred');
    if (stopped) return blocked('stopped', 'deferred');
    if (policy.cooldownUntil > Date.now()) return blocked('cooldown', 'deferred');
    if (cls === 'local-model') {
      if (policy.deviceBudget != null && policy.deviceBudget <= 0) return blocked('device', 'deferred');
      if (policy.deviceBudget != null) policy.deviceBudget--;
      counters.localDecisions++;
      return { status: 'local', reason: 'local-model', fetches: 0 };
    }
    if (policy.budget <= 0) return blocked('budget', 'deferred');

    const run = (async () => {
      counters.aiCalls++;
      let fetches = 0;
      const fetchOnce = async (payload) => {
        if (stopped) throw Object.assign(new Error('parado pelo dono'), { code: 'stopped' });
        if (policy.budget <= 0) throw Object.assign(new Error('orçamento esgotado'), { code: 'budget' });
        policy.budget--;
        counters.fetches++;
        fetches++;
        return fetchImpl({ ...job, payload, attempt: fetches });
      };
      try {
        const value = typeof job.execute === 'function'
          ? await job.execute({ fetch: fetchOnce })
          : await fetchOnce(job.payload);
        return { status: 'done', value, fetches };
      } catch (error) {
        return { status: 'error', code: error?.code || 'error', message: String(error?.message || error), fetches };
      } finally {
        inflight.delete(job.jobId);
      }
    })();
    inflight.set(job.jobId, run);
    return run;
  }

  return {
    dispatch,
    stop: () => { stopped = true; },
    resume: () => { stopped = false; },
    setCooldown: (cls, until) => { if (state.has(cls)) state.get(cls).cooldownUntil = Number(until) || 0; },
    counters: () => structuredClone(counters),
    budgetLeft: cls => state.get(cls)?.budget ?? null,
  };
}
