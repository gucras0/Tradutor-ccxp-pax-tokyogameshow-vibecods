// Isolamento COOP/COEP via service worker proprio (GitHub Pages
// nao serve cabecalhos): tecnica reimplementada, sem copiar
// coi-serviceworker. COEP credentialless para nao quebrar CDN/
// imagem cross-origin sem CORP. Isolamento so vale medido no
// campo: crossOriginIsolated=1 e SharedArrayBuffer presente.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /Cross-Origin-Opener-Policy.*same-origin/);
assert.match(sw, /Cross-Origin-Embedder-Policy.*credentialless/);
assert.match(sw, /Cross-Origin-Resource-Policy.*same-origin/);
assert.match(sw, /comIsolamento/);
assert.match(sw, /'ganho-gpu'/); // modulo novo no pre-cache completo
const boot = readFileSync(new URL('../assets/boot.js', import.meta.url), 'utf8');
assert.match(boot, /crossOriginIsolated/);
assert.match(boot, /tradutor-coi-reload/);
console.log('coop-coep-isolamento-1313 ok');
