// Procedência do caso revisado viaja com a memória (Swarm 14/12/2026):
// caso → segmento → export/import → reuso → parte, sem inventar revisor.
import assert from 'node:assert';
import {segmentsFromProject,applyMemory,exportMemory,parseMemoryImport} from '../assets/memoria.js';
import {provenanceReport} from '../assets/qualidade.js';

const project={parts:[{start:1,end:1,source:'TERM-X aparece aqui nesta página do livro fixture.',
 translation:'TERMO-REVISADO aparece aqui nesta página do livro fixture.',
 origin:'revisado',caseId:'fixture-001',reviewer:'SPEAKER-X',context:{livro:'fixture',pagina:1}}]};
const segs=segmentsFromProject(project,'guarani');
assert.ok(segs.length>=1);
assert.equal(segs[0].origin,'revisado');
assert.equal(segs[0].caseId,'fixture-001');
assert.equal(segs[0].reviewer,'SPEAKER-X');
assert.deepEqual(segs[0].context,{livro:'fixture',pagina:1});

const imported=parseMemoryImport(exportMemory(segs));
assert.equal(imported[0].caseId,'fixture-001');
assert.equal(imported[0].reviewer,'SPEAKER-X');
assert.deepEqual(imported[0].context,{livro:'fixture',pagina:1});

const fresh={parts:[{start:1,end:1,source:project.parts[0].source,translation:''}]};
assert.equal(applyMemory(fresh,imported,'guarani'),1);
assert.equal(fresh.parts[0].translation,project.parts[0].translation);
assert.equal(fresh.parts[0].origin,'revisado');
assert.equal(fresh.parts[0].caseId,'fixture-001');
assert.equal(fresh.parts[0].reviewer,'SPEAKER-X');
assert.deepEqual(fresh.parts[0].context,{livro:'fixture',pagina:1});

// Relatório consome a procedência sem inventar: só quem tem caso aparece.
const report=provenanceReport([{origin:'revisado',caseId:'fixture-001',reviewer:'SPEAKER-X'},{origin:'mt'}]);
assert.deepEqual(report.reviewedCases,[{index:0,caseId:'fixture-001',reviewer:'SPEAKER-X'}]);

// Sem caso, nada é inventado no reuso nem no import.
const plain=parseMemoryImport(exportMemory([{source:'abc def ghi jkl mno pqr stu',translation:'xyz',target:'guarani',origin:'mt'}]));
assert.equal(plain[0].caseId,undefined);
assert.equal(plain[0].reviewer,undefined);
assert.equal(plain[0].context,undefined);
console.log('memoria-procedencia-caso.test.mjs OK');
