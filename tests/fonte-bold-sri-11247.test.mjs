// 1.1.248 G0: filtro /Font$/ deixava as 8 *FontBold fora do mapa
// SRI; verifySri fail-closed rejeitava o Bold e Promise.all matava
// o par regular+bold. Causa do '?' (245) e do erro honesto (246).
import assert from 'node:assert';
import fs from 'node:fs';
import { CDN_INTEGRITY, FONT_INTEGRITY } from '../assets/cdn.js';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';
const fontKeys = Object.keys(CDN_INTEGRITY).filter(k => /Font(Bold)?$/.test(k));
assert.equal(fontKeys.length, 19, '19 chaves de fonte');
assert.equal(Object.keys(FONT_INTEGRITY).length, 19, 'todas no mapa');
for (const k of fontKeys)
  assert.ok(Object.values(FONT_INTEGRITY).includes(CDN_INTEGRITY[k]), k + ' no mapa');
const cdn = fs.readFileSync(new URL('../assets/cdn.js', import.meta.url), 'utf8');
assert.match(cdn, /\/Font\(Bold\)\?\$\//);
assert.doesNotMatch(cdn, /\/Font\$\/\.test/);
// fb= também no erro, sem texto/chave
const e = sanitizeLogEntry('pdf-build-error', { fbMotivo: 'falha_unicode', fbUnicode: 0, fbFontkit: 1 });
assert.match(logEvent('pt', 'pdf-build-error', e.data), /pdf-build-error fb=falha_unicode fbUnicode=0 fbFontkit=1/);
const basico = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /pdf-build-error.*fbMotivo/);
console.log('fonte-bold-sri-11247 ok');
