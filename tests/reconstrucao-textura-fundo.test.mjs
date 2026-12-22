// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { reconstruirFundo, aplicarSoDentro } from '../assets/manga-reconstrucao-textura.js';

const W = 80, H = 80;
const mask = new Uint8Array(W * H);
for (let y = 30; y < 50; y++) for (let x = 28; x < 52; x++) mask[y * W + x] = 1;
function cenario(f) {
  const bom = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = f(x, y); bom.set([v, v, v, 255], (y * W + x) * 4);
  }
  const sujo = new Uint8ClampedArray(bom);
  for (let p = 0; p < W * H; p++) if (mask[p]) sujo.set([0, 0, 0, 255], p * 4);
  const r = reconstruirFundo(sujo, W, H, mask);
  let erro = 0, n = 0;
  for (let p = 0; p < W * H; p++) {
    if (mask[p]) { erro += Math.abs(r.data[p * 4] - bom[p * 4]); n++; }
    else assert.equal(r.data[p * 4], sujo[p * 4], 'mexeu fora da mascara');
  }
  return { ...r, erroMedio: erro / n, sujo };
}
for (const [nome, tipo, f] of [
  ['liso', 'liso', () => 240],
  ['reticula', 'reticula', (x, y) => (x % 6 < 3 && y % 6 < 3 ? 60 : 230)],
  ['linha horizontal', null, (x, y) => (y >= 39 && y < 42 ? 20 : 235)],
  ['diagonal', null, (x, y) => (Math.abs(x - y) < 2 ? 20 : 235)],
]) {
  const r = cenario(f);
  console.log(nome, r.tipo, 'erro', r.erroMedio.toFixed(1), 'faltam', r.faltam?.length ?? '-');
  if (tipo) assert.equal(r.tipo, tipo);
  if (tipo !== 'liso') assert.ok(r.erroMedio < 25, nome + ' erro alto');
}
const base = cenario(() => 240).sujo, ruim = new Uint8ClampedArray(base);
ruim[0] ^= 1;
assert.equal(aplicarSoDentro(base, ruim, W, H, mask).ok, false);
assert.equal(aplicarSoDentro(base, base, W, H, mask).ok, true);
console.log('PASSOU');
const cruz = cenario((x, y) => ((y >= 39 && y < 42) || (x >= 39 && x < 42) ? 20 : 235));
const grad = cenario((x, y) => (x % 6 < 3 && y % 6 < 3 ? 40 : 150 + x));
console.log('cruz', cruz.tipo, cruz.erroMedio.toFixed(1), '| reticula com degrade', grad.tipo, grad.erroMedio.toFixed(1));
const { cleanMangaLetteringRegions } = await import('../assets/manga.js');
const pg = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) pg.set([250, 250, 250, 255], p * 4);
for (let y = 35; y < 45; y++) for (let x = 36; x < 42; x++) pg.set([10, 10, 10, 255], (y * W + x) * 4);
const reg = cleanMangaLetteringRegions(pg, W, H, [{ x: 20, y: 20, width: 40, height: 40 }]);
assert.equal(reg.reconstrucao.medicao.foraMascaraAlterados, 0);
assert.ok(reg.data[((40 - reg.y) * reg.width + 38 - reg.x) * 4] > 240, 'tinta ficou');
console.log('INTEGRADO PASSOU');
const { mangaCoberturaApagaArte: apaga } = await import('../assets/manga.js');
const grande = [{ x: 0, y: 0, width: 400, height: 600 }];
assert.equal(apaga(grande, 200, 1080, 1560), true);
assert.equal(apaga(grande, 40, 1080, 1560), false);
assert.equal(apaga([{ x: 0, y: 0, width: 100, height: 200 }], 200, 1080, 1560), false);
console.log('TRAVA PASSOU');
// Letra dentro da caixa sai; traco de arte fora dela, solto, fica.
const pa = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) pa.set([250, 250, 250, 255], p * 4);
const pinta = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) pa.set([10, 10, 10, 255], (y * W + x) * 4); };
pinta(36, 35, 42, 45); pinta(62, 20, 65, 60);
const caixa = [{ x: 10, y: 10, width: 60, height: 60 }];
const sem = cleanMangaLetteringRegions(pa, W, H, caixa);
const com = cleanMangaLetteringRegions(pa, W, H, caixa, { x0: 34, y0: 33, x1: 44, y1: 47 });
const px = (r, x, y) => r.data[((y - r.y) * r.width + x - r.x) * 4];
assert.ok(px(sem, 63, 40) > 200, 'antes: apagava a arte');
assert.equal(px(com, 63, 40), 10, 'arte ficou');
assert.ok(px(com, 38, 40) > 240, 'letra saiu');
console.log('SO LETRA PASSOU');
const { apagarSobraManga } = await import('../assets/manga.js');
const sob = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) sob.set([250, 250, 250, 255], p * 4);
for (let y = 30; y < 40; y++) sob.set([10, 10, 10, 255], (y * W + 40) * 4);
sob.set([200, 200, 200, 255], (60 * W + 60) * 4); // meio-tom longe da sobra
const regiao = { data: sob, x: 100, y: 200, width: W, height: H };
assert.ok(apagarSobraManga(regiao, [{ x: 110, y: 210, width: 60, height: 60 }]) > 0);
assert.ok(sob[(35 * W + 40) * 4] > 240, 'sobra saiu');
assert.equal(sob[(60 * W + 60) * 4], 200, 'sem caixa branca');
console.log('SEM CAIXA PASSOU');
