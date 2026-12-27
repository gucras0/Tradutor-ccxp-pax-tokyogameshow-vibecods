import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expandirRectsLimpezaSobra, cleanMangaLetteringRegions,
  mangaResiduoAposLimpeza } from '../assets/manga.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// ZIP 26/12 23:30 v1.2.129 (amostra so local): 138/310 pintados com
// residuo-pixel-apos-limpeza, japones vivo em 46/55 paginas, prints
// com coluna inteira viva ao lado do portugues. Causa: glifo que
// encosta na borda da caixa de limpeza e protegido como arte/borda
// em buildMangaLetteringMask; sem caixa maior, sobra vivo.
function paginaSintetica() {
  const W = 240, H = 240;
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  const tinta = (x, y) => { const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 0; data[i + 3] = 255; };
  // Glifo grande encostando na borda esquerda da caixa de limpeza
  // (x=60): componente >48px de lado, smallCut nao salva.
  for (let y = 70; y < 150; y++) for (let x = 45; x < 75; x++)
    tinta(x, y);
  for (let y = 80; y < 92; y++) for (let x = 100; x < 112; x++) tinta(x, y);
  // Arte: linha longa atravessando a pagina inteira (toca a borda
  // de qualquer caixa expandida): tem que ficar.
  for (let x = 0; x < W; x++) { tinta(x, 210); tinta(x, 211); }
  return { data, W, H };
}
test('expandir rects prende na pagina e no interior provado', () => {
  const r = expandirRectsLimpezaSobra(
    [{ x: 60, y: 60, width: 80, height: 110 }], 240, 240, 28);
  assert.deepEqual(r, [{ x: 32, y: 32, width: 136, height: 166 }]);
  const clip = expandirRectsLimpezaSobra(
    [{ x: 60, y: 60, width: 80, height: 110 }], 240, 240, 28,
    { x0: 40, y0: 40, x1: 160, y1: 200 });
  assert.deepEqual(clip, [{ x: 41, y: 41, width: 118, height: 157 }]);
  assert.deepEqual(expandirRectsLimpezaSobra([], 240, 240), []);
});
test('segunda passada expandida apaga glifo da borda, arte fica', () => {
  const { data, W, H } = paginaSintetica();
  const caixa = { x0: 60, y0: 60, x1: 140, y1: 170 };
  const rects = [{ x: 60, y: 60, width: 80, height: 110 }];
  const primeira = cleanMangaLetteringRegions(data, W, H, rects, caixa);
  const verif1 = primeira && mangaResiduoAposLimpeza(primeira.data,
    primeira.width, primeira.height,
    rects.map(r => ({ x: r.x - primeira.x, y: r.y - primeira.y,
      width: r.width, height: r.height })), null);
  assert.equal(verif1?.ok, false, 'primeira passada deixa residuo');
  const expandidos = expandirRectsLimpezaSobra(rects, W, H, 28);
  const caixa2 = { x0: 32, y0: 32, x1: 168, y1: 198 };
  const segunda = cleanMangaLetteringRegions(data, W, H, expandidos, caixa2);
  assert.ok(segunda, 'segunda passada produz regiao');
  const verif2 = mangaResiduoAposLimpeza(segunda.data,
    segunda.width, segunda.height,
    expandidos.map(r => ({ x: r.x - segunda.x, y: r.y - segunda.y,
      width: r.width, height: r.height })), null);
  assert.equal(verif2.ok, true, 'glifo apagado: tinta=' + verif2.tinta);
  // Linha de arte fora da caixa expandida intacta no retrato.
  let arte = 0;
  for (let x = 0; x < W; x++) if (data[(210 * W + x) * 4] === 0) arte++;
  assert.equal(arte, W);
});
test('desenho real chama segunda passada e checklist mede', () => {
  const src = read('assets/manga.js');
  assert.match(src, /expandirRectsLimpezaSobra\(cleanRects/);
  assert.match(src, /segundaPassadaLimpeza/);
  assert.match(src, /id_regiao: 'pagina-' \+ \(index \+ 1\)/);
  assert.match(src, /foraMascaraAlterados,/);
  assert.match(src, /coberturaMascara,/);
});
