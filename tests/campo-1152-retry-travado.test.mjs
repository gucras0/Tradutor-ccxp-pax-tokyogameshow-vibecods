// 1.1.52 — campo: retry travado 150-180s, sem linha de API, sem
// saber qual API/token. Dispatch antes do fetch, heartbeat 10s,
// timeout 120s sem TTFT gira pra reserva, erro no log+ticket.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translateWithProvider } from '../assets/api.js';
import { createUnifiedLog, unifiedLogText, logEvent } from '../assets/terminal.js';
import { buildTicket, keyOptions } from '../assets/basico.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const okJson = text => ({ ok: true, status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ choices: [{ message: { content: text } }] }) });

// 1) Dispatch ANTES do fetch: provedor/modelo/chave/parte/chars.
const order = [], events = [];
const out = await translateWithProvider({ provider: 'deepseek', apiKey: 'sk-x',
  model: 'deepseek-chat', poolIndex: 2, part: 3, total: 9,
  prompt: 'x'.repeat(400),
  fetchImpl: async () => { order.push('fetch'); return okJson('pronto'); },
  onApiEvent: e => { events.push(e); order.push(e.kind); } });
assert.equal(out, 'pronto');
assert.equal(order[0], 'api-dispatch', 'log antes do fetch: ' + order.join(','));
assert.ok(order.indexOf('api-dispatch') < order.indexOf('fetch'));
const d = events.find(e => e.kind === 'api-dispatch');
assert.equal(d.provider, 'deepseek'); assert.equal(d.model, 'deepseek-chat');
assert.equal(d.poolIndex, 2); assert.equal(d.part, 3); assert.equal(d.total, 9);
assert.equal(d.chars, 400); assert.equal(d.promptTokens, 100);
assert.match(logEvent('pt', 'api-dispatch', d, 0),
  /despacho parte 3\/9 deepseek\/deepseek-chat · chave #3 · 400 chars/);
assert.match(logEvent('en', 'api-dispatch', d, 0), /dispatch part 3\/9/);
// chave #1 quando poolIndex não vem; API desconhecida dita, não some
assert.equal(keyOptions([{ provider: 'gemini', apiKey: 'k' },
  { provider: 'deepseek', apiKey: 'k2' }]).alternates[0].poolIndex, 1);
const evUnknown = [];
await assert.rejects(translateWithProvider({ provider: 'empresa-x', apiKey: 'k',
  prompt: 'oi', fetchImpl: async () => okJson('x'),
  onApiEvent: e => evUnknown.push(e) }), /desconhecida/);
assert.equal(evUnknown[0].kind, 'api-dispatch');
assert.equal(evUnknown[0].provider, 'empresa-x');
assert.ok(evUnknown.some(e => e.kind === 'api-error' && /desconhecida/.test(e.what)));

// 2) Fetch travado (corpo nunca chega): heartbeat + timeout gira
// pra reserva. Deadline/heartbeat encurtados só no teste; padrão
// de campo é 120s/10s (conferido no código abaixo).
const evStall = []; let calls = 0;
const stalledThenOk = async (url, init) => { calls++;
  if (calls === 1) return { ok: true, status: 200,
    headers: { get: () => 'application/json' },
    json: () => new Promise((_, reject) =>
      init.signal.addEventListener('abort', () => reject(new Error('abort')))) };
  return okJson('reserva respondeu'); };
const t0 = Date.now();
const out2 = await translateWithProvider({ provider: 'deepseek', apiKey: 'sk-1',
  poolIndex: 0, part: 1, total: 4, prompt: 'oi '.repeat(50),
  alternates: [{ provider: 'deepseek', apiKey: 'sk-2', poolIndex: 1 }],
  fetchImpl: stalledThenOk, ttftTimeoutMs: 120, heartbeatMs: 30,
  timeoutMs: 120, onApiEvent: e => evStall.push(e) });
assert.equal(out2, 'reserva respondeu', 'girou pra reserva');
assert.ok(Date.now() - t0 < 3000, 'não ficou 150s travado');
const kinds = evStall.map(e => e.kind);
assert.ok(kinds.includes('api-dispatch') && kinds.includes('api-waiting'),
  'heartbeat durante a espera: ' + kinds.join(','));
assert.ok(kinds.includes('api-timeout'), 'timeout logado: ' + kinds.join(','));
const dispatches = evStall.filter(e => e.kind === 'api-dispatch');
assert.ok(dispatches.some(e => e.poolIndex === 1), 'reserva despachada com chave #2');
assert.ok(evStall.find(e => e.kind === 'api-timeout').poolIndex === 0);

// 3) Sem reserva: erro de timeout sobe com provedor/modelo/chave.
const evErr = [];
await assert.rejects(translateWithProvider({ provider: 'deepseek', apiKey: 'sk-1',
  poolIndex: 0, part: 2, total: 4, prompt: 'oi',
  fetchImpl: async () => ({ ok: true, status: 200,
    headers: { get: () => 'application/json' }, json: () => new Promise(() => {}) }),
  ttftTimeoutMs: 80, heartbeatMs: 25, timeoutMs: 80,
  onApiEvent: e => evErr.push(e) }),
  e => e.code === 'timeout' && /deepseek/.test(e.message) && /chave #1/.test(e.message));
assert.ok(evErr.some(e => e.kind === 'api-error' && e.code === 'timeout'));

// 4) Retry de rede loga retry + novo dispatch (antes dormia calado).
const evRetry = []; let n = 0;
await translateWithProvider({ provider: 'deepseek', apiKey: 'sk-x', prompt: 'oi',
  fetchImpl: async () => { n++; if (n < 3) throw new Error('rede caiu'); return okJson('ok'); },
  retryDelayMs: 5, onApiEvent: e => evRetry.push(e) });
assert.equal(evRetry.filter(e => e.kind === 'api-retry').length, 2);
assert.ok(evRetry.filter(e => e.kind === 'api-dispatch').length >= 3,
  'dispatch por tentativa: ' + evRetry.map(e => e.kind).join(','));

// 5) Erro aparece no log unificado e no ticket, sanitizado.
const buf = createUnifiedLog();
for (const e of evStall) buf.push(e.kind, e);
for (const e of evErr) buf.push(e.kind, e);
const logTxt = unifiedLogText(buf, 'pt');
assert.match(logTxt, /despacho parte 1\/4/);
assert.match(logTxt, /esperando \d+s/);
assert.match(logTxt, /sem primeiro token/);
assert.ok(!logTxt.includes('sk-1') && !logTxt.includes('sk-2'));
const ticket = buildTicket({ version: '1.1.52', unifiedLog: logTxt });
assert.ok(ticket.body.includes('Log unificado'));
assert.match(ticket.body, /sem primeiro token/);
assert.ok(!ticket.body.includes('sk-'));

// 6) Padrões de campo no código: heartbeat 10s, deadline 120s.
const api = read('assets/api.js'), basico = read('assets/basico.js');
assert.match(api, /heartbeatMs \?\? 10000/);
assert.match(api, /ttftTimeoutMs \?\? options\.timeoutMs \?\? 120000/);
assert.match(api, /onAttempt\?\.\(attempt\)/);
assert.ok(basico.includes('secs > 120'), 'watchdog da tela em 120s');
console.log('campo-1152 retry-travado dispatch+heartbeat+timeout-gira ok');
