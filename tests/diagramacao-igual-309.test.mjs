// LIC-284 ZIP45 v1.1.308: corpo no lugar, mas título G0 NOVO
// pequeno na faixa e caixas da direita estreitas (frase quebra em
// duas linhas onde o original tinha uma). Igual, igual, igual.
import assert from 'node:assert/strict';
import { layoutBookPage, reconstructBoxes } from '../assets/layout.js';
import { buildBookDocument } from '../assets/api.js';

const measure = (t, s) => String(t).length * s * 0.5;
const ocrLines = [
  { text: 'G0 NOVO', x: 0.11, y: 0.09, width: 0.12, height: 0.018, bgColor: '#1e5aa0', color: '#ffffff' },
  { text: 'Hello world.', x: 0.50, y: 0.24, width: 0.14, height: 0.016 },
  { text: 'The blue door isopen.', x: 0.50, y: 0.285, width: 0.20, height: 0.016 },
  { text: 'The green door isclosad.', x: 0.50, y: 0.33, width: 0.22, height: 0.016 },
  { text: 'Translate this page. Keepthe image,', x: 0.11, y: 0.57, width: 0.34, height: 0.016 },
  { text: 'the twocolumnsand the page size.', x: 0.11, y: 0.615, width: 0.32, height: 0.016 },
];
const boxes = reconstructBoxes(ocrLines, 595.2, 841.92, 5);
assert.equal(boxes[0].title, true, 'título marcado');
assert.equal(boxes[0].color, '#1e5aa0', 'cobertura do título na cor da faixa');
assert.equal(boxes[0].textColor, '#ffffff', 'título redesenhado branco');
const right = boxes.slice(1, 4);
for (const b of right)
  assert.ok(b.width >= 200, `caixa direita larga até a margem: ${b.width}`);
const foot = boxes.slice(4);
for (const b of foot)
  assert.ok(b.width >= 200 && b.x + b.width <= 595.2 * 0.52,
    `pé esquerdo na coluna dele: x=${b.x} w=${b.width}`);

const translation = ['Olá, mundo.', 'A porta azul está aberta.',
  'A porta verde está fechada.', 'Traduza esta página. Mantenha a imagem,',
  'as duas colunas e o tamanho da página.'].join('\n');
const project = {
  pdfName: 'G0 novo com imagem.pdf', targetLanguage: 'português brasileiro',
  pages: [ocrLines.map(l => l.text).join('\n')],
  parts: [{ start: 1, end: 1, translation }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [{ x: 0, y: 0, width: 595.2, height: 841.92,
      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), format: 'jpg' }],
    boxes: [], ocrLines }],
  scannedPages: [1],
};
const doc = buildBookDocument(project);
const lay = layoutBookPage(doc.pages[0], measure, {});
const placed = lay.placed.filter(l => l.text);
assert.ok(placed.some(l => l.text === 'A porta azul está aberta.'),
  `frase azul numa linha só: ${JSON.stringify(placed.map(l => l.text))}`);
assert.ok(placed.some(l => l.text === 'A porta verde está fechada.'),
  'frase verde numa linha só');
assert.ok(placed.some(l => l.type === 'heading' && l.color === '#ffffff'),
  'título redesenhado branco na faixa');
console.log('diagramacao-igual-309 ok');
