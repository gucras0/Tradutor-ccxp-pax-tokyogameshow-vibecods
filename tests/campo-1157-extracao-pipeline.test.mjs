// 1.1.57 (IA convidada): tempo por sub-etapa, cleanup garantido,
// cache do extraído com fingerprint leve. Despacho especulativo da
// 1ª parte NÃO entrou: fonte da parte depende do agrupamento do
// livro inteiro + glossário/auto-ref; despachar antes gastaria
// token numa fonte que não é a parte final (diário).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fingerprintBytes, extractedCacheKey, lightFingerprint, APP_VERSION,
  usableCachedExtracted, extractedCacheRecord } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

assert.notEqual(fingerprintBytes(new Uint8Array([1, 2, 3])),
  fingerprintBytes(new Uint8Array([1, 2, 4])));
const fake = { name: 'livro.pdf', size: 200000, lastModified: 7,
  slice: (a, b) => ({ arrayBuffer: async () =>
    new Uint8Array(Math.min(b ?? 200000, 200000) - a).fill(a ? 9 : 3).buffer }) };
const fp = await lightFingerprint(fake);
assert.match(fp, /^[0-9a-f]{8}-[0-9a-f]{8}$/);
assert.equal(extractedCacheKey(fake, fp), `extraido:${APP_VERSION}|livro.pdf|200000|7|${fp}`); // retro: cache amarrado à versão

const doc = { pages: ['a', 'b'], pageSizes: [{}, {}], layoutPages: [{ images: [] }],
  warnings: [], scannedPages: [], timings: { totalMs: 5 } };
const rec = extractedCacheRecord(doc);
assert.equal(usableCachedExtracted(rec).pages.length, 2);
assert.equal(usableCachedExtracted({ v: 1, pages: [] }), null);
assert.equal(extractedCacheRecord({ pages: [] }), null);
assert.equal(extractedCacheRecord({ pages: ['x'.repeat(31_000_000)], layoutPages: [] }), null);

const e = sanitizeLogEntry('extract-timing',
  { what: 'extracao', ms: 186000, openMs: 10, textMs: 20, layoutMs: 30, artMs: 40, pages: 228, cacheHit: 0 });
assert.equal(e.data.textMs, 20); assert.equal(e.data.pages, 228);
assert.match(logEvent('pt', 'extract-timing', e.data, 0), /tempo de extração.*texto 20ms.*228 páginas/);
assert.match(logEvent('en', 'extract-timing', { ...e.data, cacheHit: 1 }, 0), /cache hit/);

const api = read('assets/api.js'), basico = read('assets/basico.js');
assert.match(api, /timings\.textMs \+= performance\.now\(\)/);
assert.match(api, /finally \{ page\.cleanup\(\); \}/);
assert.match(api, /return \{ pages, pageSizes, layoutPages, warnings, scannedPages, timings \}/);
assert.match(basico, /usableCachedExtracted\(/);
assert.match(basico, /logUnified\('extract-timing'/);
assert.match(basico, /extraido\|carga\|ocr-local\|manga-visao\|manga-ocr/, 'apagar guardado apaga extraido e caches');
console.log('campo-1157 extracao-pipeline ok');
