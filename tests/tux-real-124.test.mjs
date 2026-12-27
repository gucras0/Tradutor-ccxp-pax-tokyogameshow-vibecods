import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const base = new URL('../', import.meta.url).pathname;
const read = p => readFileSync(base + p, 'utf8');
// Fonte real Afrikalan dentro do site, nao reimplementacao
for (const f of ['tuxmath-js/game.html','tuxmath-js/index-pt.html','tuxmath-js/js/game.js','tuxmath-js/js/mathcards.js','tuxmath-js/js/levels.js','tuxmath-js/COPYING','tuxmath-js/README.md','tuxmath-js/bluetooth-seis.js']) assert.ok(existsSync(base+f), f);
assert.match(read('tuxmath-js/js/game.js'), /Julien Marin|projet Afrikalan/i);
assert.match(read('tuxmath-js/COPYING'), /GNU AFFERO GENERAL PUBLIC LICENSE/);
assert.match(read('tuxmath-js/game.html'), /bluetooth-seis\.js/);
assert.match(read('tuxmath-js/bluetooth-seis.js'), /getGamepads/);
assert.match(read('tux-math.html'), /tuxmath-js\/index-pt\.html/);
assert.equal(read('versao.txt').trim(), '1.2.120');
console.log('tux-real-124 ok');
