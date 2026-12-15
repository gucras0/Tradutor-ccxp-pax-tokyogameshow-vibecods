import test from 'node:test';
import assert from 'node:assert/strict';
import { geminiUsage } from '../assets/providers.js';
import { normalizeUsage } from '../assets/token-base.js';
import { hasMeasuredUsage } from '../assets/evidence.js';

// LIC-255: campo ausente no usageMetadata nao vira 0 inventado.
test('geminiUsage sem campo nenhum devolve null, nao zeros', () => {
  assert.equal(geminiUsage({}), null);
  assert.equal(geminiUsage(null), null);
  assert.equal(geminiUsage(undefined), null);
});

test('geminiUsage parcial mantem ausente null e marca incompleto', () => {
  const u = geminiUsage({ promptTokenCount: 120 });
  assert.equal(u.promptTokens, 120);
  assert.equal(u.outputTokens, null);
  assert.equal(u.cachedTokens, null);
  assert.equal(u.thinkingTokens, null);
  assert.equal(u.totalTokens, null);
  assert.equal(u.usageIncomplete, true);
  assert.equal(hasMeasuredUsage(u), false);
  assert.equal(normalizeUsage(u).usageIncomplete, true);
});

test('geminiUsage completo preserva numeros e nao marca incompleto', () => {
  const u = geminiUsage({ promptTokenCount: 120, candidatesTokenCount: 80,
    cachedContentTokenCount: 30, thoughtsTokenCount: 10, totalTokenCount: 210 });
  assert.deepEqual(u, { promptTokens: 120, outputTokens: 80, cachedTokens: 30,
    thinkingTokens: 10, totalTokens: 210, usageIncomplete: false });
  assert.equal(hasMeasuredUsage(u), true);
});
