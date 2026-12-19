// G1 capa premium + G2 miolo + G3 manifesto (auditoria ChatGPT
// 17/12/2026): contrato editorial com prova separada de código.
// Mock verde não fecha etapa: PROVADO só com evidência nomeada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildCoverEditorialIR, validateCoverEditorial, planCoverComposition,
  validateInteriorPages, buildEditorialManifest,
  editorialManifestFromProject,
} from '../assets/editorial-g123.js';

const capaBoa = () => buildCoverEditorialIR({
  width: 959, height: 1400,
  art: { preserved: true, cleanedRegions: [{ x: 90, y: 60, w: 780, h: 150 }] },
  blocks: [
    { role: 'titulo', confidence: 0.9, text: '週刊少年', translation: 'Shonen Semanal',
      x: 90, y: 60, w: 780, h: 150, hierarchy: 1,
      style: { weight: 900, color: '#d00', outline: '#fff', align: 'center' } },
    { role: 'chamada', confidence: 0.9, text: '新連載!', translation: 'Nova série!',
      x: 90, y: 1150, w: 500, h: 90, hierarchy: 2 },
    { role: 'credito', confidence: 0.9, text: '集英社', translation: 'Editora',
      x: 700, y: 1300, w: 200, h: 50, hierarchy: 3 },
  ],
});

// G1: IR estruturado, ids estáveis, arte separada do texto.
const ir = capaBoa();
assert.equal(ir.type, 'cover-editorial');
assert.equal(ir.blocks[0].id, 'cover-block-001');
assert.equal(ir.blocks[0].style.weight, 900);
assert.equal(validateCoverEditorial(ir).ok, true);

// G1 adversarial: bloco fora da página, sobreposição, título sem
// tradução e limpeza fora da máscara barram nomeando.
const fora = capaBoa(); fora.blocks[1].x = 900;
assert.match(validateCoverEditorial(fora).errors.join(' '), /fora da página/);
const sobre = capaBoa(); sobre.blocks[1].y = 100;
assert.match(validateCoverEditorial(sobre).errors.join(' '), /sobrep/);
const semTrad = capaBoa(); semTrad.blocks[0].translation = '';
assert.match(validateCoverEditorial(semTrad).errors.join(' '), /sem tradução/);
const limpezaFora = capaBoa();
limpezaFora.art.cleanedRegions = [{ x: 0, y: 500, w: 959, h: 400 }];
assert.match(validateCoverEditorial(limpezaFora).errors.join(' '),
  /fora da máscara/);
const arteMexida = capaBoa(); arteMexida.art.preserved = false;
assert.equal(validateCoverEditorial(arteMexida).ok, false);

// G1 composição determinística: preservar arte, limpar só a
// máscara, desenhar texto traduzido cabendo na caixa.
const plano = planCoverComposition(ir);
assert.equal(plano.ok, true);
assert.equal(plano.ops[0].type, 'preserve-art');
assert.ok(plano.ops.some(o => o.type === 'clean-region' &&
  o.blockId === 'cover-block-001'));
const desenho = plano.ops.find(o => o.type === 'draw-text' &&
  o.blockId === 'cover-block-001');
assert.equal(desenho.text, 'Shonen Semanal');
assert.ok(desenho.fontSize >= 8 && desenho.fontSize <= 150);
const apertada = capaBoa();
apertada.blocks[1].w = 60; apertada.blocks[1].h = 20;
apertada.blocks[1].translation = 'Uma chamada editorial muito longa demais';
assert.equal(planCoverComposition(apertada).ok, false,
  'texto que não cabe não sai cortado em silêncio');

// G2: página é unidade verificável; página ruim nomeia e barra.
const paginaBoa = { page: 2, width: 595, height: 842,
  originalWidth: 595, originalHeight: 842,
  boxes: [{ id: 'b1', x: 50, y: 50, w: 240, h: 300, text: 'Texto.' }],
  artRects: [{ x: 320, y: 50, w: 220, h: 200 }], unicodeOk: true };
assert.equal(validateInteriorPages([paginaBoa]).ok, true);
const ruim = validateInteriorPages([paginaBoa,
  { ...paginaBoa, page: 3, width: 400,
    boxes: [{ id: 'b2', x: 300, y: 50, w: 240, h: 300,
      text: 'Vaza', overflow: true }] }]);
assert.equal(ruim.ok, false);
assert.deepEqual(ruim.badPages, [3]);
assert.match(ruim.pages[1].errors.join(' '), /dimensão|overflow|arte/);
assert.equal(validateInteriorPages([]).ok, false,
  'sem páginas medidas não é miolo provado');

// G3: manifesto separa código de prova. Sem evidência visual/
// outsider, nada vira PROVADO e editorialReady é falso.
const semProva = buildEditorialManifest({
  cover: { ir, visualChecked: false, inPdf: false },
  interior: { pages: [paginaBoa], visualChecked: false },
  pdf: { bytes: 12345, pages: 3, reopenedPages: 3, ready: true },
  outsider: { approved: false },
});
assert.equal(semProva.stages.G1.codeOk, true);
assert.equal(semProva.stages.G1.status, 'NAO_PROVADO');
assert.equal(semProva.stages.G2.status, 'NAO_PROVADO');
assert.equal(semProva.stages.G3.status, 'NAO_PROVADO');
assert.equal(semProva.editorialReady, false);

// Prova é registro nomeado amarrado ao fingerprint (Qwen F6):
// booleano nu não compra PROVADO.
const registro = { por: 'pessoa de fora', quando: '2026-12-17',
  fingerprint: '12345:aaaa' };
const comProva = buildEditorialManifest({
  cover: { ir, visualChecked: registro, inPdf: registro },
  interior: { pages: [paginaBoa], visualChecked: registro },
  pdf: { bytes: 12345, pages: 3, reopenedPages: 3, ready: true,
    fingerprint: '12345:aaaa' },
  outsider: { approved: registro },
});
assert.equal(comProva.stages.G1.status, 'PROVADO');
assert.equal(comProva.stages.G2.status, 'PROVADO');
assert.equal(comProva.stages.G3.status, 'PROVADO');
assert.equal(comProva.editorialReady, true);

// PDF divergente ou gate não pronto derruba G3 mesmo com outsider.
const pdfRuim = buildEditorialManifest({
  cover: { ir, visualChecked: registro, inPdf: registro },
  interior: { pages: [paginaBoa], visualChecked: registro },
  pdf: { bytes: 12345, pages: 3, reopenedPages: 2, ready: false,
    fingerprint: '12345:aaaa' },
  outsider: { approved: registro },
});
assert.equal(pdfRuim.editorialReady, false);
assert.match(pdfRuim.stages.G3.reasons.join(' '), /páginas|gate/);

// Adaptador do projeto real: sem capa IR, G1 nomeia a falta e não
// inventa prova; manifesto nunca declara pronto editorial sozinho.
const doProjeto = editorialManifestFromProject({
  parts: [{ source: 'Hello', translation: 'Olá' }],
  pdfReal: { complete: true, reopened: true, reopenedPages: 1,
    physicalPages: 1, bytes: 999 },
  preflight: { ok: true }, layoutReport: [],
}, { pdfReady: true });
assert.equal(doProjeto.stages.G1.status, 'NAO_PROVADO');
assert.match(doProjeto.stages.G1.reasons.join(' '), /CoverEditorialIR/);
assert.equal(doProjeto.editorialReady, false);

// Fiação no caminho real: exportBookFormats grava o manifesto no
// projeto e makeBook o entrega; SW e LibreJS registram o módulo.
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /editorialManifestFromProject/);
assert.match(api, /project\.editorialManifest/);
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /'editorial-g123'/);
const licencas = readFileSync(
  new URL('../licencas-js.html', import.meta.url), 'utf8');
assert.match(licencas, /editorial-g123\.js/);

console.log('editorial-g123-capa-miolo-manifesto-362: ok');
