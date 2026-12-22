// ZIP102 v455: segunda leitura deslocava bbox pelo recorte mas
// nao lineBoxes — mascara limpava 582px acima (p1 baloes 10/11).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDeslocarRecorte, mangaLineBoxesAlinhadas,
  mergeSegundaLeituraBubbles, planMangaRedraw } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('recorte desloca bbox e lineBoxes juntos', () => {
  const b = mangaDeslocarRecorte({ text: '待って', bbox:
    { x0: 82.174, y0: 216.456, x1: 116.638, y1: 294.408 },
    lineBoxes: [{ x0: 82.174, y0: 216.456, x1: 116.638, y1: 294.408 }] },
    { x: 200, y: 582 });
  assert.equal(Math.round(b.bbox.y0), 798);
  assert.equal(Math.round(b.lineBoxes[0].y0), 798);
  assert.equal(Math.round(b.lineBoxes[0].x0), 282);
});
t('guardado antigo disjunto realinha no bbox', () => {
  const bubble = { bbox: { x0: 282.174, y0: 798.456, x1: 316.638, y1: 876.408 },
    lineBoxes: [{ x0: 282.174, y0: 216.456, x1: 316.638, y1: 294.408 }] };
  const aligned = mangaLineBoxesAlinhadas(bubble);
  assert.equal(Math.round(aligned[0].y0), 798);
  const merged = mergeSegundaLeituraBubbles([], [{ text: '待って',
    translation: 'Espera', ...bubble }], 1);
  assert.equal(Math.round(merged.bubbles[0].lineBoxes[0].y0), 798);
});
t('plano mascara no lugar do balao, nao 582 acima', () => {
  const plan = planMangaRedraw({ type: 'fala', vision: true,
    text: '待って…あのっ…！', translation: 'Espere... Ahn...!',
    confidence: 95, bbox: { x0: 282.174, y0: 798.456, x1: 316.638, y1: 876.408 },
    lineBoxes: [{ x0: 282.174, y0: 216.456, x1: 316.638, y1: 294.408 }] },
    { pageWidth: 724, pageHeight: 1024, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'paint');
  assert.ok(plan.maskRects.length && plan.maskRects.every(r => r.y > 700),
    JSON.stringify(plan.maskRects));
});
t('lineBoxes que encostam no bbox nao mexem', () => {
  const line = { x0: 90, y0: 90, x1: 210, y1: 210 };
  assert.deepEqual(mangaLineBoxesAlinhadas(
    { bbox: { x0: 100, y0: 100, x1: 200, y1: 200 }, lineBoxes: [line] }), [line]);
});
t('segunda leitura visao usa deslocamento completo', () => {
  const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(src, /mangaDeslocarRecorte\(b, regiao\.crop\)/);
});
console.log(`zip102-457 ${ok}/5`);
