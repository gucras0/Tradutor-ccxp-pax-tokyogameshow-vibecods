// Triagem local de tickets por DIAG saneado. Sem rede, sem chave,
// sem nome, sem conversa: só campos da lista branca viram atributo.
// Limite de entrada: texto maior que o teto é recusado inteiro
// (null), nunca analisado pela metade.
export const TRIAGE_MAX_INPUT_CHARS = 20000;
export const TRIAGE_MAX_EXAMPLES = 5000;
export const TRIAGE_LABELS = [
  'needs-repro', 'partial-session', 'sudden-death',
  'clean-state', 'untranslated-copy', 'waiting-capacity',
];

const int = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(1000000, Math.floor(n)) : null;
};

// Estado do provedor a partir dos contadores do DIAG:
// 429/cota sem 5xx = esperando capacidade; 5xx sem 429 = erro do
// servidor; os dois = misto (não é só espera); nenhum = unknown.
export function providerState({ errors429 = 0, errors5xx = 0, quota = 0 } = {}) {
  const lotado = errors429 > 0 || quota > 0;
  if (lotado && errors5xx > 0) return 'mixed';
  if (lotado) return 'rate-limited';
  if (errors5xx > 0) return 'server-error';
  return 'unknown';
}

export function parseDiag(input) {
  if (typeof input !== 'string' || input.length > TRIAGE_MAX_INPUT_CHARS) return null;
  const line = input.split('\n').find((l) => l.includes('DIAG:'));
  if (!line) return null;
  const fields = {};
  for (const part of line.slice(line.indexOf('DIAG:') + 5).split('|')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    fields[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
  }
  const code = fields.code;
  if (!/^[A-Z][A-Z0-9_]{2,40}$/.test(code || '')) return null;
  let ready = 0, total = 0;
  if (fields.pts != null) {
    const m = /^(\d+)\/(\d+)$/.exec(fields.pts);
    if (!m) return null;
    ready = int(m[1]); total = int(m[2]);
    if (ready == null || total == null) return null;
  }
  const num = (k) => (fields[k] == null ? 0 : int(fields[k]));
  const counts = {
    pages: num('p'), ready, total,
    cached: num('cch'), hydrated: num('hyd'), missing: num('mis'),
    attempts: num('tries'), errors429: num('r429'),
    errors5xx: num('r5xx'), quota: num('quota'),
  };
  if (Object.values(counts).some((v) => v == null)) return null;
  const features = {
    code,
    progress: total === 0 ? 'unreported' : ready >= total ? 'complete' : 'partial',
    pages: counts.pages === 0 ? 'unreported' : counts.pages < 5 ? 'small'
      : counts.pages <= 50 ? 'medium' : 'large',
    saved: code === 'ERR_HYDRATION_GAP' || counts.missing > 0
      ? 'hydration-gap' : 'reported',
    provider: providerState(counts),
  };
  return { features, counts };
}

export function suggestLabel(parsed) {
  if (!parsed) return 'needs-repro';
  const { features } = parsed;
  if (features.provider === 'rate-limited' && features.progress === 'partial')
    return 'waiting-capacity';
  if (features.code === 'ERR_PARTIAL_SESSION') return 'partial-session';
  if (features.code === 'ERR_SUDDEN_DEATH') return 'sudden-death';
  if (features.code === 'ERR_UNTRANSLATED_COPY') return 'untranslated-copy';
  if (features.code.startsWith('STATE_')) return 'clean-state';
  return 'needs-repro';
}

export const TRIAGE_FEEDBACK_SCHEMA = 2;
export const TRIAGE_FEEDBACK_SOURCES = ['human', 'field', 'llm', 'mock'];
const safeToken = (v, max = 80) => (typeof v === 'string'
  && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(v) && v.length <= max ? v : null);

export function importTrainingSet(data) {
  if (!data || ![1, TRIAGE_FEEDBACK_SCHEMA].includes(data.schema)
      || !Array.isArray(data.examples)
      || data.examples.length > TRIAGE_MAX_EXAMPLES)
    throw new Error('conjunto de treino inválido');
  return data.examples.map((ex) => {
    if (!ex || !TRIAGE_LABELS.includes(ex.label)) throw new Error('rótulo inválido');
    const parsed = parseDiag(ex.diag);
    if (!parsed) throw new Error('DIAG inválido no conjunto de treino');
    // Só exemplo revisado por pessoa vira treino. Rótulo vindo do
    // GitHub, sem revisão declarada, não é verdade de treino.
    // Procedência/grupo (schema 2) só entram como token saneado:
    // nome, chave, conversa e texto de livro nunca viram metadado.
    const source = TRIAGE_FEEDBACK_SOURCES.includes(ex.source) ? ex.source : null;
    return {
      label: ex.label, reviewed: ex.reviewed === true, ...parsed,
      ...(safeToken(ex.id) ? { id: ex.id } : {}),
      ...(source ? { source } : {}),
      ...(safeToken(ex.version, 32) ? { version: ex.version } : {}),
      ...(safeToken(ex.groupId) ? { groupId: ex.groupId } : {}),
    };
  });
}

// Naive Bayes categórico local (patch triage-ml 1.1.317 auditado):
// sugere rótulo a partir de exemplos revisados por pessoa; nunca
// fecha nem altera ticket, nunca sai do aparelho. Sugestão exige
// pelo menos 3 exemplos revisados em cada uma de 2 categorias.
export const TRIAGE_MIN_PER_LABEL = 3;
export const TRIAGE_LOO_MIN_PER_LABEL = 4;
const FEATURE_KEYS = ['code', 'progress', 'pages', 'saved', 'provider'];

function reviewedExamples(examples) {
  if (!Array.isArray(examples)) return [];
  return examples.filter((ex) => ex && ex.reviewed === true
    && TRIAGE_LABELS.includes(ex.label) && ex.features
    && FEATURE_KEYS.every((k) => typeof ex.features[k] === 'string'));
}

function eligibleLabels(examples, min) {
  const counts = new Map();
  for (const ex of examples) counts.set(ex.label, (counts.get(ex.label) || 0) + 1);
  return [...counts.entries()].filter(([, n]) => n >= min).map(([label]) => label);
}

export function predictTriage(features, rawExamples) {
  if (!features || FEATURE_KEYS.some((k) => typeof features[k] !== 'string'))
    return { label: null, reason: 'Dados de diagnóstico inválidos.' };
  const examples = reviewedExamples(rawExamples);
  const labels = eligibleLabels(examples, TRIAGE_MIN_PER_LABEL);
  if (labels.length < 2)
    return { label: null, reason: 'Treino insuficiente: revise pelo menos 3 exemplos em cada uma de 2 categorias.' };
  const pool = examples.filter((ex) => labels.includes(ex.label));
  const vocab = Object.fromEntries(FEATURE_KEYS.map((k) => [
    k, new Set(pool.map((ex) => ex.features[k])).size + 1,
  ]));
  const logScores = labels.map((label) => {
    const mine = pool.filter((ex) => ex.label === label);
    let score = Math.log(mine.length / pool.length);
    for (const k of FEATURE_KEYS) {
      const seen = mine.filter((ex) => ex.features[k] === features[k]).length;
      score += Math.log((seen + 1) / (mine.length + vocab[k])); // Laplace
    }
    return { label, score };
  }).sort((a, b) => b.score - a.score);
  const max = logScores[0].score;
  const weights = logScores.map((x) => Math.exp(x.score - max));
  const total = weights.reduce((s, w) => s + w, 0);
  const scores = logScores.map((x, i) => ({ label: x.label, score: weights[i] / total }));
  return { label: scores[0].label, scores };
}

// Validação leave-one-out: exige 4 revisados por categoria (ao tirar
// um, restam 3, o mínimo de sugestão). Sem isso, null: sem medição
// fingida. Mede só o conjunto revisado entregue, nada além.
export function validateLeaveOneOut(rawExamples) {
  const examples = reviewedExamples(rawExamples);
  const labels = eligibleLabels(examples, TRIAGE_LOO_MIN_PER_LABEL);
  if (labels.length < 2) return null;
  const pool = examples.filter((ex) => labels.includes(ex.label));
  let correct = 0;
  for (let i = 0; i < pool.length; i++) {
    const rest = pool.filter((_, j) => j !== i);
    if (predictTriage(pool[i].features, rest).label === pool[i].label) correct++;
  }
  return { total: pool.length, correct, accuracy: correct / pool.length };
}

// LIC-306 (Google 15, trilha G): leave-one-GROUP-out. Duplicata
// identica (mesmo rotulo+features, ex.: ticket repetido) e um
// grupo so: sai inteira do treino ao avaliar, senao o LOO mede
// memoria da copia, nao generalizacao (data leakage). Sem grupo
// suficiente p/ treinar sem o avaliado, null: sem medicao fingida.
export function validateLeaveOneGroupOut(rawExamples) {
  const examples = reviewedExamples(rawExamples);
  // Grupo declarado (documento/campo) sai inteiro, mesmo com
  // features diferentes: página do mesmo livro não é teste novo.
  // Sem grupo declarado, duplicata idêntica continua um grupo só.
  const keyOf = ex => (ex.groupId ? 'grupo\0' + ex.groupId
    : ex.label + '\0' + FEATURE_KEYS.map(k => ex.features[k]).join('\0'));
  const groups = new Map();
  for (const ex of examples) {
    const k = keyOf(ex);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(ex);
  }
  if (groups.size < 2) return null;
  let correct = 0, evaluated = 0;
  for (const [k, members] of groups) {
    const rest = examples.filter(ex => keyOf(ex) !== k);
    const pred = predictTriage(members[0].features, rest).label;
    if (pred === null) continue; // sem treino minimo sem o grupo
    evaluated++;
    if (pred === members[0].label) correct++;
  }
  if (!evaluated) return null;
  return { groups: groups.size, total: evaluated, correct,
    accuracy: correct / evaluated, leakage: 0 };
}

// Loop ML + feedback (v1.1.355): o menor ciclo fechado seguro.
// Feedback humano revisado, com consentimento explícito, vira
// exemplo local com procedência; o ML só sugere quando a validação
// por grupo passa e não perde para a regra determinística. Sem
// dado suficiente ou pior que o padrão, desliga (null) e volta à
// regra. Nunca fecha/altera ticket, nunca gasta chamada, nunca sai
// do aparelho: quem guarda é a página, só após o clique explícito.
function canonicalDiag(parsed) {
  const c = parsed.counts;
  return 'DIAG: p=' + c.pages + '|pts=' + c.ready + '/' + c.total
    + '|cch=' + c.cached + '|hyd=' + c.hydrated + '|mis=' + c.missing
    + '|tries=' + c.attempts + '|r429=' + c.errors429
    + '|r5xx=' + c.errors5xx + '|quota=' + c.quota
    + '|code=' + parsed.features.code;
}

function feedbackId(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return 'fb-' + h.toString(16).padStart(8, '0');
}

function emptyFeedbackDataset() {
  return { schema: TRIAGE_FEEDBACK_SCHEMA, examples: [] };
}

function checkedFeedbackDataset(dataset) {
  if (dataset == null) return emptyFeedbackDataset();
  if (!dataset || dataset.schema !== TRIAGE_FEEDBACK_SCHEMA
      || !Array.isArray(dataset.examples)
      || dataset.examples.length > TRIAGE_MAX_EXAMPLES)
    throw new Error('conjunto de feedback inválido');
  return { schema: TRIAGE_FEEDBACK_SCHEMA, examples: [...dataset.examples] };
}

export function registerTriageFeedback(dataset, input = {}) {
  if (input.consent !== true)
    throw new Error('feedback exige consentimento explícito da pessoa');
  if (input.reviewed !== true)
    throw new Error('feedback de treino exige rótulo revisado por pessoa');
  const source = TRIAGE_FEEDBACK_SOURCES.includes(input.source)
    ? input.source : null;
  if (!source) throw new Error('origem do feedback inválida');
  if (source === 'llm' || source === 'mock')
    throw new Error('LLM/mock não vira verdade sem revisão humana declarada');
  if (!TRIAGE_LABELS.includes(input.label))
    throw new Error('rótulo inválido');
  const parsed = parseDiag(input.diag);
  if (!parsed) throw new Error('DIAG inválido no feedback');
  const diag = canonicalDiag(parsed);
  const groupId = safeToken(input.groupId)
    || ('diag-' + feedbackId(diag + '\0' + input.label).slice(3));
  const version = safeToken(input.version, 32) || 'sem-versao';
  const example = {
    id: feedbackId([diag, input.label, source, version, groupId].join('\0')),
    label: input.label, reviewed: true, source, version, groupId, diag,
  };
  const next = checkedFeedbackDataset(dataset);
  if (next.examples.some((ex) => ex && ex.id === example.id))
    return { dataset: next, added: false, example };
  if (next.examples.length >= TRIAGE_MAX_EXAMPLES)
    throw new Error('conjunto de feedback cheio');
  next.examples.push(example);
  return { dataset: next, added: true, example };
}

export function removeTriageFeedback(dataset, id) {
  const next = checkedFeedbackDataset(dataset);
  next.examples = next.examples.filter((ex) => !ex || ex.id !== id);
  return next;
}

function loopExamples(dataset) {
  if (Array.isArray(dataset)) return reviewedExamples(dataset);
  try { return reviewedExamples(importTrainingSet(dataset)); }
  catch { return []; }
}

export function evaluateTriageLoop(dataset) {
  const examples = loopExamples(dataset);
  const groups = new Set(examples.map((ex) => ex.groupId
    || (ex.label + '\0' + FEATURE_KEYS.map((k) => ex.features[k]).join('\0'))));
  const leaveOneGroupOut = validateLeaveOneGroupOut(examples);
  const baselineCorrect = examples.filter(
    (ex) => suggestLabel({ features: ex.features }) === ex.label).length;
  const baselineAccuracy = examples.length
    ? baselineCorrect / examples.length : null;
  let enabled = false;
  let reason = 'Treino insuficiente: ML desligado, vale a regra determinística.';
  if (leaveOneGroupOut && baselineAccuracy != null) {
    if (leaveOneGroupOut.accuracy >= baselineAccuracy) {
      enabled = true;
      reason = 'Validação por grupo passou sem perder para a regra.';
    } else {
      reason = 'ML desligado: validação por grupo perdeu para a regra determinística.';
    }
  }
  return {
    enabled, reason, reviewed: examples.length, groups: groups.size,
    baselineAccuracy, leaveOneGroupOut,
    closesTicket: false, spendsCalls: 0,
  };
}

export function suggestWithFeedback(features, dataset) {
  const fallback = suggestLabel(features ? { features } : null);
  const evaluation = evaluateTriageLoop(dataset);
  if (!evaluation.enabled)
    return { label: null, reason: evaluation.reason, fallback,
      evaluation, closesTicket: false, spendsCalls: 0 };
  const prediction = predictTriage(features, loopExamples(dataset));
  if (!prediction.label)
    return { label: null, reason: prediction.reason, fallback,
      evaluation, closesTicket: false, spendsCalls: 0 };
  return { ...prediction, fallback, evaluation,
    closesTicket: false, spendsCalls: 0 };
}
