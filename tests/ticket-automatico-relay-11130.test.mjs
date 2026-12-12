// 1.1.132: botão "Não funcionou?" envia sozinho pelo relay do
// Worker (token só no servidor). Sem segredo: 503 honesto e o site
// cai na reserva, nunca fingindo envio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ticketRelayPayload, sendTicketRelay, sanitizeRelayText }
  from '../assets/ticket-relay.js';
import worker, { ticketRelayPayload as workerPayload }
  from '../worker/worker.mjs';

const dirty = {
  title: '[problema] PDF sk-proj-SEGREDO123 meu-livro.pdf',
  body: 'DIAG: v=1.1.132|dev=and-chr|p=83|pts=11/11|cch=10|hyd=10|mis=0|plc=5k|rnd=5k|off=0|fp=81|sm=2/2|pDist=80x0,3x1000|mem=4|cores=8|code=ERR_SCAN_NO_OCR\n' +
    'chave=AIzaSEGREDO123 pessoa@exemplo.com https://x.example/?k=1 @alguem <b>oi</b> livro-secreto.pdf'
};
const payload = ticketRelayPayload(dirty);
assert.deepEqual(Object.keys(payload).sort(), ['body', 'site', 'title']);
for (const bad of ['SEGREDO', 'meu-livro', 'livro-secreto', 'pessoa@exemplo', 'x.example', '<b>'])
  assert.ok(!JSON.stringify(payload).includes(bad), 'payload sem ' + bad);
assert.ok(payload.body.includes('DIAG:') && payload.body.includes('@\u200balguem'));
assert.throws(() => ticketRelayPayload(dirty, 'site-inventado'), /desconhecido/);
assert.equal(workerPayload({ ...payload, extra: 1 }), null, 'esquema fechado no Worker');
assert.equal(workerPayload({ site: 'tradutor', title: 'x', body: 'curto' }), null);
assert.ok(!sanitizeRelayText('github_pat_SEGREDO123456').includes('SEGREDO'));

// cliente: um toque = um POST fechado; resposta validada
let sent = null;
const ok = await sendTicketRelay(dirty, { fetchImpl: async (url, init) => {
  sent = { url, init };
  return { ok: true, status: 201, json: async () =>
    ({ ok: true, number: 48, url: 'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/48' }) };
} });
assert.equal(ok.number, 48);
assert.match(sent.url, /workers\.dev\/v1\/ticket$/);
assert.deepEqual(Object.keys(JSON.parse(sent.init.body)).sort(), ['body', 'site', 'title']);
await assert.rejects(() => sendTicketRelay({...dirty,title:'[problema] outro'}, { fetchImpl: async () =>
  ({ ok: false, status: 503, json: async () =>
    ({ ok: false, error: { code: 'relay_not_configured', message: 'não ligado' } }) }) }),
  e => e.code === 'relay_not_configured');

// Worker: sem segredo = 503 honesto; origem estranha = 403
const req = (body, origin = 'https://gucras0.github.io') => new Request(
  'https://tradutor-livros-rpg-api.guca0.workers.dev/v1/ticket',
  { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json',
      'CF-Connecting-IP': '203.0.113.7' }, body: JSON.stringify(body) });
let res = await worker.fetch(req(payload), {}, {});
assert.equal(res.status, 503);
assert.equal((await res.json()).error.code, 'relay_not_configured');
res = await worker.fetch(req(payload, 'https://evil.example'), { GITHUB_TICKET_TOKEN: 'x' }, {});
assert.equal(res.status, 403);

// Worker com segredo (simulado): cria issue, dedupe, sem vazar token/IP
const kv = new Map();
const STATS = {
  get: async (k, type) => { const v = kv.get(k); return v == null ? null
    : type === 'json' ? JSON.parse(v) : v; },
  put: async (k, v) => { kv.set(k, String(v)); }
};
const realFetch = globalThis.fetch;
let ghCalls = [];
globalThis.fetch = async (url, init) => {
  ghCalls.push({ url, init });
  return { ok: true, status: 201, json: async () => ({ number: 48,
    html_url: 'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/48' }) };
};
try {
  res = await worker.fetch(req(payload), { GITHUB_TICKET_TOKEN: 'segredo-teste', STATS }, {});
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.number, 48); assert.equal(data.duplicate, false);
  assert.match(ghCalls[0].url, /api\.github\.com\/repos\/gucras0\/Tradutor-ccxp-pax-tokyogameshow-vibecods\/issues$/);
  const ghBody = JSON.parse(ghCalls[0].init.body);
  assert.ok(ghBody.labels.includes('ticket-automatico'));
  assert.ok(ghBody.labels.includes('sintoma:err_scan_no_ocr'));
  assert.ok(!ghBody.body.includes('SEGREDO'));
  res = await worker.fetch(req(payload), { GITHUB_TICKET_TOKEN: 'segredo-teste', STATS }, {});
  assert.equal((await res.json()).duplicate, true, 'dedupe: mesmo DIAG não duplica');
  assert.equal(ghCalls.length, 1, 'GitHub chamado uma vez só');
  assert.ok(![...kv.keys()].join(' ').includes('203.0.113.7'), 'IP nunca guardado');
  assert.ok(![...kv.values()].join(' ').includes('segredo-teste'), 'token nunca no KV');
} finally { globalThis.fetch = realFetch; }

// fiação 1.1.133: rodapé/banner vão DIRETO pro GitHub (relay do
// Worker segue existindo no servidor, mas a tela não usa mais)
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /ticketIssueUrl\(build\(\)\)/);
assert.match(basico, /ticket-direto-github/);
assert.ok(!basico.includes('sendAuto'), 'sem relay ficando na página');
assert.ok(!basico.includes('ticket-github-manual'), 'sem botão reserva');
assert.match(basico, /missionOn \|\| !recordingOn\(\)/);
assert.match(basico, /ia-labs-restrito/);
assert.ok(!basico.includes('GITHUB_TICKET_TOKEN'), 'token nunca no navegador');
const workerSrc = readFileSync('worker/worker.mjs', 'utf8');
assert.match(workerSrc, /env\?\.GITHUB_TICKET_TOKEN/);
assert.ok(readFileSync('sw.js', 'utf8').includes("'ticket-relay'"));
console.log('ticket-automatico-relay-11130: ok');
