import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
const tog = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('ABRIR A MESA nao vai para o fork Pages 404', () => {
  assert.doesNotMatch(tog, /href="https:\/\/gucras0\.github\.io\/togetherness/);
  assert.match(tog, /ABRIR A MESA/);
  assert.match(tog, /mesa-livre\.html\?v=1\.2\.150&3d=1/);
  assert.match(tog, /sjbrown\.github\.io\/togetherness/);
  assert.match(tog, /404/);
});
test('fundo verde de volta, sem infinity branco', () => {
  assert.match(mesa, /fundo verde/);
  assert.doesNotMatch(mesa, /infinity branco/);
});
test('3D de campo: botao flutuante ligado na abertura e efeito visivel', () => {
  // handler do flutuante registrado fora do clique do b3d
  assert.match(mesa, /\$\("f3d"\)\.onclick=\(\)=>alternar3d\(\)/);
  assert.match(mesa, /function alternar3d/);
  assert.match(mesa, /perspectiva3d/);
  assert.match(mesa, /3d=1|get\("3d"\)/);
});
console.log('mesa 404 verde 3d ok');
