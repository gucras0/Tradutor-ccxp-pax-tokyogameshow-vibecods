import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaTextBackdropPlan, mangaBackdropFillStyle,
  fitMangaSpeechExactAnchor } from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Gustavo: quadrinhos sem fundo branco, tamanho exato do balao.
// Nota/marcador nao pintam caixa branca; contraste e halo no texto.
for (const b of [{ type: 'fala', refinedBox: true }, { type: 'fala' },
    { type: 'legenda' }, { type: 'onomatopeia' }]) {
  const plan = mangaTextBackdropPlan(b);
  ok(plan.alpha === 0 && plan.opaque === false,
    'sem fundo branco ' + b.type);
}
ok(mangaBackdropFillStyle({ type: 'legenda' }, {}).alpha === 0,
  'fill da nota transparente');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(!manga.includes("fillStyle = 'rgba(255,255,255,0.9)'"),
  'marcador SFX sem pilula branca');
ok(!manga.includes('rgba(255,255,255,${backdrop.alpha})'),
  'nota sem caixa branca');
// tamanho exato: texto pintado dentro da ancora do balao
const measure = (t, s) => t.length * s * 0.55;
const anchor = { x: 300, y: 300, width: 180, height: 140 };
const fit = fitMangaSpeechExactAnchor({ ...anchor },
  'Ola, tudo bem com voce?', 768, 1024, [], measure,
  { anchor, minFont: 12 });
ok(fit, 'fala cabe no balao');
ok(fit.textRect.x >= anchor.x - 1 && fit.textRect.y >= anchor.y - 1 &&
  fit.textRect.x + fit.textRect.width <= anchor.x + anchor.width + 1 &&
  fit.textRect.y + fit.textRect.height <= anchor.y + anchor.height + 1,
  'texto dentro do tamanho exato do balao');
console.log(`balao-exato-448 ${n}/${n}`);
