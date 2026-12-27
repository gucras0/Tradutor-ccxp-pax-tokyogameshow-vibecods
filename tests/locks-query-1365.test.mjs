import assert from 'node:assert/strict';
// Externa locks.query auditada: snapshot e diagnostico, nunca
// mutex. Furos da proposta: interesses padrao sem o lock real
// 'tradutor-rodada', resumo 'outra-aba-segura' sem clientId
// (chamaria o proprio lock de outra aba), prefixo vazio casando
// tudo e clientId exposto no log. listarLocks ja existia sem
// clientId; falta filtro, diagnostico honesto e fiar o snapshot
// na falha de lock da ponte OPFS.
import { listarLocks, locksPorNome, diagnosticoLocks }
  from '../assets/web-locks.js';
import { criarPonteOpfsSync } from '../assets/opfs-sync.js';

const locksFake = {
  request: async (nome, opts, fn) => fn({ name: nome, mode: opts.mode }),
  query: async () => ({
    held: [
      { name: 'opfs:tradutor-sync/p/a.bin', mode: 'exclusive',
        clientId: 'segredo-1' },
      { name: 'tradutor-rodada', mode: 'exclusive',
        clientId: 'segredo-2' },
      { name: 42, mode: 'exclusive', clientId: 'x' },
      { name: 'capitulo:livro-1', mode: 'inventado', clientId: 'y' },
    ],
    pending: [
      { name: 'opfs:tradutor-sync/p/a.bin', mode: 'exclusive',
        clientId: 'segredo-3' },
    ],
  }),
};

// 1) listarLocks: ts injetavel, sem clientId, entrada malformada
//    cai, modo inventado vira null (nao inventa exclusive).
const lista = await listarLocks(locksFake, { agora: () => 1234 });
assert.equal(lista.ok, true);
assert.equal(lista.ts, 1234);
assert.ok(!JSON.stringify(lista).includes('segredo'));
assert.equal(lista.held.length, 3);
assert.equal(lista.held.find(l => l.name === 'capitulo:livro-1').mode,
  null);

// 2) sem query / query quebrando: nomeado, nunca lista inventada.
assert.equal((await listarLocks({ request: async () => {} })).code,
  'locks-query-indisponivel');
assert.equal((await listarLocks(null)).ok, false);
const quebrado = await listarLocks({ request: async () => {},
  query: async () => { throw new Error('boom'); } });
assert.equal(quebrado.code, 'locks-query-erro');
assert.deepEqual(quebrado.held, []);

// 3) locksPorNome exato e prefixo; nome vazio barra (prefixo vazio
//    da proposta casava tudo).
const exato = await locksPorNome('tradutor-rodada',
  { locks: locksFake });
assert.equal(exato.held.length, 1);
assert.equal(exato.pending.length, 0);
const prefixo = await locksPorNome('opfs:',
  { prefixo: true, locks: locksFake });
assert.equal(prefixo.held.length, 1);
assert.equal(prefixo.pending.length, 1);
assert.equal((await locksPorNome('  ', { prefixo: true,
  locks: locksFake })).code, 'lock-nome-vazio');
assert.equal((await locksPorNome('opfs:tradutor-sync/p',
  { locks: locksFake })).held.length, 0,
  'sem prefixo:true nao casa parcial');

// 4) diagnostico: interesses reais por padrao (inclui
//    tradutor-rodada); sem clientId o resumo e 'segurado', nunca
//    'outra-aba-segura' nem 'esta-aba-segura'.
const diag = await diagnosticoLocks({ locks: locksFake,
  agora: () => 99 });
assert.equal(diag.ok, true);
assert.equal(diag.ts, 99);
assert.equal(diag.resumo, 'segurado');
assert.equal(diag.totalHeld, 3);
assert.equal(diag.totalPending, 1);
assert.equal(diag.uso, 'diagnostico-snapshot');
assert.ok(!JSON.stringify(diag).includes('segredo'));
const livre = await diagnosticoLocks({ locks: {
  request: async () => {}, query: async () => ({ held: [],
    pending: [] }) } });
assert.equal(livre.resumo, 'livre');
const fila = await diagnosticoLocks({ locks: {
  request: async () => {}, query: async () => ({ held: [],
    pending: [{ name: 'capitulo:x', mode: 'exclusive' }] }) } });
assert.equal(fila.resumo, 'fila-pendente');
const semQuery = await diagnosticoLocks({ locks: null });
assert.equal(semQuery.ok, false);
assert.equal(semQuery.resumo, 'query-indisponivel-ou-erro');

// 5) ponte OPFS: lock-timeout volta com snapshot diagnostico do
//    nome exato (query nao decide nada, request ja decidiu).
let solta;
const locksTrava = {
  request: (nome, opts, fn) => new Promise((resolve, reject) => {
    if (nome === 'opfs:tradutor-sync/p/g.bin' && !solta) {
      solta = () => resolve(fn({ name: nome }));
      // primeira chamada segura; as seguintes esperam o abort
      return;
    }
    const t = setTimeout(() => resolve(fn({ name: nome })), 5000);
    opts.signal?.addEventListener?.('abort', () => {
      clearTimeout(t);
      const e = new Error('abort'); e.name = 'AbortError';
      reject(e);
    }, { once: true });
  }),
  query: async () => ({
    held: [{ name: 'opfs:tradutor-sync/p/g.bin',
      mode: 'exclusive', clientId: 'segredo-9' }],
    pending: [{ name: 'opfs:tradutor-sync/p/g.bin',
      mode: 'exclusive', clientId: 'segredo-10' }],
  }),
};
const segurando = locksTrava.request('opfs:tradutor-sync/p/g.bin',
  {}, async () => 'dono');
const ponte = criarPonteOpfsSync({ locks: locksTrava,
  lockTimeoutMs: 20, timeoutMs: 2000,
  workerFactory: () => { throw new Error('worker nao devia nascer'); } });
const gravado = await ponte.gravarArquivo('p/g.bin',
  new TextEncoder().encode('x'));
assert.equal(gravado.ok, false);
assert.equal(gravado.motivo, 'lock-timeout');
assert.equal(gravado.locks.resumo, 'segurado');
assert.equal(gravado.locks.held.length, 1);
assert.ok(!JSON.stringify(gravado).includes('segredo'));
solta(); await segurando;

console.log('locks-query-1365 ok');
