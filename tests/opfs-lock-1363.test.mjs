import assert from 'node:assert/strict';
// Externa bloqueio OPFS auditada: lock exclusivo correto, mas
// codigo real tinha furos: erro de lock de outra aba saia cru
// (NoModificationAllowedError), ponte sem fila (duas gravacoes
// concorrentes colidiam handle-ja-aberto), manipulador do worker
// sem serializar (dois abrir concorrentes passavam no has()),
// sem retry nomeado e sem navigator.locks entre abas. Reuso de
// handle rejeitado: fechar de um fecharia o do outro.
import { criarManipuladorOpfsSync, classificarErroLockOpfs }
  from '../assets/opfs-sync-core.js';
import { criarPonteOpfsSync } from '../assets/opfs-sync.js';

// 1) classificacao: lock vira arquivo-bloqueado retriavel;
//    InvalidStateError sozinho NAO e lock (handle fechado).
assert.deepEqual(classificarErroLockOpfs(
  Object.assign(new Error('x'), { name: 'NoModificationAllowedError' })),
  { code: 'arquivo-bloqueado', retriable: true });
assert.equal(classificarErroLockOpfs(
  new Error('Access Handles cannot be created if there is another open Access Handle')).code,
  'arquivo-bloqueado');
const invalido = classificarErroLockOpfs(
  Object.assign(new Error('closed'), { name: 'InvalidStateError' }));
assert.equal(invalido.code, 'InvalidStateError');
assert.equal(invalido.retriable, false);
assert.equal(classificarErroLockOpfs(
  Object.assign(new Error('x'), { name: 'NotFoundError' })).retriable, false);

// fake com lock exclusivo de verdade + atraso no getDirectory
function fakeComLock() {
  const arquivos = new Map(); const abertos = new Set();
  const dir = prefixo => ({
    getDirectoryHandle: async nome => dir(prefixo + nome + '/'),
    getFileHandle: async nome => {
      const chave = prefixo + nome;
      if (!arquivos.has(chave)) arquivos.set(chave, new Uint8Array(0));
      return { createSyncAccessHandle: async () => {
        if (abertos.has(chave)) {
          const e = new Error('another open Access Handle');
          e.name = 'NoModificationAllowedError'; throw e; }
        abertos.add(chave);
        return { getSize: () => arquivos.get(chave).length,
          read: (v, { at }) => { const d = arquivos.get(chave)
            .subarray(at, at + v.length); v.set(d); return d.length; },
          write: (data, { at }) => { const atual = arquivos.get(chave);
            const novo = new Uint8Array(Math.max(atual.length, at + data.length));
            novo.set(atual); novo.set(data, at);
            arquivos.set(chave, novo); return data.length; },
          truncate: s => { const n = new Uint8Array(s);
            n.set(arquivos.get(chave).subarray(0, s));
            arquivos.set(chave, n); },
          flush: () => {}, close: () => abertos.delete(chave) }; } }; },
    removeEntry: async nome => { arquivos.delete(prefixo + nome); } });
  return { arquivos, abertos,
    storage: { getDirectory: async () => {
        await new Promise(r => setTimeout(r, 5)); return dir(''); },
      estimate: async () => ({ usage: 0, quota: 100000 }) } };
}

// 2) worker serializa: dois abrir concorrentes, um abre, outro
//    barra handle-ja-aberto (sem vazar segundo handle).
const f1 = fakeComLock();
const h = criarManipuladorOpfsSync({ storage: f1.storage });
const [a1, a2] = await Promise.all([
  h({ id: 1, op: 'abrir', path: 'p/a.bin', create: true }),
  h({ id: 2, op: 'abrir', path: 'p/a.bin', create: true })]);
assert.equal([a1, a2].filter(r => r.ok).length, 1);
assert.equal([a1, a2].find(r => !r.ok).code, 'handle-ja-aberto');
assert.equal(f1.abertos.size, 1);
await h({ id: 3, op: 'fechar', path: 'p/a.bin' });
assert.equal(f1.abertos.size, 0);

// 3) lock de outra aba: segundo manipulador no mesmo storage
//    recebe arquivo-bloqueado retriavel, nao o nome cru.
const f2 = fakeComLock();
const aba1 = criarManipuladorOpfsSync({ storage: f2.storage });
const aba2 = criarManipuladorOpfsSync({ storage: f2.storage });
assert.equal((await aba1({ id: 1, op: 'abrir', path: 'p/b.bin', create: true })).ok, true);
const bloqueado = await aba2({ id: 2, op: 'abrir', path: 'p/b.bin', create: true });
assert.equal(bloqueado.ok, false);
assert.equal(bloqueado.code, 'arquivo-bloqueado');
assert.equal(bloqueado.retriable, true);
await aba1({ id: 3, op: 'fechar', path: 'p/b.bin' });
assert.equal((await aba2({ id: 4, op: 'abrir', path: 'p/b.bin', create: true })).ok, true);
await aba2({ id: 5, op: 'fechar', path: 'p/b.bin' });

// 4) ponte com fila: duas gravacoes concorrentes no mesmo path
//    serializam (sem handle-ja-aberto) e a ultima vence inteira.
function ponteDe(manipulador, extra = {}) {
  return criarPonteOpfsSync({ timeoutMs: 2000, ...extra,
    workerFactory: () => { const w = { onmessage: null, onerror: null,
      postMessage: msg => { manipulador(msg).then(resp =>
        w.onmessage?.({ data: resp })); },
      terminate: () => {} }; return w; } });
}
const f3 = fakeComLock();
const ponte = ponteDe(criarManipuladorOpfsSync({ storage: f3.storage }));
const dados1 = new TextEncoder().encode('primeira-gravacao');
const dados2 = new TextEncoder().encode('segunda');
const [g1, g2] = await Promise.all([
  ponte.gravarArquivo('p/c.bin', dados1),
  ponte.gravarArquivo('p/c.bin', dados2)]);
assert.equal(g1.ok, true); assert.equal(g2.ok, true);
const lido = await ponte.lerArquivo('p/c.bin');
assert.equal(new TextDecoder().decode(lido.buffer), 'segunda');
ponte.terminarWorker();

// 5) retry so em arquivo-bloqueado, com backoff injetavel;
//    outro erro nao repete.
let tentativas = 0; const esperas = [];
const ponteRetry = criarPonteOpfsSync({ timeoutMs: 2000,
  dormir: async ms => { esperas.push(ms); },
  workerFactory: () => { const w = { onmessage: null, onerror: null,
    postMessage: msg => { tentativas++;
      const resp = tentativas < 3
        ? { id: msg.id, ok: false, code: 'arquivo-bloqueado',
            retriable: true, erro: 'arquivo-bloqueado' }
        : { id: msg.id, ok: true, path: msg.path, size: 0 };
      queueMicrotask(() => w.onmessage?.({ data: resp })); },
    terminate: () => {} }; return w; } });
const aberto = await ponteRetry.abrirComRetry('p/d.bin');
assert.equal(aberto.ok, true); assert.equal(tentativas, 3);
assert.deepEqual(esperas, [50, 100]);
ponteRetry.terminarWorker();
let tentativas2 = 0;
const ponteSemRetry = criarPonteOpfsSync({ timeoutMs: 2000,
  dormir: async () => {},
  workerFactory: () => { const w = { onmessage: null, onerror: null,
    postMessage: msg => { tentativas2++;
      queueMicrotask(() => w.onmessage?.({ data:
        { id: msg.id, ok: false, code: 'caminho-invalido',
          erro: 'caminho-invalido' } })); },
    terminate: () => {} }; return w; } });
await assert.rejects(ponteSemRetry.abrirComRetry('p/e.bin'),
  /caminho-invalido/);
assert.equal(tentativas2, 1, 'erro nao-retriavel nao repete');
ponteSemRetry.terminarWorker();

// 6) navigator.locks entre abas: gravar/ler/apagar passam pelo
//    lock nomeado da origem; sem locks, cai para fila local.
const pedidos = [];
const locksFake = { request: async (nome, opts, fn) => {
  pedidos.push([nome, opts.mode]); return fn(); } };
const f4 = fakeComLock();
const ponteLocks = ponteDe(
  criarManipuladorOpfsSync({ storage: f4.storage }),
  { locks: locksFake });
await ponteLocks.gravarArquivo('p/f.bin', dados2);
await ponteLocks.lerArquivo('p/f.bin');
await ponteLocks.apagar('p/f.bin');
assert.deepEqual(pedidos, [
  ['opfs:tradutor-sync/p/f.bin', 'exclusive'],
  ['opfs:tradutor-sync/p/f.bin', 'exclusive'],
  ['opfs:tradutor-sync/p/f.bin', 'exclusive']]);
ponteLocks.terminarWorker();

console.log('opfs-lock-1363 ok');
