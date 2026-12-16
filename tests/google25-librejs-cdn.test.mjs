// Google25: linhas CDN do LibreJS com URL exata carregada na
// 1a coluna (href), incluindo worker/core/pako/Whisper.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const lic = readFileSync(new URL('licencas-js.html', root), 'utf8');
for (const url of [
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs',
  'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js',
  'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.es.js',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0',
  'https://cdn.jsdelivr.net/npm/pako@1.0.11/dist/pako.min.js',
  'https://cdn.jsdelivr.net/npm/foliate-js@1.0.1/view.js',
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2',
  'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1',
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js',
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79',
]) assert.ok(lic.includes(`<a href="${url}">`), `CDN sem href exato: ${url}`);
assert.match(lic, /Whisper/, 'Whisper fora da tabela');
for (const pagina of ['index.html', 'triagem-ml.html']) {
const index = readFileSync(new URL(pagina, root), 'utf8');
for (const m of index.matchAll(/<script\b([^>]*)>/g))
  assert.match(m[1], /\bsrc=/, `script inline: ${m[0]}`);
}
console.log('google25-librejs-cdn OK');
