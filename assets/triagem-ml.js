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

export function importTrainingSet(data) {
  if (!data || data.schema !== 1 || !Array.isArray(data.examples)
      || data.examples.length > TRIAGE_MAX_EXAMPLES)
    throw new Error('conjunto de treino inválido');
  return data.examples.map((ex) => {
    if (!ex || !TRIAGE_LABELS.includes(ex.label)) throw new Error('rótulo inválido');
    const parsed = parseDiag(ex.diag);
    if (!parsed) throw new Error('DIAG inválido no conjunto de treino');
    // Só exemplo revisado por pessoa vira treino. Rótulo vindo do
    // GitHub, sem revisão declarada, não é verdade de treino.
    return { label: ex.label, reviewed: ex.reviewed === true, ...parsed };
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
  const keyOf = ex => ex.label + '\0'
    + FEATURE_KEYS.map(k => ex.features[k]).join('\0');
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
