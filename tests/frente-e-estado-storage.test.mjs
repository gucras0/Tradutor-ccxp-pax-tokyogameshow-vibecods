// Frente E invariantes: pending nunca some/subtrai, pronto nunca
// regride, missing nunca sucesso, confirma só depois gravar, erro
// aparece, pausa guarda; divisão diferente para antes gastar;
// quota honesta; salvar ao esconder; duas abas; Cópia restaura.
// + SSE fragmentado, pickKeyIndex -1 sem clamp (Google errado).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressBackup, parseProgressBackup, mergeSavedParts, collectCheckpointUncertain, createTrailingSaver, acquireRunLock } from '../assets/basico.js';
import { mergePartsMonotonic, progressGuardDecision, resumePlan } from '../assets/ocr-rota.js';
import { pickKeyIndex, readSseStream } from '../assets/api.js';
// pronto nunca regride por parte
assert.deepEqual(mergeSavedParts(['a','b',''],['','b2','c']),['a','b2','c']);
assert.deepEqual(mergePartsMonotonic(['a','b'],['','']),['a','b']);
assert.equal(progressGuardDecision({pages:10,parts:5},{pages:3,parts:2}).blocked,true);
// divisão diferente: incomplete sinaliza parar antes de gastar
assert.equal(resumePlan({totalParts:4,saved:['a','b'],expectedParts:3}).incomplete,true);
// pending/uncertain: pronta sai, pendente fica (nunca some)
const unc=collectCheckpointUncertain([['partes:job',{jobKey:'job',parts:['pronta',''],uncertain:[1,2]}]]);
assert.deepEqual(unc.get('job'),[2]);
// confirma só depois gravar + erro aparece (saver rejeita)
{
 let saved=false;const s=createTrailingSaver(async()=>{await new Promise(r=>setTimeout(r,5));saved=true});
 const p=s.request(true);assert.equal(saved,false);await p;assert.equal(saved,true);
 const bad=createTrailingSaver(async()=>{throw new Error('quota')},{onError:e=>{bad.err=e.message}});
 await assert.rejects(bad.request(true),/quota/);assert.equal(bad.err,'quota');
}
// duas abas: segunda rodada recusada pelo Web Lock
{
 let held=false;const locks={request:async(name,opts,cb)=>{if(held)return cb(null);held=true;const r=await cb({name});held=false;return r}};
 const rel1=await acquireRunLock(locks);assert.ok(rel1);
 // segunda enquanto primeira segura: simula lock ocupado
 held=true;const rel2=await acquireRunLock(locks);assert.equal(rel2,null,'2ª aba não gasta junto');held=false;rel1();
}
// Cópia progresso restaura (round-trip, sem chave, merge monotônico)
{
 const b=progressBackup({parts:{job:['a','']},uncertain:{job:[2]},glossary:[{original:'Die',translation:'Dado'}],fileNames:['x.pdf']});
 assert.ok(!JSON.stringify(b).match(/apiKey|sk-/));
 const r=parseProgressBackup(JSON.stringify(b));
 assert.deepEqual(r.parts.job,['a','']);assert.deepEqual(r.uncertain.job,[2]);
 assert.throws(()=>parseProgressBackup('{"tipo":"outro"}'),/Cópia|progresso/i);
 assert.throws(()=>parseProgressBackup('lixo'),/Cópia|progresso/i);
}
// SSE fragmentado no meio da linha/JSON junta certo
{
 const enc=new TextEncoder();const chunks=['data: {"choices":[{"delta":{"content":"Ol','á "}}]}\n\ndata: {"choices":[{"delta":{"content":"mundo"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n'];
 let i=0;const resp={body:{getReader:()=>({read:async()=>i<chunks.length?{done:false,value:enc.encode(chunks[i++])}:{done:true},cancel:async()=>{}})}};
 const out=await readSseStream(resp,'openai',null,null);
 assert.equal(out.text,'Olá mundo');
}
// pickKeyIndex -1 intencional, sem clamp ressuscitando morta
const st={disabled:true,cooldownUntil:0,inflight:0,aimd:1,failures:0,emaMs:0};
assert.equal(pickKeyIndex([{provider:'gemini'}],[st]),-1);
// salvar ao esconder + quota honesta na tela (código real)
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
assert.match(basico,/visibilitychange/);assert.match(basico,/pagehide/);
assert.match(basico,/espaço cheio/);
assert.match(basico,/restaurar-copia|parseProgressBackup/);
console.log('frente-e-estado-storage ok');

// Item5/6 Google: quota pausa+oferece Cópia, 2ª aba só leitura,
// SW nunca apaga IndexedDB, UA minimizado sem fingerprint.
assert.match(basico,/quota/i);assert.match(basico,/Cópia progresso/);
assert.match(basico,/tradutor-rodada-ativa/);
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert.ok(!/indexedDB|deleteDatabase/.test(sw),'SW nunca apaga IndexedDB');
const {buildTicket}=await import('../assets/basico.js');
const tk=buildTicket({version:'1.1.212',browser:'Mozilla/5.0 (Linux; Android 15; moto g15) Chrome/140',stage:'x',error:'falhou'});
assert.ok(!/moto g15|Mozilla/.test(tk.body),'UA minimizado: '+tk.body.slice(0,300));
console.log('item5-6 quota-multiaba-ua ok');
