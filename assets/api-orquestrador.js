// api-orquestrador.js — orquestrador de APIs em lotes (17/12/2026).
// A LLM continua a trabalhadora rápida e a parte coerente (página/
// bloco já segmentado, com contexto+glossário no prompt) continua a
// unidade de chamada: nunca palavra por palavra, nunca prompt novo
// fundindo partes às cegas. O lote é a unidade de orçamento e de
// checkpoint: lote -> checkpoint aguardado -> próximo lote; 429/
// orçamento para o despacho e Retomar chama só o que falta.
// Código determinístico é o fiscal: este módulo não traduz, não
// declara pronto, não fecha ticket e não inventa teto — sem
// orçamento declarado, o estado é 'sem-teto-declarado' (regressão
// travada: livro sem fetchBudget segue intocado). Chave nunca entra
// aqui: só contagens, índices de parte e estado do orçamento.

export const API_BATCH_SIZE = 12;

const posInt = (value, fallback) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// Plano de lotes sobre os índices pendentes, na ordem de despacho
// já decidida pelo scheduler. Só contagens: nenhum texto do livro.
export function planApiBatches(pending = [], parts = [], {
  maxPartsPerBatch = API_BATCH_SIZE,
} = {}) {
  const size = posInt(maxPartsPerBatch, API_BATCH_SIZE);
  const batches = [];
  for (let i = 0; i < pending.length; i += size) {
    const indices = pending.slice(i, i + size);
    batches.push({
      batch: batches.length + 1,
      indices,
      parts: indices.map(index => index + 1),
      chars: indices.reduce((n, index) =>
        n + String(parts[index]?.source || '').length, 0),
      checkpointAfter: true,
    });
  }
  return batches;
}

// Orçamento de fetches: adotado quando declarado por quem chama
// (o teto duro continua no fetchWithRetry); ausente não vira zero
// nem teto inventado — usage desconhecido nunca é zero fingido.
export function apiBudgetSnapshot(fetchBudget = null) {
  if (!fetchBudget || typeof fetchBudget !== 'object')
    return { declared: false, state: 'sem-teto-declarado',
      used: null, remaining: null };
  const used = Number.isFinite(fetchBudget.used)
    ? Math.max(0, Math.round(fetchBudget.used)) : null;
  const remaining = Number.isFinite(fetchBudget.remaining)
    ? Math.max(0, Math.round(fetchBudget.remaining)) : null;
  return { declared: true,
    state: remaining === 0 ? 'esgotado' : 'disponivel',
    used, remaining };
}

// Retomar é só o que falta: parte com tradução guardada nunca
// regasta chamada.
export function resumeMissingParts(parts = []) {
  return parts.map((part, i) => part?.translation ? 0 : i + 1)
    .filter(Boolean);
}

// Rota por saúde local (auditoria do Ruflo oficial, 17/12/2026;
// ideia geral de roteamento por resultado reimplementada, nenhum
// código copiado): o feedback local já media provedor/modelo/
// tarefa, mas ninguém lia esse resumo para sugerir rota. Aqui a
// sugestão é determinística, exige amostra mínima, ignora tarefa
// diferente e nunca troca provedor sozinha nem gasta chamada:
// quem decide rota continua sendo o scheduler/gate e a pessoa.
export function suggestProviderRoute(feedbackSummary = null, {
  task = 'texto', minSample = 8,
} = {}) {
  const rows = Array.isArray(feedbackSummary?.byProviderModel)
    ? feedbackSummary.byProviderModel : [];
  const min = posInt(minSample, 8);
  const candidates = rows
    .filter(row => row && row.task === task
      && Number.isFinite(row.calls) && row.calls >= min
      && Number.isFinite(row.ok) && row.ok >= 0 && row.ok <= row.calls
      && row.provider && row.model)
    .map(row => ({
      provider: String(row.provider),
      model: String(row.model),
      task,
      sample: Math.round(row.calls),
      ok: Math.round(row.ok),
      successRate: row.ok / row.calls,
      avgMs: Number.isFinite(row.avgMs) ? Math.round(row.avgMs) : null,
    }))
    .filter(row => row.successRate >= 0.5)
    .sort((a, b) => (b.successRate - a.successRate)
      || (b.sample - a.sample)
      || ((a.avgMs ?? Infinity) - (b.avgMs ?? Infinity)));
  const best = candidates[0];
  if (!best) return null;
  return {
    ...best,
    authority: 'sugere-apenas',
    spendsCalls: 0,
    declaresReady: false,
    reason: `amostra local de ${best.sample} chamada(s) nesta tarefa; sugestão não troca provedor sozinha`,
  };
}

export function apiOrchestratorSnapshot({ batches = [], checkpoints = 0,
  parts = [], fetchBudget = null, fetches = null,
  feedbackSummary = null } = {}) {
  const missingParts = resumeMissingParts(parts);
  return {
    batches: batches.length,
    batchSizes: batches.map(b => b.parts.length),
    checkpoints,
    totalParts: parts.length,
    doneParts: parts.map((part, i) => part?.translation ? i + 1 : 0)
      .filter(Boolean),
    missingParts,
    fetches: Number.isFinite(fetches) ? fetches : null,
    budget: apiBudgetSnapshot(fetchBudget),
    routeSuggestion: suggestProviderRoute(feedbackSummary),
    declaresReady: false,
  };
}
