// ZIP78 (piloto p.35, v1.1.382): fala voltou p/ dentro do balão,
// 7/7, 5 pintados/1 nota placa/1 invariante, incompleto honesto.
// Sobrou: ponto das reticências no balão esquerdo, furigana fraco
// como mancha e fala direita miúda no par ligado.
import assert from 'node:assert/strict';
import {
  buildMangaLetteringMask, fitMangaPaintBox,
} from '../assets/manga.js';

const W = 959, H = 1400;
const data = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) {
  data[i * 4] = 252; data[i * 4 + 1] = 252; data[i * 4 + 2] = 250;
  data[i * 4 + 3] = 255;
}
const set = (x, y, v) => {
  const i = (y * W + x) * 4;
  data[i] = v; data[i + 1] = v; data[i + 2] = v;
};
// Parede longa encostando na borda da caixa: continua protegida.
for (let y = 1100; y < 1280; y++) { set(100, y, 10); set(101, y, 10); }
// Letreiro principal.
for (let y = 1130; y < 1240; y += 22)
  for (let dy = 0; dy < 14; dy++)
    for (let x = 150; x < 190; x++) set(x, y + dy, 15);
// Ponto das reticências cortado pela borda inferior da caixa.
for (let y = 1272; y < 1280; y++)
  for (let x = 155; x < 160; x++) set(x, y, 20);
// Furigana fraco (cinza claro) ao lado da coluna.
for (let y = 1140; y < 1180; y += 12)
  for (let dy = 0; dy < 7; dy++)
    for (let x = 205; x < 214; x++) set(x, y + dy, 212);

const rect = { x: 100, y: 1100, width: 160, height: 180 };
const built = buildMangaLetteringMask(data, W, H, rect);
assert.ok(built, 'máscara construída');
assert.equal(built.mask[1275 * W + 157], 1,
  'ponto cortado pela borda da caixa entra na máscara');
assert.equal(built.mask[1143 * W + 209], 1,
  'furigana fraco entra na máscara');
assert.equal(built.mask[1200 * W + 100], 0,
  'parede longa do balão continua fora da máscara');

// Par ligado refinado: caixa segura estreita não estrangula a
// fala na elipse; régua de borda continua protegendo fora.
const measure = (text, size) => text.length * size * 0.52;
const anchor = { x: 260, y: 1104, width: 130, height: 210 };
const fitted = fitMangaPaintBox(
  { x: 260, y: 1104, width: 130, height: 210 },
  'Não é um rio... Não é uma cachoeira...', W, H, [], measure,
  { strictInside: true, shape: true, anchor });
assert.ok(fitted, 'fala cabe no interior ligado');
assert.ok(fitted.layout.size >= 18,
  `fonte legível no par ligado: ${fitted.layout.size}px ` +
  JSON.stringify(fitted.layout.lines));
assert.ok(fitted.textRect.x >= anchor.x &&
  fitted.textRect.x + fitted.textRect.width <= anchor.x + anchor.width,
  'texto dentro do interior seguro');

console.log('ok zip78-residuo-fonte-ligada-383');
