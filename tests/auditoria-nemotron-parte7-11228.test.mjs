// Nemotron parte 7: pedido de pré-cache completo durante o leve do
// install não pode responder ok só com o leve — tem que enfileirar
// o completo depois e só então responder.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const swSrc = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const handlers = {};
const fetched = [];
const stored = new Set();
const cache = {
  match: async url => stored.has(String(url)) ? {} : null,
  put: async url => { stored.add(String(url)); },
};
let release;
const gate = new Promise(r => { release = r; });
const self = { location: { href: 'https://x/sw.js?v=1.1.302', origin: 'https://x' },
  addEventListener: (t, f) => handlers[t] = f, skipWaiting: async () => {},
  clients: { claim: async () => {} } };
const ctx = vm.createContext({ self,
  caches: { open: async () => cache, keys: async () => [], delete: async () => true, match: async () => null },
  fetch: async url => { fetched.push(String(url)); await gate; return { ok: true, status: 200, clone() { return this; } }; },
  URL, Response, console, setTimeout, Promise });
vm.runInContext(swSrc, ctx);
let installP; handlers.install({ waitUntil: x => installP = x });
let msg, msgP;
handlers.message({ data: { type: 'precache' }, ports: [{ postMessage: m => msg = m }], waitUntil: x => msgP = x });
release();
await installP; await msgP;
assert.equal(msg?.ok, true, 'pré-cache completo responde ok');
assert.ok(fetched.some(u => u.includes('funcionalidades.html')),
  'completo baixou item só do SHELL, não respondeu só com o leve');
assert.ok(fetched.some(u => u.includes('cdn.jsdelivr.net')),
  'completo baixou CDN_CORE');
const { tofuChars, needsUnicodeRun } = await import('../assets/layout.js');
assert.equal(needsUnicodeRun('3 × 4'), false);
assert.deepEqual(tofuChars('3 × 4'), [], '× é WinAnsi, não é tofu');
console.log('auditoria-nemotron-parte7-11228 ok');
