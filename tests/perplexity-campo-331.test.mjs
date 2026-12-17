// Perplexity SWARM-PERPLEXITY-10: metrica igual, versao ativa,
// frio por procedimento e falha de campo virando caso de mock.
import assert from 'node:assert/strict';
import { exactLayoutDocumentScore } from '../assets/layout.js';
import { fieldRunRecord, mockFailureCase } from '../assets/campo-frio.js';
import { thermalPlan, podeAtivarSw } from '../assets/basico.js';

const page = (over = {}) => ({ width: 595, height: 842, columns: 2,
  originalColumns: 2, originalArtCount: 1,
  images: [{ x: 40, y: 120, width: 180, height: 140,
    bytes: new Uint8Array([1]) }],
  blocks: [
    { type: 'heading', text: 'CAPITULO UM',
      box: { x: 40, y: 40, width: 515, height: 42, fontSize: 24 } },
    { type: 'paragraph', text: 'Maria abriu a porta azul.',
      box: { x: 40, y: 300, width: 235, height: 90, fontSize: 14 } },
    { type: 'paragraph', text: 'O vilarejo dormia quieto.',
      box: { x: 320, y: 300, width: 235, height: 90, fontSize: 14 } },
  ], ...over });
const base = { pages: [page()] };
const exact = exactLayoutDocumentScore(base, {}, base.pages);
assert.equal(exact.exact, true, JSON.stringify(exact));
assert.deepEqual(exact.metrics, { pagesExpected: 1, pagesCandidate: 1,
  textBoxesExpected: 3, textBoxesCandidate: 3, imagesExpected: 1,
  imagesCandidate: 1, columnsExpected: 2, columnsCandidate: 2, pageMismatches: 0,
  maxPageSizeDeltaPt: 0, maxBoxDeltaPt: 0, maxFontDeltaPt: 0, fontMissing: 0, boxMissing: 0 });

const shrunk = { pages: [page({ width: 500, blocks: [
  { type: 'paragraph', text: 'Maria abriu a porta azul.',
    box: { x: 40, y: 300, width: 180, height: 90, fontSize: 9 } },
] })] };
const bad = exactLayoutDocumentScore(shrunk, {}, base.pages);
assert.equal(bad.exact, false);
assert.ok(bad.metrics.maxPageSizeDeltaPt >= 95);
assert.ok(bad.metrics.maxBoxDeltaPt >= 55);
assert.ok(bad.metrics.maxFontDeltaPt >= 5);
assert.ok(bad.divergences.some(d => d.includes('metrica igual')));

const cold = fieldRunRecord({ versionExpected: '1.1.331',
  versionSeen: '1.1.331', restMinutes: 15, screenOff: true,
  charging: false, thermalReport: 'frio', oldTabsClosed: true });
assert.equal(cold.valid, true);
assert.equal(cold.temperature, 'nao-medida');
assert.equal(fieldRunRecord({ ...cold.input, versionSeen: '1.1.330' })
  .valid, false, 'versao velha nao prova campo novo');
assert.equal(fieldRunRecord({ ...cold.input, thermalReport: 'quente' })
  .valid, false);

assert.equal(thermalPlan({ userAgent: 'Android', deviceMemoryGB: 4 })
  .concurrencyCap, 2);
assert.equal(podeAtivarSw({ running: true }), false);
assert.equal(podeAtivarSw({}), true);
for (const kind of ['calor', 'memoria', 'service-worker', 'cors',
  'chave-lotada', 'retomada', 'diagramacao']) {
  const c = mockFailureCase(kind);
  assert.equal(c.kind, kind);
  assert.equal(c.spendsFichinha, false);
  assert.ok(c.assertion.length > 10);
}
assert.equal(mockFailureCase('inventada').kind, 'desconhecida');
console.log('perplexity-campo-331 ok');
