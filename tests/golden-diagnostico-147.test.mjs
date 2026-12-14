import assert from 'node:assert/strict';
import { normalizeBook } from '../assets/document-ir.js';
import { goldenSnapshot, compareGolden, fieldFailureRecord, repairPlan } from '../assets/golden-diagnostic.js';
const ir = normalizeBook({ parts:[{source:'Hello', translation:'Maitei ẽ'}] });
const g = goldenSnapshot(ir, { geometry:[{page:1,x:10,y:10}], font:'NotoSans' });
assert.equal(g.status,'candidato'); // sem revisão humana não é verdade
assert.ok(g.documentHash && g.textHash);
const ok = compareGolden(g, ir, [{page:1,text:'Maitei ẽ',geometry:{x:10,y:10}}], {tolerancePx:2});
assert.equal(ok.ok,true);
const blank = compareGolden(g, ir, [{page:1,text:'',geometry:{x:10,y:10}}], {tolerancePx:2});
assert.equal(blank.ok,false); assert.match(blank.errors.join(' '),/branca|vazia/);
const shifted = compareGolden(g, ir, [{page:1,text:'Maitei ẽ',geometry:{x:20,y:10}}], {tolerancePx:2});
assert.equal(shifted.ok,false);
const rec = fieldFailureRecord({documentHash:g.documentHash, renderer:'layout', version:'1.1.252', verifyFixOk:true, usage:null});
assert.equal(rec.usage,'NAO_MEDIDO'); assert.ok(!JSON.stringify(rec).includes('Maitei'));
const plan = repairPlan([{index:1,ready:true},{index:2,pendingRepair:true},{index:3,pendingRepair:true}], {ceiling:1});
assert.deepEqual(plan.batch,[2]); assert.deepEqual(plan.remaining,[3]); assert.equal(plan.readyTouched,0);
console.log('golden-diagnostico-147 ok');
