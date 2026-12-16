// 1.1.176: promo code Muse discreto no rodapé, texto autorizado pelo
// Gustavo, código literal sem traduzir e sem link inventado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const footer = index.match(/<footer>.*<\/footer>/)?.[0] || '';
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(footer.includes('v' + V), 'rodapé sem v' + V);
assert.ok(footer.includes('<span class=notranslate translate=no>promo code muse inscreva assim até quarenta e oito horas: LIEYSY</span>'), 'promo discreto ausente/alterado no rodapé');
assert.equal((index.match(/LIEYSY/g) || []).length, 1, 'código uma vez só, discreto');
assert.ok(Buffer.byteLength(index) < 11950, 'index enxuto: ' + Buffer.byteLength(index)); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
console.log('promo muse 1.1.176: rodapé discreto ok');
