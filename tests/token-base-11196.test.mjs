// 1.1.199: Google IA tokens — baseline por unidade + filtro de
// não-traduzível atrás de tradutor-token-base-v1 desligada. Economia só
// com antes/depois na mesma unidade, retries somados e gabarito.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokenBaseEnabled, normalizeUsage, createTokenBaseline,
  tokenBaselineVerdict, formatTokenBaseline } from '../assets/token-base.js';
import { createProject, automateTranslation, translateWithProvider,
  sseDelta } from '../assets/api.js';

assert.equal(tokenBaseEnabled(''), false);
assert.equal(tokenBaseEnabled('?tokenbase=1'), true);
assert.equal(tokenBaseEnabled('?tokenbase=0', '1'), false);
assert.equal(tokenBaseEnabled('', '1'), true);

// Usage de cada família, sem inventar ausente.
assert.deepEqual(normalizeUsage({ promptTokenCount: 100, candidatesTokenCount: 40,
  cachedContentTokenCount: 30, thoughtsTokenCount: 5, totalTokenCount: 145 }),
  { inputTokens: 100, outputTokens: 40, usageIncomplete: false, cachedTokens: 30, cacheWriteTokens: null, thinkingTokens: 5, thinkingInOutput: false, totalTokens: 145 });
assert.deepEqual(normalizeUsage({ prompt_tokens: 100, completion_tokens: 40,
  total_tokens: 140, prompt_tokens_details: { cached_tokens: 25 } }),
  { inputTokens: 100, outputTokens: 40, usageIncomplete: false, cachedTokens: 25, cacheWriteTokens: null, thinkingTokens: null, thinkingInOutput: false, totalTokens: 140 });
assert.deepEqual(normalizeUsage({ input_tokens: 70, output_tokens: 40,
  cache_read_input_tokens: 30, cache_creation_input_tokens: 10 }),
  { inputTokens: 110, outputTokens: 40, usageIncomplete: false, cachedTokens: 30, cacheWriteTokens: 10, thinkingTokens: null, thinkingInOutput: false, totalTokens: 150 });
assert.equal(normalizeUsage({ input_tokens: 2000, output_tokens: 100,
  input_tokens_details: { cached_tokens: 1024, cache_write_tokens: 512 } }).cacheWriteTokens, 512);
assert.equal(normalizeUsage(null), null);
assert.equal(normalizeUsage({}), null);

// SSE: usage Anthropic/OpenAI entra; sem usage continua null.
assert.equal(sseDelta('anthropic', { type: 'message_delta',
  delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 9 } }).usage.outputTokens, 9);
assert.equal(sseDelta('openai', { choices: [], usage: { prompt_tokens: 3,
  completion_tokens: 2, total_tokens: 5 } }).usage.totalTokens, 5);

// Baseline soma sucesso + falha/retry; usage ausente é desconhecido.
{
  const b = createTokenBaseline();
  b.record({ unit: 1, provider: 'gemini', usage: { promptTokens: 100, outputTokens: 40, cachedTokens: 10, thinkingTokens: null, totalTokens: 140 }, ok: true });
  b.record({ unit: 1, provider: 'gemini', usage: null, ok: false });
  b.recordSkip(2, 'branco'); b.recordSkip(3, 'duplicata-exata'); b.recordSkip(4, 'ja-gravada');
  b.markQuality(1, true);
  const s = b.summary();
  assert.equal(s.attempts, 2); assert.equal(s.failedAttempts, 1);
  assert.equal(s.usageKnown, 1); assert.equal(s.usageUnknown, 1);
  assert.equal(s.totalTokens, 140); assert.equal(s.cachedTokens, 10);
  assert.equal(s.skipped, 3); assert.equal(s.qualityOk, 1);
  assert.match(formatTokenBaseline(s), /tentativas=2/);
  assert.doesNotMatch(formatTokenBaseline(s), /livro|chave|sk-/i);
  // Veredito: gasto menor com qualidade menor reprova; sem queda
  // de gasto não é economia; usage desconhecido não prova.
  const antes = { totalTokens: 200, usageUnknown: 0, qualityOk: 1, qualityBad: 0 };
  assert.equal(tokenBaselineVerdict(antes, { totalTokens: 140, usageUnknown: 0, qualityOk: 1, qualityBad: 0 }).economy, true);
  assert.equal(tokenBaselineVerdict(antes, { totalTokens: 140, usageUnknown: 0, qualityOk: 0, qualityBad: 1 }).economy, false);
  assert.equal(tokenBaselineVerdict(antes, { totalTokens: 200, usageUnknown: 0, qualityOk: 1, qualityBad: 0 }).economy, false);
  assert.equal(tokenBaselineVerdict(antes, { totalTokens: 140, usageUnknown: 1, qualityOk: 1, qualityBad: 0 }).economy, false);
}

// Mock sem rede: branco + duplicata exata = 0 chamadas nelas;
// página normal mede usage real devolvido; Retomar não regasta.
{
  const texto = 'She checked the Ward Stone twice at 04:15 and closed the gate before the rain came over the hill. '.repeat(8);
  const pages = ['', texto, texto];
  let calls = 0;
  const fetchImpl = async () => { calls++;
    return { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text:
        'Ela conferiu a Pedra de Vigia duas vezes às 04:15 e fechou o portão antes da chuva sobre a colina. '.repeat(8) }] } }],
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 60,
          cachedContentTokenCount: 20, totalTokenCount: 180 } }) }; };
  const project = createProject({ pages, pagesPerPart: 1, glossary: [{ original: 'Ward Stone', translation: 'Pedra de Vigia' }] });
  const r = await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'português brasileiro', concurrency: 1, fetchImpl,
    maxFixRounds: 0, tokenBase: true });
  assert.equal(calls, 1, 'branco/duplicata não chamam IA');
  assert.equal(r.metrics.tokenBase.attempts, 1);
  assert.equal(r.metrics.tokenBase.inputTokens, 120);
  assert.equal(r.metrics.tokenBase.outputTokens, 60);
  assert.equal(r.metrics.tokenBase.cachedTokens, 20);
  assert.ok(r.metrics.tokenBase.skipped >= 2, JSON.stringify(r.metrics.tokenBase));
  // Retomar: tudo gravado, zero chamada nova.
  const r2 = await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'português brasileiro', concurrency: 1, fetchImpl,
    maxFixRounds: 0, tokenBase: true });
  assert.equal(calls, 1, 'Retomar não regasta');
  assert.equal(r2.metrics.tokenBase.attempts, 0);
  assert.ok(r2.metrics.tokenBase.skipped >= 2);
}

// Restrito: zero saída, inclusive contagem remota.
{
  let calls = 0;
  const project = createProject({ pages: ['Texto secreto para traduzir com calma e atenção. '.repeat(8)],
    glossary: [], restricted: true });
  await assert.rejects(automateTranslation(project, { provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => { calls++; throw new Error('não devia sair'); },
    maxFixRounds: 0, tokenBase: true }), /restrito|local/i);
  assert.equal(calls, 0);
}

// Usage OpenAI-compatível chega ao onUsage (antes só Gemini, e o
// call.onUsage nem existia: usage real se perdia).
{
  let seen = null;
  const out = await translateWithProvider({ provider: 'chatgpt', apiKey: 'x',
    prompt: 'oi', onUsage: u => { seen = u; },
    fetchImpl: async () => ({ ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ choices: [{ message: { content: 'olá' } }],
        usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 } }) }) });
  assert.equal(out, 'olá'); assert.equal(seen.totalTokens, 12);
}

// Fiação: flag no basico, baseline no api, sem inflar prompt p/ cache.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(basico, /tradutor-token-base-v1|tokenBaseEnabled/);
assert.match(api, /createTokenBaseline/);
assert.doesNotMatch(api, /inflar|encher o prompt/i, 'não inflar prompt para cache');
console.log('token-base-11196 ok');
