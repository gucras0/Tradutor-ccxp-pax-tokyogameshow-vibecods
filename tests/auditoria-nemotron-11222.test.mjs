// Nemotron: wait 0 em 429 sem Retry-After/retryDelayMs=0; pickKeyIndex
// sem elegível (cooldown/saturada) = -1, worker espera em vez de fatal.
import assert from 'node:assert/strict';
import { pickKeyIndex, translateWithProvider } from '../assets/api.js';
const st = (o={}) => ({calls:0,failures:0,emaMs:0,cooldownUntil:0,inflight:0,disabled:false,aimd:2,...o});
const pool=[{provider:'gemini',model:'gemini-3.5-flash-lite'},{provider:'openrouter',model:'openrouter/free'}];
assert.equal(pickKeyIndex(pool,[st({cooldownUntil:Date.now()+60000}),st({cooldownUntil:Date.now()+60000})]),-1,'todas cooldown = -1');
assert.equal(pickKeyIndex(pool,[st({inflight:2}),st({inflight:2})]),-1,'todas saturadas = -1');
assert.equal(pickKeyIndex(pool,[st({cooldownUntil:Date.now()+60000}),st()]),1,'elegível assume');
let calls=0; const waits=[];
const out=await translateWithProvider({provider:'chatgpt',apiKey:'k',prompt:'x',maxRetries:1,retryDelayMs:0,
  sleepImpl:async ms=>{waits.push(ms);}, onRetry:r=>waits.push(r.waitMs),
  fetchImpl:async()=>{calls++; return calls===1
    ? {ok:false,status:429,headers:{get:()=>null},json:async()=>({error:{message:'lotada'}})}
    : {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:'ok'}}]})};}});
assert.equal(out,'ok'); assert.ok(waits.length&&waits.every(w=>w>=1000),'wait piso 1000: '+waits);
console.log('auditoria-nemotron-11222 ok');
