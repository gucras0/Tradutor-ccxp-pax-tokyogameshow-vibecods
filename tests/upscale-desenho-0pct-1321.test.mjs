import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(s,/upscale-chegada-primeira-leitura/);
assert.doesNotMatch(s,/progress\('desenho'[^)]*upscale/);
assert.doesNotMatch(s,/upscale-ia-obrigatorio pagina/);
assert.match(s,/desenho nao roda upscale tardio/);
assert.match(s,/upscale-chegada-nao-aplicado/);
console.log('upscale-desenho-0pct-1321 ok');
