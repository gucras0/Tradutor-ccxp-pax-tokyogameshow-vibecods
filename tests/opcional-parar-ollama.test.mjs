import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const mus=readFileSync(new URL('../assets/musica.js',import.meta.url),'utf8');
// Tradução primeiro: experimental OFF a cada abertura, resto com ON/OFF
assert.ok(app.includes('matchOn:false'),'IA Labs OFF ao abrir');
assert.ok(app.includes("mkOpt('music-on'")&&app.includes("mkOpt('capas-on'"),'música e capas opcionais ON/OFF');
assert.ok(mus.includes('setEnabled'),'player desliga de verdade');
// Parar tradução no topo, com AbortController ligado às chamadas
assert.ok(app.includes('Parar tradução')&&app.includes('new AbortController()'),'botão parar');
assert.ok(app.includes('signal:state.abort?.signal'),'signal chega em livro/mangá/legenda');
// Ollama sem chave não é barrado
assert.ok(app.includes('!AI_PROVIDERS[state.provider]?.noKey'),'ollama sem chave passa');
// Cache offline: fontkit + fontes Unicode + tessdata
for(const s of ['fontkit','NotoSans-Regular','NotoSansHebrew','tessdata.projectnaptha.com'])assert.ok(sw.includes(s),'cache '+s);
console.log('opcional-parar-ollama ok');
