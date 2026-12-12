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
  const encoder = new TextEncoder();
  const chunks = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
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
// worker quebrado: cai pro síncrono, mesmo resultado.
let zipPool = null;
function makeZipPool() {
  const total = Math.max(1, Math.min(2,
    (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 1));
  const workers = [], queue = [];
  let nextId = 1;
  const dispatch = () => {
    const slot = workers.find(w => !w.busy);
    if (!slot || !queue.length) return;
    const job = queue.shift();
    slot.busy = true; slot.job = job;
    const files = job.files.map(f => {
      const bytes = typeof f.data === 'string'
        ? new TextEncoder().encode(f.data) : f.data;
      const copy = bytes.slice();
      return { name: f.name, data: copy.buffer };
    });
    slot.worker.postMessage(
      { id: job.id, type: 'zip', files }, files.map(f => f.data));
  };
  for (let i = 0; i < total; i++) {
    const worker = new Worker(new URL('./cpu-worker.js?v='+(new URL(import.meta.url).searchParams.get('v')||'dev'), import.meta.url),
      { type: 'module' });
    const slot = { worker, busy: false, job: null };
    worker.onmessage = e => {
      const job = slot.job; slot.busy = false; slot.job = null;
      if (e.data?.ok) job.resolve(new Uint8Array(e.data.buffer));
      else job.reject(new Error(e.data?.error || 'worker de ZIP falhou'));
      dispatch();
    };
    worker.onerror = () => {
      const job = slot.job; slot.busy = false; slot.job = null;
      zipPool = null; // worker quebrado não volta: próximo cai no síncrono
      job?.reject(new Error('worker de ZIP quebrou'));
    };
    workers.push(slot);
  }
  return { run: files => new Promise((resolve, reject) => {
    queue.push({ id: nextId++, files, resolve, reject }); dispatch();
  }) };
}
export async function createZipAsync(files = []) {
  const total = files.reduce((n, f) =>
    n + (typeof f.data === 'string' ? f.data.length : (f.data?.length || 0)), 0);
  // Pacote pequeno: worker custa mais que o CRC. Só o grande sai.
  if (total < 4 * 1024 * 1024 || typeof Worker === 'undefined')
    return createZip(files);
  try {
    zipPool = zipPool || makeZipPool();
    return await zipPool.run(files);
  } catch { return createZip(files); }
}
