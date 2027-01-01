import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
const tog = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('ABRIR A MESA nao vai para o fork Pages 404', () => {
  assert.doesNotMatch(tog, /href="https:\/\/gucras0\.github\.io\/togetherness/);
  assert.match(tog, /ABRIR A MESA/);
  assert.match(tog, /mesa-livre\.html\?v=1\.2\.161"/); assert.doesNotMatch(tog, /&3d=1/);
  assert.match(tog, /sjbrown\.github\.io\/togetherness/);
  assert.match(tog, /404/);
});
test('fundo verde de volta, sem infinity branco', () => {
  assert.match(mesa, /fundo verde/);
  assert.doesNotMatch(mesa, /infinity branco/);
});
test('2D de campo: foto flutuante ligada na abertura, sem 3D', () => {
  assert.match(mesa, /\$\("fFoto"\)\.onclick/);
  assert.match(mesa, /capture="environment"/);
  assert.doesNotMatch(mesa, /alternar3d|perspective:900px/);
});
console.log('mesa 404 verde 3d ok');
