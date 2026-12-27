import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
const tog = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('explosoes e cone com textura propria, sem arte oficial', () => {
  assert.match(mesa, /texturaExplosao/);
  assert.match(mesa, /createRadialGradient/);
  assert.match(mesa, /Explosão Pequena/);
  assert.match(mesa, /Modelo de Cone/);
});
test('nevoa lisa, sem bolinha', () => {
  assert.match(mesa, /nevoaLisa/);
  assert.doesNotMatch(mesa, /bolinha/i);
});
test('togetherness abre mesa que funciona, fork Pages 404 nao e o botao', () => {
  assert.doesNotMatch(tog, /href="https:\/\/gucras0\.github\.io\/togetherness/);
  assert.match(tog, /ABRIR A MESA/);
  assert.match(tog, /sjbrown\.github\.io\/togetherness/);
});
test('configuracao Savage Pathfinder preset', () => {
  assert.match(mesa, /sPathfinder/); assert.match(mesa, /Savage Pathfinder pronto/);
});
console.log('togetherness 3d texturas ok');
