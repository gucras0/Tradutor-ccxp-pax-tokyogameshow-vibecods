// Campo ZIP49 (livro com foto, v1.1.319): PDF voltou com foto e
// faixa, mas (1) título virou remendo branco com letra preta miúda
// dentro da faixa azul e (2) legenda + duas colunas fundiram num
// bloco largo sob a foto, frases intercaladas ("Maria abriu a porta
// O vilarejo dormia azul e viu..."). Causas lidas no código:
// - Tesseract devolve a fileira das duas colunas como UMA linha
//   (preserve_interword_spaces: espaços grandes no texto); o teste
//   do ZIP46 assumia linha por coluna e não pegava a fusão.
// - bgColor/color da linha OCR nunca eram amostrados (só o
//   consumidor existia): cobertura caía no branco padrão.
// - fonte da caixa reconstruída tinha teto de corpo (10.5), então
//   título de faixa saía miúdo mesmo com box.fontSize maior.
// - cache/guardado com linhas fundidas seguia envenenando a
//   retomada sem re-OCR.
import assert from 'node:assert/strict';
import { layoutBookPage, reconstructBoxes, ocrCoverRects }
  from '../assets/layout.js';
import * as manga from '../assets/manga.js';
import * as rota from '../assets/ocr-rota.js';

const measure = (t, s) => String(t).length * s * 0.5;
const W = 1240, H = 1754;
const word = (text, x, y, w) => ({ text, confidence: 90,
  bbox: { x0: x * W, y0: y * H, x1: (x + w) * W, y1: (y + 0.02) * H } });
const line = (words, y) => ({ text: words.map(w => w.text).join('     '),
  confidence: 90, words,
  bbox: { x0: Math.min(...words.map(w => w.bbox.x0)), y0: y * H,
    x1: Math.max(...words.map(w => w.bbox.x1)), y1: (y + 0.02) * H } });
// Fileiras fundidas como no campo: esquerda e direita na mesma linha.
const maria = [['Maria', 'opened', 'the', 'blue'],
  ['door', 'and', 'saw', 'the'], ['green', 'field', 'beyond'],
  ['the', 'old', 'stone', 'wall.']];
const vila = [['The', 'village', 'slept'],
  ['under', 'a', 'quiet', 'sky'], ['while', 'the', 'river'],
  ['sang', 'below.']];
const colWords = (rows, x) => rows.map((r, i) => {
  let cx = x;
  return r.map(t => { const w = word(t, cx, 0.52 + i * 0.035, 0.055);
    cx += 0.07; return w; });
});
const mariaW = colWords(maria, 0.08), vilaW = colWords(vila, 0.54);
const fused = mariaW.map((ws, i) =>
  line([...ws, ...vilaW[i]], 0.52 + i * 0.035));
const caption = line([word('Figure', 0.08, 0.42, 0.06),
  word('1.', 0.15, 0.42, 0.03), word('The', 0.19, 0.42, 0.04),
  word('blue', 0.24, 0.42, 0.05), word('door', 0.30, 0.42, 0.05)],
  0.42);
const title = line([word('CHAPTER', 0.08, 0.04, 0.12),
  word('ONE', 0.21, 0.04, 0.06)], 0.04);
const data = { text: 'cru', confidence: 90,
  lines: [title, caption, ...fused] };

// 1. Linha fundida separa pelas palavras no vão da calha.
{
  const lines = manga.ocrLineBoxes(data, W, H);
  const texts = lines.map(l => l.text);
  assert.ok(texts.includes('Maria opened the blue'),
    `coluna esquerda separada: ${JSON.stringify(texts)}`);
  assert.ok(texts.includes('The village slept'),
    `coluna direita separada: ${JSON.stringify(texts)}`);
  assert.ok(!texts.some(t => /\s{3,}/.test(t)),
    'nenhuma linha fundida com espaços de calha');
  const text = manga.ocrTextFromLines(lines, '');
  assert.ok(text.indexOf('stone wall.') < text.indexOf('The village'),
    `coluna inteira antes da vizinha:\n${text}`);
  assert.ok(text.indexOf('Figure 1.') < text.indexOf('Maria opened'),
    'legenda antes das colunas');
}

// 2. Cache v2 (linhas fundidas, sem cor) não serve como geometria:
//    texto legível, ocrLines vazio p/ requireOcrLines reler uma vez.
//    Cache novo grava e devolve linhas com cor.
{
  const old = '\u0000ocr-com-linhas:v2:' + JSON.stringify({
    text: 'Maria opened the blue     The village slept',
    ocrLines: [{ text: 'Maria opened the blue     The village slept',
      x: 0.08, y: 0.52, width: 0.7, height: 0.02 }] });
  const parsedOld = manga.parseOcrCacheValue(old);
  assert.ok(parsedOld.text.includes('Maria'), 'texto v2 segue legível');
  assert.deepEqual(parsedOld.ocrLines, [],
    'geometria v2 fundida não é reaproveitada');
  const lines = [{ text: 'CHAPTER ONE', x: 0.08, y: 0.04, width: 0.2,
    height: 0.02, bgColor: '#24466e', color: '#ffffff' }];
  const round = manga.parseOcrCacheValue(
    manga.encodeOcrCacheValue('CHAPTER ONE', lines));
  assert.equal(round.ocrLines[0].bgColor, '#24466e');
  assert.equal(round.ocrLines[0].color, '#ffffff');
}

// 3. Guardado com linha fundida volta p/ OCR de geometria mesmo com
//    parte pronta (onlyRepair), sem regastar tradução pronta.
{
  const parts = [{ start: 1, end: 1, translation: 'pronta' }];
  const poisoned = [{ width: 595.2, height: 841.92, images: [],
    artDeferred: true,
    ocrLines: [{ text: 'Maria opened the blue     The village slept',
      x: 0.08, y: 0.52, width: 0.7, height: 0.02 }] }];
  assert.deepEqual(
    rota.ocrCandidatesForResume([1], parts, poisoned, true), [1],
    'linha fundida no guardado = geometria a reler');
}

// 4. Cor amostrada da página: faixa azul vira bgColor azul e texto
//    branco; corpo branco vira bgColor claro e texto escuro.
{
  assert.equal(typeof manga.downsampleColorSample, 'function');
  assert.equal(typeof manga.sampleOcrLineColors, 'function');
  const w = 200, h = 280, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const band = y < 28;
    const glyph = band && x > 16 && x < 60 && y > 8 && y < 20
      && x % 6 < 3;
    const bodyGlyph = !band && x > 16 && x < 80 && y > 140 && y < 150
      && x % 6 < 3;
    const [r, g, b] = glyph ? [255, 255, 255]
      : band ? [36, 70, 110] : bodyGlyph ? [10, 10, 10]
      : [255, 255, 255];
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
  }
  const sample = manga.downsampleColorSample(px, w, h);
  const lines = manga.sampleOcrLineColors(sample, [
    { text: 'CHAPTER ONE', x: 0.08, y: 0.035, width: 0.22, height: 0.045 },
    { text: 'Maria opened', x: 0.08, y: 0.5, width: 0.32, height: 0.04 },
  ]);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [tr, tg, tb] = rgb(lines[0].bgColor);
  assert.ok(tb > tr + 30 && tb > tg + 15,
    `fundo do título azul amostrado: ${lines[0].bgColor}`);
  assert.ok(rgb(lines[0].color).every(v => v > 200),
    `texto do título claro: ${lines[0].color}`);
  assert.ok(rgb(lines[1].bgColor).every(v => v > 230),
    `fundo do corpo claro: ${lines[1].bgColor}`);
  assert.ok(rgb(lines[1].color).every(v => v < 90),
    `texto do corpo escuro: ${lines[1].color}`);
}

// 5. Caixa do título carrega cor/fundo e a fonte não tem teto de
//    corpo: título sai grande e claro sobre a faixa, não remendo.
{
  const ocrLines = [
    { text: 'CHAPTER ONE', x: 0.08, y: 0.04, width: 0.2, height: 0.028,
      bgColor: '#24466e', color: '#ffffff' },
    { text: 'Maria opened the blue', x: 0.08, y: 0.52, width: 0.3,
      height: 0.02, bgColor: '#ffffff', color: '#111111' },
  ];
  const covers = ocrCoverRects(ocrLines, 595.2, 841.92);
  assert.equal(covers[0].color, '#24466e', 'cobertura na cor da faixa');
  const boxes = reconstructBoxes(ocrLines, 595.2, 841.92, 2);
  const page = { width: 595.2, height: 841.92, columns: 2, blocks: [
    { type: 'heading', text: 'CAPÍTULO UM', box: boxes[0] },
    { type: 'paragraph', text: 'Maria abriu a porta azul.',
      box: boxes[1] },
  ], images: [], covers, background: { bytes: new Uint8Array([1]) } };
  const layout = layoutBookPage(page, measure, {});
  const placedTitle = layout.placed.find(l => /CAPÍTULO/.test(l.text));
  assert.ok(placedTitle, 'título colocado');
  assert.ok(placedTitle.size > 13,
    `fonte do título sem teto de corpo: ${placedTitle.size}`);
  assert.equal(placedTitle.color, '#ffffff', 'título claro na faixa');
}
console.log('campo-zip49-foto-322 ok');
