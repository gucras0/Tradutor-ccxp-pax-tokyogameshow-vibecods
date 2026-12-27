import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Bandeja Savage no master do fork (merge e876c7e) segue no fork;
// pagina KISS so botoes (1395). Campo NAO PROVADO.
const pagina = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('botao mesa e fork', () => {
  assert.match(pagina, /ABRIR A MESA/);
  assert.match(pagina, /github\.com\/gucras0\/togetherness/);
});
console.log('togetherness savage merge ok');
