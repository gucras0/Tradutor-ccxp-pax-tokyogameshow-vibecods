import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { normalizeUsage, tokenCostSummary } from '../assets/token-base.js';

const check = (source, translation) => semanticContrastCheck({
  source, translation, sourceLanguage: 'en', targetLanguage: 'pt' });

test('LIC-267 qualidade: vivo/morto e quente/frio exatos, sem prefixo solto', () => {
  assert.ok(check('The man is alive', 'O homem está morto').some(i => /antônimo/.test(i)));
  assert.deepEqual(check('The man is alive', 'O homem vive'), []);
  assert.ok(check('The man is dead', 'O homem está vivo').some(i => /antônimo/.test(i)));
  assert.ok(check('The soup is hot', 'A sopa está fria').some(i => /antônimo/.test(i)));
  assert.ok(check('The soup is cold', 'A sopa está quente').some(i => /antônimo/.test(i)));
  assert.deepEqual(check('The water is hot', 'A água está quente'), []);
  // Prefixo solto acusaria 'vivência'/'mortalidade' como vivo/morto.
  assert.deepEqual(check('The man is alive', 'A vivência do homem é mortalidade pura'), []);
});

test('LIC-267 qualidade: negação acrescentada acusa, negação implícita não', () => {
  assert.ok(check('The door is open', 'A porta não está aberta')
    .some(i => /negação/.test(i)));
  assert.deepEqual(check('The door is open', 'A porta está aberta'), []);
  assert.deepEqual(check('He refused the offer', 'Ele não aceitou a oferta'), []);
  assert.deepEqual(check('Keep out', 'Não entre'), []);
  assert.deepEqual(check('He stayed inside', 'Ele não saiu'), []);
  assert.deepEqual(check('Is the door open?', 'A porta não está aberta?'), []);
});

test('LIC-267 token-base: usage inválido não vira número, zero medido fica', () => {
  assert.equal(normalizeUsage({ promptTokenCount: -5, candidatesTokenCount: 10 }).inputTokens, null);
  assert.equal(normalizeUsage({ promptTokenCount: '', candidatesTokenCount: 10 }).inputTokens, null);
  assert.equal(normalizeUsage({ promptTokenCount: true, candidatesTokenCount: 10 }).inputTokens, null);
  assert.equal(normalizeUsage({ promptTokenCount: 10, candidatesTokenCount: 5,
    thoughtsTokenCount: 0 }).thinkingTokens, 0);
  const price = { inputPer1M: 1, cachePer1M: 1, outputPer1M: 1 };
  assert.equal(tokenCostSummary({ inputTokens: 100, outputTokens: 10, cachedTokens: 800 },
    price, { paidTier: true }).costUSD, null);
  assert.equal(tokenCostSummary({ inputTokens: -100, outputTokens: 10 },
    price, { paidTier: true }).costUSD, null);
  assert.equal(tokenCostSummary({ inputTokens: 100, outputTokens: 10, cachedTokens: 80 },
    price, { paidTier: true }).reason, 'ok');
});
