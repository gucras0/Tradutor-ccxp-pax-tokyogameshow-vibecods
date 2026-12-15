import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { logEvent } from '../assets/terminal.js';

// LIC-197: campo v1.1.264 mostrou "1 páginas" na extração, na tela
// Traduzindo e na tela conferida. Singular e plural têm de concordar.
const one = logEvent('pt', 'extract-timing',
  { what: 'cache', ms: 11, pages: 1, cacheHit: 1 }, 0);
assert.match(one, /· 1 página · cache/);
assert.doesNotMatch(one, /1 páginas/);

const many = logEvent('pt', 'extract-timing',
  { what: 'cache', ms: 11, pages: 2, cacheHit: 1 }, 0);
assert.match(many, /· 2 páginas · cache/);

const oneEn = logEvent('en', 'extract-timing',
  { what: 'cache', ms: 11, pages: 1, cacheHit: 1 }, 0);
assert.match(oneEn, /· 1 page · cache hit/);
assert.doesNotMatch(oneEn, /1 pages/);

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.doesNotMatch(basico, /\$\{totalPages\} páginas ·/);
assert.doesNotMatch(basico, /\$\{totalPages\} páginas traduzidas/);
assert.match(basico, /pageLabel\(totalPages\)/);
assert.match(basico, /pageLabel\(totalPages, 'traduzida', 'traduzidas'\)/);

console.log('plural páginas LIC-197: 1 página, 2 páginas, log e tela básica');
