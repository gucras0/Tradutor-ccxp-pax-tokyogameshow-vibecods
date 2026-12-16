import assert from 'node:assert/strict';
import fs from 'node:fs';
const basico=fs.readFileSync('assets/basico.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
// sw current cache first
assert.ok(sw.includes("caches.open(CACHE)"),'sw abre cache atual');
assert.ok(sw.indexOf('const currentCache') < sw.indexOf('caches.match(e.request)',sw.indexOf('const currentCache')),'cache atual antes global');
// pure guards exported
const m=await import('../assets/basico.js').catch(e=>null);
assert.ok(m?.mergePartsMonotonic,'mergePartsMonotonic export');
const full=Array.from({length:88},(_,i)=>`t${i} <!-- página ${i*3+1} -->`);
const partial=Array.from({length:88},(_,i)=>i<14?`x${i}`:'');
const merged=m.mergePartsMonotonic(full,partial);
assert.equal(m.savedPartsInfo(merged).parts,88,'não regride 88->14');
assert.equal(m.progressGuardDecision({pages:301,parts:88},{pages:59,parts:14}).blocked,true);
assert.equal(m.progressGuardDecision({pages:59,parts:14},{pages:301,parts:88}).blocked,false);
// OCR filter: parts ranges
assert.ok(m.filterOcrCandidates);
assert.deepEqual(m.filterOcrCandidates([1,2,50,100],[{start:1,end:10,translation:'ok'},{start:40,end:60,translation:''}]),[50,100]);
// resume plan
assert.ok(m.resumePlan);
let plan=m.resumePlan({totalPages:301,totalParts:88,saved:full});
assert.equal(plan.faltam,0); assert.equal(plan.prontas,88);
plan=m.resumePlan({totalPages:301,totalParts:88,saved:partial,expectedPages:301,expectedParts:90});
assert.equal(plan.incomplete,true); assert.ok(plan.message.includes('14'));
assert.ok(basico.includes('ocrCandidatesForResume(rawOcrCandidates'),'fiação OCR retomada/geometria LIC-292');
assert.ok(basico.includes('partsForCheckpoint(existingParts'),'fiação persist');
console.log('frente1 tickets 1.1.200 ok');
