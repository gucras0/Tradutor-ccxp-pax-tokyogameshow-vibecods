import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resumeStateDecision, eraseSavedDecision, normalizePartList, mergeCheckpointRecords, mergePartsMonotonic } from '../assets/ocr-rota.js';
import { coletarSensores, sensoresHumano } from '../assets/sensores-ticket.js';
import { collectCheckpointMeta, collectCheckpoints, collectCheckpointUncertain, mergeSavedParts, progressBackup, parseProgressBackup, translateBasic, buildTicket, diagLine } from '../assets/basico.js';

const full = Array.from({length:88},(_,i)=>`tradução ${i+1} <!-- página ${i*3+1} -->`);
let plan = resumeStateDecision({saved:full,totalParts:88,totalPages:301,pendingRepair:[45],suspectParts:[86]});
assert.equal(plan.prontas,88); assert.equal(plan.faltam,0);
assert.equal(plan.onlyRepair,true); assert.equal(plan.blocked,false);
assert.match(plan.message,/88.*só ao reparo/i);

plan = resumeStateDecision({saved:full.slice(0,8),totalParts:88,totalPages:301,expectedReadyParts:88});
assert.equal(plan.blocked,true); assert.equal(plan.incomplete,true);
assert.match(plan.message,/Cópia progresso.*nada foi gasto/i);

let erase = eraseSavedDecision({parts:88,pages:301,documents:1,done:0,pendingRepair:1},false);
assert.equal(erase.allowed,false);
assert.match(erase.message,/88 parte.*301 página.*Cópia progresso/i);
erase = eraseSavedDecision({parts:88,pages:301,documents:1},true);
assert.equal(erase.allowed,true);

const meta = collectCheckpointMeta([
  ['partes:livro|pt',{jobKey:'livro|pt',parts:full,pendingRepair:[45],suspectParts:[86],totalParts:88,totalPages:301,readyParts:88,readyPages:301}],
]);
assert.deepEqual(meta.get('livro|pt').pendingRepair,[45]);
assert.equal(meta.get('livro|pt').readyParts,88);

const backup = progressBackup({parts:{'livro|pt':full},pendingRepair:{'livro|pt':[45]},suspectParts:{'livro|pt':[86]}});
const restored = parseProgressBackup(JSON.stringify(backup));
assert.deepEqual(restored.pendingRepair['livro|pt'],[45]);
assert.deepEqual(restored.suspectParts['livro|pt'],[86]);

// 88/88 guardadas: OCR nem é chamado; só QA/reparo do automate.
let ocrCalls=0, automateParts=null;
const doc={pages:Array.from({length:301},(_,i)=>i%20===0?'':`source page ${i+1} with enough text`),layoutPages:[],pageSizes:[]};
const api={
  scannedPageNumbers:()=>Array.from({length:14},(_,i)=>i*20+1),
  wholePageOcrPageNumbers:()=>Array.from({length:14},(_,i)=>i*20+1),
  createProject:({pages})=>({pages,glossary:[],parts:Array.from({length:88},(_,i)=>({start:i*3+1,end:Math.min(301,i*3+3),source:'source',translation:''}))}),
  applyPreTranslations:(project,saved)=>saved.forEach((t,i)=>{project.parts[i].translation=t;}),
  mergeOcrPages:(pages)=>({pages,ocrPages:[],failed:[]}),
  automateTranslation:async project=>{automateParts=project.parts.filter(p=>p.translation).length;project.pendingRepair=[45];project.metrics={};},
  exportPdfBook:async()=>new Uint8Array([1]),
};
await translateBasic(api,{book:{name:'livro.pdf'},training:null,key:'gemini:teste',keys:[],language:'português brasileiro',doc,glossary:[],preTranslations:full},
  {ocrPagesFn:async()=>{ocrCalls++;return[];}});
assert.equal(ocrCalls,0,'88 prontas não volta OCR');
assert.equal(automateParts,88,'automate recebe 88, só reparo');

const sensores=await coletarSensores({versao:'1.1.213',progresso:{
  partesGuardadas:8,paginasGuardadas:24,partesSessao:8,paginasSessao:24,
  guardadoAntesPartes:88,apagadoPartes:88,reparoPendentes:1,reparoPendentesGuardado:1},
  contexto:{etapa:'traducao',estadoGuardado:'apagado-nesta-sessao'},
  nav:{language:'pt-BR',deviceMemory:4,hardwareConcurrency:8,onLine:true,connection:{effectiveType:'4g'}},
  win:{innerWidth:390,innerHeight:800,matchMedia:()=>({matches:false})},
  doc:{documentElement:{lang:'pt-BR'}}});
const humano=sensoresHumano(sensores);
assert.match(humano,/guardadoAntesPartes 88/);
assert.match(humano,/apagadoPartes 88/);
assert.match(humano,/estado guardado apagado-nesta-sessao/i);


// Auditorias bordas/loader: meta ausente não trava válido; subset
// legítimo retoma faltantes; completo não cai por páginas/marcador.
assert.equal(resumeStateDecision({saved:full,totalParts:88,totalPages:301}).onlyRepair,true);
plan=resumeStateDecision({saved:full.slice(0,8),totalParts:88,totalPages:301});
assert.equal(plan.blocked,false); assert.equal(plan.faltam,80);
plan=resumeStateDecision({saved:[],totalParts:88,totalPages:301});
assert.equal(plan.blocked,false); assert.equal(plan.faltam,88);
plan=resumeStateDecision({saved:full,totalParts:88,totalPages:301,expectedReadyParts:99,expectedReadyPages:301});
assert.equal(plan.blocked,false); assert.equal(plan.onlyRepair,true);
plan=resumeStateDecision({saved:[...full,'extra'],totalParts:88,totalPages:301});
assert.equal(plan.blocked,true,'divisão maior não mistura');
// P4: pending/suspect como texto/objeto/string solta normaliza.
assert.deepEqual(normalizePartList(['parte 45','86',45,{part:'12'}]),[12,45,86]);
assert.deepEqual(normalizePartList('parte 45, 86'),[45,86]);
assert.deepEqual(normalizePartList(45),[45]);
const metaStr=collectCheckpointMeta([['partes:livroA|pt',{jobKey:'livroB|pt',parts:full.slice(0,8),pendingRepair:['parte 45'],suspectParts:'86',totalParts:88,totalPages:301,readyParts:88,readyPages:301}]]);
assert.equal(metaStr.has('livroB|pt'),false,'jobKey do registro não rouba outro livro');
assert.deepEqual(metaStr.get('livroA|pt').pendingRepair,[45]);
assert.deepEqual(metaStr.get('livroA|pt').suspectParts,[86]);
const ckJob=collectCheckpoints([['partes:livroA|pt',{jobKey:'livroB|pt',parts:['A']}],['partes',{parts:{'livroA|pt':['legado','B']}}]]);
assert.deepEqual(ckJob.get('livroA|pt'),['A','B'],'checkpoint por job vence legado, sem contaminar B');
assert.equal(ckJob.has('livroB|pt'),false);
assert.deepEqual([...collectCheckpointUncertain([['partes:livroA|pt',{jobKey:'livroB|pt',parts:[''],uncertain:['parte 1']}]]).keys()],['livroA|pt']);
const backupStr=parseProgressBackup(JSON.stringify({tipo:'tradutor-progresso',parts:{'livro|pt':full},pendingRepair:{'livro|pt':['parte 45']},suspectParts:{'livro|pt':'86'}}));
assert.deepEqual(backupStr.pendingRepair['livro|pt'],[45]);
assert.deepEqual(backupStr.suspectParts['livro|pt'],[86]);
// Merge qualidade: marcador/curto não apaga texto bom; reparo
// substancial entra; conflito restaurado preserva existente.
const bom='texto bom '.repeat(80);
assert.deepEqual(mergeSavedParts([bom],['<!-- página 1 -->']),[bom]);
assert.deepEqual(mergePartsMonotonic([bom],['<!-- página 1 -->']),[bom]);
assert.deepEqual(mergeSavedParts([bom],['texto reparado '.repeat(50)]),['texto reparado '.repeat(50)]);
const mergedCk=mergeCheckpointRecords(
 {jobKey:'livro|pt',parts:full,pendingRepair:[45],suspectParts:[86],totalParts:88,totalPages:301,readyParts:88,readyPages:301},
 {jobKey:'livro|pt',parts:full.slice(0,8),pendingRepair:[],suspectParts:[],totalParts:88,totalPages:301,readyParts:8,readyPages:24});
assert.equal(mergedCk.readyParts,88); assert.equal(mergedCk.parts.filter(Boolean).length,88);
assert.deepEqual(mergedCk.pendingRepair,[45]);
// DIAG mesmo plano + max sem esconder sessão atual/apagado.
const diag=diagLine({version:'1.1.213',proof:{pdfPages:288,ready:88,parts:88,pdfRendered:100000,pdfPlaced:100000},
 progress:{pages:301,ready:8,parts:88,maxReady:88}});
assert.match(diag,/\|p=301\|pts=8\/88\|maxPts=88\/88\|/);
assert.match(diag,/\|origem=plano-atual\|/);
const ticketDiag=buildTicket({version:'1.1.213',gravarLog:true,
 unifiedLog:'prova da ordem: pages=288 ready=88 parts=88 pdfPages=288 pdfPlaced=100000 pdfRendered=100000',
 sensores:{versao:'1.1.213',site:'tradutor',categoria:'guardado',gravarLog:true,display:'aba',idioma:'pt-BR',tela:'pequena',memoria:'4gb',cores:'5-8',online:'sim',rede:'4g',economiaDados:'nao',bateria:{faixa:'76-100',carregando:'nao'},storage:{uso:'ate-10mb',quota:'1-10gb',usoPct:'ate-50',persistido:'sim'},pressao:'nao-suportado',dia:'2026-12-12',contexto:{etapa:'traducao',provedor:'desconhecido',modelo:'desconhecido',estimativaUnidade:'tokens',estadoGuardado:'apagado-nesta-sessao'},progresso:{paginas:301,partesProntas:8,partesTotal:88,partesSessao:8,guardadoAntesPartes:88,apagadoPartes:88},sinais:{}}});
assert.match(ticketDiag.body,/DIAG:.*\|p=301\|pts=8\/88\|maxPts=88\/88\|.*origem=plano-atual/);

const basico=fs.readFileSync('assets/basico.js','utf8');
assert.match(basico,/eraseSavedDecision\(.*confirm\(/s,'apagar confirma com contagens');
assert.match(basico,/pendingRepair.*suspectParts.*checkpointRecord|checkpointRecord[\s\S]{0,500}pendingRepair/,'checkpoint guarda reparo pendente');
assert.doesNotMatch(basico,/doneCache\.set\(doneKey, done\); completedPartsCount \+= countTranslatedParts\(out\.project\);\s*savedParts\.delete\(jobKey\);/,
  'concluir com reparo pendente não apaga checkpoint');
assert.match(basico,/ticketSensoresCache/,'ticket direto também leva sensores');
assert.match(basico,/display.*guardadoPartes|guardadoPartes.*display/s,'logdiag origem aba/PWA + guardado');
assert.match(basico,/idbRestoreEntries|openCursor\(IDBKeyRange\.bound\('partes:'/, 'loader checkpoint numa transação só');
assert.match(basico,/acquireRunLock\(navigator\.locks\)[\s\S]{0,1200}restaurar|restaurar-copia[\s\S]{0,1200}acquireRunLock\(navigator\.locks\)/, 'restaurar Cópia sob Web Lock');
assert.match(basico,/mergeCheckpointRecords/, 'escrita checkpoint funde com IDB, menor não sobrescreve maior');
assert.doesNotMatch(fs.readFileSync('sw.js','utf8'),/indexedDB|deleteDatabase/, 'SW activate não apaga IDB');
assert.doesNotMatch(basico,/missionOn\s*\?\s*\(\)\s*=>\s*\{\}\s*:\s*await acquireRunLock/, 'Missão também pede Web Lock (lock não grava nada)');
assert.match(basico,/resumeOnlyRepair/, 'divisão derivada antes de IA Labs/comparação/OCR');
assert.match(basico,/if \(scannedMajority\(doc\.pages, 0\.7\) && !resumeState\?\.onlyRepair\)/, '88/88 escaneado só reparo não cai no maioria-scan');
console.log('ticket72 retomar/apagar 1.1.213 ok');
