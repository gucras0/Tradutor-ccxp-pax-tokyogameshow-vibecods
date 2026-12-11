import {test} from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const dec=readFileSync(new URL('../campo/DECISOES.md',import.meta.url),'utf8');
test('cegueiras e termos abandonados registrados',()=>{for(const t of ['compactação','confabulo','intencao','sem-desfecho','missing','Gustavo decide'.slice(0,7)])assert.ok(dec.includes(t),t);});
test('frases proibidas sem prova',()=>{assert.ok(dec.includes('eu verifiquei isso no código'));assert.ok(dec.includes('os testes passam'));});
