// 1.1.174 (campo Sala labs86): preprocesso OCR mais rápido com
// resultado idêntico — Float32Array no lugar de array JS ordenado com
// comparador, e sharpen de 1 canal quando a imagem já é cinza.
// Também: preprocessoMs separado de renderMs no log.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enhancePixels, sharpenPixels, ocrPagesWith } from '../assets/manga.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';

// Implementação antiga (referência) — a nova tem que dar o mesmo pixel.
function enhanceOld(data) {
  const gray = [];
  for (let i = 0; i < data.length; i += 4) gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  const sorted = [...gray].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.02)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.98)] ?? 255;
  const range = Math.max(1, hi - lo);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    let v = Math.max(0, Math.min(255, ((gray[j] - lo) / range) * 255));
    v = v < 140 ? v * 0.55 : 140 + (v - 140) * 1.35;
    v = Math.max(0, Math.min(255, v));
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return data;
}
function sharpenOld(data, width, height) {
  const src = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) {
      const v = src[i + c] * 1.6 - (src[i - 4 + c] + src[i + 4 + c] + src[i - width * 4 + c] + src[i + width * 4 + c]) * 0.15;
      data[i + c] = Math.max(0, Math.min(255, v));
    }
  }
  return data;
}
const W = 320, H = 414;
const makeColor = () => {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = (i * 2654435761 >>> 8) % 256;
    d[i * 4] = v; d[i * 4 + 1] = (v * 7) % 256; d[i * 4 + 2] = (v * 13) % 256; d[i * 4 + 3] = 255;
  }
  return d;
};
// enhance idêntico
assert.deepEqual(enhancePixels(makeColor()), enhanceOld(makeColor()));
// sharpen idêntico em imagem cinza (caminho rápido) e colorida (3 canais)
const grayImg = enhanceOld(makeColor());
assert.deepEqual(sharpenPixels(new Uint8ClampedArray(grayImg), W, H),
  sharpenOld(new Uint8ClampedArray(grayImg), W, H));
assert.deepEqual(sharpenPixels(makeColor(), W, H), sharpenOld(makeColor(), W, H));
// pipeline inteiro idêntico
const pipeNew = sharpenPixels(enhancePixels(makeColor()), W, H);
const pipeOld = sharpenOld(enhanceOld(makeColor()), W, H);
assert.deepEqual(pipeNew, pipeOld);

// preprocessoMs propaga renderPage -> resultado -> evento pronta -> log
const events = [];
const [r] = await ocrPagesWith([3], {
  width: 1600,
  renderPage: async () => ({ width: 10, height: 10, ocrPreprocessMs: 123 }),
  recognize: async () => ({ text: 'pagina de teste' }),
  onProgress: p => events.push(p) });
assert.equal(r.preprocessMs, 123);
assert.equal(events.at(-1).preprocessMs, 123);
const entry = sanitizeLogEntry('ocr-page',
  { what: 'local', page: 3, ms: 900, renderMs: 300, preprocessMs: 123, recognizeMs: 600, chars: 15, cached: 0 });
assert.match(logEvent('pt', 'ocr-page', entry.data),
  /renderMs=300 preprocessoMs=123 reconhecerMs=600/);

// código: relógio do preprocesso existe no caminho do scan
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /ocrPreprocessMs = performance\.now\(\) - preT0/);
assert.match(manga, /grayPercentiles/, '1.1.204: percentis por histograma, sem sort de pixels');
assert.ok(!/Float32Array\.from\(gray\)\.sort\(\)/.test(manga));
console.log('preprocesso-rapido-11165 ok');
