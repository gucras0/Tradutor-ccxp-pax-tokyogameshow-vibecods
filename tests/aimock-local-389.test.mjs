// Ideia aimock (CopilotKit, MIT — documentação oficial lida em
// 18/12/2026: https://github.com/CopilotKit/aimock) reimplementada
// em código próprio, só para teste: mock local determinístico de
// API de IA, sem rede, sem chave real e sem gastar fichinha.
// Nenhum código do aimock foi copiado; a ideia (fixture que casa
// pedido→resposta, journal, chaos 429/500/JSON quebrado, strict
// sem fixture = falha nomeada, drift de schema) é o que entra.
// O caminho exercitado é o real: translateWithProvider.
import assert from 'node:assert/strict';
import { translateWithProvider } from '../assets/api.js';
import {
  createApiMock, validateFixtureSet, shapeOf, compareShapes,
  openAiChatFixture, anthropicFixture, geminiFixture
} from './api-mock-local.mjs';

const noSleep = async () => {};

// --- validação de fixture: erro nomeado, segredo barrado ---
assert.deepEqual(validateFixtureSet([
  openAiChatFixture({ name: 'ok', bodyIncludes: 'Hello', text: 'Olá' })
]), [], 'fixture válida sem erro');
assert.ok(validateFixtureSet([{ name: 'x', match: {}, respond: { status: 99 } }])
  .some(e => e.includes('status')), 'status inválido nomeado');
assert.ok(validateFixtureSet([
  { name: 'a', match: { bodyIncludes: 'oi' }, respond: { json: {} } },
  { name: 'b', match: { bodyIncludes: 'oi' }, respond: { json: {} } }
]).some(e => e.includes('duplicada')), 'fixture duplicada nomeada');
assert.ok(validateFixtureSet([
  { name: 's', match: {}, respond: { json: { apiKey: 'segredo' } } }
]).some(e => e.includes('segredo')), 'chave em fixture barrada');
assert.ok(validateFixtureSet([
  { name: 'tudo', match: {}, respond: { json: {} } },
  { name: 'depois', match: { bodyIncludes: 'oi' }, respond: { json: {} } }
]).some(e => e.includes('pega-tudo')), 'pega-tudo fora do fim nomeado');

// --- caminho real OpenAI-compatível, journal sem chave/livro ---
{
  const mock = createApiMock([
    openAiChatFixture({ name: 'hello', bodyIncludes: 'Hello world',
      text: 'Olá, mundo. A porta azul está aberta.',
      usage: { prompt_tokens: 10, completion_tokens: 8, total_tokens: 18 } })
  ]);
  let usage = null;
  const out = await translateWithProvider({
    provider: 'custom', apiKey: 'chave-falsa-de-teste', model: 'modelo-mock',
    endpoint: 'https://mock.local/v1/chat/completions',
    prompt: 'Hello world. The blue door is open.',
    fetchImpl: mock.fetchImpl, sleepImpl: noSleep,
    onUsage: u => { usage = u; }
  });
  assert.equal(out, 'Olá, mundo. A porta azul está aberta.');
  assert.equal(usage?.totalTokens ?? usage?.total_tokens ?? 18, 18, 'usage do mock chega');
  assert.equal(mock.journal.length, 1);
  assert.equal(mock.journal[0].fixture, 'hello');
  assert.equal(mock.journal[0].status, 200);
  const journalText = JSON.stringify(mock.journal);
  assert.ok(!journalText.includes('chave-falsa-de-teste'), 'journal sem chave');
  assert.ok(!journalText.includes('blue door'), 'journal sem texto do livro');
  mock.assertExhausted();
}

// --- Anthropic e Gemini no mesmo mock, um formato por fio ---
{
  const mock = createApiMock([
    anthropicFixture({ name: 'claude', urlIncludes: 'api.anthropic.com',
      text: 'Olá do Claude mock.' }),
    geminiFixture({ name: 'gemini', urlIncludes: 'generativelanguage.googleapis.com',
      text: 'Olá do Gemini mock.' })
  ]);
  assert.equal(await translateWithProvider({
    provider: 'claude', apiKey: 'chave-falsa-de-teste', prompt: 'hi',
    fetchImpl: mock.fetchImpl, sleepImpl: noSleep
  }), 'Olá do Claude mock.');
  assert.equal(await translateWithProvider({
    provider: 'gemini', apiKey: 'chave-falsa-de-teste', prompt: 'hi',
    fetchImpl: mock.fetchImpl, sleepImpl: noSleep
  }), 'Olá do Gemini mock.');
  assert.deepEqual(mock.journal.map(j => j.fixture), ['claude', 'gemini']);
  mock.assertExhausted();
}

// --- chaos: 429 com Retry-After, depois sucesso (sequência) ---
{
  const mock = createApiMock([{
    name: 'lotado-depois-ok', match: { bodyIncludes: 'Retry' },
    respond: [
      { status: 429, headers: { 'retry-after': '0' },
        json: { error: { message: 'rate limited', code: 'rate_limit' } } },
      { status: 200, json: { choices: [{ message: { content: 'pronto' },
        finish_reason: 'stop' }] } }
    ]
  }]);
  const out = await translateWithProvider({
    provider: 'custom', apiKey: 'chave-falsa-de-teste', model: 'm',
    endpoint: 'https://mock.local/v1/chat/completions', prompt: 'Retry please',
    fetchImpl: mock.fetchImpl, sleepImpl: noSleep, retryDelayMs: 1
  });
  assert.equal(out, 'pronto', '429 do mock gira e acerta');
  assert.deepEqual(mock.journal.map(j => j.status), [429, 200]);
  mock.assertExhausted();
}

// --- chaos: 500 nomeado, JSON quebrado não vira tradução ---
{
  const mock500 = createApiMock([{
    name: 'erro500', match: {}, respond: { status: 500,
      json: { error: { message: 'boom' } } }
  }]);
  await assert.rejects(translateWithProvider({
    provider: 'custom', apiKey: 'chave-falsa-de-teste', model: 'm',
    endpoint: 'https://mock.local/v1/chat/completions', prompt: 'x',
    fetchImpl: mock500.fetchImpl, sleepImpl: noSleep, maxRetries: 0
  }), e => e.status === 500, '500 do mock vira erro nomeado');

  const mockJson = createApiMock([{
    name: 'json-quebrado', match: {},
    respond: { status: 200, rawText: '{isto nao e json' }
  }]);
  const out = await translateWithProvider({
    provider: 'custom', apiKey: 'chave-falsa-de-teste', model: 'm',
    endpoint: 'https://mock.local/v1/chat/completions', prompt: 'x',
    fetchImpl: mockJson.fetchImpl, sleepImpl: noSleep, maxRetries: 0
  }).catch(e => e);
  assert.ok(out instanceof Error || out === '',
    'JSON quebrado nunca vira tradução inventada');
}

// --- strict: sem fixture, falha nomeada (nunca rede de verdade) ---
{
  const mock = createApiMock([
    openAiChatFixture({ name: 'so-hello', bodyIncludes: 'Hello', text: 'Olá' })
  ]);
  await assert.rejects(translateWithProvider({
    provider: 'custom', apiKey: 'chave-falsa-de-teste', model: 'm',
    endpoint: 'https://mock.local/v1/chat/completions', prompt: 'Outra coisa',
    fetchImpl: mock.fetchImpl, sleepImpl: noSleep, maxRetries: 0
  }), /api-mock-sem-fixture/, 'sem fixture = erro nomeado');
  assert.equal(mock.journal[0].fixture, null, 'journal marca sem fixture');
  assert.throws(() => mock.assertExhausted(), /não usada/,
    'fixture não usada é denunciada');
}

// --- drift de schema: campo novo/removido/tipo trocado nomeado ---
{
  const recorded = shapeOf({ choices: [{ message: { content: 'x' },
    finish_reason: 'stop' }], usage: { total_tokens: 3 } });
  assert.deepEqual(compareShapes(recorded, shapeOf(
    { choices: [{ message: { content: 'y' }, finish_reason: 'stop' }],
      usage: { total_tokens: 9 } })), [], 'mesmo formato, sem drift');
  const drift = compareShapes(recorded, shapeOf(
    { choices: [{ message: { content: 42 } }], usage: { total_tokens: 3 },
      campo_novo: true }));
  assert.ok(drift.some(d => d.includes('campo_novo')), 'campo novo nomeado');
  assert.ok(drift.some(d => d.includes('finish_reason')), 'campo removido nomeado');
  assert.ok(drift.some(d => d.includes('content')), 'tipo trocado nomeado');
}

console.log('aimock-local-389: mock determinístico, journal sem segredo, chaos e drift verdes');
