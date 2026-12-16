// LIC-283 campo ZIP43 v1.1.308 pt: texto certo, mas só 4 arquivos,
// nenhum PDF; relatorio: exportação barrada pelo gate preflight
// diagramacao-original. Causa: a última frase traduzida é mais
// longa que a linha OCR dela e a caixa de uma linha estourava na
// fonte mínima, mesmo com a página vazia embaixo.
import assert from 'node:assert/strict';
import { layoutBookPage, preflightDocument } from '../assets/layout.js';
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
assert.equal(lay.boxStats.overflowed, 0,
  `caixa estourada: ${JSON.stringify(lay.boxStats)}`);
assert.equal(lay.overflowLines, 0, 'sem linha excedente');
const pf = preflightDocument(doc, {});
assert.equal(pf.checks.filter(c => c.id === 'diagramacao-original'
  && c.level === 'erro').length, 0,
  `preflight diagramacao: ${JSON.stringify(pf.checks)}`);
const placed = lay.placed.filter(l => l.text);
assert.ok(placed.some(l => /tamanho da página/.test(l.text)),
  `última frase colocada: ${JSON.stringify(placed)}`);
console.log('campo-zip43-308 ok');
