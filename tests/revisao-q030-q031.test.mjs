// Revisão externa Q-030..Q-031 (1.1.33)
import assert from 'node:assert/strict';
import { sseDelta, readSseStream, translateWithProvider as twp } from '../assets/api.js';

// Q-030: erro inline SSE (OpenAI-compatível e Gemini) não vira vazio
assert.deepEqual(sseDelta('openai', { error: { message: 'quota estourou', code: 429 } }),
  { text: '', error: 'quota estourou', errorStatus: 429 });
assert.equal(sseDelta('gemini', { error: { message: 'modelo indisponível', status: 503 } }).error,
  'modelo indisponível');
assert.equal(sseDelta('openai', { error: 'falha seca' }).error, 'falha seca');
assert.equal(sseDelta('openai', { choices: [{ delta: { content: 'oi' } }] }).text, 'oi');

const sseResponse = payload => ({ ok: true, status: 200,
  headers: { get: () => 'text/event-stream' },
  body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(payload)); c.close(); } }) });
await assert.rejects(
  readSseStream(sseResponse('data: {"error":{"message":"erro real da API","code":400}}\n\n'), 'openai', () => {}),
  /erro real da API/);
// streaming ponta a ponta: mensagem real, não "tradução vazia"
await assert.rejects(twp({ provider: 'custom', apiKey: 'k', model: 'm',
  endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', onToken: () => {},
  fetchImpl: async () => sseResponse('data: {"error":{"message":"sem crédito","code":402}}\n\n') }),
  /sem crédito/);
// erro inline 429 gira pra chave reserva
{
  const calls = [];
  const fetchImpl = async url => { calls.push(url);
    if (calls.length === 1) return sseResponse('data: {"error":{"message":"rate limit","code":429}}\n\n');
    return { ok: true, status: 200, headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'reserva traduziu' }, finish_reason: 'stop' }] }) }; };
  assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
    endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', onToken: () => {}, fetchImpl,
    alternates: [{ provider: 'custom', apiKey: 'k2', model: 'm', endpoint: 'https://b.exemplo.com/v1/chat/completions' }] }),
    'reserva traduziu');
  assert.equal(calls.length, 2);
}

// Q-031: openai/o3* e openai/gpt-5* sem temperature, com max_completion_tokens
for (const model of ['openai/o3-mini', 'openai/gpt-5', 'o3-mini', 'gpt-5-mini']) {
  let body;
  const fetchImpl = async (url, init) => { body = JSON.parse(init.body);
    return { ok: true, status: 200, headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }] }) }; };
  await twp({ provider: 'custom', apiKey: 'k', model,
    endpoint: 'https://openrouter.exemplo.com/v1/chat/completions', prompt: 'x',
    temperature: 0.2, maxTokens: 123, fetchImpl });
  assert.equal(body.temperature, undefined, model + ' não pode receber temperature');
  assert.equal(body.max_completion_tokens, 123, model);
  assert.equal(body.max_tokens, undefined, model);
}
// modelo comum continua com temperature/max_tokens
{
  let body;
  const fetchImpl = async (url, init) => { body = JSON.parse(init.body);
    return { ok: true, status: 200, headers: { get: () => 'application/json' },
      json: async () => ({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }] }) }; };
  await twp({ provider: 'custom', apiKey: 'k', model: 'openai/gpt-4.1-mini',
    endpoint: 'https://openrouter.exemplo.com/v1/chat/completions', prompt: 'x',
    temperature: 0.2, maxTokens: 123, fetchImpl });
  assert.equal(body.temperature, 0.2);
  assert.equal(body.max_tokens, 123);
  assert.equal(body.max_completion_tokens, undefined);
}
console.log('revisão Q-030..Q-031 ok');
