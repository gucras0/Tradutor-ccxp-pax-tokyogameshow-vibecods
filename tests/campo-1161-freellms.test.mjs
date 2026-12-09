// 1.1.61: freellms.org verificado 09/12/2026 (diretório real,
// filtro free+nocard, provedores conhecidos). Tutorial pt/en
// com ressalva: terceiro, conferir no provedor, chave só lá.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TUTORIALS } from '../assets/guia.js';
const chave = TUTORIALS.find(t => t.id === 'chave');
assert.match(chave.pt.join(' '), /freellms\.org\/\?free=1&nocard=1/);
assert.match(chave.pt.join(' '), /terceiros/);
assert.match(chave.en.join(' '), /third-party/);
const guia = readFileSync(new URL('../assets/guia.js', import.meta.url), 'utf8');
assert.match(guia, /link-freellms/);
assert.match(guia, /noopener/);
console.log('campo-1161 freellms ok');
