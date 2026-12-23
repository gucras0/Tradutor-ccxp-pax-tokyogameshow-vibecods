// SPDX-License-Identifier: AGPL-3.0-only
// Camada IDB extraida do basico.js (v486): operacao so resolve
// no tx.oncomplete (transacao inteira), nunca no request put.
// Kill entre put e oncomplete = nao confirmado; Retomar refaz
// so essa pagina. Testavel com IDB fake, sem DOM.
export function criarIdbOp({ abrirBanco, bloqueado = () => false } = {}) {
  return async (mode, fn) => {
    if (bloqueado(mode)) throw new Error('idb-bloqueado-nao-confirmado');
    const db = await abrirBanco();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('progresso', mode);
      let req = null;
      // Handlers ligados ANTES do pedido; dentro da transacao so
      // pedidos IDB dela (trabalho externo = auto-commit/inactive).
      tx.oncomplete = () => { db.close(); resolve(req?.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close();
        reject(tx.error || new Error('gravação abortada')); };
      req = fn(tx.objectStore('progresso'));
    });
  };
}
export function abrirBancoProgresso(indexedDBImpl = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    const req = indexedDBImpl.open('tradutor-basico', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('progresso');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB bloqueado por outra aba'));
  });
}
