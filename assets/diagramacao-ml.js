// diagramacao-ml.js — ML local da diagramação (17/12/2026).
// O ML só ORDENA candidatos de ajuste (fonte/margem/gutter) a
// partir de exemplos MEDIDOS pelo validador determinístico.
// Quem decide pronto continua sendo o validador/gate: previsão
// nunca vira prova, nunca fecha ticket, nunca sai do aparelho.
// Sem treino suficiente, devolve null e o caminho usa o padrão.
// Exemplo sem score medido não treina; duplicata do mesmo grupo
// não vaza para a avaliação (split por grupo, sem leakage).

export const LAYOUT_CANDIDATES = Object.freeze([
  { id: 'padrao', options: {} },
  { id: 'fonte-95', options: { maxFont: 9.5 } },
  { id: 'fonte-115', options: { maxFont: 11.5 } },
  { id: 'margem-estreita', options: { margin: 30, gutter: 14 } },
  { id: 'margem-larga', options: { margin: 56 } },
  { id: 'compacto', options: { maxFont: 9.5, margin: 30, gutter: 14 } },
  { id: 'legivel', options: { maxFont: 11, minFontSize: 9.5 } },
]);
export const LAYOUT_ML_MIN_EXAMPLES = 12;
export const LAYOUT_ML_MIN_GROUPS = 3;
const IDS = LAYOUT_CANDIDATES.map(c => c.id);

// Atributos numéricos da página (sem texto do livro: só contagens
// e razões — nada de conteúdo sai daqui para treino/log).
export function layoutPageFeatures(page = {}) {
  const blocks = page.blocks || [];
  const chars = blocks.reduce((n, b) => n + String(b.text || '').length, 0);
  const boxed = blocks.filter(b => b.box || b.rect).length;
  const tables = blocks.filter(b => b.type === 'table').length;
  const headings = blocks.filter(b => /^heading|title/.test(b.type || '')).length;
  const area = Math.max(1, (page.width || 595) * (page.height || 842));
  const artArea = [...(page.images || []), ...(page.figures || [])]
    .reduce((n, i) => n + Math.max(0, i.width || 0) * Math.max(0, i.height || 0), 0);
  return [
    page.columns || 2,
    blocks.length,
    chars / 1000,
    blocks.length ? boxed / blocks.length : 0,
    blocks.length ? tables / blocks.length : 0,
    blocks.length ? headings / blocks.length : 0,
    Math.min(1, artArea / area),
    blocks.length ? chars / blocks.length / 500 : 0,
    (page.width || 595) / Math.max(1, page.height || 842),
  ];
}

function validExample(ex) {
  return ex && typeof ex.group === 'string' && ex.group
    && Array.isArray(ex.features) && ex.features.length === 9
    && ex.features.every(Number.isFinite)
    && ex.scores && IDS.every(id => Number.isFinite(ex.scores[id]));
}

// k-NN regressivo por candidato, atributos padronizados pelo
// treino. Determinístico: mesmo treino + mesma página = mesma
// ordem. Devolve null sem treino mínimo (nunca chuta).
export function predictLayoutCandidates(features, rawExamples, k = 5) {
  if (!Array.isArray(features) || features.length !== 9
      || !features.every(Number.isFinite)) return null;
  const examples = (rawExamples || []).filter(validExample);
  const groups = new Set(examples.map(e => e.group));
  if (examples.length < LAYOUT_ML_MIN_EXAMPLES
      || groups.size < LAYOUT_ML_MIN_GROUPS) return null;
  const mean = [], sd = [];
  for (let j = 0; j < 9; j++) {
    const m = examples.reduce((n, e) => n + e.features[j], 0) / examples.length;
    const v = examples.reduce((n, e) => n + (e.features[j] - m) ** 2, 0)
      / examples.length;
    mean.push(m); sd.push(Math.sqrt(v) || 1);
  }
  const dist = examples.map(ex => ({
    ex,
    d: Math.sqrt(ex.features.reduce((n, f, j) =>
      n + ((f - features[j]) / sd[j]) ** 2, 0)),
  })).sort((a, b) => a.d - b.d).slice(0, Math.max(1, k));
  const predicted = IDS.map(id => {
    let wsum = 0, ssum = 0;
    for (const { ex, d } of dist) {
      const w = 1 / (0.25 + d);
      wsum += w; ssum += w * ex.scores[id];
    }
    return { id, predictedScore: ssum / wsum };
  }).sort((a, b) => a.predictedScore - b.predictedScore);
  return { order: predicted.map(p => p.id), predicted,
    neighbors: dist.length, trainExamples: examples.length,
    trainGroups: groups.size };
}

// ML ordena, validador determinístico mede e decide: exato na
// primeira para em 1 render; ML errando, fallback padrão medido
// vence; sem treino, só padrão (ML nunca chuta nem declara pronto).
export function selectLayoutCandidate({ features, examples, validate } = {}) {
  const pred = predictLayoutCandidates(features, examples);
  if (!pred) {
    const v = validate('padrao');
    return { candidate: 'padrao', source: 'padrao', renders: 1,
      score: v?.score ?? null, exact: v?.exact === true,
      validatorDecided: true };
  }
  const pick = pred.order[0];
  const first = validate(pick);
  if (pick === 'padrao' || first?.exact === true)
    return { candidate: pick, source: pick === 'padrao' ? 'padrao' : 'ml',
      renders: 1, score: first?.score ?? null,
      exact: first?.exact === true, validatorDecided: true };
  const fallback = validate('padrao');
  const mlWins = Number.isFinite(first?.score)
    && (!Number.isFinite(fallback?.score) || first.score <= fallback.score);
  return mlWins
    ? { candidate: pick, source: 'ml', renders: 2,
        score: first.score, exact: false, validatorDecided: true }
    : { candidate: 'padrao', source: 'fallback-padrao', renders: 2,
        score: fallback?.score ?? null,
        exact: fallback?.exact === true, validatorDecided: true };
}

// Avaliação honesta por grupo: treina sem o grupo avaliado
// (leave-one-group-out). Compara padrão × ML × oráculo (melhor
// candidato medido) nos scores REAIS do validador. Sem grupo
// suficiente, null — sem medição fingida.
export function evaluateLayoutMl(rawExamples) {
  const examples = (rawExamples || []).filter(validExample);
  const groups = [...new Set(examples.map(e => e.group))];
  if (groups.length < LAYOUT_ML_MIN_GROUPS + 1) return null;
  let evaluated = 0, sumDefault = 0, sumMl = 0, sumOracle = 0;
  let exactDefault = 0, exactMl = 0, exactOracle = 0, mlWins = 0;
  for (const group of groups) {
    const train = examples.filter(e => e.group !== group);
    for (const ex of examples.filter(e => e.group === group)) {
      const pred = predictLayoutCandidates(ex.features, train);
      if (!pred) continue;
      const pick = pred.order[0];
      const dflt = ex.scores.padrao, ml = ex.scores[pick];
      const oracleId = IDS.reduce((a, b) =>
        ex.scores[b] < ex.scores[a] ? b : a);
      const oracle = ex.scores[oracleId];
      // Exata = validador sem divergência (ex.exact medido), não
      // score zero: penalidade de desvio não é divergência.
      const isExact = id => ex.exact ? ex.exact[id] === true
        : ex.scores[id] === 0;
      evaluated++;
      sumDefault += dflt; sumMl += ml; sumOracle += oracle;
      if (isExact('padrao')) exactDefault++;
      if (isExact(pick)) exactMl++;
      if (isExact(oracleId)) exactOracle++;
      if (ml < dflt) mlWins++;
    }
  }
  if (!evaluated) return null;
  const mean = s => s / evaluated;
  return { evaluated, groups: groups.length,
    meanScore: { padrao: mean(sumDefault), ml: mean(sumMl),
      oracle: mean(sumOracle) },
    exactRate: { padrao: exactDefault / evaluated,
      ml: exactMl / evaluated, oracle: exactOracle / evaluated },
    mlWins, rendersPerPage: { padrao: 1, ml: 1, oracle: IDS.length } };
}

export const LAYOUT_ML_MODEL_VERSION = 'knn-regressivo-v1';
const BY_ID = Object.fromEntries(LAYOUT_CANDIDATES.map(c => [c.id, c]));

// Score MEDIDO único (mock, coleta e arbitragem): divergência do
// validador pesa 1000, linha de overflow 25, desvio de margem/
// fonte penalizado p/ encolher não ganhar de graça.
export function scoreMeasuredLayout(page, layout, candidateOptions = {},
  diagramacaoOriginalCheck) {
  const chk = diagramacaoOriginalCheck(page, layout,
    (page.images || []).filter(i => i.bytes?.length).length);
  const marginDev = Math.abs((candidateOptions.margin ?? page.margin ?? 40)
    - (page.margin ?? 40));
  const fontDev = Math.abs((candidateOptions.maxFont ?? 10.5) - 10.5);
  return { score: chk.divergences.length * 1000
      + (chk.warnings?.length || 0) * 100
      + (layout.overflowLines || 0) * 25 + marginDev * 2 + fontDev * 10,
    exact: chk.exact && !(layout.overflowLines > 0),
    divergences: chk.divergences.length,
    warnings: chk.warnings?.length || 0,
    overflowLines: layout.overflowLines || 0, validatorOk: chk.ok,
    measured: chk.measured !== false };
}

// Grupo = documento, só geometria/contagens (sem título/texto).
export function documentGroupId(doc = {}) {
  const pages = doc.pages || [];
  const sig = [pages.length, ...pages.slice(0, 8).map(p =>
    `${Math.round(p.width || 0)}x${Math.round(p.height || 0)}:${(p.blocks || []).length}`)].join('|');
  let h = 2166136261;
  for (let i = 0; i < sig.length; i++) { h ^= sig.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'doc-' + (h >>> 0).toString(16);
}

// Metade 1 (fora do render): previsão por página em dado
// serializável p/ atravessar o worker. Documento atual fora do
// treino sempre; sem treino mínimo, candidato null (nunca chuta).
export function planLayoutMlPages(doc, examples, {
  mode = 'shadow', datasetId = 'local', datasetSource = 'local-medido',
  collectPages = 0, budgetMs = 4000, baseOptions = {},
} = {}) {
  const group = documentGroupId(doc);
  const train = (Array.isArray(examples) ? examples : [])
    .filter(e => e && e.group !== group);
  const trainGroups = [...new Set(train.map(e => e.group))];
  const pages = (doc.pages || []).map((page, index) => {
    const t0 = performance.now();
    const features = layoutPageFeatures(page);
    const pred = predictLayoutCandidates(features, train);
    const predictMs = performance.now() - t0;
    if (!pred) return { index, features, candidateId: null,
      candidateOptions: {}, predicted: null,
      fallback: 'sem-treino-minimo', predictMs };
    const candidateId = pred.order[0];
    const candidateOptions = { ...BY_ID[candidateId].options };
    const explicitConflict = Object.entries(candidateOptions)
      .some(([k, v]) => baseOptions[k] != null && baseOptions[k] !== v);
    return { index, features, candidateId,
      candidateOptions: explicitConflict ? {} : candidateOptions,
      predicted: pred.predicted, predictMs,
      fallback: explicitConflict ? 'opcao-explicita' : null };
  });
  return { enabled: true, mode: mode === 'apply' ? 'apply' : 'shadow',
    modelVersion: LAYOUT_ML_MODEL_VERSION,
    dataset: { id: datasetId, source: datasetSource,
      examples: train.filter(validExample).length,
      groups: trainGroups.length, excludedCurrentDocument: true },
    documentGroup: group, trainGroups,
    collectPages: Math.max(0, Math.min(8, collectPages | 0)),
    budgetMs: Math.max(0, budgetMs), candidates: LAYOUT_CANDIDATES,
    pages };
}

export function summarizeLayoutMlRecords(records = []) {
  const sum = k => records.reduce((n, r) => n + (r.cost?.[k] || 0), 0);
  const fallbacks = {};
  for (const r of records) if (r.fallback)
    fallbacks[r.fallback] = (fallbacks[r.fallback] || 0) + 1;
  return { pages: records.length,
    proposed: records.filter(r => r.candidate?.proposed).length,
    applied: records.filter(r => r.candidate?.applied
      && r.candidate.applied !== 'padrao').length,
    fallbacks, collected: records.filter(r => r.collectedExample).length,
    cost: { extraLayouts: sum('extraLayouts'),
      predictMs: sum('predictMs'), extraLayoutMs: sum('extraLayoutMs'),
      scoreMs: sum('scoreMs'), totalMs: sum('totalMs'),
      heat: 'NAO_MEDIDO' } };
}

const ML_STORE_KEY = 'tradutor-diagramacao-ml-exemplos-v1';
export const LAYOUT_ML_MAX_EXAMPLES = 240;
export function loadLayoutMlExamples(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage?.getItem(ML_STORE_KEY) || '[]');
    return Array.isArray(list) ? list.filter(validExample)
      .slice(-LAYOUT_ML_MAX_EXAMPLES) : [];
  } catch { return []; }
}
export function saveLayoutMlExamples(examples, storage = globalThis.localStorage) {
  const clean = (examples || []).filter(validExample)
    .slice(-LAYOUT_ML_MAX_EXAMPLES);
  try { storage?.setItem(ML_STORE_KEY, JSON.stringify(clean)); } catch {}
  return clean;
}
export function mergeLayoutMlExamples(oldList, records = []) {
  const fresh = records.map(r => r.collectedExample).filter(Boolean);
  return [...(oldList || []), ...fresh].slice(-LAYOUT_ML_MAX_EXAMPLES);
}

// UI experimental em Mais opções: desligado por padrão, sombra é
// a estreia (prevê/registra, não aplica), coleta opt-in separada.
// Nada de texto do livro: exemplos são contagens/scores medidos.
export function mountLayoutMlUi({ container, missionOn = false } = {}) {
  if (!container || container.querySelector?.('#diagramacao-ml')) return null;
  const doc = container.ownerDocument || globalThis.document;
  const wrap = doc.createElement('div'); wrap.id = 'diagramacao-ml';
  const label = doc.createElement('label'); label.className = 'check';
  label.innerHTML = '<input type=checkbox id=diagramacao-ml-on> ML de diagramação (experimental, local; o validador decide)';
  const mode = doc.createElement('select'); mode.id = 'diagramacao-ml-modo';
  mode.innerHTML = '<option value=shadow>sombra (só registra)</option>'
    + '<option value=apply>aplicar se o validador medir melhor</option>';
  const collectLabel = doc.createElement('label'); collectLabel.className = 'check';
  collectLabel.innerHTML = '<input type=checkbox id=diagramacao-ml-coletar> Coletar exemplos medidos neste aparelho (até 8 páginas)';
  const note = doc.createElement('p'); note.className = 'nota';
  const examples = loadLayoutMlExamples();
  note.textContent = `Exemplos locais medidos: ${examples.length}. Sem treino mínimo o padrão manda; calor no aparelho: NÃO MEDIDO.`;
  const on = label.firstChild, collect = collectLabel.firstChild;
  const paint = () => { const off = missionOn || !on.checked;
    mode.disabled = off; collect.disabled = off;
    if (missionOn) { on.checked = false; on.disabled = true; } };
  on.addEventListener('change', paint); paint();
  wrap.append(label, mode, collectLabel, note); container.append(wrap);
  return { state: () => ({ enabled: !!on.checked && !missionOn,
      mode: mode.value, collectPages: collect.checked ? 8 : 0,
      examples: loadLayoutMlExamples() }),
    persist: records => saveLayoutMlExamples(
      mergeLayoutMlExamples(loadLayoutMlExamples(), records)) };
}
