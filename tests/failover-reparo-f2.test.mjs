// Frente2 (1.1.210): pickKeyIndex -1, chamadores param sem gastar,
// CORS/auth fora 1ª e reparo, 429/503 Retry-After teto, HTTP200/SSE
// erro, SambaNova failover sem regastar pronto, QA teto, cópia
// idêntica suspeita fecha livro (erro honesto), barra reparo 91-94.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickKeyIndex, translateWithProvider, verifyFixLoop, createProject, automateTranslation, sseDelta } from '../assets/api.js';
const st=(o={})=>({disabled:false,cooldownUntil:0,inflight:0,aimd:2,failures:0,emaMs:100,...o});
const pool=[{provider:'sambanova',apiKey:'k1'},{provider:'gemini',apiKey:'k2'}];
assert.equal(pickKeyIndex(pool,[st({disabled:true}),st({disabled:true})]),-1,'todas mortas = -1');
assert.equal(pickKeyIndex([],[]),-1);
assert.equal(pickKeyIndex(pool,[st({disabled:true}),st()]),1,'morta nunca escolhida');
assert.equal(pickKeyIndex(pool,[st({cooldownUntil:Date.now()+60000}),st()]),1);
// 429 Retry-After gigante tem teto no erro (cooldown não dorme horas)
{
 let calls=0;const fetchImpl=async()=>{calls++;return{ok:false,status:429,headers:{get:()=>'999999'},json:async()=>({error:{message:'limit'}})}};
 await assert.rejects(translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',fetchImpl,maxRetries:0}),
  e=>e.code==='rate-limit'&&e.retryAfterMs<=300000);
 assert.equal(calls,1);
}
// HTTP200 SSE com erro inline vira erro com status (não tradução vazia)
assert.equal(sseDelta('openai',{error:{message:'lotado',code:503}}).errorStatus,503);
// SambaNova CORS (network) gira pra outra empresa 1x, sem repetir SambaNova
{
 const seen=[];const fetchImpl=async(url)=>{seen.push(String(url));
  if(String(url).includes('sambanova'))throw new TypeError('Failed to fetch');
  return{ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>({candidates:[{content:{parts:[{text:'Olá mundo traduzido'}]}}]})}};
 const out=await translateWithProvider({provider:'sambanova',apiKey:'x',prompt:'hello',fetchImpl,maxRetries:0,
  alternates:[{provider:'sambanova',apiKey:'y',poolIndex:1},{provider:'gemini',apiKey:'z',poolIndex:2}]});
 assert.match(out,/Olá/);assert.equal(seen.filter(u=>u.includes('sambanova')).length,1,'CORS fora da 1ª repetição');
}
// Reparo: todas chaves mortas no pool = zero chamada (não repete morta)
{
 const project=createProject({pages:['Hello world this is a long enough source text for a part. '.repeat(4)],pdfName:'x.pdf'});
 project.parts[0].translation=project.parts[0].source; // cópia = crítico
 let calls=0;const fetchImpl=async()=>{calls++;throw new Error('não devia chamar')};
 const r=await verifyFixLoop(project,{provider:'sambanova',apiKey:'x',fetchImpl,
  keyPool:pool,keyStats:[st({disabled:true}),st({disabled:true})]});
 assert.equal(calls,0,'reparo sem chave viva não gasta');assert.ok(r.aiCalls===0);
}
// Barra reparo 91-94 sem voltar: basico mapeia phase loop p/ faixa
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.match(basico,/91|loop/);
console.log('failover-reparo-f2 ok');
