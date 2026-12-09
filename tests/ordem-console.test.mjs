import {readFileSync} from 'node:fs';import assert from 'node:assert';
const h=readFileSync('ordem.html','utf8');
for(const id of ['corpus','sri','p2p','crypto','anthropic','android','mobi','chaves','banca']) assert(h.includes('"id": "'+id+'"')||h.includes('"id":"'+id+'"'),id);
assert(!h.includes('cdn.jsdelivr.net/npm/@fontsource'),'sem fonte externa');
assert(h.includes("default-src 'self'"),'CSP');
assert(h.includes('v1.1.69'),'versao');
assert(readFileSync('agpl.html','utf8').includes('ordem.html'),'link agpl');
assert(readFileSync('sw.js','utf8').includes('ordem.html'),'precache');
console.log('ok ordem console 9 faixas');
