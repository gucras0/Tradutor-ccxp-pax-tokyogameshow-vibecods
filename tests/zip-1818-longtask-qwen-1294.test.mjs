import assert from 'node:assert/strict';
import fs from 'node:fs';
const manga=fs.readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
// ZIP campo 18:18: desenho baloes soma 28087ms max3416, qc 17740 max1005;
// Qwen 6 baloes 98453ms, trace tokens null apesar de medicao no worker.
assert.match(manga,/await new Promise\(r => setTimeout\(r, 0\)\);\s*\n\s*lastYield = performance\.now\(\);\s*\n\s*const plan = planMangaRedraw/,'cede antes de cada balao');
assert.match(manga,/for \(const b of sfx\.filter\(b => b\.type !== 'onomatopeia'\)\)/,'notas em laco com respiro');
assert.match(manga,/tokens_in=\$\{localPagina\.tokensIn \?\? 'null'\}/,'trace usa tokens medidos');
assert.match(manga,/GRUPO_LOCAL[^\n]*tokens_in=/,'grupo local registra tokens');
assert.match(manga,/porPagina\.tokensIn/,'agrega tokens por pagina');
console.log('zip-1818 longtask/qwen ok');
