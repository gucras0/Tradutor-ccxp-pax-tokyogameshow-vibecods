// SPDX-License-Identifier: AGPL-3.0-only
// Camada IDB extraida do basico.js (v486): operacao so resolve
// no tx.oncomplete (transacao inteira), nunca no request put.
// Kill entre put e oncomplete = nao confirmado; Retomar refaz
// so essa pagina. Testavel com IDB fake, sem DOM.
// Auditoria externa IndexedDB (26/12/2026): quota/persist ja
// existiam no caminho vivo; furos provados corrigidos aqui:
// erro sincrono (put/transaction) vazava a conexao aberta,
// upgrade recriava store existente, quota invalida virava
// silencio e erro de gravacao nao tinha motivo nomeado.
export function classificarErroIdb(e) {
  if (!e) return 'idb-erro';
  if (e.code === 'quota' || e.name === 'QuotaExceededError' ||
      /quota/i.test(String(e.message || ''))) return 'quota-estourada';
  if (e.code === 'idb-indisponivel') return 'idb-indisponivel';
  if (/bloqueado/i.test(String(e.message || ''))) return 'idb-bloqueado';
  if (e.name === 'AbortError' || /abortad/i.test(String(e.message || '')))
    return 'idb-abortado';
  return 'idb-erro';
}
// Quota da origem (IDB+Cache+OPFS compartilham): estimate
// ausente/invalido = nao-medido (null), nao bloqueia nem
// promete espaco. Cheio (>=98% ou <2MB livres) barra antes
// de gravar, com motivo nomeado em vez de QuotaExceeded no meio.
export function decisaoQuotaIdb(estimate) {
  const quota = Number(estimate?.quota), usage = Number(estimate?.usage);
  if (!Number.isFinite(quota) || !Number.isFinite(usage) || quota <= 0 || usage < 0)
    return { ok: true, motivo: null, livreBytes: null, usoPct: null,
      estado: 'quota-nao-medida' };
  const livreBytes = Math.max(0, quota - usage);
  const usoPct = Math.round((usage / quota) * 1000) / 10;
  const ok = usage <= quota * 0.98 && livreBytes >= 2 * 1024 * 1024;
  return { ok, motivo: ok ? null : 'quota-baixa', livreBytes, usoPct,
    estado: ok ? 'quota-medida-ok' : 'quota-medida-baixa' };
}
// Resumo leve p/ log do checkpoint: contagens, sem texto.
export function resumoCheckpointIdb(record) {
  const parts = Array.isArray(record?.parts) ? record.parts : [];
  return { v: record?.v ?? null, savedAt: record?.savedAt ?? null,
    partes: parts.length,
    traduzidas: parts.filter(p => String(p || '').trim()).length,
    incertas: Array.isArray(record?.uncertain) ? record.uncertain.length : 0 };
}
export function criarIdbOp({ abrirBanco, bloqueado = () => false } = {}) {
  return async (mode, fn) => {
    if (bloqueado(mode)) throw new Error('idb-bloqueado-nao-confirmado');
    const db = await abrirBanco();
    return new Promise((resolve, reject) => {
      let tx, req = null;
      try {
        tx = db.transaction('progresso', mode);
        // Handlers ligados ANTES do pedido; dentro da transacao so
        // pedidos IDB dela (trabalho externo = auto-commit/inactive).
        tx.oncomplete = () => { db.close(); resolve(req?.result); };
        tx.onerror = () => { db.close();
          reject(tx.error || new Error('gravação falhou')); };
        tx.onabort = () => { db.close();
          reject(tx.error || new Error('gravação abortada')); };
        req = fn(tx.objectStore('progresso'));
      } catch (e) {
        // Erro sincrono (DataCloneError, store ausente): fecha a
        // conexao em vez de vazar aberta e rejeita nomeado.
        try { tx?.abort?.(); } catch {}
        db.close(); reject(e);
      }
    });
  };
}
export function abrirBancoProgresso(indexedDBImpl = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!indexedDBImpl?.open) {
      const e = new Error('IndexedDB indisponível neste navegador');
      e.code = 'idb-indisponivel'; reject(e); return;
    }
    const req = indexedDBImpl.open('tradutor-basico', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames?.contains('progresso'))
        req.result.createObjectStore('progresso');
    };
    req.onsuccess = () => {
      const db = req.result;
      // Outra aba pedindo upgrade nao fica bloqueada por nos.
      if (db) db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB bloqueado por outra aba'));
  });
}
