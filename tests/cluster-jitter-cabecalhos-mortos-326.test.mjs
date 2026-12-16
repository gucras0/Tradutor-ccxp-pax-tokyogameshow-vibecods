// Bibliografia cluster/fila/limite (16/12/2026), próximas etapas:
// jitter explícito sem furar Retry-After, cabeçalhos de limite
// restante (desacelera antes do 429, ausente = null sem inventar),
// fila de mortos nomeada (parte que falha sempre sai da fila quente
// com motivo, sem sumir nem travar o livro) e aging no reparo
// (parte antiga não espera para sempre atrás de reparo novo).
// Mock determinístico, sem rede, sem fichinha.
import assert from 'node:assert/strict';
import { createProject, automateTranslation, translateWithProvider, jitteredWaitMs,
  parseRateLimitHeaders, orderByAging } from '../assets/api.js';

// 1) Jitter: nunca abaixo da base (Retry-After manda), espalha.
{
  assert.equal(jitteredWaitMs(2000, () => 0), 2000, 'jitter zero = base exata');
  const waits = [0, 0.25, 0.5, 0.75, 0.999].map(r => jitteredWaitMs(2000, () => r));
  assert.ok(waits.every(w => w >= 2000), 'jitter nunca fura Retry-After: ' + waits);
  assert.equal(new Set(waits).size, waits.length, 'jitter espalha as voltas: ' + waits);
  assert.ok(Math.max(...waits) <= 2500, 'jitter tem teto de 25% da base: ' + waits);
  assert.equal(jitteredWaitMs(0, () => 0.5), 0, 'base zero continua zero');
  console.log('ok jitter sem furar Retry-After', waits);
}

// 2) Cabeçalhos de limite: lê restante/reset; ausente = null.
{
  const resp = { headers: { get: h => ({
    'x-ratelimit-remaining-requests': '0',
    'x-ratelimit-remaining-tokens': '1200',
    'x-ratelimit-reset-requests': '6s',
    'x-ratelimit-reset-tokens': '1m30s' })[h.toLowerCase()] ?? null } };
  const info = parseRateLimitHeaders(resp);
  assert.equal(info.remainingRequests, 0);
  assert.equal(info.remainingTokens, 1200);
  assert.equal(info.resetMs, 6000, 'reset-requests 6s vira ms');
  const sem = parseRateLimitHeaders({ headers: { get: () => null } });
  assert.deepEqual(sem, { remainingRequests: null, remainingTokens: null, resetMs: null },
    'sem cabeçalho = null, número nunca inventado');
  const generico = parseRateLimitHeaders({ headers: { get: h => ({
    'x-ratelimit-remaining': '3', 'x-ratelimit-reset': '30' })[h.toLowerCase()] ?? null } });
  assert.equal(generico.remainingRequests, 3, 'cabeçalho genérico também lê');
  assert.equal(generico.resetMs, 30000, 'reset em segundos vira ms');
  console.log('ok cabeçalhos de limite', info, generico);
}

// 3) Aging: quem esperou mais rodadas passa na frente.
{
  const items = [{ index: 0, crit: 3 }, { index: 1, crit: 1 }, { index: 2, crit: 1 }];
  const waited = new Map([[1, 3]]); // parte 2 esperou 3 rodadas
  const order = orderByAging(items, waited).map(i => i.index);
  assert.equal(order[0], 1, 'parte antiga (1 crit + 3 esperas) passa a nova de 3 crit: ' + order);
  const semEspera = orderByAging(items, new Map()).map(i => i.index);
  assert.equal(semEspera[0], 0, 'sem espera, crítico manda como antes: ' + semEspera);
  console.log('ok aging reparo', order, semEspera);
}

const page = (i, rep = 80) => `Pagina ${i} texto suficiente para traduzir conferir numero ${i}. `.repeat(rep);
const oaOk = (text, headers = {}) => ({ ok: true, status: 200,
  headers: { get: h => headers[h.toLowerCase()] ?? null },
  json: async () => ({ choices: [{ message: { content: text }, finish_reason: 'stop' }] }) });
const pronto = 'Parte pronta guardada, nao refazer. ' + 'palavra '.repeat(80);

// 4) Jitter no caminho real: 429 com Retry-After 2s, duas partes,
//    esperas >= 2000 e diferentes entre si (random injetado).
{
  const pr = createProject({ pages: Array.from({ length: 8 }, (_, i) => page(i + 1)), glossary: [] });
  assert.equal(pr.parts.length, 3);
  pr.parts[0].translation = pronto; pr.parts[0].status = 'conferida';
  const sleeps = [];
  let calls = 0;
  const seq = [0, 0.9, 0.1, 0.5];
  await automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'openrouter', apiKey: 'o1', concurrency: 1, maxFixRounds: 0,
    randomImpl: () => seq.shift() ?? 0,
    sleepImpl: async ms => { sleeps.push(ms); },
    fetchImpl: async () => {
      calls++;
      if (calls <= 2) return { ok: false, status: 429,
        headers: { get: h => /retry-after/i.test(h) ? '2' : null },
        json: async () => ({ error: { message: 'limit' } }) };
      return oaOk('Traduzido depois da espera com texto suficiente. ' + 'palavra '.repeat(80)); } });
  const waited = sleeps.reduce((n, ms) => n + ms, 0);
  assert.ok(waited >= 2000 && waited <= 2600,
    'onda espera Retry-After + jitter, sem furar nem dobrar: ' + waited + ' sleeps=' + sleeps);
  assert.equal(pr.parts[0].translation, pronto, 'pronta não refeita');
  assert.equal(pr.parts.filter(p => p.translation).length, 3, 'retomou e fechou');
  console.log('ok jitter onda real', { calls, waited, sleeps });
  // Chamada direta com retry interno: esperas diferentes, >= base.
  const directSleeps = []; let directCalls = 0;
  const seq2 = [0, 0.9];
  const out = await translateWithProvider({ provider: 'openrouter', apiKey: 'o1',
    prompt: 'traduza', maxRetries: 2, randomImpl: () => seq2.shift() ?? 0,
    sleepImpl: async ms => { directSleeps.push(ms); },
    fetchImpl: async () => { directCalls++;
      if (directCalls <= 2) return { ok: false, status: 429,
        headers: { get: h => /retry-after/i.test(h) ? '2' : null },
        json: async () => ({ error: { message: 'limit' } }) };
      return oaOk('Texto traduzido direto com tamanho suficiente.'); } });
  assert.match(out, /Texto traduzido direto/);
  assert.equal(directSleeps.length, 2, 'duas esperas de retry: ' + directSleeps);
  assert.ok(directSleeps.every(w => w >= 2000), 'retry nunca fura Retry-After: ' + directSleeps);
  assert.notEqual(directSleeps[0], directSleeps[1], 'jitter espalha: ' + directSleeps);
  console.log('ok jitter retry direto', directSleeps);
}

// 5) Cabeçalho remaining=0 desacelera: chave A avisa limite zerado
//    com reset, próxima parte vai pra chave B sem tomar 429.
{
  const pr = createProject({ pages: Array.from({ length: 8 }, (_, i) => page(i + 1)), glossary: [] });
  pr.parts[0].translation = pronto; pr.parts[0].status = 'conferida';
  let a = 0, b = 0;
  await automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'sambanova', apiKey: 'a1', concurrency: 1, maxFixRounds: 0,
    keyPool: [{ provider: 'sambanova', apiKey: 'a1' }, { provider: 'openrouter', apiKey: 'b1' }],
    sleepImpl: async () => {},
    fetchImpl: async (url, init) => {
      const auth = init?.headers?.Authorization || '';
      if (auth.includes('a1')) { a++;
        return oaOk('Traduzido pela chave A com texto suficiente. ' + 'palavra '.repeat(80),
          { 'x-ratelimit-remaining-requests': '0', 'x-ratelimit-reset-requests': '60s' }); }
      b++;
      return oaOk('Traduzido pela chave B com texto suficiente. ' + 'palavra '.repeat(80)); } });
  assert.equal(a, 1, 'chave A com restante 0 não recebe a próxima parte');
  assert.equal(b, 1, 'chave B assume antes do 429');
  assert.equal(pr.parts.filter(p => p.translation).length, 3);
  console.log('ok cabeçalho desacelera antes do 429', { a, b });
}

// 6) Fila de mortos: parte que falha sempre (400 de conteúdo) sai
//    nomeada, resto traduz, pronta intacta, erro diz a fila.
{
  const pr = createProject({ pages: Array.from({ length: 8 }, (_, i) => page(i + 1)), glossary: [] });
  pr.parts[0].translation = pronto; pr.parts[0].status = 'conferida';
  let calls = 0;
  await assert.rejects(automateTranslation(pr, { targetLanguage: 'português brasileiro',
    provider: 'openrouter', apiKey: 'o1', concurrency: 1, maxFixRounds: 0,
    sleepImpl: async () => {},
    fetchImpl: async (url, init) => {
      calls++;
      const body = String(init?.body || '');
      if (body.includes('Pagina 5')) return { ok: false, status: 400,
        headers: { get: () => null },
        json: async () => ({ error: { message: 'content refused by policy' } }) };
      return oaOk('Traduzido com texto suficiente para conferir. ' + 'palavra '.repeat(80)); } }),
    /fila de mortos/i, 'erro final nomeia a fila de mortos');
  assert.equal(pr.parts[0].translation, pronto, 'pronta não refeita');
  assert.ok(Array.isArray(pr.filaMortos) && pr.filaMortos.length === 1,
    'fila de mortos nomeada no projeto: ' + JSON.stringify(pr.filaMortos));
  assert.ok(pr.filaMortos[0].part >= 2 && pr.filaMortos[0].motivo,
    'morto com parte e motivo: ' + JSON.stringify(pr.filaMortos));
  assert.ok(pr.parts.some(p => p.translation && p.translation !== pronto),
    'parte boa traduziu, livro não travou inteiro');
  console.log('ok fila de mortos', { calls, filaMortos: pr.filaMortos });
}
console.log('cluster-jitter-cabecalhos-mortos-326 ok');
