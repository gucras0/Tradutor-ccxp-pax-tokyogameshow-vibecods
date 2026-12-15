import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenBaseline, tokenCostSummary } from '../assets/token-base.js';
import { readFile } from 'node:fs/promises';

test('LIC-270: pensamento misto não some do custo', () => {
  const b = createTokenBaseline();
  // Gemini: pensamento separado da saída.
  b.record({ unit: 1, provider: 'gemini', usage: {
    promptTokenCount: 100, candidatesTokenCount: 10,
    thoughtsTokenCount: 100, totalTokenCount: 210 } });
  // OpenAI-compatível: reasoning já dentro de completion_tokens.
  b.record({ unit: 2, provider: 'openai', usage: {
    prompt_tokens: 100, completion_tokens: 110, total_tokens: 210,
    completion_tokens_details: { reasoning_tokens: 100 } } });
  const s = b.summary();
  assert.equal(s.thinkingTokens, 200);
  assert.equal(s.thinkingBillableTokens, 100);
  assert.equal(s.thinkingInOutput, 'mixed');
  const cost = tokenCostSummary(s,
    { inputPer1M: 0, outputPer1M: 0, thinkingPer1M: 1 },
    { paidTier: true });
  assert.equal(cost.costUSD, 0.0001);
});

test('LIC-270: pensamento só dentro da saída segue sem dobrar', () => {
  const b = createTokenBaseline();
  b.record({ unit: 1, provider: 'openai', usage: {
    prompt_tokens: 100, completion_tokens: 110, total_tokens: 210,
    completion_tokens_details: { reasoning_tokens: 100 } } });
  const s = b.summary();
  assert.equal(s.thinkingBillableTokens, 0);
  assert.equal(s.thinkingInOutput, true);
});

test('LIC-270: diag recebe persisted() real, sem limpar guardado', async () => {
  const src = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(src, /storagePersistedState/);
  assert.match(src, /persisted: storagePersistedState/);
  assert.match(src, /navigator\.storage\?\.persisted\?\.\(\)/);
});
