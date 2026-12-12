// Nemotron patches A/B/C contra 1.1.231, só o provado:
// A recusado: isFatal não marca disabledReason (quem marca é
// error.quotaDaily); 429 continua não-fatal p/ reparo virar pendente.
// B estreitado: 429 sem details mas mensagem diz per day/daily quota
// classifica quotaDaily; "quota" genérico/per minute NÃO classifica
// (regex largo da Nemotron desligaria chave em limite temporário).
// C recusado: guarda fatalFailure já existe antes do cursor++ e
// pending.unshift duplicaria parte (failures já reconstrói a onda).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isFatalProviderError, parseGeminiErrorDetails, translateWithProvider } from '../assets/api.js';

assert.equal(isFatalProviderError({ status: 429, message: 'quota per day exceeded' }), false,
  'A: 429 não é fatal global');
assert.equal(parseGeminiErrorDetails({ error: { code: 429, status: 'RESOURCE_EXHAUSTED',
  message: 'Quota exceeded for quota metric generate_content_free_tier_requests, limit: 50 per day.' } }).quotaDaily,
  true, 'B: mensagem per day sem details = quota diária');
assert.equal(parseGeminiErrorDetails({ error: { code: 429,
  message: 'Daily quota exceeded for this project.' } }).quotaDaily, true, 'B: daily quota');
assert.equal(parseGeminiErrorDetails({ error: { code: 429,
  message: 'You exceeded your current quota, please check your plan and billing details.' } }).quotaDaily,
  false, 'B estreitado: quota genérico não desliga a chave na sessão');
assert.equal(parseGeminiErrorDetails({ error: { code: 429,
  message: 'Quota exceeded, limit: 15 per minute.' } }).quotaDaily, false, 'per minute é temporário');

const body = { error: { code: 429, status: 'RESOURCE_EXHAUSTED',
  message: 'Quota exceeded, limit: 50 per day.' } };
let calls = 0;
await assert.rejects(translateWithProvider({ provider: 'gemini', apiKey: 'x', prompt: 'oi',
  maxRetries: 2, sleepImpl: async () => {},
  fetchImpl: async () => { calls++; return { ok: false, status: 429,
    headers: { get: () => null }, json: async () => body,
    clone() { return { json: async () => body }; } }; } }),
  e => e.status === 429 && e.quotaDaily === true, 'erro carrega quotaDaily da mensagem');
assert.equal(calls, 1, 'quota diária sem details não martela retry na mesma chave');

const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.ok(api.includes('if (options.signal?.aborted || fatalFailure || cursor >= pending.length) { gateRelease(false); break; }'),
  'C: guarda já existe entre gateAcquire e cursor++');
assert.ok(!api.includes('pending.unshift'), 'C: sem unshift duplicando parte da onda');
console.log('ok auditoria-nemotron-patches-11232');
