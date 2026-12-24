import assert from 'node:assert'; import fs from 'node:fs';
const manga=fs.readFileSync('assets/manga.js','utf8');
// campo v1.2.36: 16 paginas translate_batches=0 mas qwen_contexto=1 fixo e needs_review=0 com falhas>0
assert.doesNotMatch(manga,/qwen_contexto=1 needs_review=/);
assert.match(manga,/qwen_contexto=\$\{localPagina\.lotes > 0 \? 1 : 0\}/);
assert.match(manga,/needs_review=\$\{Math\.max\(localPagina\.needsReview \|\| 0, falhasPagina\)\}/);
console.log('zip-campo-1236 trace honesto ok');
