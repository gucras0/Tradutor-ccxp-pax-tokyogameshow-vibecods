// ZIP76 (piloto p.35, gerado na v1.1.369): 7 balões, 7
// traduzidos, redesenho 5 pintados/1 nota/1 invariante,
// auditoria honesta incompleta, resíduo do oval sumiu (ZIP74
// funcionou em campo). Defeito visual novo: a fala de baixo
// "Não é um rio... Não é uma cachoeira..." pintou com fonte
// grande e as linhas cruzaram a borda direita do balão sobre o
// painel branco; pontinhos das reticências sobraram sob as
// colunas. Causa: sem interior refinado, a caixa alargada da
// visão (letreiro vertical) premiava fonte grande e nenhuma
// régua conferia a borda real do balão nos pixels — o anel da
// caixa era branco dos dois lados da borda. Correção: candidata
// cujo retângulo de texto cruza linha longa de borda nos pixels
// originais é barrada na busca (fonte menor dentro do balão
// vence; sem candidata limpa, nota nomeada) e a máscara do
// letreiro vertical ganha respiro maior embaixo para alcançar
// as reticências fora da caixa da visão.
import assert from 'node:assert/strict';
import {
  fitMangaPaintBox, mangaLayoutCrossesBorder,
  mangaTextRectCrossesBorder, planMangaRedraw,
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
// Borda do balão de baixo: parede direita x=388, topo e fundo.
for (let y = 1060; y < 1310; y++) { set(388, y); set(389, y); }
for (let x = 260; x < 390; x++) { set(x, 1060); set(x, 1309); }
for (let y = 1060; y < 1310; y++) set(260, y);
// Colunas do letreiro japonês (não são borda).
for (let y = 1122; y < 1260; y += 34)
  for (let dy = 0; dy < 26; dy++)
    for (let x = 300; x < 356; x += 28)
      for (let dx = 0; dx < 20; dx++) set(x + dx, y + dy);

const lettering = [{ x0: 268, y0: 1122, x1: 362, y1: 1276 }];
assert.equal(mangaTextRectCrossesBorder(data, W, H,
  { x: 285, y: 1140, width: 125, height: 130 }, lettering), true,
  'texto cruzando a parede direita do balão é detectado');
assert.equal(mangaTextRectCrossesBorder(data, W, H,
  { x: 275, y: 1140, width: 100, height: 130 }, lettering), false,
  'texto dentro do balão, sobre o letreiro, não é borda');
assert.equal(mangaTextRectCrossesBorder(data, W, H,
  { x: 275, y: 1030, width: 100, height: 130 }, lettering), true,
  'texto cruzando o topo do balão é detectado');

const measure = (text, size) => text.length * size * 0.5;
const bubble = { type: 'fala', vision: true,
  text: '川でもない…滝でもない…',
  translation: 'Não é um rio... Não é uma cachoeira...',
  bbox: { x0: 268, y0: 1122, x1: 362, y1: 1276 } };
const plan = planMangaRedraw(bubble, { pageWidth: W, pageHeight: H });
assert.equal(plan.action, 'paint');
assert.ok(plan.maskRects.some(r => r.y + r.height >= 1318),
  `máscara alcança as reticências sob a coluna: ${JSON.stringify(plan.maskRects)}`);

const fitted = fitMangaPaintBox(plan.box, bubble.translation, W, H,
  [], measure, { shape: true,
    textRectOk: (tr, layout) =>
      !mangaTextRectCrossesBorder(data, W, H, tr, lettering) &&
      !mangaLayoutCrossesBorder(data, W, H, layout, measure,
        lettering) });
assert.ok(fitted, 'há candidata limpa dentro do balão');
assert.ok(fitted.textRect.x + fitted.textRect.width < 388,
  `texto não cruza a borda direita: ${JSON.stringify(fitted.textRect)}`);
assert.equal(mangaTextRectCrossesBorder(data, W, H, fitted.textRect,
  lettering), false, 'candidata escolhida não cruza borda nenhuma');

console.log('ok zip76-texto-cruza-borda-371');
