// Campo 26/12 v1.2.89 p.17: coluna fora da caixa da visao ficava viva.
import assert from 'node:assert/strict';
import { caixaComGlifosDoBalao } from '../assets/manga-reconstrucao-textura.js';
const W = 400, H = 400;
const pagina = () => new Uint8ClampedArray(W * H * 4).fill(0);
const tinta = (d, x0, y0, x1, y1, v) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    d.set([v, v, v, 255], (y * W + x) * 4);
};
const d = pagina();
tinta(d, 50, 50, 150, 170, 255);   // balao branco sobre arte preta
tinta(d, 115, 70, 125, 80, 0);     // letra dentro da caixa da visao
tinta(d, 62, 120, 72, 130, 0);     // coluna fora da caixa
const caixa = { x0: 100, y0: 65, x1: 140, y1: 140 };
const r = caixaComGlifosDoBalao(d, W, H, caixa);
assert.equal(r.x0, 62, 'alcanca a coluna de fora');
assert.equal(r.x1, 140, 'contorno/arte nao alarga');
assert.equal(caixaComGlifosDoBalao(d, W, H, caixa,
  [{ x0: 55, y0: 110, x1: 80, y1: 140 }]).x0, 100, 'respeita vizinho');
const aberto = pagina(); tinta(aberto, 0, 0, W, H, 255);
assert.equal(caixaComGlifosDoBalao(aberto, W, H, caixa), null, 'sem balao fechado');
console.log('ok: glifos fora da caixa da visao');

const { mascaraLetraRGBA } = await import('../assets/latex-pr1-pr2.js');
const m = mascaraLetraRGBA(d, W, H, [{ tipo: 'fala', bbox: caixa }]);
assert.equal(m.data[(125 * W + 67) * 4 + 3], 255, 'LaTeX: apaga a coluna de fora');
assert.equal(m.data[(125 * W + 20) * 4 + 3], 0, 'LaTeX: nao pinta a arte');
console.log('ok: mascara LaTeX');
