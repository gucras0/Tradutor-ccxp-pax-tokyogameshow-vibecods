import assert from 'node:assert/strict';
import { limparBarraN, normalizeVisionBubbles, wrapMangaMeasuredLines,
  mangaDedupSfxTranslation } from '../assets/manga.js';

// Print 18:23 (26/12): traducao desenhada com barra-n literal
// ("Se possivel,\nno Mestre tambem\ngostaria..."), japones vivo ao
// lado. A visao devolveu o escape como texto; ninguem convertia.
assert.equal(limparBarraN('Se possivel,\\nno Mestre'), 'Se possivel,\nno Mestre');
assert.equal(limparBarraN('a\\\\nb'), 'a\nb');
assert.equal(limparBarraN('a\\rb\\tc'), 'a\nb c');
assert.equal(limparBarraN('sem escape'), 'sem escape');
assert.equal(limparBarraN('caminho C:\\\\pasta'), 'caminho C:\\pasta');

const [b] = normalizeVisionBubbles([{
  text: '様です\\nか', translation: 'Ei,\\nUrl!\\nNao exagera...',
  bbox: { x0: 10, y0: 10, x1: 200, y1: 200 },
  lineBoxes: [{ x0: 20, y0: 20, x1: 60, y1: 180 }],
}], 26);
assert.ok(!b.translation.includes('\\n'), b.translation);
assert.ok(!b.text.includes('\\n'), b.text);

const linhas = wrapMangaMeasuredLines('pelos proximos 100\\nanos seremos',
  400, t => t.length * 10);
assert.ok(linhas.every(l => !l.includes('\\')), linhas.join('|'));
assert.equal(mangaDedupSfxTranslation('Uaa!\\nUaa!'), 'Uaa!');
console.log('print1823-barra-n-1348 ok');
