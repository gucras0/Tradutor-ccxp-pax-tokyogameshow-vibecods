// Nemotron parte 14 (SECURITY/privacidade) conferida na 1.1.228:
// sem o secret IP_SALT, o contador anti-spam gravava
// sha256('|' + dia + '|' + IP) com o dia público na própria chave
// do KV — hash de IPv4 reversível por força bruta, contra o
// "IP nunca guardado" da doc. Sem sal: só contador global.
// Com sal: contador por IP hasheado com segredo.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import worker from '../worker/worker.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const payload = { site: 'tradutor', title: '[problema] parte14',
  body: 'DIAG: v=1.1.228|code=ERR_TESTE_PARTE14\ncorpo do ticket de teste com tamanho suficiente' };
const req = () => new Request(
  'https://tradutor-livros-rpg-api.guca0.workers.dev/v1/ticket',
  { method: 'POST', headers: { Origin: 'https://gucras0.github.io',
      'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7' },
    body: JSON.stringify(payload) });
const mkKv = () => { const kv = new Map(); return { kv, STATS: {
  get: async (k, type) => { const v = kv.get(k); return v == null ? null
    : type === 'json' ? JSON.parse(v) : v; },
  put: async (k, v) => { kv.set(k, String(v)); } } }; };
const realFetch = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, status: 201, json: async () => ({
  number: 99, html_url: 'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/99' }) });
try {
  const day = new Date().toISOString().slice(0, 10);
  const unsalted = createHash('sha256').update('|' + day + '|203.0.113.7').digest('hex');

  // sem IP_SALT: nenhum contador por IP (nem hash reversível) no KV
  let { kv, STATS } = mkKv();
  let res = await worker.fetch(req(), { GITHUB_TICKET_TOKEN: 'x', STATS }, {});
  assert.equal(res.status, 201, 'ticket segue sem sal (global manda)');
  assert.ok(![...kv.keys()].some(k => k.includes(unsalted)),
    'hash sem sal reversível nunca vai ao KV');
  assert.ok(![...kv.keys()].some(k => k.startsWith('ticket:rate:') && !k.endsWith(':all')),
    'sem sal, sem contador por IP');
  assert.ok(kv.has('ticket:rate:' + day + ':all'), 'contador global continua');

  // com IP_SALT: contador por IP existe e não é o hash sem sal
  ({ kv, STATS } = mkKv());
  res = await worker.fetch(req(),
    { GITHUB_TICKET_TOKEN: 'x', STATS, IP_SALT: 'segredo-de-teste' }, {});
  assert.equal(res.status, 201);
  const perIp = [...kv.keys()].filter(k => k.startsWith('ticket:rate:') && !k.endsWith(':all'));
  assert.equal(perIp.length, 1, 'com sal, contador por IP hasheado');
  assert.ok(!perIp[0].includes(unsalted) && !perIp[0].includes('203.0.113.7'),
    'nem IP nem hash sem sal na chave');
} finally { globalThis.fetch = realFetch; }

// doc honesta: sal é secret manual; sem ele, sem contador por IP
assert.match(read('docs/privacidade-lgpd.md'), /IP_SALT/);
assert.match(read('docs/privacidade-lgpd.md'), /sem (o )?sal/i);
console.log('auditoria-nemotron-parte14-11229 ok');
