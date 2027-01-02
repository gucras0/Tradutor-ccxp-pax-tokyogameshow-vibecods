import assert from 'node:assert/strict';
import { criarEvidenceRecord, fecharEvidenceRecord, pageContract,
  matrizAfirmacaoProva, validarGenealogiaEvidence,
  validarEvidenceRecordCompleto, validarReplayEvidence,
  canonicalizarReplayEvidence, gatePromocaoEvidence,
  validarContextoExecucaoEvidence } from '../assets/evidence-record.js';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';

// Evidencia herdada v156 nao vira produzida na versao atual.
const herdada=criarEvidenceRecord({version:'1.2.164',
  origemEvidencia:'herdada',versaoProduzida:'1.2.156',page:{number:3}});
assert.equal(herdada.origemEvidencia,'herdada');
assert.equal(herdada.versaoProduzida,'1.2.156');
assert.equal(herdada.rastreabilidade.capsulaVersaoUnificada,true);
assert.equal(herdada.rastreabilidade.historicoPreservado,true);
const atual=fecharEvidenceRecord(criarEvidenceRecord({version:'1.2.164',
  origemEvidencia:'produzida',versaoProduzida:'1.2.164',page:{number:3}}),
  {ok:true,qc:{regioesAvaliadas:2,foraMascaraAlterados:0,contornoAlterado:0,residuoJapones:0,regioesPerdidas:0,baloesVazios:0}});
assert.equal(atual.qc.provaNegativa.ok,true);
assert.ok(atual.camposPontaPonta.includes('page.number'));
assert.ok(atual.camposPontaPonta.includes('qc.provaNegativa'));

// PageContract: identidade/saida/etapas, QC FAIL vira needs_review.
const pc=pageContract({pagina:17,identidade:'p17',etapas:['visao','releitura','mascara','desenho','qc'],
  qc:{estado:'FAIL'}});
assert.equal(pc.gate,'needs_review'); assert.equal(pc.idempotente,true);

// Falhas nas paginas nomeadas, hierarquia 1/6/50/600, retomada
// idempotente: pagina pronta nao pinta/traduz/duplica de novo.
for(const total of [1,6,50,600]){
  const falhasEm=new Set([3,17,38,91,143,211,347,500].filter(n=>n<=total));
  const pintadas=new Map();
  const itens=Array.from({length:total},(_,i)=>({id:'p'+(i+1),indice:i}));
  const r=await executarJanelaPaginas(itens,{total,janela:6,
    concluidasIds:[...falhasEm].map(n=>'p'+n),
    pesada:async item=>{const n=item.indice+1;
      pintadas.set(n,(pintadas.get(n)||0)+1); return item;}});
  assert.equal(r.processadas,total,total+' processadas');
  for(const n of falhasEm) assert.equal(pintadas.has(n),false,'retomada nao repinta '+n);
  for(const [,v] of pintadas) assert.equal(v,1,'sem duplicar');
}
const matriz=matrizAfirmacaoProva([
  {afirmacao:'pagina limpa',prova:'campo',estado:'NAO_PROVADO'},
  {afirmacao:'contador fecha',prova:'local',estado:'PROVADO_LOCAL'}]);
assert.equal(matriz[0].contradicao,false);
assert.match(matriz[1].log,/PROVADO_LOCAL/);

// P0 genealogia via construtor: pai existe PASS, orfao BLOCKED.
const pai=criarEvidenceRecord({version:'1.2.167',runId:'run-p0',page:{number:3}});
const filho=criarEvidenceRecord({version:'1.2.167',runId:'run-p0',
  parentEvidenceId:pai.evidenceId,page:{number:3}});
assert.equal(filho.parentEvidenceId,pai.evidenceId);
assert.equal(validarGenealogiaEvidence([pai,filho]).gate,'PASS');
const orfao=validarGenealogiaEvidence([{...filho,parentEvidenceId:'ev-sumiu'}]);
assert.equal(orfao.gate,'BLOCKED'); assert.equal(orfao.saidaPromovida,false);
assert.equal(orfao.limparDados,false); assert.equal(orfao.evidenciaPreservada,true);


// P0.1 completude: incompleta BLOCKED nomeando faltantes; completa
// PASS e fechar promove proofStatus; result ok sozinho nao prova.
const incompleta=validarEvidenceRecordCompleto(atual);
assert.equal(incompleta.gate,'BLOCKED');
assert.ok(incompleta.faltantes.includes('commit'));
assert.ok(incompleta.faltantes.includes('runId'));
assert.equal(atual.proofStatus,'NAO_PROVADO_CAMPO');
const qcOkC={regioesAvaliadas:2,foraMascaraAlterados:0,contornoAlterado:0,
  residuoJapones:0,regioesPerdidas:0,baloesVazios:0};
const mkCompleta=(extra={},fecha={})=>fecharEvidenceRecord(criarEvidenceRecord({
  version:'1.2.167',commit:'abcdef1',engineRev:165,runId:'run-p0',
  device:'aparelho-teste',page:{id:'p3',number:3,hash:'a'.repeat(64)},
  input:{hash:'b'.repeat(64)},runtime:{name:'browser',version:'test'},
  model:{id:'model-p0',version:'1',sha256:'c'.repeat(64)},
  backend:{executed:'cpu'},checkpoint:{beforeHeavy:true,state:'confirmado',after:'page-3'},
  regions:[{id:'r1',type:'balao'}],
  denominator:{total:1,processadas:1,sucessos:1},...extra}),
  {ok:true,output:{hash:'d'.repeat(64),bytes:10},qc:qcOkC,...fecha});
const completa=mkCompleta();
assert.equal(validarEvidenceRecordCompleto(completa).gate,'PASS');
assert.equal(completa.proofStatus,'PROVADO_LOCAL');
for(const [nome,rec] of [
  ['herdada',mkCompleta({origemEvidencia:'herdada',versaoProduzida:'1.2.156'})],
  ['falhou',mkCompleta({},{ok:false,error:'x'})],
  ['qc-defeito',mkCompleta({},{qc:{...qcOkC,residuoJapones:1}})],
  ['denominador-zero',mkCompleta({denominator:{total:0,processadas:0,sucessos:0}})],
  ['sem-device',mkCompleta({device:null})],
  ['sem-geracao',mkCompleta({engineRev:null,commit:'abcdef1'})]]){
  const g=validarEvidenceRecordCompleto(rec);
  assert.equal(g.gate,'BLOCKED',nome); assert.ok(g.faltantes.length>0,nome);
  assert.equal(rec.proofStatus,'NAO_PROVADO_CAMPO',nome);
  assert.equal(g.saidaPromovida,false,nome); assert.equal(g.limparDados,false,nome);
}
// P0.3 run divergente, ciclo e id duplicado bloqueiam.
const outroRun=criarEvidenceRecord({version:'1.2.167',runId:'run-outro',page:{number:3}});
assert.ok(validarGenealogiaEvidence([pai,outroRun]).quebradas
  .some(x=>x.motivo==='runId-divergente'));
const cicloA=criarEvidenceRecord({version:'1.2.167',runId:'run-ciclo',page:{number:3}});
const cicloB=criarEvidenceRecord({version:'1.2.167',runId:'run-ciclo',
  parentEvidenceId:cicloA.evidenceId,page:{number:3}});
cicloA.parentEvidenceId=cicloB.evidenceId;
const ciclo=validarGenealogiaEvidence([cicloA,cicloB]);
assert.equal(ciclo.gate,'BLOCKED');
assert.ok(ciclo.quebradas.some(x=>x.motivo==='ciclo-genealogico'));
assert.ok(validarGenealogiaEvidence([pai,pai]).quebradas
  .some(x=>x.motivo==='evidenceId-duplicado'));

// P0 replay: equivalente completo PASS; qualquer divergencia ou
// campo ausente BLOCKED. Igualdade de null nunca prova.
const qcOk={regioesAvaliadas:2,foraMascaraAlterados:0,contornoAlterado:0,
  residuoJapones:0,regioesPerdidas:0,baloesVazios:0};
const mkReplay=(id,extra={})=>fecharEvidenceRecord(criarEvidenceRecord({
  evidenceId:id,version:'1.2.167',commit:'abc123',engineRev:165,
  runId:'run-replay',device:'aparelho-teste',
  page:{number:3,hash:'a'.repeat(64)},input:{hash:'b'.repeat(64)},
  runtime:{name:'browser',version:'test'},
  model:{id:'model-p0',version:'1',sha256:'c'.repeat(64)},
  backend:{executed:'cpu'},regions:[{id:'r1',type:'balao'}],
  denominator:{total:1,processadas:1,sucessos:1},...extra}),
  {ok:true,output:{hash:'d'.repeat(64)},
   checkpoint:{after:'page-3',state:'confirmado'},qc:qcOk});
const base=mkReplay('ev-1'), rep=mkReplay('ev-2');
assert.match(base.replay.generation,/1\.2\.167\+abc123\+rev165/);
const rOk=validarReplayEvidence(base,rep);
assert.equal(rOk.gate,'PASS'); assert.equal(rOk.divergencias.length,0);
assert.equal(rOk.saidaPromovida,false);
for(const [nome,mut] of [
  ['input',r=>({...r,input:{...r.input,hash:'outro'}})],
  ['geracao',r=>({...r,replay:{...r.replay,generation:'gen-x'}})],
  ['qc',r=>({...r,qc:{...r.qc,provaNegativa:{...r.qc.provaNegativa,residuoJapones:1,ok:false,estado:'defeito-medido'}}})],
  ['checkpoint',r=>({...r,checkpoint:{...r.checkpoint,state:'parcial'}})],
  ['output',r=>({...r,output:{...r.output,hash:'outro'}})],
  ['herdada',r=>({...r,origemEvidencia:'herdada'})],
  ['denominador-zero',r=>({...r,denominator:{total:0,fecha:true}})],
  ['mesmo-id',r=>({...r,evidenceId:base.evidenceId})]]){
  const r=validarReplayEvidence(base,mut(rep));
  assert.equal(r.gate,'BLOCKED',nome); assert.equal(r.saidaPromovida,false,nome);
  assert.equal(r.limparDados,false,nome);
}
// Registros vazios/running iguais: BLOCKED, nao PASS de nulls.
assert.equal(validarReplayEvidence(
  criarEvidenceRecord({evidenceId:'a',runId:'r'}),
  criarEvidenceRecord({evidenceId:'b',runId:'r'})).gate,'BLOCKED');
// P0.4-P0.6 canonical/replay modelo-backend/gate (externa Cielo
// auditada): id/run/timestamps diferentes nao quebram; modelo,
// backend e regions divergentes bloqueiam nomeados; canonical
// igual de vazios nao prova (null==null segue BLOCKED no replay).
const repOutraRun={...rep,runId:'run-outra',
  startedAt:'2099-01-01T00:00:00.000Z',endedAt:'2099-01-01T00:00:02.000Z',
  durationMs:2000,retries:3};
assert.deepEqual(canonicalizarReplayEvidence(base),
  canonicalizarReplayEvidence(repOutraRun));
assert.equal(validarReplayEvidence(base,repOutraRun).gate,'PASS');
for(const [nome,mut,campoNome] of [
  ['modelo',r=>({...r,model:{...r.model,sha256:'outro'}}),'model.sha256'],
  ['backend',r=>({...r,backend:{...r.backend,executed:'webgpu'}}),'backend.executed'],
  ['regions',r=>({...r,regions:[{id:'r2',type:'balao'}]}),'canonical.regions'],
  ['page-hash',r=>({...r,page:{...r.page,hash:'outra'}}),'page.hash']]){
  const r=validarReplayEvidence(base,mut(rep));
  assert.equal(r.gate,'BLOCKED',nome);
  assert.ok(r.divergencias.some(d=>d.campo===campoNome),nome);
}
assert.deepEqual(canonicalizarReplayEvidence({}),
  canonicalizarReplayEvidence({}));
assert.equal(validarReplayEvidence({},{}).gate,'BLOCKED');
// Gate de promocao: completa+genealogia+replay ligados PASS;
// sem genealogia, sem replay ou replay de outra evidencia BLOCKED.
const completa2=mkCompleta({evidenceId:'ev-completa-2',runId:'run-p0'});
const replayCompleta=validarReplayEvidence(completa,completa2);
assert.equal(replayCompleta.gate,'PASS');
const genealogiaCompleta=validarGenealogiaEvidence([completa]);
const promocao=gatePromocaoEvidence({evidence:completa,
  genealogia:genealogiaCompleta,replay:replayCompleta,
  decisao:{promover:true}});
assert.equal(promocao.gate,'PASS'); assert.equal(promocao.podePromover,true);
assert.equal(promocao.saidaPromovida,false);
for(const [nome,args] of [
  ['sem-genealogia',{evidence:completa,replay:replayCompleta}],
  ['sem-replay',{evidence:completa,genealogia:genealogiaCompleta}],
  ['replay-outra',{evidence:completa,genealogia:genealogiaCompleta,
    replay:validarReplayEvidence(base,rep)}],
  ['incompleta',{evidence:atual,genealogia:genealogiaCompleta,
    replay:replayCompleta}]]){
  const g=gatePromocaoEvidence(args);
  assert.equal(g.gate,'BLOCKED',nome); assert.equal(g.podePromover,false,nome);
  assert.equal(g.saidaPromovida,false,nome); assert.equal(g.limparDados,false,nome);
  assert.equal(g.evidenciaPreservada,true,nome);
}
// P0.7 contexto: fila hoje injeta so version+runId -> BLOCKED
// nomeado; contexto completo PASS; backend so pedido (antes de
// executar) PASS, executado real e exigencia da completude.
const ctxFila=validarContextoExecucaoEvidence(
  {version:'1.2.167',runId:'upscale-seis',origemEvidencia:'produzida'});
assert.equal(ctxFila.gate,'BLOCKED');
for(const f of ['commit','device','runtime.name','model.sha256',
  'backend.requested|executed','replay.generation|engineRev'])
  assert.ok(ctxFila.faltantes.includes(f),f);
const ctxOk={version:'1.2.167',commit:'abcdef1',engineRev:165,
  runId:'run-p0',device:'aparelho-teste',
  runtime:{name:'browser',version:'test'},
  model:{id:'model-p0',sha256:'c'.repeat(64)},
  backend:{requested:'cpu'}};
assert.equal(validarContextoExecucaoEvidence(ctxOk).gate,'PASS');
assert.equal(validarContextoExecucaoEvidence(
  {...ctxOk,origemEvidencia:'herdada'}).gate,'BLOCKED');
assert.equal(validarContextoExecucaoEvidence(
  {...ctxOk,versaoProduzida:'1.2.156'}).gate,'BLOCKED');
// runId fora do canonical, presente no relatorio do replay.
assert.equal(replayCompleta.originalRunId,'run-p0');
assert.equal(replayCompleta.reproducedRunId,'run-p0');
// P0 completo (externa substituir-inteiro auditada, so o seguro):
// runId ausente bloqueia replay; page.id/input.bytes divergentes
// bloqueiam via canonical; checkpoint de retomada nao vira prova
// mesmo com tudo preenchido. Mesmo runId segue PASS (retomada).
for(const [nome,mut,campoNome] of [
  ['runId-ausente',r=>({...r,runId:null}),'runId-ausente'],
  ['page-id',r=>({...r,page:{...r.page,id:'outra'}}),'canonical.page'],
  ['input-bytes',r=>({...r,input:{...r.input,bytes:999}}),'canonical.input']]){
  const r=validarReplayEvidence(base,mut(rep));
  assert.equal(r.gate,'BLOCKED',nome);
  assert.ok(r.divergencias.some(d=>d.campo===campoNome),nome);
  assert.equal(r.saidaPromovida,false,nome); assert.equal(r.limparDados,false,nome);
}
assert.equal(validarReplayEvidence({...base,runId:null},
  {...rep,runId:null}).gate,'BLOCKED');
const retomadaCompleta=mkCompleta({checkpoint:{beforeHeavy:false,
  state:'retomada',after:'page-3'}});
const gRetomada=validarEvidenceRecordCompleto(retomadaCompleta);
assert.equal(gRetomada.gate,'BLOCKED');
assert.ok(gRetomada.faltantes.includes('checkpoint.state-confirmado'));
assert.equal(retomadaCompleta.proofStatus,'NAO_PROVADO_CAMPO');
// Externa P0 substituir-inteiro auditada, so o seguro: decisao
// explicita trazida pelo chamador bloqueia sem promover=true;
// gate nunca fecha ticket, mesmo PASS.
assert.equal(promocao.ticketFechado,false);
const semDecisao=gatePromocaoEvidence({evidence:completa,
  genealogia:genealogiaCompleta,replay:replayCompleta,
  decisao:{promover:false}});
assert.equal(semDecisao.gate,'BLOCKED');
assert.ok(semDecisao.problemas.some(p=>p.eixo==='decisao'));
assert.equal(semDecisao.ticketFechado,false);
assert.equal(gatePromocaoEvidence({evidence:completa,
  genealogia:genealogiaCompleta,replay:replayCompleta,
  decisao:{promover:true}}).gate,'PASS');
console.log('invariantes-evidencia-12160 ok');
