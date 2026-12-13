import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const m = src.match(/export function progressPctSafe[\s\S]*?\n}\n/);
const progressPctSafe = new Function(m[0].replace('export ', '') + '; return progressPctSafe;')();
test('progressPctSafe nunca lança e devolve inteiro 0–100', () => {
  for (const v of [NaN, Infinity, -Infinity, undefined, null, '', 'x', {}, [], 150, -5, 42.6, '30', 10n, Symbol('s')])
    { const r = progressPctSafe(v); assert.ok(Number.isInteger(r) && r >= 0 && r <= 100, String(typeof v)); }
  assert.equal(progressPctSafe(42.6), 43);
});
test('nenhuma escrita direta de barra sem sanitização', () => {
  const bad = src.split('\n').filter(l => /\$\('barra'\)\.value\s*=/.test(l) && !/progressPctSafe/.test(l));
  assert.deepEqual(bad, []);
});
