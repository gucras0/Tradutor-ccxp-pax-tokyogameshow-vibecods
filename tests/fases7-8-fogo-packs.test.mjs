import test from 'node:test';import assert from 'node:assert/strict';
import {exportPatchPack,parsePatchPack,mergePackGlossary} from '../assets/packs.js';
import {createProject,automateTranslation} from '../assets/api.js';
test('pack ida e volta sem livro',()=>{
 const pack=exportPatchPack({glossary:[{original:'Wild Die',translation:'Dado Selvagem'}],segments:[{source:'Hello.',translation:'Olá.',target:'pt'}],layout:{profile:'grafica',gutterMm:30}});
 const back=parsePatchPack(JSON.stringify(pack));
 assert.equal(back.glossary[0].translation,'Dado Selvagem');assert.equal(back.layout.gutterMm,30);
 assert.equal(mergePackGlossary(back.glossary,back.glossary).length,1);
 assert.throws(()=>parsePatchPack('{"format":"outro"}'));
});
test('fogo: livro sintético grande com mock',async()=>{
 const pages=Array.from({length:100},(_,i)=>`Page ${i+1} text with Wild Die and numbers ${i+1}.`);
 const project=createProject({pages,pdfName:'fogo.pdf',glossary:[{original:'Wild Die',translation:'Dado Selvagem'}],pagesPerPart:5});
 const fetchImpl=async()=>({ok:true,status:200,json:async()=>({choices:[{message:{content:'Texto com Dado Selvagem.'}}]})});
 const t0=Date.now();
 const res=await automateTranslation(project,{provider:'ollama',apiKey:'',fetchImpl,concurrency:3,maxFixRounds:0,targetLanguage:'português brasileiro'});
 assert.equal(res.results.length,20);assert.ok(project.parts.every(p=>p.translation));
 assert.ok(Date.now()-t0<10000);
});
