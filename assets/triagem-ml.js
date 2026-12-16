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
    return { label: ex.label, ...parsed };
  });
}
