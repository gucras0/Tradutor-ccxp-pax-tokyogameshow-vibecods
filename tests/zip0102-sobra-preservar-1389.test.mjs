import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apagarSobraManga, preserveMangaRegion, rectsPreservarSobra }
  from '../assets/manga.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// ZIP 27/12 01:02 v1.2.141 (amostra so local): 55 paginas, 443
// regioes, 310 pintados, 134 pintados com residuo medido apos
// apagar a sobra, upscale nao aplicado 55/55, desktop, bateria
// 75%, temperatura NAO MEDIDA, campo frio NAO PROVADO.
// Causa: apagarSobraManga apaga em region.data dentro dos
// coverRects, mas o putImageData final preservava so cleanRects:
// sobra apagada fora de cleanRects voltava do canvas atual
// (japones vivo ao lado do portugues).
test('sobra apagada fora de cleanRects chega ao canvas', () => {
  const W = 120, H = 80;
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  const tinta = (x, y) => { const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 0; data[i + 3] = 255; };
  for (let y = 20; y < 50; y++) for (let x = 70; x < 90; x++) tinta(x, y);
  const region = { data: new Uint8ClampedArray(data), x: 0, y: 0,
    width: W, height: H };
  const cleanRects = [{ x: 10, y: 10, width: 40, height: 60 }];
  const coverRects = [{ x: 65, y: 15, width: 30, height: 40 }];
  const n = apagarSobraManga(region, coverRects,
    { x0: 65, y0: 15, x1: 95, y1: 55 });
  assert.ok(n > 0, 'sobra apagada na regiao');
  const final = preserveMangaRegion(data, region,
    rectsPreservarSobra(cleanRects, coverRects));
  let vivos = 0;
  for (let y = 20; y < 50; y++) for (let x = 70; x < 90; x++)
    if (final[(y * W + x) * 4] < 90) vivos++;
  assert.equal(vivos, 0, 'glifo nao ressuscita no canvas final');
});
test('desenho real preserva uniao clean+cover apos sobra', () => {
  const src = read('assets/manga.js');
  assert.match(src, /preserveMangaRegion\(\s*currentRegion, region, rectsPreservarSobra\(cleanRects, bubble\.coverRects\)\)/);
});
