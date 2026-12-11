// Ticket #54 (23:17, v1.1.158, íntegro): UA Linux (modo desktop no
// celular), mem=4, OCR local 47s/página com 2 workers a 2000px e
// progresso depois do Parar. Memória manda, não o UA.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrWorkerLimitForDevice, ocrRenderWidthForDevice, ocrPagesWith } from '../assets/manga.js';
const linux = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/158';
assert.equal(ocrWorkerLimitForDevice(linux, 4, 14), 1);
assert.equal(ocrRenderWidthForDevice(linux, 4), 1600);
assert.equal(ocrWorkerLimitForDevice(linux, 8, 14), 2);
assert.equal(ocrRenderWidthForDevice(linux, 8), 2000);
// Parar: nenhum progresso 'pronta' depois do abort.
const ctrl = new AbortController(); const phases = [];
await assert.rejects(ocrPagesWith([1,2], { signal: ctrl.signal, lanes: 1,
  onProgress: p => phases.push(p.phase),
  renderPage: async () => ({}),
  recognize: async () => { ctrl.abort(); return { text: 'x' }; },
}));
assert.ok(!phases.includes('pronta'), phases.join(','));
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /addEventListener\?\.\('abort', onAbort/);
console.log('ticket54 ok');
