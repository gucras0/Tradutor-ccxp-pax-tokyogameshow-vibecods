// SPDX-License-Identifier: AGPL-3.0-only
// Mesa Livre: persistencia local-first. Conceito auditado do
// Togetherness Table (sjbrown/togetherness, AGPL-3.0): documento
// vive no navegador (IndexedDB) e sincroniza P2P; nenhum codigo
// dele copiado aqui, esta e implementacao propria minima.
// IndexedDB e a copia principal (sem o teto curto do
// localStorage, que estoura com imagem da mesa); localStorage
// segue como espelho e migracao: quem foi salvo mais tarde vence,
// com carimbo de tempo nos dois lados. Sem IndexedDB, cai nomeado
// para localStorage; nada guardado devolve null nomeado, nunca
// mesa inventada. Guardado nunca e apagado por esta camada.
export const CHAVE_MESA = 'mesa-livre';
export const CHAVE_MESA_TS = 'mesa-livre-salvo-em';
const BANCO = 'mesa-livre-db', LOJA = 'mesa';
export function abrirBancoIDB(indexedDB = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!indexedDB) return reject(new Error('indexeddb-indisponivel'));
    const req = indexedDB.open(BANCO, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onerror = () => reject(req.error || new Error('indexeddb-erro'));
    req.onsuccess = () => {
      const db = req.result;
      const op = (modo, fn) => new Promise((res, rej) => {
        const tx = db.transaction(LOJA, modo);
        const pedido = fn(tx.objectStore(LOJA));
        pedido.onsuccess = () => res(pedido.result);
        pedido.onerror = () => rej(pedido.error);
        tx.onerror = () => rej(tx.error);
      });
      resolve({ get: k => op('readonly', s => s.get(k)),
        put: (k, v) => op('readwrite', s => s.put(v, k)) });
    };
  });
}
export async function guardarMesaLocal(obj, { localStorage = globalThis.localStorage,
    abrirBanco = () => abrirBancoIDB(), agora = () => Date.now() } = {}) {
  const salvoEm = agora();
  let espelho = false;
  try {
    localStorage?.setItem(CHAVE_MESA, JSON.stringify(obj));
    localStorage?.setItem(CHAVE_MESA_TS, String(salvoEm));
    espelho = true;
  } catch { /* espelho cheio: IndexedDB abaixo e a copia principal */ }
  try {
    const banco = await abrirBanco();
    await banco.put(CHAVE_MESA, { obj, salvoEm });
    return Object.freeze({ fonte: espelho ? 'indexeddb+localstorage' : 'indexeddb',
      salvoEm, motivo: 'ok' });
  } catch (e) {
    return Object.freeze({ fonte: espelho ? 'localstorage' : 'nenhuma',
      salvoEm, motivo: 'indexeddb-indisponivel: '
        + String(e?.message || e) });
  }
}
export async function carregarMesaLocal({ localStorage = globalThis.localStorage,
    abrirBanco = () => abrirBancoIDB() } = {}) {
  let doBanco = null, motivoBanco = null;
  try {
    const banco = await abrirBanco();
    const reg = await banco.get(CHAVE_MESA);
    if (reg && Array.isArray(reg.obj))
      doBanco = { obj: reg.obj, salvoEm: Number(reg.salvoEm) || 0 };
  } catch (e) { motivoBanco = String(e?.message || e); }
  let doEspelho = null;
  try {
    const cru = localStorage?.getItem(CHAVE_MESA);
    if (cru) {
      const obj = JSON.parse(cru);
      if (Array.isArray(obj)) doEspelho = { obj,
        salvoEm: Number(localStorage.getItem(CHAVE_MESA_TS)) || 0 };
    }
  } catch { /* espelho ilegivel nao apaga o banco */ }
  if (doBanco && (!doEspelho || doBanco.salvoEm >= doEspelho.salvoEm))
    return Object.freeze({ obj: doBanco.obj, fonte: 'indexeddb',
      salvoEm: doBanco.salvoEm, motivo: 'ok' });
  if (doEspelho)
    return Object.freeze({ obj: doEspelho.obj, fonte: 'localstorage',
      salvoEm: doEspelho.salvoEm,
      motivo: motivoBanco ? 'indexeddb-indisponivel: ' + motivoBanco : 'ok' });
  return Object.freeze({ obj: null, fonte: 'nenhuma', salvoEm: null,
    motivo: motivoBanco ? 'indexeddb-indisponivel: ' + motivoBanco
      : 'nada-guardado' });
}
