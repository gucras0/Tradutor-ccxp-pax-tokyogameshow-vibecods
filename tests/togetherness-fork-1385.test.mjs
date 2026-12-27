import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// 26/12/2026 noite: Gustavo "poe sim, poe a forca inteira, vamos ver".
// Fork pelo conector: 403 Resource not accessible by integration.
// Caminho seguro: pagina propria que abre a mesa inteira do autor
// (beta hospedada por ele) + link de um toque para o fork na conta
// do Gustavo. Copia para dentro do repositorio NAO feita.
const pagina = () => readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('togetherness: mesa inteira do autor, credito AGPL, fork um toque', () => {
  const h = pagina();
  assert.match(h, /https:\/\/sjbrown\.github\.io\/togetherness\/index\.html/);
  assert.match(h, /https:\/\/github\.com\/sjbrown\/togetherness\/fork/);
  assert.match(h, /AGPL/);
  assert.match(h, /sjbrown/);
  assert.match(h, /234c8d4/);
  assert.match(h, /mesa-livre\.html/);
});
test('mesa-livre liga para a pagina togetherness', () => {
  const m = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
  assert.match(m, /togetherness\.html/);
});
