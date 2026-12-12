// 1.1.176: promo code Muse discreto no rodapé, texto autorizado pelo
// Gustavo, código literal sem traduzir e sem link inventado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const footer = index.match(/<footer>.*<\/footer>/)?.[0] || '';
assert.ok(footer.includes('v1.1.200'), 'rodapé sem v1.1.200');
assert.ok(footer.includes('<span class=notranslate translate=no>promo code muse inscreva assim até quarenta e oito horas: LIEYSY</span>'), 'promo discreto ausente/alterado no rodapé');
assert.equal((index.match(/LIEYSY/g) || []).length, 1, 'código uma vez só, discreto');
assert.ok(Buffer.byteLength(index) < 11000, 'index enxuto: ' + Buffer.byteLength(index));
console.log('promo muse 1.1.176: rodapé discreto ok');
