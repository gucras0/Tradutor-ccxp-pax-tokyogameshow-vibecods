import assert from 'node:assert/strict';
import { speedPlan, coalesceTokens } from '../assets/basico.js';
import { aimdOnSuccess, enterprisePlan } from '../assets/api.js';
// Print campo 20:42: 75 partes, 5 chaves, 6 em paralelo, ETA 9-15min.
const five = speedPlan(Array(5).fill({provider:'gemini'}));
assert.ok(five.concurrency >= 10, `5 chaves sobem paralelo: ${five.concurrency}`);
assert.equal(five.aimdStart, 8, 'arranque AIMD limitado, sem rajada');
assert.equal(speedPlan([{provider:'gemini'}]).concurrency, 6);
assert.equal(enterprisePlan({keys:5, concurrency:five.concurrency, aimdStart:five.aimdStart}).concurrency, five.concurrency);
let l=2; for(let i=0;i<4;i++) l=aimdOnSuccess(l,6); assert.equal(l,4,'rampa +0.5/parte');
// Coalescer: 1000 tokens viram 1 entrega por parte no flush.
let delivered=[]; const push=coalesceTokens(e=>delivered.push(e), 250);
for(let i=0;i<1000;i++) push({part:27, text:'x'.repeat(i)});
push.flush(); assert.equal(delivered.length,1); assert.equal(delivered[0].text.length,999);
// Simulacao deterministica (nao Android, nao conta real): 75 partes, 75s/parte.
const sim=c=>Math.ceil(75/c)*75/60;
console.log(`aceleracao-11140 ok sim 6par=${sim(6).toFixed(1)}min ${five.concurrency}par=${sim(five.concurrency).toFixed(1)}min (simulacao, limite real e a conta)`);
