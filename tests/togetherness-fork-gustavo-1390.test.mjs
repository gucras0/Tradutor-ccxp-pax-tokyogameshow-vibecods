import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Pagina KISS so botoes (1395); fork/AGPL no rodape. Campo NAO PROVADO.
const pagina = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('botao mesa, fork, AGPL', () => {
  assert.match(pagina, /ABRIR A MESA/);
  assert.match(pagina, /github\.com\/gucras0\/togetherness/);
  assert.match(pagina, /AGPL-3\.0/);
  assert.doesNotMatch(pagina, /<p[ >]/);
});
