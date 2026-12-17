// ZIP77 (piloto p.35, gerado na v1.1.377): 7/7 traduzidos,
// 5 pintados/1 nota de placa/1 invariante, visão guardada
// 0 chamadas, auditoria incompleta honesta. Defeito visual:
// a fala inferior direita "Não é um rio..." pintou FORA do
// balão, sobre a arte do painel, e o balão ficou vazio.
// Candidata deslocada para fora não cruza borda longa (ZIP76
// não via) e vencia quando a caixa da visão vinha deslocada
// do letreiro. Correção: texto de fala/manuscrito precisa
// morar sobre o letreiro original (âncora = união das
// lineBoxes): pelo menos 30% do retângulo do texto sobre a
// âncora; sem candidata assim, nota nomeada, nunca arte.
import assert from 'node:assert/strict';
import {
  fitMangaPaintBox, mangaLayoutCrossesBorder,
  mangaTextRectCrossesBorder, refineMangaBubbleBox,
} from '../assets/manga.js';

const W = 959, H = 1400;
const data = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) {
  data[i * 4] = 252; data[i * 4 + 1] = 252; data[i * 4 + 2] = 250;
  data[i * 4 + 3] = 255;
}
const set = (x, y) => {
  const i = (y * W + x) * 4;
  data[i] = 15; data[i + 1] = 15; data[i + 2] = 15;
};
// Parede direita do balão inferior e topo do painel.
for (let y = 1105; y < 1310; y++) { set(388, y); set(389, y); }
for (let x = 90; x < 910; x++) set(x, 1105);

const lettering = [{ x0: 275, y0: 1125, x1: 360, y1: 1275 }];
const anchor = { x: 275, y: 1125, width: 85, height: 150 };
const measure = (text, size) => text.length * size * 0.52;
const textRectOk = (tr, layout) =>
  !mangaTextRectCrossesBorder(data, W, H, tr, lettering) &&
  !mangaLayoutCrossesBorder(data, W, H, layout, measure, lettering);
// Caixa da visão deslocada para a direita do letreiro (campo):
// sem a régua da âncora, a candidata vencedora mora na arte.
const shiftedBox = { x: 300, y: 1119, width: 240, height: 162 };
const translation = 'Não é um rio... Não é uma cachoeira...';
const placed = [{ x: 110, y: 1140, width: 130, height: 160 }];
const neighbors = [{ x: 96, y: 1104, width: 146, height: 222 }];

const fitted = fitMangaPaintBox(shiftedBox, translation, W, H,
  placed, measure, { shape: true, textRectOk, avoidRects: neighbors,
    anchor });
assert.ok(fitted, 'há candidata sobre o letreiro');
const tr = fitted.textRect;
const ix = Math.max(0, Math.min(tr.x + tr.width, anchor.x + anchor.width) -
  Math.max(tr.x, anchor.x));
const iy = Math.max(0, Math.min(tr.y + tr.height, anchor.y + anchor.height) -
  Math.max(tr.y, anchor.y));
assert.ok(ix * iy >= tr.width * tr.height * 0.3,
  `texto mora sobre o letreiro, não na arte: ${JSON.stringify(tr)}`);
assert.ok(tr.x < 388, `texto começa dentro do balão: ${JSON.stringify(tr)}`);

// Sem âncora (legenda/caixa), comportamento antigo continua.
const free = fitMangaPaintBox(shiftedBox, translation, W, H,
  placed, measure, { shape: false, textRectOk, avoidRects: neighbors });
assert.ok(free, 'caixa sem âncora continua pintando');

console.log('ok zip77-fala-fora-balao-378');

// Interior inscrito: letreiro medido pela tinta, não a caixa
// larga/deslocada da visão (que excluía a parede x=388 da régua).
for (let y = 1125; y < 1275; y += 34)
  for (let dy = 0; dy < 26; dy++)
    for (let x = 285; x < 350; x += 28)
      for (let dx = 0; dx < 20; dx++) set(x + dx, y + dy);
const refined = refineMangaBubbleBox(data, W, H,
  { x0: 340, y0: 1125, x1: 420, y1: 1275 });
assert.ok(refined, 'interior do balão refinado');
assert.ok(refined.lettering.x0 < 300 && refined.lettering.x1 < 380,
  `letreiro é a tinta real, não a caixa deslocada: ${JSON.stringify(refined.lettering)}`);
assert.equal(mangaTextRectCrossesBorder(data, W, H,
  { x: 365, y: 1120, width: 115, height: 90 },
  [refined.lettering]), true,
  'parede do balão volta a ser vista pela régua ZIP76');
