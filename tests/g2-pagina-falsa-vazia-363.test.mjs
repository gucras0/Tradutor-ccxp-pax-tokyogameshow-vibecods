// G2 página falsa/vazia (17/12/2026): o adaptador do projeto
// fabricava uma página 1×1 sem caixas e o validador aceitava
// página vazia, sem Unicode conferido e sem dimensões do
// original — livro de 521 páginas saía com G2 PROVADO medindo
// 1 página falsa. Página vazia não provada não é miolo medido;
// sem página real medida, G2 é NAO_PROVADO nomeado.
import assert from 'node:assert/strict';
import {
  validateInteriorPages, buildEditorialManifest,
  editorialManifestFromProject,
} from '../assets/editorial-g123.js';

const paginaReal = { page: 1, width: 595, height: 842,
  originalWidth: 595, originalHeight: 842,
  boxes: [{ id: 'b1', x: 50, y: 50, w: 240, h: 300, text: 'Texto.' }],
  artRects: [], unicodeOk: true };
assert.equal(validateInteriorPages([paginaReal]).ok, true);

// Página vazia (sem caixas nem texto medido) não passa: OCR sem
// achados não prova página em branco.
const vazia = validateInteriorPages([{ ...paginaReal, boxes: [] }]);
assert.equal(vazia.ok, false);
assert.match(vazia.pages[0].errors.join(' '), /sem conteúdo medido|vazia/);

// Página em branco só passa com confirmação explícita registrada
// {por, quando}; booleano nu não prova (Qwen E5, v1.1.365).
assert.equal(validateInteriorPages(
  [{ ...paginaReal, boxes: [], blankConfirmed: true }]).ok, false);
assert.equal(validateInteriorPages([{ ...paginaReal, boxes: [],
  blankConfirmed: { por: 'olho-canvas', quando: '2026-12-17' } }]).ok,
  true);

// Caixa sem texto e sem caracteres medidos também é vazia.
assert.equal(validateInteriorPages([{ ...paginaReal,
  boxes: [{ id: 'b1', x: 50, y: 50, w: 240, h: 300, text: '  ' }] }]).ok,
  false);

// Unicode não conferido (ausente) não é Unicode ok.
const semUnicode = { ...paginaReal }; delete semUnicode.unicodeOk;
assert.equal(validateInteriorPages([semUnicode]).ok, false);

// Dimensões do original não medidas não provam dimensão igual.
const semOriginal = { ...paginaReal, originalWidth: 0, originalHeight: 0 };
assert.equal(validateInteriorPages([semOriginal]).ok, false);

// Página falsa 1×1 do adaptador antigo não passa mais.
assert.equal(validateInteriorPages([{ page: 1, width: 1, height: 1,
  originalWidth: 1, originalHeight: 1, boxes: [], artRects: [],
  unicodeOk: true }]).ok, false);

// Medido menor que o livro: 1 página medida de 521 não prova o
// miolo inteiro, mesmo com a página medida boa.
const parcial = validateInteriorPages([paginaReal],
  { expectedPages: 521 });
assert.equal(parcial.ok, false);
assert.match(parcial.reasons.join(' '), /1 de 521/);

// Página duplicada não conta duas vezes.
assert.equal(validateInteriorPages([paginaReal, paginaReal],
  { expectedPages: 2 }).ok, false);

// Adaptador do projeto real: sem páginas do miolo medidas pelo
// produtor, G2 é NAO_PROVADO — nunca página fabricada. Mesmo com
// inspeção visual declarada e PDF pronto pelo G0.
const doProjeto = editorialManifestFromProject({
  pdfReal: { physicalPages: 521, reopenedPages: 521, bytes: 999 },
  preflight: { ok: true }, layoutReport: [],
  interiorVisualChecked: true,
}, { pdfReady: true });
assert.equal(doProjeto.stages.G2.codeOk, false);
assert.equal(doProjeto.stages.G2.status, 'NAO_PROVADO');
assert.equal(doProjeto.interior.measured, 0);
assert.match(doProjeto.stages.G2.reasons.join(' '),
  /nenhuma página do miolo medida/);
assert.equal(doProjeto.editorialReady, false);

// Com páginas reais medidas de todas as páginas físicas e
// inspeção visual registrada (por/quando/fingerprint, Qwen F6),
// G2 pode provar — a régua não virou trava cega.
const medido = editorialManifestFromProject({
  pdfReal: { physicalPages: 1, reopenedPages: 1, bytes: 999,
    fingerprint: '999:aaaa' },
  preflight: { ok: true }, layoutReport: [],
  interiorVisualEvidence: { por: 'pessoa de fora',
    quando: '2026-12-17', fingerprint: '999:aaaa' },
  interiorPages: [paginaReal],
}, { pdfReady: true });
assert.equal(medido.stages.G2.status, 'PROVADO');
assert.equal(medido.interior.measured, 1);

// Manifesto direto também cobra o total esperado do miolo.
const manifestoParcial = buildEditorialManifest({
  interior: { pages: [paginaReal], expectedPages: 3,
    visualChecked: { por: 'pessoa de fora', quando: '2026-12-17' } },
});
assert.equal(manifestoParcial.stages.G2.status, 'NAO_PROVADO');
assert.match(manifestoParcial.stages.G2.reasons.join(' '), /1 de 3/);

console.log('g2-pagina-falsa-vazia-363: ok');
