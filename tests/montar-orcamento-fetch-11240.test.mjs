// Montar: cap = orçamento global de fetches reais (não tentativas).
// Vermelho v1.1.239: cap=1 com 30 chaves mortas = 22 fetches.
// Verde: cap=1→1, cap=2→2, cap=3→3, causa original preservada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translateWithProvider } from '../assets/api.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /fetchBudget=\{remaining:cap,used:0\}/, 'Montar cria orçamento = cap');
assert.match(basico, /while\(fetchBudget\.remaining>0\)/, 'loop pelo orçamento, sem 2º contador');
assert.match(basico, /usedProviders/, '1 reserva por provider só no Montar');

const alt = [
  ...Array.from({ length: 19 }, (_, i) => ({ provider: 'gemini', apiKey: 'g' + (i + 1) })),
  ...Array.from({ length: 5 }, (_, i) => ({ provider: 'sambanova', apiKey: 's' + i })),
  ...Array.from({ length: 5 }, (_, i) => ({ provider: 'nvidia', apiKey: 'n' + i })),
];
// filtro igual ao do Montar: 1 reserva por provider
const seen = new Set(['gemini']);
const alternates = alt.filter(e => !seen.has(e.provider) && seen.add(e.provider));

function mock({ sambaAlive = false } = {}) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    const h = opts.headers || {};
    const key = h['x-goog-api-key'] || String(h.Authorization || '').replace(/^Bearer /, '') || '?';
    calls.push(key);
    if (String(url).includes('iam.cloud.ibm.com'))
      return { ok: true, status: 200, headers: { get: () => null },
        json: async () => ({ access_token: 'tok', expires_in: 3600 }) };
    if (String(url).includes('generativelanguage'))
      return { ok: false, status: 429, headers: { get: () => null },
        json: async () => ({ error: { message: 'quota per day', details: [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }) };
    if (sambaAlive && key === 's0')
      return { ok: true, status: 200, headers: { get: () => null },
        json: async () => ({ choices: [{ message: { content: '{"ok":true}' } }] }) };
    throw new TypeError('Failed to fetch');
  };
  return { calls, fetchImpl };
}
async function run(cap, opts = {}) {
  const { calls, fetchImpl } = mock(opts);
  const fetchBudget={remaining:cap,used:0};
  let error = null, reply = null;
  try {
    reply = await translateWithProvider({ provider: 'gemini', apiKey: 'g0', alternates,
      prompt: 'monte', maxTokens: 900, temperature: 0.2, maxRetries: opts.maxRetries ?? 0,
      fetchImpl, fetchBudget, sleepImpl: async () => {} });
  } catch (e) { error = e; }
  return { calls, error, reply, used: fetchBudget.used };
}
const M1 = await run(1);
assert.deepEqual(M1.calls, ['g0']); assert.equal(M1.error?.code, 'rate-limit', 'causa 429 preservada, não fetch-budget');
assert.equal(M1.error?.fetchBudgetExhausted, true);
const M2 = await run(2);
assert.deepEqual(M2.calls, ['g0', 's0']); assert.equal(M2.error?.code, 'network');
const M3 = await run(3);
assert.deepEqual(M3.calls, ['g0', 's0', 'n0']); assert.equal(M3.used, 3);
const M4 = await run(3, { sambaAlive: true });
assert.deepEqual(M4.calls, ['g0', 's0']); assert.ok(M4.reply, 'plano/resposta sem gastar o teto todo');
const M5 = await run(1, { sambaAlive: true });
assert.deepEqual(M5.calls, ['g0'], 'cap=1: reserva não chama');
const M7 = await run(3, { maxRetries: 2 });
assert.equal(M7.calls.length, 3, 'retry interno consome orçamento: ' + M7.calls);
// M8 Watson cap=1 sem cache IAM: IAM come o teto, modelo não sai
{
  const { calls, fetchImpl } = mock();
  let error = null;
  try {
    await translateWithProvider({ provider: 'watson', apiKey: 'w-unica-' + Date.now(), projectId: 'p1',
      prompt: 'monte', maxRetries: 0, fetchImpl, fetchBudget: { remaining: 1, used: 0 },
      sleepImpl: async () => {} });
  } catch (e) { error = e; }
  assert.equal(calls.length, 1, 'só IAM'); assert.equal(error?.code, 'fetch-budget');
}
console.log('ok montar-orcamento-fetch-11240', { M1: M1.calls, M2: M2.calls, M3: M3.calls, M4: M4.calls, M7: M7.calls });
// P0 concorrência: orçamento compartilhado, 4 primárias, cap=3 → 3 fetches
{
  const { calls, fetchImpl } = mock();
  const fetchBudget = { remaining: 3, used: 0 };
  const rs = await Promise.allSettled([0,1,2,3].map(i =>
    translateWithProvider({ provider: 'gemini', apiKey: 'g'+i, prompt: 'x', maxRetries: 0,
      fetchImpl, fetchBudget, sleepImpl: async () => {} })));
  assert.equal(calls.length, 3, 'concorrência não fura orçamento: ' + calls);
  assert.ok(rs.every(r => r.status === 'rejected'));
}
// Regressão livro sem orçamento: cadeia segue girando (não trava em 1)
{
  const { calls, fetchImpl } = mock();
  let error = null;
  try { await translateWithProvider({ provider: 'gemini', apiKey: 'g0', alternates,
    prompt: 'x', maxRetries: 0, fetchImpl, sleepImpl: async () => {} }); } catch (e) { error = e; }
  assert.deepEqual(calls, ['g0','s0','n0']); assert.equal(error?.code, 'network');
}
console.log('ok montar P0 concorrencia+regressao livro');
// cap=0 e isolamento entre operações
{ const z = await run(0); assert.deepEqual(z.calls, []); assert.equal(z.error?.code, 'fetch-budget');
  const a = await run(1), b = await run(1);
  assert.deepEqual(a.calls, ['g0']); assert.deepEqual(b.calls, ['g0'], 'orçamento não vaza entre operações'); }
console.log('ok montar cap0+isolamento');
