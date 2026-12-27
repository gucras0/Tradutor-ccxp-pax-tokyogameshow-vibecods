import assert from 'node:assert/strict';
// Externa navigator.locks auditada: ideia certa, codigo com furos:
// comLock engolia erro da fn como erro de lock, timeout seguia
// contando depois da concessao (fn longa viraria lock-timeout),
// steal passava, capitulo desconhecido colidia todo mundo no
// mesmo lock, listarLocks expunha clientId e o nome opfs:<path>
// nao batia com o lock ja usado (opfs:tradutor-sync/<path>).
// No codigo real: ponte OPFS esperava navigator.locks para sempre
// (sem timeout, fila travada) e acquireRunLock fingia lock obtido
// quando locks.request rejeitava antes de conceder.
import { comLock, comLockOpfs, comLockCapitulo, listarLocks,
  locksDisponivel } from '../assets/web-locks.js';
import { criarPonteOpfsSync } from '../assets/opfs-sync.js';
import { acquireRunLock } from '../assets/basico.js';

// fake fiel: fila exclusiva por nome, ifAvailable, signal aborta
// so enquanto espera (depois de concedido nao tem efeito).
function fakeLocks() {
  const held = new Set(); const fila = [];
  const request = (nome, opts, fn) => new Promise((resolve, reject) => {
    const tentar = () => {
      if (opts.signal?.aborted) {
        const e = new Error('aborted'); e.name = 'AbortError';
        reject(e); return true;
      }
      if (held.has(nome)) {
        if (opts.ifAvailable) {
          Promise.resolve(fn(null)).then(resolve, reject); return true;
        }
        return false;
      }
      held.add(nome);
      Promise.resolve(fn({ name: nome, mode: opts.mode }))
        .then(resolve, reject)
        .finally(() => { held.delete(nome);
          for (const t of fila.splice(0)) if (!t()) fila.push(t); });
      return true;
    };
    if (!tentar()) {
      fila.push(tentar);
      opts.signal?.addEventListener('abort', () => {
        const i = fila.indexOf(tentar);
        if (i >= 0) { fila.splice(i, 1); tentar(); }
      }, { once: true });
    }
  });
  return { request, held,
    query: async () => ({ held: [...held].map(name =>
      ({ name, mode: 'exclusive', clientId: 'segredo' })), pending: [] }) };
}

// 1) concede, serializa entre "abas", devolve valor
const L = fakeLocks(); const ordem = [];
const p1 = comLock('x', async () => {
  await new Promise(r => setTimeout(r, 20)); ordem.push(1); return 'a';
}, { locks: L });
const p2 = comLock('x', async () => { ordem.push(2); return 'b'; },
  { locks: L });
assert.deepEqual(await p1, { ok: true, modo: 'exclusive', held: true, valor: 'a' });
assert.equal((await p2).valor, 'b');
assert.deepEqual(ordem, [1, 2]);

// 2) erro da fn PROPAGA (nao vira ok:false de lock)
await assert.rejects(comLock('y', async () => {
  throw Object.assign(new Error('quota-estourada'), { code: 'quota' });
}, { locks: L }), /quota-estourada/);

// 3) timeout so na espera: fn longa apos concessao nao vira timeout
const lento = await comLock('z', async () => {
  await new Promise(r => setTimeout(r, 40)); return 'foi';
}, { locks: L, timeoutMs: 10 });
assert.equal(lento.ok, true); assert.equal(lento.valor, 'foi');
// e quem espera alem do teto recebe lock-timeout nomeado, sem rodar fn
let segurou; const trava = comLock('w', () =>
  new Promise(r => { segurou = r; }), { locks: L });
await new Promise(r => setTimeout(r, 5));
let rodou = false;
const estourou = await comLock('w', async () => { rodou = true; },
  { locks: L, timeoutMs: 15 });
assert.equal(estourou.ok, false); assert.equal(estourou.code, 'lock-timeout');
assert.equal(rodou, false);
segurou('solto'); await trava;

// 4) ifAvailable ocupado: nao-disponivel sem rodar fn
let solta2; const trava2 = comLock('v', () =>
  new Promise(r => { solta2 = r; }), { locks: L });
await new Promise(r => setTimeout(r, 5));
const ocupado = await comLock('v', async () => 'nao',
  { locks: L, ifAvailable: true });
assert.equal(ocupado.ok, false);
assert.equal(ocupado.code, 'lock-nao-disponivel');
solta2(); await trava2;

// 5) sem API: roda nomeado sem-api-locks, held false (nao finge)
assert.equal(locksDisponivel(null), false);
assert.deepEqual(await comLock('s', async () => 7, { locks: null }),
  { ok: true, modo: 'sem-api-locks', held: false, valor: 7 });

// 6) steal proibido, nome vazio e capitulo sem id barram
await assert.rejects(comLock('s', async () => 1,
  { locks: L, steal: true }), /lock-steal-proibido/);
await assert.rejects(comLock('  ', async () => 1, { locks: L }),
  /lock-nome-vazio/);
await assert.rejects(comLockCapitulo('', async () => 1, { locks: L }),
  /lock-capitulo-sem-id/);
assert.equal((await comLockCapitulo('livro-1', async () => 'ok',
  { locks: L })).valor, 'ok');

// 7) nome OPFS bate com o ja usado na ponte; caminho invalido barra
const nomes = [];
const L2 = { request: async (nome, opts, fn) => {
  nomes.push(nome); return fn({ name: nome }); } };
await comLockOpfs('p/f.bin', async () => 1, { locks: L2 });
assert.deepEqual(nomes, ['opfs:tradutor-sync/p/f.bin']);
await assert.rejects(comLockOpfs('../fora.bin', async () => 1,
  { locks: L2 }), /caminho-invalido/);

// 8) listarLocks sem clientId
const lista = await listarLocks(L);
assert.equal(lista.ok, true);
assert.ok(!JSON.stringify(lista).includes('segredo'));
assert.equal((await listarLocks(null)).ok, false);

// 9) ponte OPFS: outra aba segurando o lock nao trava para sempre;
//    gravar devolve motivo lock-timeout nomeado
const L3 = fakeLocks();
let solta3; const trava3 = comLock('opfs:tradutor-sync/p/g.bin', () =>
  new Promise(r => { solta3 = r; }), { locks: L3 });
await new Promise(r => setTimeout(r, 5));
const ponte = criarPonteOpfsSync({ locks: L3, lockTimeoutMs: 20,
  timeoutMs: 2000,
  workerFactory: () => { throw new Error('worker nao devia nascer'); } });
const gravado = await ponte.gravarArquivo('p/g.bin',
  new TextEncoder().encode('x'));
assert.equal(gravado.ok, false);
assert.equal(gravado.motivo, 'lock-timeout');
solta3(); await trava3;

// 10) acquireRunLock: request rejeitando antes de conceder recusa
//     (null), nao finge lock obtido
const quebrado = { request: () => Promise.reject(new Error('boom')) };
assert.equal(await acquireRunLock(quebrado), null);

console.log('web-locks-1364 ok');
