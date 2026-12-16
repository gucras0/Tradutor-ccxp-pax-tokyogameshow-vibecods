// Campo ZIP54 (livro com foto, v1.1.325): título grande branco na
// faixa, foto e aldeia na posição — mas legenda+Maria saíram num
// bloco largo sob a foto (3 linhas largas) em vez de legenda de uma
// linha + coluna esquerda estreita de 4 linhas, e o texto ao lado
// da foto saiu cinza (mediana 86) contra preto do original (10).
// Causas lidas no código:
// - Retomada fetches=0: a parte guardada traz legenda+Maria num
//   segmento só (Pedra Roseta mostra a fusão). São 4 segmentos p/
//   5 blocos OCR; a partição por frases só entrava se batesse com
//   o número de LINHAS OCR (13), nunca bate, e reconstructBoxes
//   fundia legenda+coluna p/ caber em 4 caixas.
// - sampleOcrLineColors usa mediana dos pixels longe do fundo:
//   grade esparsa acerta borda anti-aliased e a cor sai cinza
//   lavado, não o núcleo da tinta.
import assert from 'node:assert/strict';
import { buildBookDocument } from '../assets/api.js';
import * as manga from '../assets/manga.js';

const L = (text, x, y, width, height = 0.014) =>
  ({ text, x, y, width, height, bgColor: '#ffffff', color: '#111111' });
const title = { ...L('CHAPTER ONE', 0.08, 0.065, 0.20, 0.0175),
  bgColor: '#24466e', color: '#ffffff' };
const river = [0.155, 0.176, 0.197].map((y, i) =>
  L(['The river was open', 'and the road was', 'closed by the rain.'][i],
    0.645, y, 0.25));
const caption = L('Figure 1. The blue door by the river at dawn.',
  0.08, 0.45, 0.45);
const maria = [0.515, 0.536, 0.557, 0.578].map((y, i) =>
  L(['Maria opened the blue', 'door and saw the',
    'green field beyond', 'the old stone wall.'][i], 0.08, y, 0.30));
const vila = [0.515, 0.536, 0.557, 0.578].map((y, i) =>
  L(['The village slept', 'under a quiet sky',
    'while the river', 'sang below.'][i], 0.52, y, 0.24));
const ocrLines = [title, ...river, caption, ...maria, ...vila];

// Parte guardada como no campo: legenda+Maria num segmento só.
const translation = [
  'CAPÍTULO UM',
  'O rio estava aberto e a estrada estava fechada pela chuva.',
  'Figura 1. A porta azul junto ao rio ao amanhecer. ' +
    'Maria abriu a porta azul e viu o campo verde além do velho muro de pedra.',
  'A aldeia dormia sob um céu tranquilo enquanto o rio cantava abaixo.',
].join('\n\n');
const project = {
  pdfName: 'fixture-livro-com-foto.pdf',
  pages: ['original'],
  parts: [{ start: 1, end: 1, translation }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, ocrLines,
    images: [{ x: 0, y: 0, width: 595.2, height: 841.92,
      bytes: new Uint8Array([1, 2, 3]) }] }],
  targetLanguage: 'português brasileiro',
};
const doc = buildBookDocument(project);
const blocks = doc.pages[0].blocks.filter(b => String(b.text || '').trim());
const texts = blocks.map(b => b.text);
assert.equal(blocks.length, 5,
  `segmento fundido parte p/ 5 blocos: ${JSON.stringify(texts)}`);
assert.ok(texts[2].startsWith('Figura 1.') && !/Maria/.test(texts[2]),
  `legenda sozinha na caixa dela: ${texts[2]}`);
assert.ok(texts[3].startsWith('Maria abriu'),
  `Maria na coluna esquerda: ${texts[3]}`);
assert.ok(blocks[3].box.x < 0.2 * 595.2
  && blocks[3].box.width <= 0.36 * 595.2,
  `coluna esquerda estreita: x=${blocks[3].box.x} w=${blocks[3].box.width}`);
assert.ok(blocks[3].box.y > blocks[2].box.y + blocks[2].box.height,
  'Maria abaixo da legenda, sem fundir');
assert.ok(Math.abs(blocks[4].box.y - blocks[3].box.y) < 6,
  'aldeia alinhada com Maria como no original');

// Cor do texto = núcleo da tinta, não mediana da borda lavada:
// glifo preto com borda cinza larga tem que amostrar escuro.
{
  const w = 200, h = 280, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    let v = 255;
    if (y > 140 && y < 152 && x > 16 && x < 110) {
      const phase = x % 9;
      v = phase < 2 ? 10 : phase < 6 ? 120 : 255;
    }
    px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255;
  }
  const sample = manga.downsampleColorSample(px, w, h);
  const lines = manga.sampleOcrLineColors(sample, [
    { text: 'The river was open', x: 0.08, y: 0.5, width: 0.47, height: 0.043 },
  ]);
  const rgb = [1, 3, 5].map(i => parseInt(lines[0].color.slice(i, i + 2), 16));
  assert.ok(rgb.every(v => v < 60),
    `cor do núcleo da tinta, não cinza lavado: ${lines[0].color}`);
}
console.log('campo-zip54-foto-327 ok');
