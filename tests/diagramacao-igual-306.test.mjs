// LIC-281 campo print v1.1.305 pt: falta coisa ali.
// Título na faixa azul sem cobrir/traduzir, rodapé inventado,
// fonte maior que o retângulo original.
import assert from 'node:assert/strict';
import { layoutBookPage, reconstructBoxes, ocrCoverRects, folioForPage } from '../assets/layout.js';
import { buildBookDocument } from '../assets/api.js';

const measure = (t, s) => String(t).length * s * 0.5;
const ocrLines = [
  { text: 'G0 NOVO', x: 0.11, y: 0.09, width: 0.30, height: 0.018, bgColor: '#1e5aa0', color: '#ffffff' },
  { text: 'Hello world.', x: 0.50, y: 0.24, width: 0.28, height: 0.016 },
  { text: 'The blue door isopen.', x: 0.50, y: 0.285, width: 0.34, height: 0.016 },
  { text: 'The green door isclosad.', x: 0.50, y: 0.33, width: 0.36, height: 0.016 },
  { text: 'Translate this page. Keepthe image,', x: 0.11, y: 0.57, width: 0.42, height: 0.016 },
  { text: 'the twocolumnsand the page size.', x: 0.11, y: 0.615, width: 0.40, height: 0.016 },
];
const translated = ['Olá mundo.', 'A porta azul está aberta.',
  'A porta verde está fechada.', 'Traduza esta página. Mantenha a imagem,',
  'as duas colunas e o tamanho da página.'];

// Título não é descartado: caixa própria marcada, na posição,
// com cor de fundo da faixa p/ cobertura não virar remendo branco.
const boxes = reconstructBoxes(ocrLines, 595.2, 841.92, translated.length);
assert.equal(boxes[0].title, true, 'primeira caixa é o título da arte');
assert.equal(boxes[0].originalText, 'G0 NOVO');
assert.ok(boxes[0].y < 100 && boxes[0].x < 120, 'título na posição original');
assert.equal(boxes.length, translated.length + 1);
const covers = ocrCoverRects(ocrLines, 595.2, 841.92);
assert.equal(covers[0].color, '#1e5aa0', 'cobertura do título na cor da faixa, não branco');

// Fonte ajustada ao retângulo original: caixa não infla p/ 120x30
// e o tamanho da fonte nasce da altura da linha OCR.
for (const b of boxes.slice(1)) {
  // LIC-283: cresce só no espaço livre abaixo; LIC-298 fonte
  // maior (banda real) cresce proporcional (linha + ~3 de respiro).
  assert.ok(b.height <= 60, `caixa inflada height=${b.height}`);
  // LIC-298 (ZIP53): fonte = banda de glifo da linha (0,016x842
  // = 13,5pt), não banda x 0,78 — o fator velho encolhia o corpo
  // p/ 9,1pt contra ~14pt do original no render de campo.
  assert.ok(b.fontSize > 0 && b.fontSize <= 14, `fontSize=${b.fontSize}`);
}

// Rodapé: sem fólio no original e sem juramentada, nenhum número
// inventado. Com fólio original ou juramentada, numera.
assert.equal(folioForPage({ originalItems: [], background: { bytes: new Uint8Array([1]) } }, {}, 0, 1), '');
assert.equal(folioForPage({ originalItems: [], background: { bytes: new Uint8Array([1]) } }, { swornPageNumbers: true }, 0, 1), 'Página 1 de 1');
assert.equal(folioForPage({ originalItems: [] }, {}, 0, 1), 'Página 1 de 1', 'livro em fluxo mantém fólio');
assert.equal(folioForPage({ originalItems: [{ text: '7', x: 290, y: 800, width: 10, height: 9 }] }, {}, 6, 10), 'Página 7 de 10');

// buildBookDocument: título vira bloco heading na caixa dele,
// corpo nos retângulos antigos, fonte do corpo <= original.
const scanBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const project = {
  pdfName: 'G0 novo com imagem.pdf', targetLanguage: 'português brasileiro',
  pages: [ocrLines.map(l => l.text).join('\n')],
  parts: [{ start: 1, end: 1, translation: translated.join('\n\n') }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [{ x: 0, y: 0, width: 595.2, height: 841.92, bytes: scanBytes, format: 'jpg' }],
    boxes: [], ocrLines }],
};
const doc = buildBookDocument(project);
const page = doc.pages[0];
assert.equal(page.blocks[0].type, 'heading', 'título da arte vira heading');
assert.ok(page.blocks[0].box?.title, 'heading na caixa do título');
assert.equal(page.covers[0].color, '#1e5aa0');
const lay = layoutBookPage(page, measure, {});
const titleLine = lay.placed.find(l => /G0 NOVO/.test(l.text));
assert.ok(titleLine, 'título redesenhado na posição');
assert.ok(titleLine.y < 100, `título y=${titleLine.y}`);
const bodySizes = lay.placed.filter(l => l.text && !/G0 NOVO/.test(l.text)).map(l => l.size);
// LIC-298: corpo na banda real da linha (13,5pt), não encolhido.
assert.ok(Math.max(...bodySizes) <= 14, `fonte corpo ${bodySizes} maior que original`);
console.log('diagramacao-igual-306 ok');

// Print: 'fec-hada' e 'ta-manho' — caixa reconstruída não
// hifeniza palavra comum; quebra na palavra ou encolhe a fonte.
const narrow = layoutBookPage({ width: 595.2, height: 841.92, columns: 2,
  language: 'português brasileiro', blocks: [
    { type: 'paragraph', text: 'A porta verde está fechada.',
      box: { x: 300, y: 240, width: 72, height: 80, fontSize: 10.5 } },
    { type: 'paragraph', text: 'as duas colunas e o tamanho da página.',
      box: { x: 65, y: 500, width: 82, height: 80, fontSize: 10.5 } },
  ] }, measure, {});
const narrowText = narrow.placed.map(l => l.text).join(' ');
assert.ok(!/fec-|ta-/.test(narrowText), `hifenizou palavra comum: ${narrowText}`);
assert.ok(/fechada/.test(narrowText) && /tamanho/.test(narrowText), narrowText);
console.log('sem hifenizar palavra comum ok');
