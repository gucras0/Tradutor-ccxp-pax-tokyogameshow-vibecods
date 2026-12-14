import assert from 'node:assert/strict';
import { gatePart, gateParts, completeByVerdict, exportDecision, assertExportAllowed } from '../assets/gate.js';
import { exportDocument } from '../assets/exportar.js';

const src35 = 'Hello world. The blue door is open.';
assert.equal(src35.length, 35);

// T1: cópia curta idêntica (35) é SUSPEITA, sem piso de 80
const t1 = gatePart({ source: src35, translation: src35, targetLanguage: 'guarani', sourceLanguage: 'english' });
assert.equal(t1.verdict, 'SUSPEITA');
assert.ok(t1.reasons.some(r => /cópia idêntica/i.test(r)));

// T6a: origem em português, destino diferente em inglês é SUSPEITA
const t6a = gatePart({ source: 'A porta azul está aberta e a casa é grande.',
  translation: 'The blue door is open and the house is large.',
  targetLanguage: 'guarani', sourceLanguage: 'português' });
assert.equal(t6a.verdict, 'SUSPEITA');

// T6b: trecho idêntico em inglês dentro de tradução maior é SUSPEITA
const t6b = gatePart({ source: 'A porta azul está aberta. Hello world, the blue door is open now.',
  translation: 'Pe rokẽ hovy ojepe\'a. Hello world, the blue door is open now.',
  targetLanguage: 'guarani', sourceLanguage: 'português' });
assert.equal(t6b.verdict, 'SUSPEITA');

// Guarani provado em campo (13/12) é ACEITA e fecha complete/export
const gn = gatePart({ source: src35, translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a.",
  targetLanguage: 'guarani', sourceLanguage: 'english' });
assert.equal(gn.verdict, 'ACEITA');
const gnRecords = gateParts([{ source: src35, translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a." }],
  { targetLanguage: 'guarani', sourceLanguage: 'english' });
assert.equal(completeByVerdict(gnRecords).complete, true);
assert.equal(exportDecision(gnRecords).allowed, true);

// Só dígitos/símbolos é NEUTRA e não bloqueia
const neutra = gateParts([{ source: '123 456', translation: '123 456' }], { targetLanguage: 'guarani' });
assert.equal(neutra[0].verdict, 'NEUTRA');
assert.equal(completeByVerdict(neutra).complete, true);

// QA crítico vira SUSPEITA mesmo sem sinal próprio do gate
const qa = gatePart({ source: 'Texto de origem qualquer aqui.', translation: 'Texto traduzido qualquer aqui.',
  targetLanguage: 'guarani', qaIssues: ['Possível resíduo em inglês: the, and.'] });
assert.equal(qa.verdict, 'SUSPEITA');

// Vazia com fonte real é REJEITA; total zero nunca é complete
assert.equal(gatePart({ source: src35, translation: '', targetLanguage: 'guarani' }).verdict, 'REJEITA');
assert.equal(completeByVerdict([]).complete, false);
assert.equal(exportDecision([]).allowed, false);

// Suspeita bloqueia complete e exportação em todos os formatos
const suspectRecords = gateParts([{ source: src35, translation: src35 }],
  { targetLanguage: 'guarani', sourceLanguage: 'english' });
const comp = completeByVerdict(suspectRecords);
assert.equal(comp.complete, false);
assert.deepEqual(comp.suspectParts, [1]);
assert.equal(exportDecision(suspectRecords).allowed, false);
assert.throws(() => assertExportAllowed(suspectRecords), /suspeita/i);
const doc = { title: 'Teste', pages: [{ number: 1, blocks: [{ type: 'paragraph', text: src35 }] }],
  gateRecords: suspectRecords, verifyFix: { ok: true }, totalParts: 1 }; // LIC-144
for (const format of ['txt', 'html', 'epub', 'mobi', 'docx'])
  assert.throws(() => exportDocument(doc, format), /suspeita/i, format);
assert.throws(() => exportDocument({ ...doc, gateRecords: undefined, suspectParts: [1] }, 'txt'), /suspeita/i);

// Reparo pendente também bloqueia complete/export mesmo com veredito aceito
assert.equal(completeByVerdict(gnRecords, { pendingRepair: [1] }).complete, false);
assert.equal(exportDecision(gnRecords, { pendingRepair: [1] }).allowed, false);

console.log('gate-complete-veredito OK');

// Integração campo 17:32: IA devolve inglês curto p/ guarani,
// QA acusa, reparo não gasta, gate marca suspeita e barra exportar.
const { automateTranslation, exportBookFormats, exportPdfBook } = await import('../assets/api.js');
const gemini = text => async () => ({ ok: true, status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) });
const project = { parts: [{ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${src35}`, translation: '', status: 'pendente' }],
  pages: [src35], glossary: [], targetLanguage: 'guarani' };
const out = await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'guarani', fetchImpl: gemini(`<!-- página 1 -->\n${src35}`) });
assert.deepEqual(project.suspectParts, [1], 'gate marca suspeita registrada');
assert.equal(project.gateRecords[0].verdict, 'SUSPEITA');
assert.equal(project.gateComplete.complete, false);
assert.equal(out.metrics.gateComplete, 0);
await assert.rejects(() => exportBookFormats(project, ['txt']), /suspeita/i);
await assert.rejects(() => exportPdfBook(project, {}), /suspeita/i);
console.log('gate-complete integração OK');
