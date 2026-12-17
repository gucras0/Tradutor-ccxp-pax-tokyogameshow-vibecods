// ml-local.js — ML local barato (17/12/2026): anomalia de
// página, rota de OCR e glossário candidato. Tudo no aparelho,
// sem rede, sem chave, sem fichinha e sem texto do livro nos
// atributos de treino. ML só SUGERE: validador/gate decide,
// humano promove termo, nada aqui fecha ticket, declara pronto
// ou gasta chamada. Sem treino revisado suficiente, null e o
// caminho determinístico atual continua mandando.

const median = xs => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// --- Anomalia -------------------------------------------------
// Regra dura nomeia o impossível (zero tradução com fonte,
// geometria fora da caixa, excesso de chamadas). Estatística
// robusta (mediana/MAD) só com amostra mínima; abaixo disso é
// NÃO MEDIDO declarado, nunca zero fingido. Saída é pedido de
// revisão humana, não bloqueio: quem barra é o gate.
export const ANOMALY_MIN_PAGES = 8;
export function detectPageAnomalies(pages = [], { callCeiling = 8,
  zCeiling = 6 } = {}) {
  const rows = (pages || []).filter(p => p && Number.isFinite(p.page));
  const flags = [];
  const push = (p, kind, metric, value, extra = {}) => flags.push({
    page: p.page, kind, metric, value, action: 'revisao-humana', ...extra });
  for (const p of rows) {
    if ((p.chars || 0) > 0 && (p.traduzidos ?? p.translated ?? 1) === 0)
      push(p, 'zero-traducao', 'traduzidos', 0);
    if ((p.offBoxChars || 0) > 0 || p.boxOutside === true)
      push(p, 'geometria-impossivel', 'offBoxChars', p.offBoxChars || 0);
    if ((p.chamadas ?? p.calls ?? 0) > callCeiling)
      push(p, 'excesso-chamadas', 'chamadas', p.chamadas ?? p.calls);
  }
  if (rows.length < ANOMALY_MIN_PAGES)
    return { flags, pages: rows.length,
      statistical: `nao-medido (amostra ${rows.length} < ${ANOMALY_MIN_PAGES})` };
  for (const [metric, kind] of [['tempoMs', 'tempo-absurdo'],
      ['chars', 'caracteres-anormal'], ['chamadas', 'excesso-chamadas']]) {
    const vals = rows.map(p => p[metric] ?? p.calls)
      .filter(Number.isFinite);
    if (vals.length < ANOMALY_MIN_PAGES) continue;
    const med = median(vals);
    const mad = median(vals.map(v => Math.abs(v - med))) || 1;
    for (const p of rows) {
      const v = p[metric] ?? p.calls;
      if (!Number.isFinite(v)) continue;
      const z = 0.6745 * (v - med) / mad;
      // Só excesso interessa (tempo/chamadas altos; chars pode
      // ser alto ou baixo demais). Regra dura já nomeou chamada
      // acima do teto: não duplicar a mesma página/motivo.
      const hit = metric === 'chars' ? Math.abs(z) > zCeiling
        : z > zCeiling;
      if (hit && !flags.some(f => f.page === p.page && f.kind === kind))
        push(p, kind, metric, v, { median: med, robustZ: z });
    }
  }
  return { flags, pages: rows.length, statistical: 'medido' };
}

// --- Rota de OCR ----------------------------------------------
// k-NN sobre atributos numéricos (sem texto): vertical,
// confiança, caracteres, manuscrito, kana. Exemplo só treina
// revisado por humano/campo — LLM/mock não se autovalida.
// Restrito/só-local nunca sai do aparelho (regra determinística
// acima do ML) e alternativa já tentada não repete sem fim.
export const OCR_ROUTE_LABELS = Object.freeze(
  ['local', 'visao', 'revisao-humana']);
export const OCR_ML_MIN_EXAMPLES = 12;
export const OCR_ML_MIN_GROUPS = 3;
export function ocrPageFeatures(page = {}) {
  return [
    Math.min(1, Math.max(0, page.verticalRatio || 0)),
    Math.min(1, Math.max(0, page.confidence ?? 1)),
    Math.max(0, page.chars || 0),
    page.handwritten ? 1 : 0,
    Math.min(1, Math.max(0, page.kanaRatio || 0)),
  ];
}
const validOcrExample = ex => ex && ex.reviewed === true
  && (ex.source === 'human' || ex.source === 'field')
  && typeof ex.group === 'string' && ex.group
  && OCR_ROUTE_LABELS.includes(ex.label)
  && Array.isArray(ex.features) && ex.features.length === 5
  && ex.features.every(Number.isFinite);
export function suggestOcrRoute(features, rawExamples,
  { restricted = false, localOnly = false, attempts = 0, k = 5 } = {}) {
  if (restricted || localOnly)
    return { route: 'local', source: 'regra-restrito' };
  if (attempts >= 1)
    return { route: 'revisao-humana', source: 'alternativa-ja-tentada' };
  if (!Array.isArray(features) || features.length !== 5
      || !features.every(Number.isFinite)) return null;
  const examples = (rawExamples || []).filter(validOcrExample);
  const groups = new Set(examples.map(e => e.group));
  if (examples.length < OCR_ML_MIN_EXAMPLES
      || groups.size < OCR_ML_MIN_GROUPS) return null;
  const sd = [0, 1, 2, 3, 4].map(j => {
    const m = examples.reduce((n, e) => n + e.features[j], 0)
      / examples.length;
    return Math.sqrt(examples.reduce((n, e) =>
      n + (e.features[j] - m) ** 2, 0) / examples.length) || 1;
  });
  const near = examples.map(ex => ({ ex,
    d: Math.sqrt(ex.features.reduce((n, f, j) =>
      n + ((f - features[j]) / sd[j]) ** 2, 0)) }))
    .sort((a, b) => a.d - b.d).slice(0, Math.max(1, k));
  const votes = new Map();
  for (const { ex, d } of near)
    votes.set(ex.label, (votes.get(ex.label) || 0) + 1 / (0.25 + d));
  const route = [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return { route, source: 'ml-local', neighbors: near.length,
    trainExamples: examples.length, trainGroups: groups.size };
}
// Avaliação por grupo (leave-one-group-out) contra a maioria:
// ganho só existe se bater o baseline no mesmo conjunto.
export function evaluateOcrRouteMl(rawExamples) {
  const examples = (rawExamples || []).filter(validOcrExample);
  const groups = [...new Set(examples.map(e => e.group))];
  if (groups.length < OCR_ML_MIN_GROUPS + 1) return null;
  let evaluated = 0, hits = 0, baseHits = 0;
  for (const group of groups) {
    const train = examples.filter(e => e.group !== group);
    const counts = {};
    for (const e of train) counts[e.label] = (counts[e.label] || 0) + 1;
    const majority = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    for (const ex of examples.filter(e => e.group === group)) {
      const pred = suggestOcrRoute(ex.features, train);
      if (!pred) continue;
      evaluated++;
      if (pred.route === ex.label) hits++;
      if (majority === ex.label) baseHits++;
    }
  }
  if (!evaluated) return null;
  return { evaluated, groups: groups.length,
    accuracy: hits / evaluated, baseline: baseHits / evaluated };
}

// --- Glossário candidato --------------------------------------
// Termo recorrente vira CANDIDATO com procedência (ocorrências,
// grupos, variantes). Oficial sempre manda e não volta como
// candidato. Promoção só com revisão humana/falante/livro
// oficial: LLM, mock e frequência nunca promovem sozinhos.
const normKey = s => String(s || '').normalize('NFC')
  .replace(/[’‘ʼʻʾ`´\uA78B\uA78C]/g, "'")
  .replace(/\s+/g, ' ').trim().toLowerCase();
export function suggestGlossaryCandidates(pairs = [], official = [],
  { minOccurrences = 3, minGroups = 2 } = {}) {
  const officialKeys = new Set((official || [])
    .map(t => normKey(t?.original)).filter(Boolean));
  const seen = new Map();
  for (const pair of pairs || []) {
    const src = String(pair?.source || '');
    const dst = String(pair?.translation || '');
    const group = String(pair?.group || pair?.page || 'sem-grupo');
    // Candidato: nome próprio/frase capitalizada preservada nos
    // dois lados (mesma extração local do glossário vivo).
    for (const m of src.matchAll(
        /\b[A-ZÀ-Þ][\p{L}'’-]*(?:\s+[A-ZÀ-Þ][\p{L}'’-]*)*/gu)) {
      // Frase e palavras dela: "Starfinder Society" não pode
      // esconder o termo recorrente "Starfinder".
      const phrase = m[0].trim();
      for (const term of new Set([phrase, ...phrase.split(/\s+/)])) {
        const key = normKey(term);
        if (term.length < 3 || officialKeys.has(key)) continue;
        if (!dst.includes(term)) continue;
        const cur = seen.get(key) || { original: term, translation: term,
          occurrences: 0, groups: new Set(), variants: new Set() };
        cur.occurrences++;
        cur.groups.add(group);
        cur.variants.add(term);
        seen.set(key, cur);
      }
    }
  }
  return [...seen.values()]
    .filter(c => c.occurrences >= minOccurrences
      && c.groups.size >= minGroups)
    .map(c => ({ original: c.original, translation: c.translation,
      occurrences: c.occurrences, groups: c.groups.size,
      variants: [...c.variants],
      conflict: c.variants.size > 1,
      status: 'CANDIDATO', reviewed: false, source: 'recorrencia-local' }))
    .sort((a, b) => b.occurrences - a.occurrences);
}
export function promoteGlossaryCandidate(candidate,
  { reviewed = false, source = '', reviewer = '' } = {}) {
  if (!reviewed) throw new Error('candidato sem revisado não promove');
  if (!['human', 'speaker', 'official-book'].includes(source))
    throw new Error('promoção só humana, falante ou livro oficial');
  return { ...candidate, status: 'REVISADO', reviewed: true,
    source, ...(reviewer ? { reviewer } : {}) };
}
