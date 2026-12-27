// SPDX-License-Identifier: AGPL-3.0-only
// OPFS sync auditado 26/12: createSyncAccessHandle so existe em
// Dedicated Worker. Este core e o manipulador do worker, testavel
// com storage fake. Diferente da proposta externa: caminho fica
// isolado em tradutor-sync/ (nunca checkpoint/modelo do OPFS),
// abrir duplicado barra sem vazar handle, ler devolve so os bytes
// lidos, faixa/chunk tem teto para o G15, escrita parcial completa
// em loop e ping nao finge suporte sync antes de abrir de verdade.
// Checkpoint estruturado continua no IndexedDB (oncomplete);
// aqui so binario grande. Campo G15 NAO PROVADO.
export const OPFS_SYNC_PREFIX = 'tradutor-sync';
export const OPFS_SYNC_MAX_CHUNK = 4 * 1024 * 1024;
const erro = code => Object.assign(new Error(code), { code });

// Lock exclusivo do sync handle (auditado 26/12): outra aba/worker
// com handle aberto faz createSyncAccessHandle rejeitar. Nomeia
// arquivo-bloqueado retriavel. InvalidStateError sozinho NAO e
// lock (handle fechado/inativo) e nao repete.
export function classificarErroLockOpfs(e) {
  const nome = e?.name || '';
  const msg = String(e?.message || e || '').toLowerCase();
  if (nome === 'NoModificationAllowedError' ||
      msg.includes('access handle') || msg.includes('exclusive') ||
      msg.includes('in use') || msg.includes('locked'))
    return { code: 'arquivo-bloqueado', retriable: true };
  return { code: e?.code || nome || 'opfs-sync-erro', retriable: false };
}

export function validarCaminhoOpfsSync(path) {
  const s = String(path ?? '');
  if (!s || s.length > 200 || s.startsWith('/') || s.includes('\\'))
    throw erro('caminho-invalido');
  const partes = s.split('/');
  if (partes.length > 6 || partes.some(p =>
    !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(p) || p === '.' || p === '..'))
    throw erro('caminho-invalido');
  return [OPFS_SYNC_PREFIX, ...partes];
}

export function decisaoQuotaSync({ usage, quota, need, existente = 0 } = {}) {
  const num = v => Number.isFinite(v) && v >= 0 ? v : null;
  const u = num(usage), q = num(quota);
  if (u === null || q === null)
    return { ok: true, motivo: 'quota-nao-medida', livre: null };
  const livre = Math.max(0, q - u);
  const efetivo = Math.max(0, (num(need) ?? 0) - (num(existente) ?? 0));
  return efetivo > livre
    ? { ok: false, motivo: 'quota-insuficiente', livre }
    : { ok: true, motivo: null, livre };
}

function validarFaixa(at, length) {
  if (!Number.isInteger(at) || at < 0) throw erro('faixa-invalida');
  if (length !== null && length !== undefined &&
      (!Number.isInteger(length) || length < 0))
    throw erro('faixa-invalida');
}

export function criarManipuladorOpfsSync({ storage } = {}) {
  const handles = new Map();
  let syncProvado = false;
  async function raiz() {
    if (!storage?.getDirectory) throw erro('opfs-indisponivel');
    return storage.getDirectory();
  }
  async function arquivo(path, create) {
    const partes = validarCaminhoOpfsSync(path);
    let dir = await raiz();
    for (const parte of partes.slice(0, -1))
      dir = await dir.getDirectoryHandle(parte, { create: !!create });
    return { dir, nome: partes[partes.length - 1],
      fh: await dir.getFileHandle(partes[partes.length - 1],
        { create: !!create }) };
  }
  function handle(path) {
    validarCaminhoOpfsSync(path);
    const h = handles.get(path);
    if (!h) throw erro('handle-nao-aberto');
    return h;
  }
  async function tratarInterno(msg) {
    const { id, op } = msg || {};
    try {
      if (op === 'ping') {
        const disponivel = !!storage?.getDirectory;
        const est = disponivel
          ? await storage.estimate?.().catch(() => null) : null;
        const num = v => Number.isFinite(v) && v >= 0 ? v : null;
        const usage = num(est?.usage), quota = num(est?.quota);
        return { id, ok: true, disponivel,
          syncHandle: syncProvado ? 'provado-nesta-sessao' : 'nao-medido',
          usage, quota,
          livre: usage !== null && quota !== null
            ? Math.max(0, quota - usage) : null,
          handlesAbertos: handles.size };
      }
      if (op === 'abrir') {
        validarCaminhoOpfsSync(msg.path);
        if (handles.has(msg.path)) throw erro('handle-ja-aberto');
        const { fh } = await arquivo(msg.path, msg.create);
        if (typeof fh.createSyncAccessHandle !== 'function')
          throw erro('sync-handle-indisponivel');
        const access = await fh.createSyncAccessHandle();
        handles.set(msg.path, access);
        syncProvado = true;
        return { id, ok: true, path: msg.path, size: access.getSize() };
      }
      if (op === 'fechar') {
        validarCaminhoOpfsSync(msg.path);
        const h = handles.get(msg.path);
        if (!h) return { id, ok: true, path: msg.path, jaFechado: true };
        try { h.flush(); } finally { h.close(); handles.delete(msg.path); }
        return { id, ok: true, path: msg.path };
      }
      if (op === 'tamanho')
        return { id, ok: true, size: handle(msg.path).getSize() };
      if (op === 'ler') {
        const h = handle(msg.path);
        validarFaixa(msg.at ?? 0, msg.length);
        const at = msg.at ?? 0, size = h.getSize();
        const n = Math.min(msg.length ?? OPFS_SYNC_MAX_CHUNK,
          OPFS_SYNC_MAX_CHUNK, Math.max(0, size - at));
        const view = new Uint8Array(n);
        const lidos = h.read(view, { at });
        const buffer = view.buffer.slice(0, lidos);
        return { id, ok: true, bytes: lidos, at, buffer };
      }
      if (op === 'escrever') {
        const h = handle(msg.path);
        validarFaixa(msg.at ?? 0, null);
        const data = msg.buffer instanceof ArrayBuffer
          ? new Uint8Array(msg.buffer)
          : msg.buffer instanceof Uint8Array ? msg.buffer : null;
        if (!data) throw erro('dados-invalidos');
        if (data.length > OPFS_SYNC_MAX_CHUNK)
          throw erro('chunk-grande-demais');
        let escritos = 0;
        while (escritos < data.length) {
          const n = h.write(data.subarray(escritos),
            { at: (msg.at ?? 0) + escritos });
          if (!(n > 0)) throw erro('escrita-parcial');
          escritos += n;
        }
        if (msg.flush) h.flush();
        return { id, ok: true, bytes: escritos, at: msg.at ?? 0,
          size: h.getSize() };
      }
      if (op === 'truncar') {
        const h = handle(msg.path);
        if (!Number.isInteger(msg.size) || msg.size < 0)
          throw erro('faixa-invalida');
        h.truncate(msg.size); h.flush();
        return { id, ok: true, size: h.getSize() };
      }
      if (op === 'flush') {
        const h = handle(msg.path); h.flush();
        return { id, ok: true, size: h.getSize() };
      }
      if (op === 'apagar') {
        validarCaminhoOpfsSync(msg.path);
        const h = handles.get(msg.path);
        if (h) { try { h.close(); } catch {} handles.delete(msg.path); }
        const partes = validarCaminhoOpfsSync(msg.path);
        try {
          let dir = await raiz();
          for (const parte of partes.slice(0, -1))
            dir = await dir.getDirectoryHandle(parte);
          await dir.removeEntry(partes[partes.length - 1]);
          return { id, ok: true, path: msg.path };
        } catch (e) {
          if (e?.name === 'NotFoundError')
            return { id, ok: true, path: msg.path, jaAusente: true };
          throw e;
        }
      }
      throw erro('op-desconhecida');
    } catch (e) {
      const c = classificarErroLockOpfs(e);
      return { id, ok: false, code: c.code, retriable: c.retriable,
        erro: String(e?.message || e).slice(0, 200) };
    }
  }
  // Serializa as ops: sem fila, dois abrir concorrentes passavam
  // no handles.has() antes do await e vazavam/colidiam no lock.
  let fila = Promise.resolve();
  function tratar(msg) {
    const run = fila.then(() => tratarInterno(msg));
    fila = run.catch(() => {});
    return run;
  }
  tratar.fecharTodos = () => {
    for (const h of handles.values())
      try { h.flush(); h.close(); } catch {}
    handles.clear();
  };
  return tratar;
}
