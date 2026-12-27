import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// KISS: pagina so com botoes grandes, sem paragrafo de explicacao.
const pagina = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('botao direto mesa que abre', () => {
  assert.match(pagina, /ABRIR A MESA/);
  assert.match(pagina, /sjbrown\.github\.io\/togetherness/);
  assert.match(pagina, /mesa-livre\.html/);
  assert.doesNotMatch(pagina, /<iframe/);
});
test('sem explicacao', () => {
  assert.doesNotMatch(pagina, /<p[ >]/);
  assert.ok(pagina.length < 2500, pagina.length);
});
console.log('togetherness kiss ok');
