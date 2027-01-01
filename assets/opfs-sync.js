// SPDX-License-Identifier: AGPL-3.0-only
// Ponte main <-> worker do OPFS sync. Um worker preguicoso por vez,
// timeout nomeado (proposta externa pendurava para sempre), caminho
// validado antes de enviar, gravar/ler em chunks com teto para nao
// carregar arquivo inteiro no heap do G15. Worker so nasce no uso.
// Bloqueio auditado 26/12: fila local serializa as ops (duas
// gravacoes concorrentes nao colidem no lock exclusivo),
// gravar/ler/apagar passam por navigator.locks entre abas quando
// existe, retry so em arquivo-bloqueado com backoff curto. Reuso
// de handle rejeitado: fechar de um fecharia o do outro.
import { validarCaminhoOpfsSync, decisaoQuotaSync }
  from './opfs-sync-core.js?v=1.2.154';
import { comLockOpfs, diagnosticoLocks }
  from './web-locks.js?v=1.2.154';

export function criarPonteOpfsSync({ workerFactory, timeoutMs = 30000,
    locks = globalThis.navigator?.locks, lockTimeoutMs = 30000,
    dormir = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  let worker = null, seq = 0;
  const pending = new Map();
  function garantirWorker() {
    if (worker) return worker;
    worker = workerFactory ? workerFactory()
      : new Worker(new URL('./opfs-sync-worker.js?v=1.2.154',
          import.meta.url), { type: 'module' });
    worker.onmessage = ev => {
      const { id, ...rest } = ev.data || {};
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id); clearTimeout(p.timer);
      if (rest.ok) p.resolve(rest);
      else p.reject(Object.assign(
        new Error(rest.erro || rest.code || 'opfs-sync-falhou'), rest));
    };
    worker.onerror = () => {
      for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.reject(Object.assign(new Error('worker-opfs-morreu'),
          { code: 'worker-opfs-morreu' }));
      }
      pending.clear(); worker = null;
    };
    return worker;
  }
  function call(op, payload = {}, transfer = []) {
    if (payload.path !== undefined) validarCaminhoOpfsSync(payload.path);
    const id = ++seq;
    const w = garantirWorker();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Object.assign(new Error('opfs-sync-timeout'),
          { code: 'opfs-sync-timeout' }));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      try { w.postMessage({ id, op, ...payload }, transfer); }
      catch (e) { pending.delete(id); clearTimeout(timer); reject(e); }
    });
  }
  const ops = {
    ping: () => call('ping'),
    abrir: (path, { create = true } = {}) => call('abrir', { path, create }),
    fechar: path => call('fechar', { path }),
    tamanho: path => call('tamanho', { path }),
    ler: (path, { at = 0, length = null } = {}) =>
      call('ler', { path, at, length }),
    escrever: (path, data, { at = 0, flush = true } = {}) => {
      const buffer = data instanceof ArrayBuffer ? data
        : data.buffer.slice(data.byteOffset,
            data.byteOffset + data.byteLength);
      return call('escrever', { path, at, buffer, flush }, [buffer]);
    },
    truncar: (path, size = 0) => call('truncar', { path, size }),
    flush: path => call('flush', { path }),
    apagar: path => call('apagar', { path }),
    // Grava em chunks de 1 MiB. Quota conferida antes de truncar
    // (sobrescrever nao conta duas vezes); se falhar no meio, o
    // arquivo anterior ja foi truncado — motivo nomeado, sem fingir
    // atomicidade. Nao usar para checkpoint (IndexedDB) nem modelo.
    async gravarArquivo(path, data) {
      const bytes = data instanceof ArrayBuffer
        ? new Uint8Array(data) : data;
      const ping = await ops.ping();
      if (!ping.disponivel) return { ok: false, motivo: 'opfs-indisponivel' };
      const aberto = await ops.abrir(path, { create: true });
      try {
        const quota = decisaoQuotaSync({ usage: ping.usage,
          quota: ping.quota, need: bytes.length,
          existente: aberto.size });
        if (!quota.ok) return { ok: false, motivo: quota.motivo,
          livre: quota.livre, need: bytes.length };
        await ops.truncar(path, 0);
        let offset = 0;
        while (offset < bytes.length) {
          const chunk = bytes.subarray(offset, offset + 1048576);
          const r = await ops.escrever(path,
            chunk.slice().buffer, { at: offset, flush: false });
          offset += r.bytes;
        }
        const fim = await ops.flush(path);
        return { ok: true, bytes: offset, size: fim.size, path,
          quotaMotivo: quota.motivo };
      } finally { await ops.fechar(path).catch(() => {}); }
    },
    // Le em chunks e barra arquivo acima do teto sem carregar tudo.
    async lerArquivo(path, { maxBytes = 64 * 1024 * 1024 } = {}) {
      const aberto = await ops.abrir(path, { create: false });
      try {
        if (aberto.size > maxBytes)
          return { ok: false, motivo: 'arquivo-grande-demais',
            size: aberto.size, maxBytes };
        const partes = []; let offset = 0;
        while (offset < aberto.size) {
          const r = await ops.ler(path,
            { at: offset, length: Math.min(1048576, aberto.size - offset) });
          if (!(r.bytes > 0)) break;
          partes.push(new Uint8Array(r.buffer)); offset += r.bytes;
        }
        const buffer = new ArrayBuffer(offset);
        const view = new Uint8Array(buffer); let pos = 0;
        for (const p of partes) { view.set(p, pos); pos += p.length; }
        return { ok: true, buffer, bytes: offset, size: aberto.size };
      } finally { await ops.fechar(path).catch(() => {}); }
    },
    terminarWorker() {
      if (!worker) return;
      worker.terminate?.(); worker = null;
      for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.reject(Object.assign(new Error('worker-terminado'),
          { code: 'worker-terminado' }));
      }
      pending.clear();
    },
  };
  // Fila local: uma op OPFS por vez nesta aba. Erro nao trava a
  // fila. Ops compostas usam ops.* crus por dentro (sem deadlock).
  let fila = Promise.resolve();
  const enfileirar = fn => {
    const run = fila.then(fn, fn);
    fila = run.catch(() => {});
    return run;
  };
  // Espera de lock com teto: outra aba segurando nao trava a fila
  // para sempre; estouro volta motivo nomeado, sem rodar a op.
  const comLockArquivo = async (path, fn) => {
    validarCaminhoOpfsSync(path);
    const r = await comLockOpfs(path, fn,
      { locks, timeoutMs: lockTimeoutMs });
    if (r.ok) return r.valor;
    // Snapshot so diagnostico da falha (query nao decide nada;
    // o request ja decidiu). Nome exato, sem clientId no log.
    const diag = await diagnosticoLocks({ locks,
      interesses: [`opfs:tradutor-sync/${path}`] }).catch(() => null);
    return { ok: false, motivo: r.code, erro: r.erro || null,
      locks: diag };
  };
  const ponte = {
    ping: () => enfileirar(() => ops.ping()),
    abrir: (path, opts) => enfileirar(() => ops.abrir(path, opts)),
    // Retry curto so quando outra aba segura o lock; outro erro
    // sobe na hora. Quem abrir com retry fecha com fechar.
    abrirComRetry: (path, opts = {},
        { tentativas = 4, baseMs = 50 } = {}) =>
      enfileirar(async () => {
        let ultimo;
        for (let i = 0; i < tentativas; i++) {
          try { return await ops.abrir(path, opts); }
          catch (e) {
            ultimo = e;
            if (e?.code !== 'arquivo-bloqueado' ||
                i === tentativas - 1) throw e;
            await dormir(baseMs * (2 ** i));
          }
        }
        throw ultimo;
      }),
    fechar: path => enfileirar(() => ops.fechar(path)),
    tamanho: path => enfileirar(() => ops.tamanho(path)),
    ler: (path, opts) => enfileirar(() => ops.ler(path, opts)),
    escrever: (path, data, opts) =>
      enfileirar(() => ops.escrever(path, data, opts)),
    truncar: (path, size) => enfileirar(() => ops.truncar(path, size)),
    flush: path => enfileirar(() => ops.flush(path)),
    apagar: path => enfileirar(() =>
      comLockArquivo(path, () => ops.apagar(path))),
    gravarArquivo: (path, data) => enfileirar(() =>
      comLockArquivo(path, () => ops.gravarArquivo(path, data))),
    lerArquivo: (path, opts) => enfileirar(() =>
      comLockArquivo(path, () => ops.lerArquivo(path, opts))),
    diagnosticoLocks: () => diagnosticoLocks({ locks }),
    terminarWorker: () => ops.terminarWorker(),
  };
  return ponte;
}

let padrao = null;
const lazy = () => padrao ??= criarPonteOpfsSync();
export const opfsSyncPing = () => lazy().ping();
export const opfsSyncGravarArquivo = (path, data) =>
  lazy().gravarArquivo(path, data);
export const opfsSyncLerArquivo = (path, opts) =>
  lazy().lerArquivo(path, opts);
export const opfsSyncApagar = path => lazy().apagar(path);
export const opfsSyncTerminarWorker = () => padrao?.terminarWorker();
