// Revisão sw.js: (1) cache exato (?v= atual) antes do ignoreSearch —
// com duas versões guardadas, a busca sem query devolvia a velha;
// (2) erro HTTP rápido (404/502/503) não ganha do cache no race —
// fetch não rejeita em erro HTTP, então a página de erro respondia
// no lugar da cópia salva.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://exemplo.github.io';
const BASE = ORIGIN + '/Tradutor/assets/app.js';

function loadSw({ entries = [], fetchImpl, cacheNames = [] }) {
  const deleted = [];
  // entries: [[url, texto], ...] na ordem de inserção do cache
  const store = new Map(entries);
  const handlers = {};
  const sandbox = {
    console, URL, Response, setTimeout, clearTimeout,
    location: { origin: ORIGIN, href: ORIGIN + '/Tradutor/sw.js?v=labs43' },
    fetch: fetchImpl,
    caches: {
      open: async name => ({ add: async () => {}, put: async () => {},
        match: async (arg, opts) => { const url=typeof arg==='string'?new URL(arg,ORIGIN+'/Tradutor/').href:arg.url;
          for(const [k,v] of store){ if(!k.includes('v=labs43')&&k.includes('?v='))continue;
            if(opts?.ignoreSearch?new URL(k).pathname===new URL(url).pathname:k===url)return new Response(v);} } }),
      keys: async () => cacheNames, delete: async k => { deleted.push(k); return true; },
      match: async (arg, opts) => {
        const url = typeof arg === 'string' ? new URL(arg, ORIGIN + '/Tradutor/').href : arg.url;
        if (!opts?.ignoreSearch) {
          const hit = store.get(url);
          return hit === undefined ? undefined : new Response(hit);
        }
        const path = new URL(url).pathname;
        for (const [k, v] of store) if (new URL(k).pathname === path) return new Response(v);
        return undefined;
      },
    },
    self: {
      location: { origin: ORIGIN, href: ORIGIN + '/Tradutor/sw.js?v=labs43' },
      addEventListener: (type, fn) => { handlers[type] = fn; },
      skipWaiting: async () => {}, clients: { claim: async () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(swSrc, sandbox);
  const dispatch = async url => {
    let promised;
    const request = { method: 'GET', url, mode: 'cors', headers: new Map() };
    handlers.fetch({ request, respondWith: p => { promised = p; }, waitUntil: () => {} });
    return promised;
  };
  dispatch.activate = async () => {
    let promised;
    handlers.activate({ waitUntil: p => { promised = p; } });
    await promised;
    return deleted;
  };
  return dispatch;
}
const offline = async () => { throw new TypeError('offline'); };

test('cache exato vence: duas versões guardadas, serve a do ?v= pedido', async () => {
  const dispatch = loadSw({
    entries: [[BASE + '?v=labs36', 'velho'], [BASE + '?v=labs43', 'atual']],
    fetchImpl: offline,
  });
  const r = await dispatch(BASE + '?v=labs43');
  assert.equal(await r.text(), 'atual');
});

test('ticket #31: ?v= novo offline NÃO serve versão velha via ignoreSearch', async () => {
  const dispatch = loadSw({ entries: [[BASE + '?v=labs36', 'velho']], fetchImpl: offline });
  const r = await dispatch(BASE + '?v=labs43');
  assert.notEqual(await r.text(), 'velho');
});

test('503 rápido da rede não ganha do cache', async () => {
  const dispatch = loadSw({
    entries: [[BASE + '?v=labs43', 'do-cache']],
    fetchImpl: async () => new Response('erro do servidor', { status: 503 }),
  });
  const r = await dispatch(BASE + '?v=labs43');
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'do-cache');
});

test('404 sem cache segue pra tela (não finge sucesso)', async () => {
  const dispatch = loadSw({
    entries: [],
    fetchImpl: async () => new Response('não achei', { status: 404 }),
  });
  const r = await dispatch(BASE + '?v=labs43');
  assert.equal(r.status, 404);
});

test('rede boa continua vencendo o cache', async () => {
  const dispatch = loadSw({
    entries: [[BASE + '?v=labs43', 'do-cache']],
    fetchImpl: async () => new Response('da-rede', { status: 200 }),
  });
  const r = await dispatch(BASE + '?v=labs43');
  assert.equal(await r.text(), 'da-rede');
});

test('activate guarda versão anterior, apaga mais antigas, não derruba a Sala', async () => {
  // Campo 22:08: apagar tudo deixava página velha aberta sem módulo.
  const dispatch = loadSw({
    fetchImpl: offline,
    cacheNames: ['tradutor-livros-rpg-labs30', 'tradutor-runtime-labs30',
      'tradutor-livros-rpg-labs36', 'tradutor-runtime-labs36',
      'tradutor-livros-rpg-labs43', 'tradutor-runtime-labs43',
      'sala-agentes-labs33', 'outro-app-qualquer'],
  });
  assert.deepEqual((await dispatch.activate()).sort(),
    ['tradutor-livros-rpg-labs30', 'tradutor-runtime-labs30', 'tradutor-runtime-labs36']);
});
