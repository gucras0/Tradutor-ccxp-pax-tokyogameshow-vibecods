// ZIP campo 26/12 09:13 v1.2.81: pagina 1 quase toda apagada
// (nota caixa-gigante bbox pagina inteira regenerava mascara
// 626x900 no mangaNoteCleanPlan) e japones vivo sob portugues
// (residuo tinta<=2% declarado limpo sem apagar sobra).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = await import('../assets/manga.js');
const W = 626, H = 900;
// Balao 5 pagina 1: titulo caixa gigante pagina inteira.
const gigante = { type: 'titulo', text: '天国大魔境',
  translation: 'Tengoku Daimakyo', redrawReason: 'caixa-gigante-arte-intacta',
  bbox: { x0: 1.878, y0: 2.7, x1: 620.992, y1: 895.5 },
  lineBoxes: [{ x0: 1.878, y0: 2.7, x1: 620.992, y1: 895.5 }] };
const plano = m.mangaNoteCleanPlan(gigante, W, H);
assert.equal(plano.removeOriginal, false, 'gigante nao apaga a pagina');
assert.deepEqual(plano.maskRects, []);
assert.equal(plano.estado, 'mascara-gigante-nao-apaga-arte');
// Sem motivo gravado, geometria gigante sozinha tambem barra.
const semMotivo = m.mangaNoteCleanPlan({ ...gigante, redrawReason: '' }, W, H);
assert.equal(semMotivo.removeOriginal, false);
// Nota normal continua limpando so o letreiro.
const normal = m.mangaNoteCleanPlan({ type: 'fala', text: 'わーきれい',
  translation: 'Uau, que bonito',
  bbox: { x0: 100, y0: 100, x1: 200, y1: 180 },
  lineBoxes: [{ x0: 110, y0: 110, x1: 190, y1: 170 }] }, W, H);
assert.equal(normal.removeOriginal, true);
assert.ok(normal.maskRects.every(r => r.width * r.height < W * H * 0.05));
// Defesa na limpeza: uniao gigante devolve null, nao apaga.
const data = new Uint8ClampedArray(W * H * 4).fill(255);
assert.equal(m.cleanMangaLetteringRegions(data, W, H,
  [{ x: 0, y: 0, width: W, height: H }], gigante.bbox), null);
// Residuo: 150 tinta em 10000 era ok (limiar 200), agora barra
// e a sobra e apagada/remedida antes do portugues.
const reg = new Uint8ClampedArray(100 * 100 * 4).fill(255);
for (let i = 0; i < 150; i++) { const p = (10 * 100 + 10 + i) * 4;
  reg[p] = reg[p + 1] = reg[p + 2] = 0; }
const verif = m.mangaResiduoAposLimpeza(reg, 100, 100,
  [{ x: 0, y: 0, width: 100, height: 100 }], null);
assert.equal(verif.ok, false, 'residuo 1,5% nao e limpo');
assert.equal(verif.estado, 'residuo-pixel-apos-limpeza');
// Cobertura branca de nota gigante barrada no desenho real.
const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(src, /mascara-gigante-nao-apaga-arte/);
assert.match(src, /nota mascara-gigante ganhava faixa branca/);
console.log('zip-pagina1-japones-1335 ok');
