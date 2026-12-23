import test from 'node:test';
import assert from 'node:assert/strict';
import { embutirProveniencia, extrairProveniencia } from '../assets/esteganografia.js';

test('LSB PNG ida e volta proveniencia sem nome', () => {
  const rgba = new Uint8ClampedArray(64 * 64 * 4).fill(200);
  const msg = 'tradutor-1.2.1 pagina-001';
  embutirProveniencia(rgba, msg);
  assert.equal(extrairProveniencia(rgba), msg);
});
test('sem marca retorna null, nao inventa', () => {
  assert.equal(extrairProveniencia(new Uint8ClampedArray(64 * 64 * 4)), null);
});
