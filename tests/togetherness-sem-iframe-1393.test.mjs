import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Sem iframe (print v1.2.141); pagina KISS so botoes (1395).
const pagina = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('sem iframe, botao direto', () => {
  assert.doesNotMatch(pagina, /<iframe/);
  assert.match(pagina, /ABRIR A MESA/);
});
console.log('togetherness sem iframe ok');
