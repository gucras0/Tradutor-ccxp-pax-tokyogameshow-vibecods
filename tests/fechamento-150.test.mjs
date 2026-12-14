import assert from 'node:assert/strict';
import { closureDecision, benchmarkExecutor } from '../assets/closure-ledger.js';
import { runParallel } from '../assets/parallel-executor.js';

const base={positiveField:true,negativeLocal:true,gateMandatory:true,resumeNoRespend:true,ownerAuthorized:true,usageMeasured:false};
assert.equal(closureDecision(base).closed,true);
assert.equal(closureDecision({...base,ownerAuthorized:false}).closed,false);
assert.equal(closureDecision({...base,negativeLocal:false}).closed,false);
assert.match(closureDecision(base).economy,/NÃO MEDIDA/);
assert.match(closureDecision(base).vendorComparison,/NÃO MEDIDA/);

const tasks=Array.from({length:100},(_,i)=>({source:'parte '+(i%30)}));
let calls=0;
const out=await benchmarkExecutor(tasks,async t=>{calls++;return {text:t.source,usage:1};},{concurrency:2,maxCalls:30});
assert.equal(calls,30);
assert.equal(out.calls,30);
assert.equal(out.accepted,100);
assert.equal(out.savedCalls,70);
assert.equal(out.equation,'100 - 30 = 70 chamada(s) economizada(s); 30/100 chamada(s) por unidade aceita');
await assert.rejects(()=>benchmarkExecutor(tasks,async()=>({}),{maxCalls:29}),/teto/);
console.log('LIC-150 fechamento: ok');
