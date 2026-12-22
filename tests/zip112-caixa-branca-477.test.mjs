// SPDX-License-Identifier: AGPL-3.0-only
// Campo v476 (ZIP 18:13): 58/101 baloes com coverRects brancos,
// 54 residuoCoberto. Caixa branca nao pode ser o caminho padrao:
// sobra apaga so o traco; cobertura grande sobre arte variada recusa.
import assert from 'node:assert/strict';
const { mangaCoberturaApagaArte, apagarSobraManga,
  cleanMangaLetteringRegions } = await import('../assets/manga.js');
const { filtrarSoLetra, caixaDoTexto, mascaraDeSobra } =
  await import('../assets/manga-reconstrucao-textura.js');

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1 trava: caixa grande + fundo variado apaga arte; liso nao; pequena nao
ok(mangaCoberturaApagaArte([{ x:0,y:0,width:400,height:600 }], 200, 1080, 1560) === true, 'grande variada recusa');
ok(mangaCoberturaApagaArte([{ x:0,y:0,width:400,height:600 }], 40, 1080, 1560) === false, 'grande lisa cobre');
ok(mangaCoberturaApagaArte([{ x:0,y:0,width:100,height:200 }], 200, 1080, 1560) === false, 'pequena cobre');
ok(mangaCoberturaApagaArte([{ x:0,y:0,width:10,height:10 }], 200, 1080, 1560, 0.2) === true, 'sobra >8% tinta e desenho');

// 2 sobra: apaga so traco de tinta, meio-tom vizinho fica (sem caixa)
const W = 80, H = 80;
const sob = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) sob.set([250,250,250,255], p * 4);
for (let y = 30; y < 40; y++) sob.set([10,10,10,255], (y * W + 40) * 4);
sob.set([200,200,200,255], (60 * W + 60) * 4);
const regiao = { data: sob, x: 100, y: 200, width: W, height: H };
ok(apagarSobraManga(regiao, [{ x:110,y:210,width:60,height:60 }]) > 0, 'sobra apagada');
ok(sob[(35 * W + 40) * 4] > 240, 'traco saiu');
ok(sob[(60 * W + 60) * 4] === 200, 'sem caixa branca no meio-tom');

// 3 so letra: traco de arte fora da caixa do texto sobrevive a limpeza
const pa = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) pa.set([250,250,250,255], p * 4);
const pinta = (x0,y0,x1,y1) => { for (let y=y0;y<y1;y++) for (let x=x0;x<x1;x++) pa.set([10,10,10,255], (y*W+x)*4); };
pinta(36,35,42,45); pinta(62,20,65,60);
const com = cleanMangaLetteringRegions(pa, W, H,
  [{ x:10,y:10,width:60,height:60 }], { x0:34,y0:33,x1:44,y1:47 });
const px = (r,x,y) => r.data[((y-r.y)*r.width + x-r.x)*4];
ok(px(com,63,40) === 10, 'arte fora da caixa ficou');
ok(px(com,38,40) > 240, 'letra saiu');
ok(com.reconstrucao.medicao.foraMascaraAlterados === 0, 'fora mascara zero');

// 4 mascaraDeSobra nunca marca retangulo todo em fundo liso
const liso = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) liso.set([250,250,250,255], p * 4);
ok(!mascaraDeSobra(liso, W, H, [{ x:0,y:0,width:W,height:H }], null).includes(1), 'liso sem sobra');
ok(caixaDoTexto(null) === null, 'sem caixa null');
const m = new Uint8Array(W * H); m[0] = 1;
ok(filtrarSoLetra(m, W, H, null)[0] === 1, 'sem caixa nao filtra');
console.log(`zip112-caixa-branca-477: ${n}/${n}`);
