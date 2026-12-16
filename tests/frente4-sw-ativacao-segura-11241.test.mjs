import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { podeAtivarSw } from '../assets/basico.js';
const basico=readFileSync('assets/basico.js','utf8'), sw=readFileSync('sw.js','utf8'), app=readFileSync('assets/app.js','utf8');
// predicado puro: so ocioso total ativa
assert.equal(podeAtivarSw({running:false,extracted:false,outraAbaFresca:false}),true);
for(const x of [{running:true,extracted:false,outraAbaFresca:false},{running:false,extracted:true,outraAbaFresca:false},{running:false,extracted:false,outraAbaFresca:true}]) assert.equal(podeAtivarSw(x),false);
assert.equal((basico.match(/postMessage\(\{type:'skip-waiting'\}\)/g)||[]).length,1,'um remetente');
assert.match(basico,/podeAtivarSw\(\{running,extracted:!!extracted,outraAbaFresca:otherTabActive\(\)\}\)/);
assert.match(basico,/visibilitychange/);
assert.doesNotMatch(app,/sw\.js\?v=1\.1\.211/,'sem fallback velho');
assert.doesNotMatch(sw,/indexedDB|localStorage|sessionStorage|deleteDatabase/);
// VM SW: install nao pula; activate guarda anterior e so prefixo proprio
const handlers={}; let skipped=0, claimed=0; const deleted=[];
// Versões sintéticas: atual 9.9.3 fica, anterior 9.9.2 é reserva
// da aba velha, mais velhas apagam; runtime idem; outro app intacto.
const names=['tradutor-livros-rpg-9.9.1','tradutor-runtime-velho1','tradutor-livros-rpg-9.9.2','tradutor-runtime-velho2','tradutor-livros-rpg-9.9.3','tradutor-runtime-estavel','sala-agentes-x','outro-app'];
const caches={keys:async()=>[...names],delete:async n=>{deleted.push(n);return true;},open:async()=>({addAll:async()=>{},put:async()=>{},match:async()=>undefined}),match:async()=>undefined};
const self={location:{href:'https://x/sw.js?v=9.9.3',origin:'https://x'},addEventListener:(t,f)=>handlers[t]=f,skipWaiting:async()=>{skipped++;},clients:{claim:async()=>{claimed++;}}};
vm.runInNewContext(sw,{self,caches,fetch:async()=>({ok:true,clone(){return this;}}),URL,Response,console});
let waits=[]; handlers.install({waitUntil:p=>waits.push(p)}); await Promise.all(waits); assert.equal(skipped,0);
waits=[]; handlers.activate({waitUntil:p=>waits.push(p)}); await Promise.all(waits);
assert.deepEqual(deleted.sort(),['tradutor-livros-rpg-9.9.1','tradutor-runtime-velho1']); assert.equal(claimed,1);
waits=[]; handlers.message({data:{type:'desconhecido'},waitUntil:p=>waits.push(p)}); await Promise.all(waits); assert.equal(skipped,0);
console.log('ok frente4-sw-ativacao-segura-11241 install skip=0 activate apaga=2 claim=1');
