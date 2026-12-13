// Frente 1 (missão Jules): dispatcher mesmo orçamento de fetch.
// Vermelho v1.1.240: consenso filtrava só disabled (cooldown/inflight
// furavam), allSettled engolia fetch-budget, hedge contava disparo
// sem orçamento, reparo não reconferia cooldown, contava aiCalls em
// fetch-budget sem fetch e não passava quotaDaily ao onKeyFailure.
// Livro sem fetchBudget continua intocado (regressão no fim).
import assert from 'node:assert/strict';
import { createProject, automateTranslation, verifyFixLoop,
  dispatcherEligible, consensusCandidates } from '../assets/api.js';

const st = (o = {}) => ({ disabled: false, cooldownUntil: 0, inflight: 0,
  aimd: 2, failures: 0, emaMs: 100, ...o });
const now = Date.now();
// Elegibilidade única: morta/cooldown/saturada fora; viva dentro.
assert.equal(dispatcherEligible(st(), now), true);
assert.equal(dispatcherEligible(st({ disabled: true }), now), false, 'disabled fora');
assert.equal(dispatcherEligible(st({ cooldownUntil: now + 60000 }), now), false, 'cooldown fora');
assert.equal(dispatcherEligible(st({ inflight: 2, aimd: 2 }), now), false, 'saturada fora');
assert.equal(dispatcherEligible(st({ inflight: 1, aimd: 2 }), now), true);
// Consenso: só elegíveis, teto 2, e nunca além do orçamento restante.
{
  const pool = [{ provider: 'gemini', apiKey: 'g0' }, { provider: 'sambanova', apiKey: 's0' },
    { provider: 'nvidia', apiKey: 'n0' }, { provider: 'groq', apiKey: 'q0' }];
  const stats = [st(), st({ cooldownUntil: now + 60000 }), st({ disabled: true }), st()];
  assert.deepEqual(consensusCandidates(pool, stats, 0, null, now).map(e => e.poolIndex), [3],
    'cooldown+disabled fora do consenso');
  assert.deepEqual(consensusCandidates(pool, [st(), st(), st(), st()], 0,
    { remaining: 1, used: 0 }, now).map(e => e.poolIndex), [1], 'orçamento limita candidatos');
  assert.deepEqual(consensusCandidates(pool, [st(), st(), st(), st()], 0,
    { remaining: 0, used: 4 }, now), [], 'sem orçamento, sem candidato');
}

const keyOf = (url, opts = {}) => {
  const h = opts.headers || {};
  return h['x-goog-api-key'] || String(h.Authorization || '').replace(/^Bearer /, '') || '?';
};
const okReply = (url, text) => String(url).includes('generativelanguage')
  ? { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
  : { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ choices: [{ message: { content: text } }] }) };
const srcPart = n => `<!-- página ${n} -->\n` +
  `The brave knight crossed the wide river and found the old castle gate open wide. `.repeat(6);
const trPart = n => `<!-- página ${n} -->\n` +
  `O cavaleiro valente atravessou o rio largo e achou o portão do castelo antigo aberto. `.repeat(6);

// Consenso com orçamento=1: primária consome, outros NÃO despacham,
// e o esgotamento fica dito no relatório (não engolido no allSettled).
{
  const calls = [];
  const fetchImpl = async (url, opts) => { calls.push(keyOf(url, opts));
    return okReply(url, trPart(1) + ' 12345678901234567890'); };
  const project = createProject({ pages: [srcPart(1) + ' 12345678901234567890'], glossary: [] });
  const fetchBudget = { remaining: 1, used: 0 };
  const out = await automateTranslation(project, { provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }, { provider: 'sambanova', apiKey: 's0' },
      { provider: 'nvidia', apiKey: 'n0' }],
    targetLanguage: 'português brasileiro', fetchImpl, fetchBudget,
    consensus: true, maxFixRounds: 0, sleepImpl: async () => {} });
  console.log('frente1 consenso', { calls, budget: fetchBudget,
    report: out.metrics.consensus });
  assert.equal(calls.length, 1, 'consenso sem orçamento não fetcha: ' + calls);
  assert.equal(fetchBudget.used, 1);
  assert.equal(out.metrics.consensus?.budgetExhausted, true,
    'fetch-budget do consenso dito, não engolido');
  assert.ok(project.parts[0].translation, 'primária pronta');
}

// Hedge com orçamento=1 e primária lenta: timer não dispara sem ficha.
{
  const calls = [];
  const fetchImpl = async (url, opts) => { calls.push(keyOf(url, opts));
    await new Promise(r => setTimeout(r, 40)); return okReply(url, trPart(1)); };
  const project = createProject({ pages: [srcPart(1)], glossary: [] });
  const fetchBudget = { remaining: 1, used: 0 };
  const out = await automateTranslation(project, { provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }, { provider: 'sambanova', apiKey: 's0' }],
    targetLanguage: 'português brasileiro', fetchImpl, fetchBudget,
    hedge: true, hedgeDelayMs: 1, maxFixRounds: 0, sleepImpl: async () => {} });
  console.log('frente1 hedge', { calls, hedges: out.metrics.hedges, budget: fetchBudget });
  assert.equal(calls.length, 1, 'hedge sem orçamento não fetcha');
  assert.equal(out.metrics.hedges, 0, 'hedge que não saiu não conta');
}

// Reparo: chave em cooldown nunca chama; viva assume.
{
  const project = createProject({ pages: [srcPart(1)], pdfName: 'x.pdf' });
  project.parts[0].translation = project.parts[0].source; // cópia = crítico
  const calls = [];
  const fetchImpl = async (url, opts) => { calls.push(keyOf(url, opts));
    return okReply(url, trPart(1)); };
  const r = await verifyFixLoop(project, { provider: 'sambanova', apiKey: 's0', fetchImpl,
    targetLanguage: 'português brasileiro', sleepImpl: async () => {},
    keyPool: [{ provider: 'sambanova', apiKey: 's0' }, { provider: 'gemini', apiKey: 'g0' }],
    keyStats: [st({ cooldownUntil: Date.now() + 60000 }), st()] });
  console.log('frente1 reparo-cooldown', { calls, aiCalls: r.aiCalls });
  assert.ok(!calls.includes('s0'), 'reparo não chama chave em cooldown: ' + calls);
  assert.ok(calls.includes('g0'), 'viva assume o reparo');
}
// Reparo com orçamento=0: zero fetch, zero aiCalls, pendente dito.
{
  const project = createProject({ pages: [srcPart(1)], pdfName: 'x.pdf' });
  project.parts[0].translation = project.parts[0].source;
  let calls = 0;
  const fetchImpl = async () => { calls++; throw new Error('não devia chamar'); };
  const r = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'g0', fetchImpl,
    targetLanguage: 'português brasileiro', sleepImpl: async () => {},
    fetchBudget: { remaining: 0, used: 4 },
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }], keyStats: [st()] });
  console.log('frente1 reparo-budget0', { calls, aiCalls: r.aiCalls, pending: project.pendingRepair });
  assert.equal(calls, 0); assert.equal(r.aiCalls, 0, 'sem fetch, sem aiCalls');
  assert.deepEqual(project.pendingRepair, [1], 'parte fica pendente de reparo');
}
// Reparo 429 PerDay: onKeyFailure recebe quotaDaily (pausa a chave).
{
  const project = createProject({ pages: [srcPart(1)], pdfName: 'x.pdf' });
  project.parts[0].translation = project.parts[0].source;
  const seen = [];
  const fetchImpl = async () => ({ ok: false, status: 429, headers: { get: () => null },
    json: async () => ({ error: { message: 'quota per day', details: [
      { '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
        violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }) });
  await verifyFixLoop(project, { provider: 'gemini', apiKey: 'g0', fetchImpl,
    targetLanguage: 'português brasileiro', sleepImpl: async () => {}, repairWaitMs: 0,
    onKeyFailure: f => seen.push(f),
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }], keyStats: [st()] });
  console.log('frente1 reparo-quota', { seen });
  assert.ok(seen.some(f => f.quotaDaily === true), 'quotaDaily chega ao onKeyFailure');
}
// Regressão: livro sem orçamento segue traduzindo (sem teto novo).
{
  const calls = [];
  const fetchImpl = async (url, opts) => { calls.push(keyOf(url, opts));
    return okReply(url, trPart(calls.length)); };
  const project = createProject({ pages: [srcPart(1), srcPart(2).replaceAll('knight', 'sailor').replaceAll('river', 'ocean')], glossary: [], pagesPerPart: 1 });
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl,
    maxFixRounds: 0, sleepImpl: async () => {} });
  assert.equal(project.parts.length, 2);
  assert.ok(project.parts.every(p => p.translation), 'sem orçamento, livro intacto');
  assert.ok(calls.length >= 2, 'sem teto novo: ' + calls);
  console.log('frente1 regressao-sem-orcamento', { calls: calls.length });
}
console.log('ok frente1-dispatcher-orcamento-11241');
