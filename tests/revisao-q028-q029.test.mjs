// Revisão externa Q-028..Q-029 (1.1.31)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stableJobKey, doneCacheKey } from '../assets/basico.js';
import { translateWithProvider as twp } from '../assets/api.js';
const basico = readFileSync('assets/basico.js', 'utf8');
const api = readFileSync('assets/api.js', 'utf8');

// Q-028: jobKey estável independe de modo/glossário; doneKey muda com modo
const file = { name: 'livro.pdf', size: 123 };
assert.equal(stableJobKey(file, 'inglês'), 'livro.pdf|123|inglês');
assert.notEqual(
  doneCacheKey(file, 'inglês', { fast: true }, []),
  doneCacheKey(file, 'inglês', { fast: false }, []));
assert.ok(doneCacheKey(file, 'inglês', {}, []).startsWith(stableJobKey(file, 'inglês') + '|'));
// fila: checkpoint/Retomar usa jobKey, doneCache usa doneKey, nunca o inverso
assert.match(basico, /const jobKey = stableJobKey\(job\.file, job\.language\)/);
assert.match(basico, /const doneKey = doneCacheKey\(job\.file, job\.language,/);
assert.match(basico, /runOne\(job\.language, job\.file, job\.jobFiles, jobKey\)/);
assert.match(basico, /doneCache\.has\(doneKey\)/);
assert.match(basico, /doneCache\.set\(doneKey, done\)/);
assert.doesNotMatch(basico, /savedParts\.delete\(doneKey\)/);
assert.doesNotMatch(basico, /checkpointKey\(doneKey\)/);
assert.doesNotMatch(basico, /currentJobKey === doneKey/);
// resgate legado ≤1.1.30: checkpoint com modo adotado na chave estável
assert.match(basico, /startsWith\(jobKey \+ '\|'\)/);
assert.match(basico, /mergeSavedParts\(savedParts\.get\(k\) \|\| \[\], savedParts\.get\(jobKey\) \|\| \[\]\)/); // estável manda no conflito
assert.match(basico, /deleteCheckpoints\(legacy\)/);

// Q-029: com reserva, rede/timeout (retryable) gira pra reserva
assert.match(api, /!error\?\.retryable\) throw error/);
const okJson = text => ({ ok: true, status: 200, headers: { get: () => 'application/json' },
  json: async () => ({ choices: [{ message: { content: text }, finish_reason: 'stop' }] }) });
for (const failFirst of [
  async () => { throw new TypeError('fetch failed'); }, // rede
]) {
  const calls = [];
  const fetchImpl = async url => { calls.push(url);
    if (calls.length === 1) return failFirst();
    return okJson('reserva traduziu'); };
  assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
    endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl,
    retryDelayMs: 1, sleepImpl: async () => {},
    alternates: [{ provider: 'custom', apiKey: 'k2', model: 'm', endpoint: 'https://b.exemplo.com/v1/chat/completions' }] }),
    'reserva traduziu');
  assert.equal(calls.length, 2); assert.match(calls[1], /b\.exemplo/);
}
// timeout na 1ª (AbortError via timer curto) também gira
{
  const calls = [];
  const fetchImpl = (url, init) => { calls.push(url);
    if (calls.length > 1) return Promise.resolve(okJson('reserva traduziu'));
    return new Promise((_, reject) => init.signal.addEventListener('abort',
      () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))); };
  assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
    endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl,
    timeoutMs: 20, retryDelayMs: 1, sleepImpl: async () => {},
    alternates: [{ provider: 'custom', apiKey: 'k2', model: 'm', endpoint: 'https://b.exemplo.com/v1/chat/completions' }] }),
    'reserva traduziu');
  assert.equal(calls.length, 2);
}
// erro não-retryable (400) NÃO gira: não gasta a reserva à toa
{
  const calls = [];
  const fetchImpl = async url => { calls.push(url);
    return { ok: false, status: 400, headers: { get: () => 'application/json' },
      json: async () => ({ error: { message: 'pedido inválido' } }) }; };
  await assert.rejects(twp({ provider: 'custom', apiKey: 'k1', model: 'm',
    endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl,
    alternates: [{ provider: 'custom', apiKey: 'k2', model: 'm', endpoint: 'https://b.exemplo.com/v1/chat/completions' }] }),
    /pedido inválido/);
  assert.equal(calls.length, 1);
}
// sem reserva, rede continua retry na mesma chave (fetchWithRetry)
{
  const calls = [];
  const fetchImpl = async url => { calls.push(url);
    if (calls.length === 1) throw new TypeError('fetch failed');
    return okJson('mesma chave traduziu'); };
  assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
    endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl,
    retryDelayMs: 1, sleepImpl: async () => {} }), 'mesma chave traduziu');
  assert.equal(calls.length, 2);
}
console.log('revisão Q-028..Q-029 ok');
