// Pipeline: procedência por parte, revisão, soberania (só local),
// pack comunitário entrando de verdade. Máquina = rascunho.
import assert from 'node:assert';import fs from 'node:fs';
import {createProject,setTranslation,automateTranslation,verifyFixLoop,researchOnlineSources,provenanceReport,exportReport,fullAudit} from '../assets/api.js';
import {segmentsFromProject,applyMemory,segmentId} from '../assets/memoria.js';
import {exportPatchPack,parsePatchPack,mergePackGlossary} from '../assets/packs.js';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');

// procedência: mt por padrão, revisado/manual marcados
const project=createProject({pages:['<!-- página 1 -->\nYvy porã.','<!-- página 2 -->\nMba\'e guasu.'],pagesPerPart:1,pdfName:'guarani.pdf',localOnly:true});
assert.equal(project.localOnly,true);
setTranslation(project,0,'<!-- página 1 -->\nTerra bela.');
assert.equal(project.parts[0].origin,'mt','máquina é o padrão');
setTranslation(project,1,'<!-- página 2 -->\nCoisa grande.',{origin:'revisado'});
assert.equal(project.parts[1].origin,'revisado');assert.ok(project.parts[1].reviewedAt);
const prov=provenanceReport(project);
assert.match(prov,/Procedência da tradução/);assert.match(prov,/mt 1 · revisado 1/);
assert.match(prov,/Aguardando revisão de falante \(máquina\): 1 de 2/);
assert.match(prov,/Soberania: livro restrito\/só local/);
assert.match(exportReport(project),/Procedência: mt 1 · revisado 1/);
assert.equal(fullAudit(project).provenance.pendingReview,1);

// soberania: parte pendente + IA online = para antes de qualquer rede
const restrito=createProject({pages:['<!-- página 1 -->\nTexto restrito.'],localOnly:true});
let chamadas=0;
await assert.rejects(
  automateTranslation(restrito,{provider:'gemini',apiKey:'x',fetchImpl:async()=>{chamadas++;throw new Error('rede!')}}),
  /restrito\/só local/);
assert.equal(chamadas,0,'nenhuma chamada de rede saiu');
// sem IA nenhuma e parte pendente: erro claro, sem inventar
await assert.rejects(automateTranslation(createProject({pages:['x']}),{}),/nenhuma IA foi escolhida/);
// pesquisa de fontes: nem o título sai
assert.deepEqual(await researchOnlineSources('livro restrito',{localOnly:true,fetch:async()=>{chamadas++;throw new Error('rede!')}}),[]);
assert.equal(chamadas,0);
// loop de correção: professora online bloqueada em livro só local
setTranslation(restrito,0,'<!-- página 1 -->\nTexto.');
const loop=await verifyFixLoop(restrito,{provider:'gemini',apiKey:'x',teacher:{provider:'claude',apiKey:'y'},fetchImpl:async()=>{chamadas++;throw new Error('rede!')}});
assert.equal(chamadas,0);

// pack/memória fecha o livro 100% no aparelho, origem comunidade
const livro=createProject({pages:['<!-- página 1 -->\nYvy porã.'],localOnly:true});
const pack=parsePatchPack(JSON.stringify(exportPatchPack({
  glossary:[{original:'yvy',translation:'terra'}],
  segments:[{id:segmentId(livro.parts[0].source,'pt'),source:livro.parts[0].source,translation:'<!-- página 1 -->\nTerra bela.',target:'pt'}]})));
assert.equal(pack.segments[0].origin,'comunidade','pack nasce comunidade');
assert.equal(mergePackGlossary([],pack.glossary).length,1);
assert.equal(applyMemory(livro,pack.segments,'pt'),1);
assert.equal(livro.parts[0].origin,'comunidade');
const done=await automateTranslation(livro,{localOnly:true,formats:['markdown']}).catch(e=>e);
// automateTranslation sem pendência não chama rede (verifyFixLoop local)
assert.ok(!(done instanceof Error),String(done?.message||done));
assert.equal(segmentsFromProject(livro,'pt')[0].origin,'comunidade','origem viaja pra memória');

// tela ligada: toggle só-local, pack mesclado, revisão salva revisado
const app=read('../assets/app.js');
assert.match(app,/localOnlyToggleNodes/,'toggle só local na tela');
assert.match(app,/mergePackGlossary\(glossary,state\.packGlossary\)/,'pack entra no glossário');
assert.match(app,/state\.packSegments/,'pack entra na memória');
assert.match(app,/origin:'revisado'/,'salvar edição marca revisado');
assert.match(app,/procedência:/,'origem visível na revisão');
console.log('pipeline-procedencia-soberania ok');
