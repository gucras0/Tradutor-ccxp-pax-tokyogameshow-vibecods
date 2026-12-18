// Ticket #142: revista 521p escaneada ficou 38min no OCR local
// sem lote. Página nova de OCR por rodada tem teto; cache não
// conta, pausa nomeada e Retomar continua do cache.
import assert from 'node:assert/strict';
import { ocrPagesWith } from '../assets/manga.js';
const cacheMap = new Map();
const cache = { get: async p => cacheMap.get(p) || null,
  set: async (p, v) => cacheMap.set(p, v) };
let recognized = 0;
const run = pages => ocrPagesWith(pages, { ocrCache: cache,
  freshBatchLimit: 3, autoPause: false,
  renderPage: async () => ({ width: 100, height: 100 }),
  recognize: async () => { recognized++;
    return { text: 'texto da página com letras bastantes', confidence: 90 }; } });
await assert.rejects(run([1, 2, 3, 4, 5]),
  e => e.code === 'auto-pausa-aparelho' && e.reason === 'lote-ocr-completo',
  'lote de páginas novas pausa nomeado');
assert.equal(recognized, 3, 'só o lote foi OCR');
assert.equal(cacheMap.size, 3, 'lote guardado no cache');
const rest = await run([1, 2, 3, 4, 5]);
assert.equal(rest.length, 5);
assert.equal(recognized, 5, 'Retomar: cache não re-OCR, só as novas');
console.log('ticket142 revista OCR em lote: ok');
