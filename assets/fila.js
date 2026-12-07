// Fila retomável em escala: mil capítulos de mangá ou vários livros.
// O que já ficou pronto fica marcado no aparelho (IndexedDB, só o
// registro leve: id, título, páginas, data — nunca o arquivo traduzido,
// que já baixou). Fechou a aba, volta, sobe os mesmos arquivos e a fila
// pula o que já saiu, sem retraduzir e sem gastar a chave de novo.
const DB = 'tradutor-fila', STORE = 'prontos';

export function queueId(kind, title, size = 0) {
  const s = `${kind}\n${String(title || '').toLowerCase()}\n${size || 0}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${kind}-${h.toString(36)}-${s.length}`;
}

// Separa a fila em pulados (já prontos neste aparelho) e pendentes,
// mantendo a ordem. Funciona igual para 3 ou 1.000 itens.
export function queuePlan(items = [], doneIds = new Set()) {
  const skipped = [], pending = [];
  for (const item of items) (doneIds.has(item.id) ? skipped : pending).push(item);
  return { skipped, pending, total: items.length };
}

export function queueSummary({ done = 0, failed = 0, skipped = 0, total = 0 } = {}) {
  return { done, failed, skipped, total, remaining: Math.max(0, total - done - skipped) };
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB indisponível neste navegador.'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const r = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(r?.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally { db.close(); }
}
export const queueStore = {
  list: async () => (await tx('readonly', s => s.getAll())) || [],
  doneIds: async kind => new Set(((await queueStore.list()) || [])
    .filter(e => !kind || e.kind === kind).map(e => e.id)),
  markDone: entry => tx('readwrite', s => s.put({ ...entry, at: Date.now() })),
  clear: () => tx('readwrite', s => s.clear()),
};
