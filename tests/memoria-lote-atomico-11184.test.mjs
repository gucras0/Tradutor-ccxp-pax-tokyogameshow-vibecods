// Auditoria GPL 11/12/2026: saveAll fazia uma transação por
// segmento — aba morta no meio deixava lote parcial gravado.
// Lote tem que ser tudo-ou-nada: uma transação só, item inválido
// aborta e nada fica. Fake IndexedDB mínimo e determinístico:
// escrita só aplica no commit; abort descarta; put sem id (keyPath)
// lança na hora, como no navegador. Sem dependência nova.
import assert from 'node:assert/strict';

const bancos = new Map();
function fakeIndexedDB() {
  return {
    open(nome) {
      const req = {};
      queueMicrotask(() => {
        let db = bancos.get(nome);
        const novo = !db;
        if (novo) {
          db = {
            stores: new Map(),
            createObjectStore(s) { if (!this.stores.has(s)) this.stores.set(s, new Map()); },
            transaction(store) {
              const dados = this.stores.get(store);
              const ops = [];
              let abortada = false;
              const t = {
                objectStore: () => ({
                  put: (v, k) => {
                    const chave = k ?? v?.id;
                    if (chave == null) throw new Error('DataError: put sem id (keyPath)');
                    ops.push(() => dados.set(chave, v));
                    return {};
                  },
                  get: k => ({ result: dados.get(k) }),
                  getAll: () => ({ result: [...dados.values()] }),
                  clear: () => { ops.push(() => dados.clear()); return {}; },
                  delete: k => { ops.push(() => dados.delete(k)); return {}; },
                }),
                abort() {
                  if (abortada) return;
                  abortada = true;
                  queueMicrotask(() => t.onabort?.());
                },
              };
              queueMicrotask(() => {
                if (abortada) return;
                for (const op of ops) op();
                t.oncomplete?.();
              });
              return t;
            },
            close() {},
          };
          bancos.set(nome, db);
        }
        req.result = db;
        if (novo) req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
}
globalThis.indexedDB = fakeIndexedDB();
const { memoryStore } = await import('../assets/memoria.js');

// lote com item inválido: nada grava (nem o item válido antes dele)
{
  await memoryStore.clear();
  await assert.rejects(memoryStore.saveAll([{ id: 'a' }, { semId: true }]),
    'lote inválido rejeita');
  assert.deepEqual(await memoryStore.list(), [],
    'lote abortado não deixa segmento parcial gravado');
}
// lote válido: grava todos
{
  await memoryStore.clear();
  await memoryStore.saveAll([{ id: 'a' }, { id: 'b' }]);
  assert.equal((await memoryStore.list()).length, 2);
}
// lote inválido depois de dado bom: dado bom anterior fica, lote novo não entra parcial
{
  await assert.rejects(memoryStore.saveAll([{ id: 'c' }, { semId: true }]));
  const ids = (await memoryStore.list()).map(s => s.id).sort();
  assert.deepEqual(ids, ['a', 'b'], 'sem c parcial, sem apagar a/b');
}
console.log('verde lote atômico memória');
