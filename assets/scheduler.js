// scheduler.js — onde e quanto computar (LIC-143).
// Determinístico e sem fingir medição: temperatura que o
// navegador não lê é NÃO MEDIDA, nunca inventada. Parte já
// traduzida é REUSE (zero despacho); suspeito ganha revisão,
// não consenso; concorrência começa em 1 no aparelho fraco e
// só sobe com sinal explícito de folga.
export function chooseConcurrency({ memoryPressure = null,
  deviceMemoryGB = null, requested = null } = {}) {
  if (memoryPressure === 'high') return 1;
  if (Number.isFinite(requested) && requested > 0)
    return Math.max(1, Math.min(3, requested | 0));
  if (memoryPressure === 'medium') return 2;
  if (memoryPressure === 'low' &&
      Number.isFinite(deviceMemoryGB) && deviceMemoryGB >= 8) return 3;
  if (memoryPressure === 'low') return 2;
  return 1; // sem medição: conservador, aparelho primeiro
}

export function chooseReviewLevel(part = {}) {
  if (part.suspect || (part.qaIssues || []).length) return 'adversarial';
  if (part.divergent) return 'adversarial';
  return 'deterministic';
}

export function chooseStrategy(part = {}, { engine = 'llm',
  memoryPressure = null, deviceMemoryGB = null } = {}) {
  if (String(part.translation || '').trim())
    return { strategy: 'reuse', calls: 0, concurrency: 0,
      reason: 'parte confirmada nunca refeita nem regasta' };
  const review = chooseReviewLevel(part);
  return {
    strategy: review === 'adversarial' ? 'local-then-review' : 'local-first',
    engine, review,
    concurrency: chooseConcurrency({ memoryPressure, deviceMemoryGB }),
    temperature: null, // NÃO MEDIDA pelo navegador
    reason: review === 'adversarial'
      ? 'suspeito/divergente: computação extra onde a incerteza está'
      : 'segmento normal: caminho barato primeiro, QA confere',
  };
}

// Anti-calor adaptativo (v1.1.392, pedido do Gustavo: "tem que dar
// um jeito de não esquentar"). O navegador NÃO lê temperatura do
// aparelho: o sinal honesto é a duração MEDIDA de cada lote neste
// aparelho. Aparelho fraco começa com lote menor e pausa maior;
// se o ritmo cair contra a base medida, o próximo lote encolhe e a
// pausa cresce (estado nomeado respiro-termico); ritmo estável
// recupera aos poucos. Nada bloqueia revista legítima: adapta o
// tamanho do passo, nunca recusa o trabalho. Calor real segue
// NÃO MEDIDO até campo frio no aparelho.
export function thermalBatchPlan({ deviceMemoryGB = null, cores = null,
  userAgent = '', batchSize = null } = {}) {
  const mem = Number(deviceMemoryGB) || 0;
  const nCores = Number(cores) || 0;
  const mobile = /android|iphone|ipad/i.test(String(userAgent || ''));
  const weak = mobile || (mem > 0 && mem <= 4) || (nCores > 0 && nCores <= 4);
  const base = Number.isFinite(batchSize) && batchSize > 0
    ? Math.max(5, Math.min(20, Math.floor(batchSize))) : (weak ? 10 : 15);
  return {
    weak,
    batchSize: weak ? Math.min(base, 6) : base, // calor v444: lote menor
    maxBatchSize: weak ? Math.min(base, 6) : base,
    pauseMs: weak ? 2500 : 250, // respiro maior no fraco
    basePauseMs: weak ? 2500 : 250,
    state: weak ? 'respiro-termico' : 'ritmo-normal',
    reason: weak ? 'aparelho-fraco' : 'folga',
    temperature: null, // NÃO MEDIDA pelo navegador
  };
}

export function nextThermalBatch(plan = {}, { pages = 0, elapsedMs = 0,
  baselineMsPerPage = 0, longTasks = 0 } = {}) {
  const cur = { ...thermalBatchPlan({}), ...plan };
  const n = Math.max(1, Math.floor(pages) || 1);
  const msPerPage = Math.max(0, Number(elapsedMs) || 0) / n;
  const base = Number(baselineMsPerPage) || 0;
  // Ritmo caiu de verdade: bem acima da base medida e lento em
  // absoluto (página rápida não paga pausa por ruído de relógio).
  // Aulas professor: long tasks medidas tambem sao sinal de
  // pressao; pausa de respiro fica entre 2-5s, nunca trava o livro.
  const slowed = (base > 0 && msPerPage >= base * 1.8 && msPerPage >= 250)
    || msPerPage >= 1500 // lote inicial já lento também encolhe
    || (longTasks >= 60 && msPerPage >= 250);
  if (slowed) {
    return { ...cur,
      batchSize: Math.max(3, Math.floor(cur.batchSize / 2)),
      pauseMs: Math.min(5000, Math.max(cur.pauseMs * 2, 2000)),
      state: 'respiro-termico',
      reason: longTasks >= 60 ? 'long-tasks-medidas' : 'ritmo-caiu',
      longTasks, msPerPage: Math.round(msPerPage), temperature: null };
  }
  // Estável: recupera um passo por lote até o teto do plano.
  const recovered = Math.min(cur.maxBatchSize || cur.batchSize, cur.batchSize + 2);
  const pauseMs = Math.max(cur.basePauseMs || 250, Math.floor(cur.pauseMs / 2));
  return { ...cur, batchSize: recovered, pauseMs,
    state: cur.weak || recovered < (cur.maxBatchSize || recovered)
      ? 'respiro-termico' : 'ritmo-normal',
    reason: cur.weak ? 'aparelho-fraco' : 'ritmo-estavel',
    msPerPage: Math.round(msPerPage), temperature: null };
}
