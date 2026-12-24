// Fila retomável em escala: mil capítulos de mangá ou vários livros.
// O que já ficou pronto fica marcado no aparelho (IndexedDB, só o
// registro leve: id, título, páginas, data — nunca o arquivo traduzido,
// que já baixou). Fechou a aba, volta, sobe os mesmos arquivos e a fila
// pula o que já saiu, sem retraduzir e sem gastar a chave de novo.
const DB = 'tradutor-fila', STORE = 'prontos';

// Identidade da fila não é só nome+tamanho: dois livros diferentes podem
// ter os dois iguais. O título é normalizado (NFC, caixa, espaços e puso
// só nesta chave) e quem chama junta uma impressão do conteúdo amostrado.
export function normalizeQueueTitle(title = '') {
  return String(title || '').normalize('NFC')
    .replace(/[’‘ʼʻʾ`´\uA78B\uA78C]/g, "'")
    .replace(/\s+/g, ' ').trim().toLowerCase();
}
export function queueId(kind, title, size = 0, fingerprint = '') {
  const fp = String(fingerprint || '').trim();
  const s = `${kind}\n${normalizeQueueTitle(title)}\n${size || 0}\n${fp}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `${kind}-${fp ? 'v2-' : ''}${h.toString(36)}-${s.length}`;
}

const SAMPLE_BYTES = 16 * 1024;
function mixHash(state, bytes) {
  let [a, b] = state;
  for (const byte of bytes) {
    a ^= byte; a = Math.imul(a, 0x01000193) >>> 0;
    b = Math.imul(b ^ byte, 0x85ebca6b) >>> 0; b ^= b >>> 13;
  }
  return [a >>> 0, b >>> 0];
}
const mixText = (state, text) => mixHash(state, new TextEncoder().encode(String(text || '')));

// Impressão leve e determinística do conteúdo: nome normalizado e tamanho
// de todas as partes; amostras começo/meio/fim de até três partes
// (primeira/meio/última em capítulo com muitas páginas, para não esquentar
// o aparelho). Não promete igualdade matemática absoluta; serve para não
// confundir arquivos diferentes de mesmo nome e tamanho.
// Sem leitura possível, devolve '' e quem chama não deve pular como pronto.
export async function queueFingerprint(parts = []) {
  const list = (Array.isArray(parts) ? parts : [parts]).filter(Boolean);
  if (!list.length) return '';
  let state = [0x811c9dc5, 0x9e3779b9];
  const sampled = new Set([0, Math.floor((list.length - 1) / 2), list.length - 1]);
  try {
    for (const [index, part] of list.entries()) {
      const blob = part?.blob || part?.file || part;
      const name = part?.name || blob?.name || '';
      const size = Number(part?.size ?? blob?.size);
      if (!blob || typeof blob.slice !== 'function' ||
          typeof blob.arrayBuffer !== 'function' || !Number.isFinite(size))
        return '';
      state = mixText(state, `\n${normalizeQueueTitle(name)}\n${size}\n`);
      if (!sampled.has(index)) continue;
      const starts = [...new Set([
        0,
        Math.max(0, Math.floor(size / 2) - Math.floor(SAMPLE_BYTES / 2)),
        Math.max(0, size - SAMPLE_BYTES),
      ])];
      for (const start of starts) {
        const end = Math.min(size, start + SAMPLE_BYTES);
        if (end <= start) continue;
        state = mixText(state, `@${start}:`);
        state = mixHash(state, new Uint8Array(await blob.slice(start, end).arrayBuffer()));
      }
    }
  } catch { return ''; }
  return state.map(n => n.toString(16).padStart(8, '0')).join('-');
}

// Separa a fila em pulados (já prontos neste aparelho) e pendentes,
// mantendo a ordem. Funciona igual para 3 ou 1.000 itens. Id repetido
// no mesmo lote é ambíguo: os itens ficam pendentes, nunca pulados.
export function queuePlan(items = [], doneIds = new Set()) {
  const counts = new Map();
  for (const item of items) if (item?.id) counts.set(item.id, (counts.get(item.id) || 0) + 1);
  const skipped = [], pending = [], ambiguous = [];
  for (const item of items) {
    if (item?.id && counts.get(item.id) > 1) { ambiguous.push(item); pending.push(item); }
    else if (item?.id && doneIds.has(item.id)) skipped.push(item);
    else pending.push(item);
  }
  return { skipped, pending, ambiguous, total: items.length };
}

// Observadora 8 auditada (externa Nemotron 24/12 18:37): lote
// logico de ate 512 nunca vira residencia. Janela pequena de
// verdade: padrao 1, teto 6 (mesmo teto de checkpointLote512 no
// pipeline); fatia so referencias, nao copia imagem nem metadado.
export function janelaResidenteLote(itens, indice = 0, limite = 1) {
  const base = { bloco: Object.freeze([]), prox: null, fim: false,
    janelaPequena: false };
  if (!Array.isArray(itens))
    return Object.freeze({ ok: false, motivo: 'lote-invalido', ...base });
  if (!Number.isInteger(limite) || limite < 1 || limite > 6)
    return Object.freeze({ ok: false, motivo: 'janela-residente-invalida', ...base });
  if (!Number.isInteger(indice) || indice < 0 || indice > itens.length)
    return Object.freeze({ ok: false, motivo: 'indice-fora-do-lote', ...base });
  const bloco = Object.freeze(itens.slice(indice, indice + limite));
  const prox = indice + bloco.length;
  return Object.freeze({ ok: true, motivo: null, indiceInicial: indice,
    bloco, prox, fim: prox >= itens.length, janelaPequena: true,
    limite });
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
  // Apagar o registro leve é destrutivo para a retomada: só com
  // confirmação explícita de quem chama (a UI pergunta antes).
  clear: async (confirmed = false) => {
    if (confirmed !== true)
      throw new Error('Limpar a fila exige confirmação explícita.');
    return tx('readwrite', s => s.clear());
  },
};
