// feedback.js — feedback da pessoa (17/12/2026): coração do
// aprendizado, sem virar coleta escondida. Só guarda com
// consentimento explícito, só lista branca (resultado, categoria,
// versão, grupo, DIAG saneado, correção curta opcional), nunca
// livro/chave/nome/conversa, nunca sai do aparelho. Feedback bruto
// NÃO treina: só depois de revisão humana vira exemplo do
// triagem-ml. Apagar é direito da pessoa (LGPD: finalidade,
// revogação). ML sugere, validador mede, gate decide, Gustavo fecha.
import { parseDiag, registerTriageFeedback, TRIAGE_LABELS }
  from './triagem-ml.js?v=1.1.456';

export const FEEDBACK_SCHEMA = 1;
export const FEEDBACK_STORAGE_KEY = 'tradutor-feedback-pessoa-v1';
export const FEEDBACK_CAPACITY = 200;
export const FEEDBACK_CATEGORIES = Object.freeze([
  'traducao', 'ocr', 'diagramacao', 'exportacao', 'retomada', 'outro',
]);
const token = (v, max = 80) => (typeof v === 'string'
  && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(v) && v.length <= max ? v : null);

export function createFeedbackStore({ storage = undefined,
  capacity = FEEDBACK_CAPACITY, now = Date.now } = {}) {
  const store = storage === undefined
    ? (() => { try { return globalThis.localStorage || null; }
        catch { return null; } })() : storage;
  let records = [];
  try {
    const raw = store?.getItem(FEEDBACK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.schema === FEEDBACK_SCHEMA
      && Array.isArray(parsed.records)) records = parsed.records;
  } catch { records = []; }
  const persist = () => {
    try { store?.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(
      { schema: FEEDBACK_SCHEMA, records })); } catch {}
  };
  let seq = records.length;
  return {
    record(input = {}) {
      if (input.consent !== true)
        throw new Error('feedback exige consentimento explícito da pessoa');
      const outcome = input.outcome === 'funcionou'
        ? 'funcionou' : 'nao-funcionou';
      const category = FEEDBACK_CATEGORIES.includes(input.category)
        ? input.category : 'outro';
      const parsed = input.diag ? parseDiag(String(input.diag)) : null;
      const rec = {
        id: 'pf-' + (++seq) + '-' + now().toString(36),
        schema: FEEDBACK_SCHEMA, reviewed: false, label: null,
        provenance: 'field-feedback', outcome, category,
        appVersion: token(input.appVersion, 32) || 'sem-versao',
        group: token(input.group) || 'sem-grupo',
        diag: parsed ? String(input.diag).slice(0, 2000) : null,
        correction: typeof input.correction === 'string'
          ? input.correction.slice(0, 240) : null,
        at: now(),
      };
      records = [...records, rec].slice(-capacity);
      persist();
      return { ...rec };
    },
    review(id, { label, reviewer } = {}) {
      if (reviewer !== 'human' && reviewer !== 'field')
        throw new Error('revisão de feedback exige pessoa revisora');
      if (!TRIAGE_LABELS.includes(label))
        throw new Error('rótulo de revisão inválido');
      const rec = records.find(r => r.id === id);
      if (!rec) throw new Error('feedback não encontrado');
      rec.reviewed = true; rec.label = label; rec.reviewer = reviewer;
      persist();
      return { ...rec };
    },
    list: () => records.map(r => ({ ...r })),
    // Só revisado com DIAG válido vira exemplo de treino, pelo
    // mesmo portão do triagem-ml (consentimento + revisão).
    triageDataset() {
      let dataset = null;
      for (const r of records) {
        if (!r.reviewed || !r.diag) continue;
        try {
          dataset = registerTriageFeedback(dataset, {
            consent: true, reviewed: true, source: 'human',
            label: r.label, diag: r.diag, groupId: r.group,
            version: r.appVersion }).dataset;
        } catch { /* exemplo inválido não entra, sem fingir */ }
      }
      return dataset;
    },
    triageExamples() {
      return this.triageDataset()?.examples || [];
    },
    erase() {
      records = [];
      try { store?.removeItem(FEEDBACK_STORAGE_KEY); } catch {}
    },
  };
}
export const feedbackPessoa = createFeedbackStore();
