// SPDX-License-Identifier: AGPL-3.0-only
// Campo v479 (20 paginas, 199 baloes, 199 traduzidos, paint 82,
// note 49, preserve 68, Pronto barrado): QC final contava arte e
// balao em nota/preservado de novo (58 regioes/pagina editorial),
// laudo juramentado usava "?" como valor e logsPorBalao saia
// versao nao-nomeada (appVersion nao chegava ao makeManga).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { mangaResiduoFinalNosBaloes } = await import('../assets/manga.js');
const { expertReport } = await import('../assets/api.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const W = 300, H = 300;
const img = new Uint8ClampedArray(W * H * 4);
for (let p = 0; p < W * H; p++) img.set([250, 250, 250, 255], p * 4);
const preto = (x0, y0, x1, y1) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    img.set([10, 10, 10, 255], (y * W + x) * 4);
};
// arte compacta fora da area do letreiro, dentro do bbox gigante
preto(220, 220, 248, 256);
// glifo vivo dentro da linha do letreiro, fora do portugues
preto(60, 60, 78, 86);
const base = { type: 'legenda', text: 'なんて',
  bbox: { x0: 20, y0: 20, x1: 280, y1: 280 },
  lineBoxes: [{ x0: 50, y0: 50, x1: 130, y1: 100 }] };
const pt = [{ x: 90, y: 55, width: 35, height: 40 }];

// 1 pintado: so o glifo na area do letreiro conta, arte fora nao
const pintado = mangaResiduoFinalNosBaloes(img, W, H,
  [{ ...base, redraw: 'paint' }], pt);
ok(pintado.ok === false && pintado.sobrou.length === 1,
  'pintado: 1 glifo vivo, arte fora do letreiro nao conta: ' +
  JSON.stringify(pintado.sobrou));
// 2 nota/preservado: japones fica por decisao nomeada, ja barrado
// em outro QC; nao reconta dezenas de componentes de arte
for (const redraw of ['note', 'preserve', 'espelho']) {
  const r = mangaResiduoFinalNosBaloes(img, W, H,
    [{ ...base, redraw }], pt);
  ok(r.ok === true && r.sobrou.length === 0,
    `${redraw} nao reconta no QC final`);
}
// 3 balao sobreposto duplicado nao conta o mesmo glifo duas vezes
const dup = mangaResiduoFinalNosBaloes(img, W, H,
  [{ ...base, redraw: 'paint' }, { ...base, redraw: 'paint' }], pt);
ok(dup.sobrou.length === 1, 'glifo duplicado conta uma vez');
// 4 sem redraw (guardado antigo/teste): continua conferindo
ok(mangaResiduoFinalNosBaloes(img, W, H, [base], pt).sobrou.length === 1,
  'sem redraw confere como antes');

// 5 laudo sem "?" como valor: nao medido nomeado
const laudo = expertReport({ geradoEm: '2026-12-22',
  entradas: [{ nome: 'a.jpg', bytes: 10, sha256: 'abc' }],
  saidas: [{ nome: 'b.md' }], metricas: {}, falhas: [] });
ok(!laudo.includes('? bytes') && !laudo.includes(': ?') &&
   !laudo.includes('/?') && !laudo.includes('? ms') &&
   !laudo.includes('? / ?'), 'laudo sem ? como valor:\n' + laudo);
ok(laudo.includes('nao-medido'), 'laudo nomeia nao-medido');

// 6 fiacao: versao chega ao makeManga (log por balao nomeado)
const basico = readFileSync(new URL('../assets/basico.js',
  import.meta.url), 'utf8');
ok(/makeManga\(jobFiles,\{[^}]*appVersion:APP_VERSION/.test(basico),
  'basico passa appVersion ao makeManga');
console.log(`campo-v479-480: ${n}/${n} verde`);
