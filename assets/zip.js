// ZIP sem compressão (store) — suficiente para CBZ e pacote Markdown,
// sem dependência. Antes vivia dentro do api.js.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
export function createZip(files = []) {
  if (files.length > 65535) throw new Error('ZIP barrado: arquivos demais p/ ZIP clássico (sem ZIP64); divida em lotes.');
  const seenNames = new Set();
  for (const f of files) {
    const n = String(f?.name || '');
    if (!n || n.startsWith('/') || n.includes('\\') || n.split('/').includes('..'))
      throw new Error('ZIP barrado: nome inseguro: ' + n);
    if (seenNames.has(n)) throw new Error('ZIP barrado: nome duplicado: ' + n);
    seenNames.add(n);
    const len = typeof f.data === 'string' ? f.data.length : (f.data?.byteLength ?? f.data?.length ?? 0);
    if (len > 0xffffffff) throw new Error('ZIP barrado: arquivo grande demais p/ ZIP clássico (sem ZIP64): ' + n);
  }
  const encoder = new TextEncoder();
  const chunks = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = typeof file.data === 'string' ? encoder.encode(file.data)
      : file.data instanceof ArrayBuffer ? new Uint8Array(file.data)
      : ArrayBuffer.isView(file.data) ? new Uint8Array(file.data.buffer, file.data.byteOffset, file.data.byteLength)
      : file.data;
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, data);
    const header = new DataView(new ArrayBuffer(46));
    header.setUint32(0, 0x02014b50, true); header.setUint16(4, 20, true);
    header.setUint16(6, 20, true); header.setUint16(8, 0x0800, true);
    header.setUint32(16, crc, true); header.setUint32(20, data.length, true);
    header.setUint32(24, data.length, true); header.setUint16(28, name.length, true);
    header.setUint32(42, offset, true);
    central.push(new Uint8Array(header.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const zip = new Uint8Array(all.reduce((sum, chunk) => sum + chunk.length, 0));
  let position = 0;
  for (const chunk of all) { zip.set(chunk, position); position += chunk.length; }
  return zip;
}
// Base64 em pedaços: String.fromCharCode(...bytes) estoura a pilha em ZIP grande.
export function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

// ZIP em worker (pool pequeno, fila): CRC de pacote grande não
// congela a tela nem o botão Parar. Buffers vão transferíveis —
// cópia fatiada antes, pra não destacar (detach) o dado de quem
// chamou, que pode reusar. Sem Worker (Node, navegador velho) ou
// worker quebrado: cai pro síncrono, mesmo resultado. SWARM-
// GOOGLE-36: worker quebrado também resolve a fila (ninguém fica
// pendurado), abort não cai no síncrono e progresso é fase nomeada
// (inicio/fila/worker/fallback-sincrono/pronto/cancelado), sem
// percentual inventado dentro do CRC.
let zipPool = null;
const zipAbortedError = () => Object.assign(
  new Error('Montagem do ZIP cancelada.'), { code: 'aborted' });
function makeZipPool() {
  const total = Math.max(1, Math.min(2,
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 1));
  const workers = [], queue = [];
  let nextId = 1;
  const pool = { run: null };
  const settle = (job, fn, value) => {
    if (!job || job.settled) return;
    job.settled = true;
    job.signal?.removeEventListener?.('abort', job.onAbort);
    fn(value);
  };
  const failSlot = (slot, error, currentError = error) => {
    const at = workers.indexOf(slot);
    if (at >= 0) workers.splice(at, 1);
    try { slot.worker.terminate?.(); } catch { /* já quebrado */ }
    const job = slot.job; slot.busy = false; slot.job = null;
    if (job) job.slot = null;
    settle(job, job?.reject, currentError);
    if (!workers.length) {
      if (zipPool === pool) zipPool = null;
      while (queue.length) {
        const queued = queue.shift();
        settle(queued, queued.reject, error);
      }
      return;
    }
    dispatch();
  };
  const dispatch = () => {
    let slot;
    while (queue.length && (slot = workers.find(w => !w.busy))) {
      const job = queue.shift();
      if (job.settled) continue;
      if (job.signal?.aborted) {
        job.progress('cancelado');
        settle(job, job.reject, zipAbortedError());
        continue;
      }
      slot.busy = true; slot.job = job; job.slot = slot;
      job.progress('worker');
      try {
        const files = job.files.map(f => {
          const bytes = typeof f.data === 'string'
            ? new TextEncoder().encode(f.data) : f.data;
          const copy = bytes.slice();
          return { name: f.name, data: copy.buffer };
        });
        slot.worker.postMessage(
          { id: job.id, type: 'zip', files }, files.map(f => f.data));
      } catch (e) {
        failSlot(slot, new Error('worker de ZIP quebrou'));
      }
    }
  };
  try {
    for (let i = 0; i < total; i++) {
      const worker = new Worker(new URL('./cpu-worker.js?v='+(new URL(import.meta.url).searchParams.get('v')||'dev'), import.meta.url),
        { type: 'module' });
      const slot = { worker, busy: false, job: null };
      worker.onmessage = e => {
        const job = slot.job;
        if (!job || e.data?.id !== job.id) return;
        slot.busy = false; slot.job = null; job.slot = null;
        if (e.data?.ok) settle(job, job.resolve, new Uint8Array(e.data.buffer));
        else settle(job, job.reject,
          new Error(e.data?.error || 'worker de ZIP falhou'));
        dispatch();
      };
      worker.onerror = () => failSlot(slot,
        new Error('worker de ZIP quebrou'));
      workers.push(slot);
    }
  } catch (e) {
    for (const slot of workers) {
      try { slot.worker.terminate?.(); } catch { /* já quebrado */ }
    }
    throw e;
  }
  pool.run = (files, { signal = null, progress = () => {} } = {}) =>
    new Promise((resolve, reject) => {
      const job = { id: nextId++, files, resolve, reject, signal,
        progress, settled: false, slot: null, onAbort: null };
      job.onAbort = () => {
        if (job.settled) return;
        progress('cancelado');
        const at = queue.indexOf(job);
        if (at >= 0) {
          queue.splice(at, 1);
          settle(job, reject, zipAbortedError());
        } else if (job.slot) {
          // Worker rodando não recebe abort no meio do CRC: encerra
          // esse worker; a fila segue no outro ou cai no síncrono.
          failSlot(job.slot, new Error('worker de ZIP quebrou'),
            zipAbortedError());
        } else settle(job, reject, zipAbortedError());
      };
      if (signal?.aborted) { job.onAbort(); return; }
      signal?.addEventListener?.('abort', job.onAbort, { once: true });
      queue.push(job);
      progress(workers.some(w => !w.busy) ? 'fila' : 'fila');
      dispatch();
    });
  return pool;
}
export async function createZipAsync(files = [], options = {}) {
  const signal = options?.signal || null;
  const totalBytes = files.reduce((n, f) => n +
    (typeof f.data === 'string'
      ? (f.data.length > 1400000
        ? new TextEncoder().encode(f.data).length : f.data.length)
      : (f.data?.byteLength ?? f.data?.length ?? 0)), 0);
  const progress = phase => {
    try { options?.onProgress?.({ phase, files: files.length, totalBytes }); }
    catch { /* progresso não derruba a montagem */ }
  };
  if (signal?.aborted) { progress('cancelado'); throw zipAbortedError(); }
  progress('inicio');
  // Pacote pequeno: worker custa mais que o CRC. Só o grande sai.
  if (totalBytes < 4 * 1024 * 1024 || typeof Worker === 'undefined') {
    const zip = createZip(files);
    if (signal?.aborted) { progress('cancelado'); throw zipAbortedError(); }
    progress('pronto');
    return zip;
  }
  try {
    zipPool = zipPool || makeZipPool();
    const zip = await zipPool.run(files, { signal, progress });
    if (signal?.aborted) { progress('cancelado'); throw zipAbortedError(); }
    progress('pronto');
    return zip;
  } catch (e) {
    if (e?.code === 'aborted' || signal?.aborted) throw zipAbortedError();
    progress('fallback-sincrono');
    const zip = createZip(files);
    if (signal?.aborted) { progress('cancelado'); throw zipAbortedError(); }
    progress('pronto');
    return zip;
  }
}

// Reabre o ZIP pelo diretório central e confere o conjunto esperado
// de nomes (identidade do artefato, não qualidade). Divergência barra.
export function verifyZipEntries(zipBytes, expectedNames = []) {
  const bytes = zipBytes instanceof Uint8Array ? zipBytes : new Uint8Array(zipBytes || []);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65536); i--)
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('ZIP barrado: diretório central não encontrado ao reabrir.');
  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  const names = [], dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(pos, true) !== 0x02014b50)
      throw new Error('ZIP barrado: entrada central corrompida ao reabrir.');
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    if (!name || name.startsWith('/') || name.includes('\\') || name.split('/').includes('..'))
      throw new Error('ZIP barrado: nome inseguro ao reabrir: ' + name);
    const method = view.getUint16(pos + 10, true);
    const crc = view.getUint32(pos + 16, true);
    const compSize = view.getUint32(pos + 20, true);
    const localOff = view.getUint32(pos + 42, true);
    if (localOff + 30 > bytes.length || view.getUint32(localOff, true) !== 0x04034b50)
      throw new Error('ZIP barrado: cabeçalho local corrompido: ' + name);
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const lName = dec.decode(bytes.subarray(localOff + 30, localOff + 30 + lNameLen));
    if (lName !== name) throw new Error('ZIP barrado: nome local diverge do central: ' + name);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > bytes.length)
      throw new Error('ZIP barrado: dados truncados: ' + name);
    if (method === 0 && crc32(bytes.subarray(dataStart, dataStart + compSize)) !== crc)
      throw new Error('ZIP barrado: CRC diverge (dado corrompido): ' + name);
    names.push(name);
    pos += 46 + nameLen + extraLen + commentLen;
  }
  const expected = [...expectedNames].sort(), got = [...names].sort();
  if (JSON.stringify(expected) !== JSON.stringify(got))
    throw new Error(`ZIP barrado: conjunto reaberto diverge do esperado (esperado ${expected.join(', ')}; reaberto ${got.join(', ')}).`);
  return names;
}

// ZIP progressivo (600 paginas): le uma entrada por vez de array,
// iteravel ou async iteravel e escreve local+nome+dados no sink
// (OPFS writable, arquivo, coletor de teste). So metadados do
// diretorio central ficam na memoria; pagina nao e retida.
export async function escreverZipProgressivo(fonte, sink, opts = {}) {
  if (!sink?.write) throw new Error('ZIP progressivo sem sink.write');
  const encoder = new TextEncoder();
  const central = [], seen = new Set();
  let offset = 0, count = 0, bytes = 0;
  const escrever = async chunk => { await sink.write(chunk);
    offset += chunk.length; bytes += chunk.length; };
  const iterador = fonte?.[Symbol.asyncIterator]
    ? fonte[Symbol.asyncIterator]()
    : (async function* () { for (const f of fonte || []) yield f; })();
  for (;;) {
    if (opts.signal?.aborted) throw zipAbortedError();
    const proximo = await iterador.next();
    if (proximo.done) break;
    const file = proximo.value;
    const n = String(file?.name || '');
    if (!n || n.startsWith('/') || n.includes('\\') || n.split('/').includes('..'))
      throw new Error('ZIP barrado: nome inseguro: ' + n);
    if (seen.has(n)) throw new Error('ZIP barrado: nome duplicado: ' + n);
    seen.add(n); count++;
    if (count > 65535) throw new Error('ZIP barrado: arquivos demais p/ ZIP clássico (sem ZIP64); divida em lotes.');
    const data = typeof file.data === 'string' ? encoder.encode(file.data)
      : file.data instanceof ArrayBuffer ? new Uint8Array(file.data)
      : ArrayBuffer.isView(file.data)
        ? new Uint8Array(file.data.buffer, file.data.byteOffset, file.data.byteLength)
        : file.data;
    if (!data || data.length > 0xffffffff)
      throw new Error('ZIP barrado: arquivo grande demais p/ ZIP clássico (sem ZIP64): ' + n);
    const name = encoder.encode(n), crc = crc32(data), at = offset;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    await escrever(new Uint8Array(local.buffer));
    await escrever(name);
    // Dados em fatias: sink OPFS nao recebe pagina gigante de uma vez.
    for (let i = 0; i < data.length; i += 262144)
      await escrever(data.subarray(i, i + 262144));
    const header = new DataView(new ArrayBuffer(46));
    header.setUint32(0, 0x02014b50, true); header.setUint16(4, 20, true);
    header.setUint16(6, 20, true); header.setUint16(8, 0x0800, true);
    header.setUint32(16, crc, true); header.setUint32(20, data.length, true);
    header.setUint32(24, data.length, true); header.setUint16(28, name.length, true);
    header.setUint32(42, at, true);
    central.push({ header: new Uint8Array(header.buffer), name });
    try { opts.onProgress?.({ files: count, bytes, name: n }); } catch {}
    try { await file.liberar?.(); } catch {}
  }
  const centralStart = offset;
  for (const c of central) { await escrever(c.header); await escrever(c.name); }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, count, true); end.setUint16(10, count, true);
  end.setUint32(12, offset - centralStart, true);
  end.setUint32(16, centralStart, true);
  await escrever(new Uint8Array(end.buffer));
  return { files: count, bytes };
}
