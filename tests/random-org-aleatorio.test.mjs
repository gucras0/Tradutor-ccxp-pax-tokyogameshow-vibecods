import assert from 'node:assert/strict';
import { primeRandomOrg, randomFloatSync, trueRandomInt, lastRandomSource, parseRandomOrgIntegers, _resetRandomOrgForTest } from '../assets/aleatorio-random-org.js';

assert.deepEqual(parseRandomOrgIntegers('0\n500000000\n1000000000\n', 3), [0, 500000000, 1000000000]);
assert.throws(() => parseRandomOrgIntegers('Error: quota exceeded', 1), /random\.org/);
assert.throws(() => parseRandomOrgIntegers('7\n', 2), /random\.org/);

_resetRandomOrgForTest();
let calls = 0;
const fakeFetch = async url => { calls++;
  if (String(url).includes('/quota/')) return { ok: true, status: 200, text: async () => '1000000' };
  assert.match(String(url), /^https:\/\/www\.random\.org\/integers\/\?num=32&min=0&max=1000000000/);
  return { ok: true, status: 200, text: async () => Array.from({length:32},(_,i)=>i*1000).join('\n') }; };
assert.equal(await primeRandomOrg({ fetchImpl: fakeFetch }), true);
assert.equal(calls, 2); // quota + lote, uma vez
assert.equal(randomFloatSync(), 0);
assert.equal(lastRandomSource(), 'random.org');
assert.ok(randomFloatSync() > 0);
assert.equal(calls, 2); // lote: quota+lote servem muitos sorteios, sem gastar quota por sorteio

_resetRandomOrgForTest();
const offline = await trueRandomInt(1, 6, { fetchImpl: async () => { throw new Error('offline'); } });
assert.ok(offline.value >= 1 && offline.value <= 6);
assert.equal(offline.source, 'crypto-local'); // reserva nomeada, nunca fingir random.org

_resetRandomOrgForTest();
const restrito = await trueRandomInt(1, 6, { allowNetwork: false, fetchImpl: async () => { throw new Error('nao devia chamar'); } });
assert.equal(restrito.source, 'crypto-local');
console.log('random-org-aleatorio ok');
// Grok-01: diretrizes random.org — quota antes, timeout longo, pausa classificada
import { RANDOM_ORG_LIMITS } from '../assets/aleatorio-random-org.js';
assert.ok(RANDOM_ORG_LIMITS.timeoutMs >= 30000, 'timeout longo (diretriz random.org)');
_resetRandomOrgForTest();
let quotaCalls = 0, intCalls = 0;
const semQuota = async url => { if (String(url).includes('/quota/')) { quotaCalls++; return { ok: true, status: 200, text: async () => '-5000' }; } intCalls++; throw new Error('nao devia pedir inteiros sem quota'); };
assert.equal(await primeRandomOrg({ fetchImpl: semQuota }), false);
assert.equal(quotaCalls, 1); assert.equal(intCalls, 0);
assert.equal(await primeRandomOrg({ fetchImpl: semQuota }), false);
assert.equal(quotaCalls, 1); // pausa: sem repetir chamada
_resetRandomOrgForTest();
const lento = async url => { if (String(url).includes('/quota/')) return { ok: true, status: 200, text: async () => '1000000' };
  await new Promise(r => setTimeout(r, 60));
  return { ok: true, status: 200, text: async () => Array.from({length:32},(_,i)=>i+1).join('\n') }; };
const sorteio = await trueRandomInt(1, 6, { fetchImpl: lento, waitMs: 5 });
assert.equal(sorteio.source, 'crypto-local'); // nao trava esperando rede lenta
await new Promise(r => setTimeout(r, 120));
randomFloatSync(); assert.equal(lastRandomSource(), 'random.org'); // lote chegou em segundo plano
console.log('random-org grok01 ok');
