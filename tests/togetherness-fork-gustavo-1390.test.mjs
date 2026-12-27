import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// 27/12/2026: Gustavo fez o fork e mandou o link
// https://github.com/gucras0/togetherness (HEAD 234c8d4, mesmo do autor).
// A pagina aponta para a copia dele: tenta o Pages da copia e, se ainda
// nao abrir, cai nomeado para a mesa hospedada pelo autor, sem fingir.
const pagina = () => readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('togetherness: fork do Gustavo confirmado e pagina apontando para a copia dele', () => {
  const h = pagina();
  assert.match(h, /https:\/\/github\.com\/gucras0\/togetherness/);
  assert.match(h, /https:\/\/gucras0\.github\.io\/togetherness\/index\.html/);
  assert.match(h, /c.pia do Gustavo/i);
  assert.doesNotMatch(h, /ainda não foi criado/);
  assert.doesNotMatch(h, /Create fork/);
});
test('togetherness: reserva honesta para a mesa do autor se o Pages da copia nao abrir', () => {
  const h = pagina();
  assert.match(h, /https:\/\/sjbrown\.github\.io\/togetherness\/index\.html/);
  assert.match(h, /AGPL/);
  assert.match(h, /sjbrown/);
  assert.match(h, /234c8d4/);
});
