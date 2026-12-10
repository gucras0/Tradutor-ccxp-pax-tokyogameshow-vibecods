import assert from 'node:assert';
import {segmentsFromProject,applyMemory,exportMemory,parseMemoryImport,glossaryOccurrences,checkNumbersNamesTerms,resumableState} from '../assets/memoria.js';
import {sharpenPixels,isWeakBubble} from '../assets/manga.js';
const project={pdfName:'livro.pdf',pages:['Seasoned hero rolls 2d6+2. John Smith attacks.','Seasoned again, 10 damage.'],
 glossary:[{original:'Seasoned',translation:'Experiente',forbidden:['Calejado'],source:'SWADE PT-BR'}],
 parts:[{start:1,end:2,source:'<!-- página 1 -->\nSeasoned hero rolls 2d6+2. John Smith attacks.\n\n<!-- página 2 -->\nSeasoned again, 10 damage.',
  translation:'<!-- página 1 -->\nHerói Experiente rola 2d6+2. John Smith ataca.\n\n<!-- página 2 -->\nExperiente de novo, 10 de dano.'}]};
const segs=segmentsFromProject(project,'português brasileiro');
assert.ok(segs.length>=1);
const fresh={glossary:project.glossary,parts:[{start:1,end:2,source:project.parts[0].source,translation:''}]}; // 1.1.86: mesmo glossário
assert.equal(applyMemory(fresh,segs,'português brasileiro'),1);
assert.equal(fresh.parts[0].translation,project.parts[0].translation);
assert.equal(parseMemoryImport(exportMemory(segs)).length,segs.length);
assert.throws(()=>parseMemoryImport('{"format":"outro","segments":[]}'));
const occ=glossaryOccurrences(project);
assert.equal(occ[0].occurrences,2);assert.deepEqual(occ[0].pages.map(p=>p.page),[1,2]);assert.equal(occ[0].translatedCount,2);
assert.deepEqual(checkNumbersNamesTerms(project),[]);
const broken=structuredClone(project);broken.parts[0].translation='Herói Calejado rola.';
const issues=checkNumbersNamesTerms(broken);
assert.ok(issues.some(i=>i.includes('2d6+2')));assert.ok(issues.some(i=>i.includes('John Smith')));assert.ok(issues.some(i=>i.includes('Calejado')));
const resumed=resumableState({project:{...project,layoutPages:[{width:1,images:[{data:'x'}],fontFiles:{a:1}}]},type:'livro',source:'inglês',target:'português brasileiro',formats:['pdf']});
assert.deepEqual(resumed.project.layoutPages[0].images,[]);assert.equal(resumed.project.layoutPages[0].fontFiles,undefined);
// OCR: nitidez aumenta contraste de borda; balão fraco até 75.
const px=new Uint8ClampedArray(3*3*4).fill(200);px[(1*3+1)*4]=px[(1*3+1)*4+1]=px[(1*3+1)*4+2]=50;
sharpenPixels(px,3,3);assert.ok(px[(1*3+1)*4]<50);
assert.equal(isWeakBubble({confidence:70,text:'hello'}),true);
assert.equal(isWeakBubble({confidence:90,text:'hello'}),false);
console.log('memoria.test.mjs OK');
