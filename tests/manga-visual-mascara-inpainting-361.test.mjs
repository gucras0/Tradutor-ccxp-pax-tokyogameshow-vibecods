// Mangá visual (17/12): página como imagem composta por regiões.
// Máscara exata da tinta + inpainting local por difusão: fora da
// máscara, 100% do pixel original permanece; dentro, o fundo
// (inclusive screentone) é reconstruído dos vizinhos, sem retângulo
// branco e sem IA redesenhando a página. Lettering ciente da forma
// oval do balão e contexto da obra no prompt de tradução.
import assert from 'node:assert/strict';
import {
  buildMangaLetteringMask, inpaintMangaMask, cleanMangaLetteringRegion,
  mangaOvalLineWidths, bubbleTranslationPrompt,
} from '../assets/manga.js';

const W = 400, H = 300;
function makePage() {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    // Screentone: xadrez fino cinza — retângulo branco destruiria.
    const v = ((x >> 2) + (y >> 2)) % 2 ? 205 : 235;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  // Letreiro: traços pretos dentro da caixa.
  for (let y = 110; y < 190; y += 16)
    for (let x = 150; x < 250; x += 14)
      for (let dy = 0; dy < 9; dy++) for (let dx = 0; dx < 7; dx++) {
        const i = ((y + dy) * W + x + dx) * 4;
        d[i] = d[i + 1] = d[i + 2] = 15;
      }
  return d;
}
const rect = { x: 140, y: 100, width: 130, height: 110 };
const data = makePage();
const mask = buildMangaLetteringMask(data, W, H, rect);
assert.ok(mask && mask.count > 500, 'máscara acha a tinta');
assert.ok(mask.ratio < 0.45, 'máscara é tinta, não a caixa inteira');

const cleaned = cleanMangaLetteringRegion(data, W, H, rect);
assert.ok(cleaned, 'limpeza produz região');
let outsideChanged = 0, inkLeft = 0, toneKept = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4;
  const inRect = x >= cleaned.x && x < cleaned.x + cleaned.width &&
    y >= cleaned.y && y < cleaned.y + cleaned.height;
  const out = inRect
    ? cleaned.data[((y - cleaned.y) * cleaned.width + (x - cleaned.x)) * 4]
    : data[i];
  if (!mask.mask[y * W + x] && out !== data[i]) outsideChanged++;
  if (mask.mask[y * W + x] && out < 90) inkLeft++;
  if (mask.mask[y * W + x] && out >= 180 && out <= 250) toneKept++;
}
assert.equal(outsideChanged, 0, 'fora da máscara: pixel original intacto');
assert.equal(inkLeft, 0, 'tinta do letreiro removida');
assert.ok(toneKept > mask.count * 0.9, 'fundo reconstruído perto do tom');

// Inpainting direto também respeita a máscara.
const copy = new Uint8ClampedArray(data);
const filled = inpaintMangaMask(copy, W, H, mask.mask);
assert.ok(filled > 500);
for (let p = 0; p < W * H; p++)
  if (!mask.mask[p]) assert.equal(copy[p * 4], data[p * 4]);

// Caixa sem fundo dominante (arte variada): não limpa, devolve null.
const art = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) {
  art[p * 4] = (p * 37) % 256; art[p * 4 + 1] = (p * 91) % 256;
  art[p * 4 + 2] = (p * 53) % 256; art[p * 4 + 3] = 255;
}
assert.equal(cleanMangaLetteringRegion(art, W, H, rect), null);

// Lettering oval: linha do meio mais larga que as das pontas.
const widths = mangaOvalLineWidths(300, 200, 5);
assert.equal(widths.length, 5);
assert.ok(widths[2] > widths[0] && widths[2] > widths[4],
  'forma oval: centro largo, pontas estreitas');
assert.ok(widths.every(w => w > 40 && w <= 300));

// Contexto da obra: prompt carrega vizinhas e memória, sem inventar
// quem fala.
const prompt = bubbleTranslationPrompt(
  [{ page: 3, order: 2, text: '行こう', type: 'fala' }],
  { sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
    glossaryText: '田中 = Tanaka',
    contextText: 'página 3, ordem 1: 待って (Espera!)' });
assert.match(prompt, /contexto da obra/i);
assert.match(prompt, /待って/);
assert.match(prompt, /Tanaka/);
assert.match(prompt, /não invente quem fala/i);

console.log('manga-visual-mascara-inpainting-361 ok');
