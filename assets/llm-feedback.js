// llm-feedback.js — feedback da LLM que já funciona, sem mexer
// no caminho rápido (17/12/2026). Registra só o resultado da
// chamada (provedor/modelo/tarefa/ok-erro/código/status/ms e
// tamanhos), para o loop ML/feedback aprender com o que aconteceu.
// Nunca guarda prompt, texto do livro, tradução, chave, nome ou
// endpoint; nunca sai do aparelho (sem rede); nunca é aguardado
// por quem chama: registro síncrono O(1) em anel limitado e
// persistência adiada/coalescida em storage local. Falha de
// storage é engolida — feedback jamais quebra a tradução.
// ML sugere, validador mede, gate decide, Gustavo fecha: este
// registro não fecha ticket, não declara pronto, não gasta chamada.

export const LLM_FEEDBACK_SCHEMA = 'llm-feedback-v1';
export const LLM_FEEDBACK_STORAGE_KEY = 'tradutor-llm-feedback-v1';
export const LLM_FEEDBACK_CAPACITY = 200;

const shortEnum = (value, max = 48) => {
  const s = String(value ?? '').trim().toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return s ? s.slice(0, max) : null;
};
const nonNegInt = value => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

// Lista branca dura: campo fora daqui não entra, mesmo se quem
// chama passar prompt/chave/texto por engano.
export function sanitizeLlmFeedbackEvent(event) {
  if (!event || typeof event !== 'object') return null;
  const clean = {
    provider: shortEnum(event.provider) || 'desconhecido',
    model: shortEnum(event.model, 80) || 'desconhecido',
    task: shortEnum(event.task) || 'texto',
    outcome: event.outcome === 'ok' ? 'ok' : 'erro',
  };
  const code = shortEnum(event.code);
  if (clean.outcome === 'erro') clean.code = code || 'error';
  for (const field of ['status', 'ms', 'ttftMs', 'promptChars',
    'outputChars', 'chunks', 'reserves', 'inputTokens', 'outputTokens']) {
    const n = nonNegInt(event[field]);
    if (n != null) clean[field] = n;
  }
  if (event.quotaDaily === true) clean.quotaDaily = true;
  return clean;
}

const defaultSchedule = fn => {
  try {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(fn, { timeout: 2000 });
      return;
    }
  } catch {}
  setTimeout(fn, 0);
};
const defaultStorage = () => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch { return null; }
};

export function createLlmFeedbackRecorder({
  capacity = LLM_FEEDBACK_CAPACITY,
  storage = undefined,
  schedule = defaultSchedule,
  now = Date.now,
  enabled = true,
} = {}) {
  const cap = Math.max(1, Math.min(1000, Math.floor(capacity) || LLM_FEEDBACK_CAPACITY));
  const store = storage === undefined ? defaultStorage() : storage;
  let events = [];
  let flushPending = false;
  let on = enabled !== false;

  const flush = () => {
    flushPending = false;
    if (!store) return;
    try {
      store.setItem(LLM_FEEDBACK_STORAGE_KEY, JSON.stringify({
        schema: LLM_FEEDBACK_SCHEMA, events,
      }));
    } catch {} // quota/storage quebrado: feedback não quebra tradução
  };
  const scheduleFlush = () => {
    if (flushPending || !store) return;
    flushPending = true;
    try { schedule(flush); } catch { flushPending = false; }
  };

  return {
    // Fire-and-forget: nunca lança, nunca espera rede/storage.
    record(event) {
      try {
        if (!on) return false;
        const clean = sanitizeLlmFeedbackEvent(event);
        if (!clean) return false;
        clean.at = nonNegInt(now()) ?? 0;
        events.push(clean);
        if (events.length > cap) events = events.slice(events.length - cap);
        scheduleFlush();
        return true;
      } catch { return false; }
    },
    snapshot() { return events.map(e => ({ ...e })); },
    summary() {
      const byKey = new Map();
      for (const e of events) {
        const key = `${e.provider}/${e.model}/${e.task}`;
        const row = byKey.get(key) || {
          provider: e.provider, model: e.model, task: e.task,
          calls: 0, ok: 0, errors: {}, msTotal: 0, msCount: 0,
        };
        row.calls++;
        if (e.outcome === 'ok') row.ok++;
        else row.errors[e.code || 'error'] = (row.errors[e.code || 'error'] || 0) + 1;
        if (Number.isFinite(e.ms)) { row.msTotal += e.ms; row.msCount++; }
        byKey.set(key, row);
      }
      return {
        schema: LLM_FEEDBACK_SCHEMA,
        total: events.length,
        byProviderModel: [...byKey.values()]
          .sort((a, b) => b.calls - a.calls)
          .map(({ msTotal, msCount, ...row }) => ({
            ...row,
            avgMs: msCount ? Math.round(msTotal / msCount) : null, // sem amostra: null, nunca zero fingido
          })),
        closesTicket: false,
        spendsCalls: 0,
      };
    },
    setEnabled(value) { on = value !== false; },
    // Revogação/apagamento: memória e storage local somem.
    clear() {
      events = [];
      try { store?.removeItem?.(LLM_FEEDBACK_STORAGE_KEY); } catch {}
      scheduleFlush();
    },
  };
}

// Singleton do caminho real: um anel por aba, storage local.
export const llmFeedback = createLlmFeedbackRecorder();
export function recordLlmFeedback(event) {
  return llmFeedback.record(event);
}
