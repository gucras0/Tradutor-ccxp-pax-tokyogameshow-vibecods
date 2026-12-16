// LIC-282 campo ZIP41 v1.1.306 pt: texto certo, sem hifenizar e
// sem rodapé, mas TODAS as linhas dentro da faixa azul do título,
// título G0 NOVO pequeno sobrando, direita e pé vazios.
// Causa: no campo a tradução volta num bloco só (linhas separadas
// por \n simples, sem linha em branco); reconstructBoxes recebia
// blockCount=1 e fundia as 6 caixas OCR num retângulo só no topo.
import assert from 'node:assert/strict';
import { layoutBookPage } from '../assets/layout.js';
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
// Como volta do campo: um bloco só, \n simples entre as frases.
const translation = ['Olá, mundo.', 'A porta azul está aberta.',
  'A porta verde está fechada.', 'Traduza esta página. Mantenha a imagem,',
  'as duas colunas e o tamanho da página.'].join('\n');
const scanBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const project = {
  pdfName: 'G0 novo com imagem.pdf', targetLanguage: 'português brasileiro',
  pages: [ocrLines.map(l => l.text).join('\n')],
  parts: [{ start: 1, end: 1, translation }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [{ x: 0, y: 0, width: 595.2, height: 841.92, bytes: scanBytes, format: 'jpg' }],
    boxes: [], ocrLines }],
};
const page = buildBookDocument(project).pages[0];
const lay = layoutBookPage(page, measure, {});
const placed = lay.placed.filter(l => l.text);
const title = placed.filter(l => /G0 NOVO/.test(l.text));
assert.equal(title.length, 1, `título uma vez só: ${JSON.stringify(placed)}`);
assert.ok(title[0].y < 110, `título na faixa y=${title[0].y}`);
const body = placed.filter(l => !/G0 NOVO/.test(l.text));
assert.ok(body.length >= 5, `corpo colocado: ${JSON.stringify(body)}`);
// Nenhuma linha do corpo dentro da faixa azul (y<170 no original).
for (const l of body)
  assert.ok(l.y > 170, `linha do corpo na faixa do título: "${l.text}" y=${l.y}`);
// Direita: as três primeiras frases à direita da porta (x>280).
const right = body.filter(l => /Olá|azul|verde/.test(l.text));
assert.ok(right.length >= 3 && right.every(l => l.x > 280),
  `corpo à direita: ${JSON.stringify(right)}`);
// Pé esquerdo: últimas frases embaixo, à esquerda.
const foot = body.filter(l => /Traduza|colunas/.test(l.text));
assert.ok(foot.length >= 2 && foot.every(l => l.x < 200 && l.y > 430),
  `pé esquerdo: ${JSON.stringify(foot)}`);
assert.ok(!/fec-|ta-/.test(body.map(l => l.text).join(' ')), 'sem hifenizar');
console.log('diagramacao-zip41-307 ok');
