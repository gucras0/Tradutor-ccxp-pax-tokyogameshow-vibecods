// ZIP campo 26/12 12:36 (v1.2.85): 33 paginas, 342 baloes, 190
// pintados, 67 nota, 85 preservados, residuo 34, upscale 0/33.
// Faixas laterais verticais (titulo/legenda x~25-58) viraram nota
// texto-sobre-pintura-vizinha (7) e tipografia-nao-coube (10):
// drawBubble usava a faixa inteira (120px) como textRect, entao
// qualquer pintura vizinha dentro da faixa vetava a candidata,
// mesmo com o texto real estreito no meio. Correcao: textRect =
// extensao real das linhas do layout; faixa vertical aceita
// altura >= 2,2x largura (p.20 balao 8: 16x40 ratio 2,4).
import assert from 'node:assert/strict';
import { mangaVerticalMarginLayout, mangaFaixaTextRect,
  planMangaRedraw, mangaRectsOverlap } from '../assets/manga.js';
const measure = (t, s) => t.length * s * 0.55;
const box = { x: 0, y: 100, width: 120, height: 300 };
const layout = mangaVerticalMarginLayout('À venda agora!!', box, measure);
assert.ok(layout.fits, 'layout faixa cabe');
const tr = mangaFaixaTextRect(layout, box, measure);
assert.ok(tr.width < box.width, `textRect real menor que faixa: ${JSON.stringify(tr)}`);
assert.ok(tr.height < box.height, 'textRect real menor em altura');
// Pintura vizinha na borda da faixa, fora do texto real: nao veta.
const vizinha = { x: 105, y: 110, width: 14, height: 40 };
assert.equal(mangaRectsOverlap(tr, vizinha), false,
  'vizinha fora do texto real nao sobrepoe');
// Faixa ratio 2,4 (p.20 b8) entra como verticalMargin.
const plan = planMangaRedraw({ type: 'legenda', text: '毎月',
  translation: 'Todo mês', vision: true,
  bbox: { x0: 570.9, y0: 661.5, x1: 587.2, y1: 701.1 },
  lineBoxes: [{ x0: 570.9, y0: 661.5, x1: 587.2, y1: 701.1 }] },
  { pageWidth: 626, pageHeight: 900 });
assert.equal(plan.verticalMargin, true,
  `faixa 16x40 e verticalMargin: ${JSON.stringify(plan)}`);
console.log('zip1236-faixa-lateral-1340 ok');
