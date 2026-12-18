// Google SWARM-34: OCR offline sem perder SRI, visão sem apagar
// tradução válida, 402 gira chave, gate enxerga audit/gateComplete
// e manifesto Rubik alinhado sem restrição nova.
import assert from 'node:assert/strict';
import { createZip } from '../assets/zip.js';
const PK_REAL = createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'},{name:'p001.jpg',data:new Uint8Array([0xff,0xd8,0xff,0xd9])}]);
import fs from 'node:fs';
import { fetchVerifiedBytes, tesseractPathsVerified } from '../assets/cdn.js';
import { detectMangaPageWithVlm, validateMangaVisionBubbles,
  vlmProviderSupport } from '../assets/vlm-layout.js';
import { deliveredExportReady, finalReadyDecision } from '../assets/gate.js';
import { targetUsesLatin } from '../assets/manga.js';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// 1) CacheStorage hit passa offline, mas só depois do SRI conferir.
const bytes = new TextEncoder().encode('worker ocr conferido');
const digest = await crypto.subtle.digest('SHA-384', bytes);
const integrity = 'sha384-' + Buffer.from(digest).toString('base64');
const cacheStorage = { match: async () => new Response(bytes) };
assert.deepEqual(await fetchVerifiedBytes('https://cdn.exemplo/worker.js',
  integrity, { cacheStorage,
    fetchFn: async () => { throw new Error('offline'); } }), bytes);
await assert.rejects(fetchVerifiedBytes('https://cdn.exemplo/worker.js',
  'sha384-' + Buffer.alloc(48).toString('base64'), { cacheStorage,
    fetchFn: async () => { throw new Error('offline'); } }), /SRI|offline/);
await assert.rejects(tesseractPathsVerified({ lang: '../por' }),
  /língua.*OCR|OCR.*língua/i);
const sw = read('sw.js');
for (const url of [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/src/wasm/libarchive.wasm',
]) assert.ok(sw.includes(url), `offline completo guarda ${url}`);

// 2) Lista positiva única: hindi/ucraniano não são latinos; É! fica.
assert.equal(targetUsesLatin('Português'), true);
assert.equal(targetUsesLatin('Hindi'), false);
assert.equal(targetUsesLatin('Ucraniano'), false);
const bubble = translation => JSON.stringify({ bubbles: [{
  text: '何だ', translation, type: 'fala', x: 10, y: 10, w: 100, h: 100,
  confidence: 0.95 }] });
const hindi = validateMangaVisionBubbles(bubble('क्या है'), 1000, 1400,
  { targetLanguage: 'hindi' });
assert.equal(hindi.bubbles[0].translation, 'क्या है');
assert.equal(hindi.bubbles[0].needsTranslation, undefined);
const short = validateMangaVisionBubbles(JSON.stringify({ bubbles: [{
  text: 'えっ', translation: 'É!', type: 'fala', x: 10, y: 10, w: 100,
  h: 100, confidence: 0.95 }] }), 1000, 1400,
  { targetLanguage: 'português brasileiro' });
assert.equal(short.bubbles[0].translation, 'É!');
assert.equal(short.bubbles[0].needsTranslation, undefined);

// 3) OpenRouter multimodal moderno e HTTP 402 classificado billing.
for (const model of ['google/gemma-3-27b-it:free', 'pixtral-large-latest',
  'molmo-72b', 'openrouter/auto'])
  assert.equal(vlmProviderSupport({ provider: 'openrouter', model }).ok, true, model);
await assert.rejects(detectMangaPageWithVlm(
  { pageNumber: 1, base64: 'AA==', width: 1000, height: 1400 },
  { provider: 'openrouter', model: 'google/gemma-3-27b-it:free', apiKey: 'x' },
  { targetLanguage: 'português', llmFeedback: false,
    fetchImpl: async () => new Response('insufficient credits', { status: 402 }) }),
  error => error.code === 'billing' && error.status === 402);

// 4) Pronto não escapa por nome audit nem saída sem PDF.
const gate = finalReadyDecision({ outs: [{ name: 'manga.cbz',
  data: PK_REAL, audit: { complete: false } }] });
assert.equal(gate.ready, false);
assert.ok(gate.reasons.includes('mangá incompleto'));
assert.equal(finalReadyDecision({ outs: [{ name: 'manga.cbz',
  data: PK_REAL }] }).ready, false);
assert.equal(deliveredExportReady({ gateComplete: { complete: false } },
  [{ name: 'livro.epub', data: new Uint8Array([1, 2, 3]) }], ['epub']), false);

// 5) Rubik: AGPL-3.0-only, MIT histórico e dança completa, sem trava nova.
const rubik = read('LICENCA-RUBIK.md');
assert.match(rubik, /AGPL-3\.0-only/);
assert.match(rubik, /1\.1\.43.*MIT|MIT.*1\.1\.43/s);
for (const name of ['Gustavo', 'Muse', 'Sonnet', 'Google', 'Qwen',
  'Madame DeepSeek', 'Madame GPT', 'Nemotron Super', 'Grok', 'Hayaku',
  'Perplexity', 'GitHub Copilot'])
  assert.ok(rubik.includes(name), `crédito ${name}`);
assert.match(rubik, /não acrescenta\s+restrição jurídica/);
console.log('google-ocr-vlm-gate-rubik-376 OK');
