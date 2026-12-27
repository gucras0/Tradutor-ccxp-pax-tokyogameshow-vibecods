import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Ramo savage-worlds juntado ao master do fork (PR #1, merge e876c7e):
// bandeja Traco Savage Worlds. Pages da copia ainda 404 na conferencia;
// campo G15/dois aparelhos NAO PROVADO.
const pagina = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('bandeja Savage Worlds no master do fork', () => {
  assert.match(pagina, /Traço Savage Worlds/);
  assert.match(pagina, /master/);
  assert.match(pagina, /e876c7e/);
  assert.match(pagina, /Dado Selvagem/);
  assert.match(pagina, /falha crítica/);
  assert.match(pagina, /coringa manual|botão manual/);
});
test('limites honestos', () => {
  assert.match(pagina, /NÃO PROVADO/);
  assert.match(pagina, /404|não abriu|ainda não/);
  assert.doesNotMatch(pagina, /busca no fork por SWADE\/Savage deu zero/);
});
console.log('togetherness savage merge ok');
