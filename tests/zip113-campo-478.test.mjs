// SPDX-License-Identifier: AGPL-3.0-only
// Campo v477 (ZIP 18:49, cap 097): 101 baloes, paint 49, note 42
// (19 cobertura-apagaria-arte), coverRects 23, QC final 20/pagina.
// Trava 8% media caixa inteira (contorno+arte) e mandava fala boa
// para nota; QC final contava portugues/contorno com teto 20.
import assert from 'node:assert/strict';
const { mangaResiduoFinalNosBaloes, mangaSobraDecisao,
  mangaResiduoAposLimpeza } = await import('../assets/manga.js');

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1 decisao da sobra: apagar primeiro, remediar; nota so se sobra
// remedida continuar alta (desenho), nunca pela medida inicial.
ok(typeof mangaSobraDecisao === 'function', 'decisao existe');
ok(mangaSobraDecisao({ tinta: 9591, total: 51506 },
  { tinta: 300, total: 51506 }).acao === 'pintar',
  'sobra inicial alta mas remedida baixa pinta');
ok(mangaSobraDecisao({ tinta: 9591, total: 51506 },
  { tinta: 9000, total: 51506 }).acao === 'nota',
  'sobra remedida alta e desenho, nota');
ok(mangaSobraDecisao({ tinta: 100, total: 50000 },
  { tinta: 50, total: 50000 }).acao === 'pintar', 'sobra baixa pinta');
ok(mangaSobraDecisao(null, null).acao === 'nota',
  'sem medida nao finge, nota nomeada');

// 2 QC final: portugues pintado e contorno do balao nao sao japones
const W = 200, H = 200;
const img = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) img.set([250, 250, 250, 255], p * 4);
const preto = (x0, y0, x1, y1) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    img.set([10, 10, 10, 255], (y * W + x) * 4);
};
// contorno do balao (toca a borda da caixa) + portugues no meio
preto(20, 20, 180, 24); preto(20, 176, 180, 180);
preto(20, 20, 24, 180); preto(176, 20, 180, 180);
preto(80, 80, 120, 110);
const balao = [{ type: 'fala', text: 'なんて',
  bbox: { x0: 20, y0: 20, x1: 180, y1: 180 } }];
const pt = [{ x: 70, y: 70, width: 60, height: 50 }];
ok(mangaResiduoFinalNosBaloes(img, W, H, balao, pt).ok === true,
  'contorno e portugues nao sao japones vivo');
// japones vivo de verdade: glifo compacto fora do portugues
preto(40, 40, 58, 66);
const qc = mangaResiduoFinalNosBaloes(img, W, H, balao, pt);
ok(qc.ok === false && qc.sobrou.length === 1,
  'glifo vivo nomeado uma vez, sem teto escondido');

// 3 residuo remedido apos apagar sobra pode fechar ok
const reg = new Uint8ClampedArray(100 * 100 * 4);
for (let p = 0; p < 10000; p++) reg.set([250, 250, 250, 255], p * 4);
ok(mangaResiduoAposLimpeza(reg, 100, 100,
  [{ x: 0, y: 0, width: 100, height: 100 }], []).ok === true,
  'regiao limpa remedida ok');
console.log(`zip113-campo-478: ${n}/${n}`);
