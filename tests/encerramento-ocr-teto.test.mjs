// Encerrar o motor OCR do mangá tem teto: terminate mudo não prende o capítulo.
import assert from 'node:assert/strict';
import { createMangaOcrSession, OCR_TERMINATE_TIMEOUT_MS } from '../assets/manga.js';
assert.ok(OCR_TERMINATE_TIMEOUT_MS <= 5000);
let terminated = 0;
const session = createMangaOcrSession({ terminateTimeoutMs: 30,
  createWorker: async () => ({ setParameters: async () => {},
    recognize: async () => ({ data: { text: 'x', lines: [] } }),
    terminate: () => { terminated++; return new Promise(() => {}); } }) });
await session.ensure();
const t0 = Date.now();
await session.terminate();
assert.equal(terminated, 1);
assert.ok(Date.now() - t0 < 500, 'terminate mudo prendeu o encerramento');
await session.terminate(); // segunda chamada é inofensiva
console.log('encerramento-ocr-teto ok');
