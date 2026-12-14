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
