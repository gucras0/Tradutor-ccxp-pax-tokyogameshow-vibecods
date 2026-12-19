// Achados Qwen F1–F7 (17/12/2026, auditoria v1.1.362): página
// fictícia do G2, limpeza órfã da capa, sobreposição sem rotação,
// capa sem produtor no caminho real, ausência de medição passando,
// prova como booleano nu e fiação só textual. F1/F5 têm teste
// próprio (g2-pagina-falsa-vazia-363); aqui F2/F3/F6/produtor e a
// fiação comportamental do manifesto na exportação real.
import assert from 'node:assert/strict';
import {
  buildCoverEditorialIR, validateCoverEditorial, planCoverComposition,
  buildEditorialManifest, editorialManifestFromProject,
  coverEditorialIRFromOcr,
} from '../assets/editorial-g123.js';

const capa = blocks => buildCoverEditorialIR({
  width: 959, height: 1400, art: { preserved: true }, blocks });
const titulo = { role: 'titulo', confidence: 0.9, text: '週刊少年',
  translation: 'Shonen Semanal', x: 90, y: 60, w: 780, h: 150 };

// F2: bloco com texto sem tradução barra mesmo important:false, e
// o plano nunca emite clean-region sem draw-text do mesmo bloco.
const orfao = capa([titulo,
  { role: 'chamada', confidence: 0.9, text: '新連載!', translation: '',
    important: false, x: 90, y: 1150, w: 500, h: 90 }]);
assert.equal(validateCoverEditorial(orfao).ok, false,
  'texto sem tradução não passa por important:false');
assert.match(validateCoverEditorial(orfao).errors.join(' '),
  /sem tradução/);
const planoOrfao = planCoverComposition(orfao);
assert.equal(planoOrfao.ok, false);
for (const op of planoOrfao.ops.filter(o => o.type === 'clean-region'))
  assert.ok(planoOrfao.ops.some(o => o.type === 'draw-text' &&
    o.blockId === op.blockId), 'clean-region órfã: ' + op.blockId);

// F2: invariante declarado (número/copyright/onomatopeia) preserva
// o original: sem tradução exigida, sem limpeza, sem desenho.
const invariante = capa([titulo,
  { role: 'efeito', text: 'ドン!', translation: ' estrondo',
    invariant: true, x: 100, y: 600, w: 300, h: 120 }]);
assert.equal(validateCoverEditorial(invariante).ok, true);
const planoInv = planCoverComposition(invariante);
assert.equal(planoInv.ok, true);
assert.ok(!planoInv.ops.some(o => o.blockId === 'cover-block-002' &&
  o.type === 'clean-region'), 'invariante não é apagado');

// F2: tradução que não cabe não apaga o original antes de falhar.
const apertada = capa([titulo,
  { role: 'chamada', confidence: 0.9, text: '新連載!', x: 90, y: 1150, w: 60, h: 20,
    translation: 'Uma chamada editorial muito longa demais' }]);
const planoApertado = planCoverComposition(apertada);
assert.equal(planoApertado.ok, false);
assert.ok(!planoApertado.ops.some(o =>
  o.blockId === 'cover-block-002' && o.type === 'clean-region'),
  'não coube: original fica, nada é limpo');

// F3: sobreposição usa o envelope girado, não o retângulo cru.
const girados = capa([
  { ...titulo, x: 300, y: 100, w: 400, h: 80, rotation: 45 },
  { role: 'chamada', confidence: 0.9, text: '新連載!', translation: 'Nova série!',
    x: 300, y: 320, w: 400, h: 80, rotation: -45 }]);
assert.match(validateCoverEditorial(girados).errors.join(' '),
  /sobrep/, 'envelopes girados que se cruzam barram');

// Produtor puro (F4): balões reais da capa (bbox x0/y0/x1/y1,
// tipo da visão/OCR) viram CoverEditorialIR sem inventar papel;
// sem título identificado, barra nomeando; eco/sem tradução não
// vira tradução fingida; nada declara PROVADO.
const produzido = coverEditorialIRFromOcr({
  width: 959, height: 1400, artPreserved: true,
  bubbles: [
    { type: 'titulo', text: '週刊少年', translation: 'Shonen Semanal',
      bbox: { x0: 90, y0: 60, x1: 870, y1: 210 }, confidence: 92 },
    { type: 'legenda', text: '新連載!', translation: 'Nova série!',
      bbox: { x0: 90, y0: 1150, x1: 590, y1: 1240 }, confidence: 88 },
    { type: 'onomatopeia', text: 'ドン!', translation: 'estrondo',
      bbox: { x0: 100, y0: 600, x1: 400, y1: 720 } },
  ] });
assert.equal(produzido.verdict.ok, true,
  JSON.stringify(produzido.verdict.errors));
assert.equal(produzido.ir.blocks[0].role, 'titulo');
assert.deepEqual(
  [produzido.ir.blocks[0].x, produzido.ir.blocks[0].y,
   produzido.ir.blocks[0].w, produzido.ir.blocks[0].h],
  [90, 60, 780, 150], 'conversão x0/y0/x1/y1 exata');
assert.equal(produzido.ir.blocks[0].id, 'cover-block-001');
assert.equal(produzido.ir.art.cleanedRegions.length, 0,
  'produtor não declara limpeza que não mediu');
const semTitulo = coverEditorialIRFromOcr({
  width: 959, height: 1400, artPreserved: true,
  bubbles: [{ type: 'fala', text: '行くぞ', translation: 'Vamos!',
    bbox: { x0: 100, y0: 100, x1: 400, y1: 220 } }] });
assert.equal(semTitulo.verdict.ok, false);
assert.match(semTitulo.verdict.errors.join(' '), /título/);
const eco = coverEditorialIRFromOcr({
  width: 959, height: 1400, artPreserved: true,
  bubbles: [
    { type: 'titulo', text: '週刊少年', translation: '週刊少年',
      untranslated: true, bbox: { x0: 90, y0: 60, x1: 870, y1: 210 } }] });
assert.equal(eco.verdict.ok, false, 'eco não é tradução');
assert.equal(eco.ir.blocks[0].translation, '');

// F6: prova é registro nomeado {por, quando, fingerprint}, não
// booleano nu. Flag true sem registro não vira PROVADO; registro
// com fingerprint de outro PDF também não.
const paginaBoa = { page: 1, width: 595, height: 842,
  originalWidth: 595, originalHeight: 842,
  boxes: [{ id: 'b1', x: 50, y: 50, w: 240, h: 300, text: 'Texto.' }],
  artRects: [], unicodeOk: true };
const irBoa = capa([titulo]);
const soFlag = buildEditorialManifest({
  cover: { ir: irBoa, visualChecked: true, inPdf: true },
  interior: { pages: [paginaBoa], visualChecked: true },
  pdf: { bytes: 999, pages: 1, reopenedPages: 1, ready: true,
    fingerprint: '999:aaaa' },
  outsider: { approved: true },
});
assert.equal(soFlag.editorialReady, false,
  'booleano nu não compra PROVADO');
assert.match(soFlag.stages.G1.reasons.join(' '), /registro|evidência/);
const registro = fp => ({ por: 'pessoa de fora', quando: '2026-12-17',
  fingerprint: fp });
const comRegistro = buildEditorialManifest({
  cover: { ir: irBoa, visualChecked: registro('999:aaaa'),
    inPdf: registro('999:aaaa') },
  interior: { pages: [paginaBoa], visualChecked: registro('999:aaaa') },
  pdf: { bytes: 999, pages: 1, reopenedPages: 1, ready: true,
    fingerprint: '999:aaaa' },
  outsider: { approved: registro('999:aaaa') },
});
assert.equal(comRegistro.editorialReady, true,
  JSON.stringify(comRegistro.stages));
assert.equal(comRegistro.pdf.fingerprint, '999:aaaa');
const outroPdf = buildEditorialManifest({
  cover: { ir: irBoa, visualChecked: registro('999:aaaa'),
    inPdf: registro('111:bbbb') },
  interior: { pages: [paginaBoa], visualChecked: registro('999:aaaa') },
  pdf: { bytes: 999, pages: 1, reopenedPages: 1, ready: true,
    fingerprint: '999:aaaa' },
  outsider: { approved: registro('999:aaaa') },
});
assert.equal(outroPdf.stages.G1.status, 'NAO_PROVADO',
  'evidência de outro PDF não prova este');
assert.match(outroPdf.stages.G1.reasons.join(' '), /fingerprint|outro/);

// F6 no adaptador: fingerprint vem do pdfReal do gate; flag
// antiga do projeto não prova, registro amarrado prova.
const projetoBase = {
  coverEditorial: irBoa, interiorPages: [paginaBoa],
  pdfReal: { physicalPages: 1, reopenedPages: 1, bytes: 999,
    fingerprint: '999:aaaa' },
  layoutReport: [],
};
const flagAntiga = editorialManifestFromProject(
  { ...projetoBase, coverVisualChecked: true, coverInPdf: true,
    interiorVisualChecked: true, outsiderApproved: true },
  { pdfReady: true });
assert.equal(flagAntiga.editorialReady, false);
const registroProjeto = editorialManifestFromProject(
  { ...projetoBase,
    coverVisualEvidence: registro('999:aaaa'),
    coverInPdfEvidence: registro('999:aaaa'),
    interiorVisualEvidence: registro('999:aaaa'),
    outsiderEvidence: registro('999:aaaa') },
  { pdfReady: true });
assert.equal(registroProjeto.editorialReady, true,
  JSON.stringify(registroProjeto.stages));

// F7 comportamental: exportação real grava o manifesto no
// projeto (não é só o import satisfazendo regex).
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local presente');
const { exportBookFormats } = await import('../assets/api.js');
const project = {
  pdfName: 'canario.pdf', targetLanguage: 'português brasileiro',
  pages: ['Hello world. The blue door is open.'],
  parts: [{ source: 'Hello world. The blue door is open.',
    translation: 'Ola mundo. A porta azul esta aberta.',
    start: 1, end: 1 }],
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  verifyFix: { ok: true },
};
const files = await exportBookFormats(project, ['pdf'],
  { pdfLib, enforceExportGate: true });
assert.equal(files.length, 1);
assert.ok(project.editorialManifest, 'manifesto gravado na entrega');
assert.equal(project.editorialManifest.type, 'editorial-manifest');
assert.match(project.editorialManifest.stages.G1.reasons.join(' '),
  /CoverEditorialIR/, 'G1 nomeia a falta no caminho real');
assert.equal(project.editorialManifest.editorialReady, false);
assert.ok(project.editorialManifest.pdf.fingerprint,
  'fingerprint do PDF entregue entra no manifesto');

console.log('qwen-f1-f7-capa-produtora-363: ok');
