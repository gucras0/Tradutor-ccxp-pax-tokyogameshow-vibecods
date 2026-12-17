import assert from 'node:assert/strict';
import { createFeedbackStore, FEEDBACK_CATEGORIES }
  from '../assets/feedback.js';
import { orchestrateMl, ML_AUTHORITY }
  from '../assets/ml-orquestrador.js';

// Sem consentimento: nada guarda.
const store = createFeedbackStore({ storage: null });
assert.throws(() => store.record({ outcome: 'nao-funcionou',
  category: 'traducao' }), /consentimento/);
// Com consentimento: só lista branca, sem livro/chave/nome.
const rec = store.record({ consent: true, outcome: 'nao-funcionou',
  category: 'traducao', appVersion: '1.1.355', group: 'doc-a',
  diag: 'DIAG: p=52|pts=20/52|tries=3|r429=2|code=ERR_PARTIAL_SESSION',
  bookText: 'SEGREDO', apiKey: 'sk-x',
  name: 'Pessoa', correction: 'x'.repeat(500) });
assert.equal(rec.reviewed, false);
assert.equal(rec.label, null);
assert.ok(!JSON.stringify(rec).includes('SEGREDO'));
assert.ok(!JSON.stringify(rec).includes('sk-x'));
assert.ok(rec.correction.length <= 240);
assert.ok(FEEDBACK_CATEGORIES.includes('exportacao'));
// Feedback bruto não treina: só revisado vira exemplo de triagem.
assert.equal(store.triageExamples().length, 0);
const reviewed = store.review(rec.id, { label: 'waiting-capacity',
  reviewer: 'human' });
assert.equal(reviewed.reviewed, true);
assert.equal(store.triageExamples().length, 1);
assert.throws(() => store.review(rec.id, { label: 'x', reviewer: 'llm' }),
  /revis/);
// Apagar é direito da pessoa.
store.erase();
assert.equal(store.list().length, 0);

// Orquestrador: sugere, nunca decide; sem treino volta null/padrão.
const out = orchestrateMl({ pages: [{ page: 1, chars: 10,
  traduzidos: 0 }], triageFeatures: null, triageDataset: null });
assert.equal(out.authority, ML_AUTHORITY);
assert.equal(out.closesTicket, false);
assert.equal(out.declaresReady, false);
assert.equal(out.spendsCalls, 0);
assert.ok(out.anomalies.flags.some(f => f.kind === 'zero-traducao'));
assert.equal(out.triage.label, null);
console.log('feedback-orquestrador-ml-355 OK');
