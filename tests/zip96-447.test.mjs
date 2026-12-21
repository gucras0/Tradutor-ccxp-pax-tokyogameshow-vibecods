import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitMangaSpeechExactAnchor, mangaNeighborVetoRects } from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const measure = (t, s) => t.length * s * 0.55;
// ZIP96: coluna vertical 23x93 / 16x124 virava nota com residuo
// (29 baloes, 7 tinta, 8 fracas) porque 23*3,4=78px nao cabe palavra.
for (const [w, h, txt] of [[23, 93, 'Me desculpe.'], [16, 124, 'Mitsuki...'],
    [27, 100, 'Nao esta dando certo?'], [52, 112, 'Serio, nao da pra ver o fim disso...']]) {
  const anchor = { x: 300, y: 300, width: w, height: h };
  const fit = fitMangaSpeechExactAnchor({ ...anchor }, txt, 768, 1024, [],
    measure, { anchor, minFont: 12 });
  ok(fit, `coluna ${w}x${h} pinta sem nota`);
  ok(fit.layout.size >= 12, 'fonte fala piso 12');
}
// vizinho sobre a propria coluna estreita alta nao veta; fora veta
const anchor = { x: 300, y: 300, width: 23, height: 150 };
ok(mangaNeighborVetoRects([{ x: 290, y: 290, width: 60, height: 170 }], anchor).length === 0,
  'vizinho sobre coluna nao veta');
ok(mangaNeighborVetoRects([{ x: 500, y: 300, width: 100, height: 150 }], anchor).length === 1,
  'vizinho fora continua vetando');
// pintura colocada continua vetando texto real
const fitBloqueado = fitMangaSpeechExactAnchor({ ...anchor }, 'Me desculpe.',
  768, 1024, [{ x: 150, y: 250, width: 500, height: 300 }], measure,
  { anchor, minFont: 12 });
ok(!fitBloqueado, 'pintura colocada veta');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(manga.includes('[90, 120, 150, 190, 230]'), 'largura absoluta ligada');
console.log(`zip96-447 ${n}/${n}`);
