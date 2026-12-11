import assert from 'node:assert/strict';
import {acquireRunLock} from '../assets/basico.js';
// D2: concessão depois do timer0 (ordem permitida) não recusa nem vaza
function fakeLocks(delay){let held=false;return{request(name,opts,cb){return new Promise(res=>setTimeout(async()=>{if(held){await cb(null);}else{held=true;await cb({name});held=false;}res();},delay));}};}
const L=fakeLocks(5);
const r1=await acquireRunLock(L);
assert.equal(typeof r1,'function','concessão tardia concede');
assert.equal(await acquireRunLock(L),null,'segunda aba recusada');
r1(); await new Promise(r=>setTimeout(r,15));
const r3=await acquireRunLock(L);
assert.equal(typeof r3,'function','após liberar concede de novo'); r3();
assert.equal(typeof await acquireRunLock(undefined),'function','sem locks degrada noop');
console.log('verde lock sem timer 1.1.186');
