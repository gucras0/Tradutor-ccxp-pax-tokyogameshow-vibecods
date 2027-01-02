import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarEvidenceRecordCompleto, validarContextoExecucaoEvidence } from '../assets/evidence-record.js';
import { QWEN_GGUF_PINOS } from '../assets/modelo-local.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sha='a'.repeat(64);
function completo(){return {evidenceId:'ev1',version:'1.2.170',versaoProduzida:'1.2.170',origemEvidencia:'produzida',commit:'7daa482db3d318c313d84ec136a5c9524b2678ce',runId:'r1',device:'Moto G15',input:{hash:sha},page:{number:1,hash:sha},regions:[{id:'r1'}],runtime:{name:'browser',version:'1'},model:{id:'qwen3-0.6b-gguf',sha256:sha},backend:{executed:'wllama-cpu'},checkpoint:{state:'confirmado',after:'p1'},replay:{generation:'1.2.170+7daa482db3d318c313d84ec136a5c9524b2678ce+rev170'},denominator:{total:1,processadas:1,sucessos:1,falhas:0,needsReview:0,retomadas:0,fecha:true},output:{hash:sha,bytes:10},qc:{provaNegativa:{ok:true,estado:'zero-medido',regioesAvaliadas:1,foraMascaraAlterados:0,contornoAlterado:0,residuoJapones:0,regioesPerdidas:0,baloesVazios:0}},endedAt:'2027-01-02T00:00:00Z',result:'ok',error:null,temperature:null,proofStatus:'NAO_PROVADO_CAMPO'}}

test('fonte unica de estado v174 publicada v173 mesmo commit CI415 nao lido Pages2037 verde',()=>{
 const e=JSON.parse(read('estado-publicacao.json'));
 assert.equal(e.localVersion,'1.2.174'); assert.equal(e.publishedVersion,'1.2.173');
 assert.equal(e.publishedCommit,'1f82d73d06d4299de1cf44f42c744c3887f42bc0');
 assert.equal(e.ciRun,415); assert.equal(e.pagesRun,2037); assert.equal(e.sameCommit,true); assert.equal(e.finalStatus,'CI_NAO_LIDO_PAGES_SUCCESS');
 const frase='v1.2.174 local preparada (publicada v1.2.173 1f82d73, CI #415 conclusão NÃO LIDA, Pages #2037 verde no mesmo commit)';
 for(const p of ['README.md','swarm.html','forja.html','campo/STATUS.md']) assert.ok(read(p).includes(frase),p);
});
test('evidence espinha rejeita hash/commit/generation forjados',()=>{
 assert.equal(validarEvidenceRecordCompleto(completo()).ok,true);
 for(const mut of [r=>r.model.sha256='nao-fixado-nomeado',r=>r.input.hash='x',r=>r.commit='main',r=>r.replay.generation='qualquer']){
  const r=completo(); mut(r); assert.equal(validarEvidenceRecordCompleto(r).ok,false);
 }
 const c={version:'1.2.170',commit:'main',runId:'r',device:'Moto G15',runtime:{name:'b',version:'1'},model:{id:'q',sha256:'nao-fixado-nomeado'},backend:{requested:'cpu'},engineRev:170};
 assert.equal(validarContextoExecucaoEvidence(c).ok,false);
});
test('licencas hash GGUF pinados bytes revisao e worker confere antes executar',()=>{
 const esperado={
  'qwen3-0.6b-gguf':[396705472,'50968a4468ef4233ed78cd7c3de230dd1d61a56b','ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a'],
  'qwen2.5-0.5b-gguf':[491400032,'9217f5db79a29953eb74d5343926648285ec7e67','74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db'],
  'qwen3.5-0.8b-gguf':[532517120,'6ab461498e2023f6e3c1baea90a8f0fe38ab64d0','bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517']};
 for(const [id,[bytes,rev,hash]] of Object.entries(esperado)){
  const p=QWEN_GGUF_PINOS[id]; assert.equal(p.bytes,bytes,id); assert.equal(p.revisao,rev,id);
  assert.equal(p.sha256,hash,id); assert.ok(p.url.includes('/resolve/'+rev+'/'),id); assert.equal(p.licenca,'Apache-2.0');
 }
 const worker=read('assets/qwen-gguf-worker.js');
 assert.match(worker,/sha256Hex\(arquivo/); assert.match(worker,/SHA-256.*divergiu|divergiu.*SHA-256/);
 assert.doesNotMatch(worker,/nao-fixado-nomeado/);
 const lic=read('THIRD-PARTY-LICENSES.md');
 for(const [, ,hash] of Object.values(esperado)) assert.ok(lic.includes(hash),hash);
});
test('rede zero terceiro antes toque nos caminhos de abertura',()=>{
 const app=read('assets/app.js'), basico=read('assets/basico.js');
 assert.doesNotMatch(app,/primeRandomOrg\(\)\.catch/);
 assert.doesNotMatch(basico,/trueRandomInt\(0, CAPAS\.length/);
 assert.doesNotMatch(app,/music\.setEnabled\(!mt\|\|mt\.checked\)/);
 assert.doesNotMatch(app,/^stats\('visita'\);/m);
 assert.match(app,/pointerdown.*keydown.*stats\('visita'\)|stats\('visita'\).*pointerdown/s);
 assert.match(basico,/randomFloatSync\(\)/);
});
