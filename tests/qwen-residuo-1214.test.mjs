import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { promptQwenGguf, limparSaidaQwenGguf, saidaQwenValida } from '../assets/modelo-local.js';

test('prompt Qwen reforçado sem eco', () => {
  const p = promptQwenGguf('こんにちは', { reforco: true });
  assert.match(p, /no Japanese characters/);
  assert.match(p, /previous attempt kept source/);
  assert.match(p, /Translation:$/);
});
test('limpeza e validação resíduo', () => {
  assert.equal(limparSaidaQwenGguf('Translation: "Olá"'), 'Olá');
  assert.equal(saidaQwenValida('こんにちは', 'こんにちは'), false);
  assert.equal(saidaQwenValida('Olá, tudo bem?', 'こんにちは'), true);
  assert.equal(saidaQwenValida('', 'x'), false);
});
test('retry e progresso por balão no código', () => {
  const m = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
  assert.match(m, /nova tentativa reforçada/);
  const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(manga, /balão \$\{balaoLocal\} de \$\{batch\.length\}/);
});
