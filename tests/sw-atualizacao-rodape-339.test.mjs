// Campo 16/12 20:37-20:38: v1.1.339 publicada, mas o Moto G15
// continuou mostrando rodapé v1.1.338. A navegação sem ?v= podia
// perder para o index guardado na corrida de 3,5s e o fetch da
// navegação/pré-cache sem versão podia ser respondido pelo cache
// HTTP velho. Navegação é a porta da versão: rede fresca manda,
// cache só entra se a rede falhar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const swSrc = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://gucras0.github.io';
const BASE = ORIGIN + '/Tradutor-ccxp-pax-tokyogameshow-vibecods/';

function loadSw({ fetchImpl }) {
  const handlers = {};
  const timers = [];
  const puts = [];
  const store = new Map([[BASE, 'rodapé v1.1.338']]);
  const cache = {
    match: async (arg, opts) => {
      const url = typeof arg === 'string' ? new URL(arg, BASE).href : arg.url;
      if (opts?.ignoreSearch) {
        const path = new URL(url).pathname;
        for (const [k, v] of store) if (new URL(k).pathname === path) return new Response(v);
        return undefined;
      }
      const hit = store.get(url);
      return hit === undefined ? undefined : new Response(hit);
    },
    put: async (arg, res) => { puts.push(typeof arg === 'string' ? arg : arg.url); store.set(typeof arg === 'string' ? new URL(arg, BASE).href : arg.url, await res.text()); },
  };
  const sandbox = {
    console, URL, Response,
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
    location: { origin: ORIGIN, href: BASE + 'sw.js?v=1.1.339' },
    fetch: fetchImpl,
    caches: {
      open: async () => cache,
      keys: async () => ['tradutor-livros-rpg-1.1.339'],
      delete: async () => true,
      match: cache.match,
    },
    self: {
      location: { origin: ORIGIN, href: BASE + 'sw.js?v=1.1.339' },
      addEventListener: (type, fn) => { handlers[type] = fn; },
      skipWaiting: async () => {}, clients: { claim: async () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(swSrc, sandbox);
  return { handlers, timers, puts, store };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

{
  let resolveNetwork;
  const calls = [];
  const { handlers, timers } = loadSw({
    fetchImpl: (req, init) => {
      calls.push({ url: typeof req === 'string' ? req : req.url, init });
      return new Promise(resolve => { resolveNetwork = () => resolve(new Response('rodapé v1.1.339', { status: 200 })); });
    },
  });
  let promised;
  const request = { method: 'GET', url: BASE, mode: 'navigate', headers: new Map() };
  handlers.fetch({ request, respondWith: p => { promised = p; }, waitUntil: () => {} });
  await flush();
  assert.equal(calls.length, 1, 'navegação busca a rede');
  assert.equal(calls[0].init?.cache, 'no-store', 'navegação fura o cache HTTP velho');
  // A corrida antiga de 3,5s não pode entregar o rodapé velho
  // enquanto a rede ainda está respondendo.
  for (const t of timers.splice(0)) t.fn();
  let settled = false;
  promised.then(() => { settled = true; });
  await flush();
  assert.equal(settled, false, 'cache velho não ganha da rede lenta na navegação');
  resolveNetwork();
  const res = await promised;
  assert.equal(await res.text(), 'rodapé v1.1.339');
}

{
  // Offline de verdade: sem rede, o guardado continua abrindo.
  const { handlers } = loadSw({ fetchImpl: async () => { throw new TypeError('offline'); } });
  let promised;
  const request = { method: 'GET', url: BASE, mode: 'navigate', headers: new Map() };
  handlers.fetch({ request, respondWith: p => { promised = p; }, waitUntil: () => {} });
  const res = await promised;
  assert.equal(await res.text(), 'rodapé v1.1.338', 'offline usa o guardado, sem tela morta');
}

{
  // Pré-cache da versão nova: '.' e index.html sem ?v= também
  // furam o cache HTTP, senão o cache 1.1.339 nasce com HTML 338.
  const calls = [];
  const { handlers } = loadSw({
    fetchImpl: async (url, init) => { calls.push({ url: String(url), init }); return new Response('ok', { status: 200 }); },
  });
  // Esvazia o guardado para o install buscar tudo que falta.
  let promised;
  handlers.install({ waitUntil: p => { promised = p; } });
  await promised;
  const indexCalls = calls.filter(c => c.url === '.' || c.url === 'index.html' || c.url === 'manifest.webmanifest');
  assert.ok(indexCalls.length >= 2, 'install busca entrada e index');
  for (const c of indexCalls)
    assert.equal(c.init?.cache, 'no-store', `pré-cache ${c.url} fura cache HTTP`);
}

console.log('sw-atualizacao-rodape-339 ok');
