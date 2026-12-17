// A1 observabilidade do reparo: metadados efêmeros, decisão intacta.
import assert from 'node:assert';
import { createProject, verifyFixLoop } from '../assets/api.js';
import { sanitizeLogEntry, logEvent, createUnifiedLog, unifiedLogLines } from '../assets/terminal.js';

const glossary = [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE PT-BR', gender: '' }];
const page = 'The Seasoned hero rolls 2d6+2 with the weapon and the armor in this long page of rules text for the table.';
const good = '<!-- página 1 -->\nO herói Experiente rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.';
const bad = 'O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.';
const mk = translation => { const p = createProject({ pages: [page], glossary, pagesPerPart: 1 }); p.parts[0].translation = translation; p.pendingRepair = [1]; return p; };
const reply = text => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

// Aceito: tentativa + resumo, qa antes/depois, fetches via onAttempt.
{
  const events = []; let attempts = 0;
  const project = mk(bad);
  const loop = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: reply(good),
    onAttempt: () => attempts++, onProgress: e => events.push(e) });
  const t = events.find(e => e.phase === 'reparo-tentativa');
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(t, 'reparo-tentativa ausente'); assert.ok(r, 'reparo-resumo ausente');
  assert.equal(t.despachada, 1); assert.equal(t.candidato, 1); assert.equal(t.aceito, 1);
  assert.ok(t.qaAntes > 0); assert.equal(t.qaDepois, 0); assert.equal(t.motivo, 'qa_reduziu');
  assert.equal(t.fetches, 1); assert.equal(attempts, 1, 'onAttempt do chamador preservado 1x');
  assert.equal(r.partesTentadas, 1); assert.equal(r.aiCalls, 1); assert.equal(r.fetches, 1);
  assert.equal(r.candidatosAvaliados, 1); assert.equal(r.elegiveisNaoTentadas, 0);
  assert.equal(r.verifyFixOk, 1); assert.equal(loop.ok, true);
  // sanitize preserva A1 e não vaza texto/chave
  const s = sanitizeLogEntry('reparo-tentativa', { ...t, what: 'segredo', apiKey: 'x' });
  assert.equal(s.data.qaAntes, t.qaAntes); assert.equal(s.data.motivo, 'qa_reduziu');
  assert.equal(s.data.apiKey, undefined);
  assert.ok(logEvent('pt', 'reparo-tentativa', s.data).includes('qa_reduziu'));
  const log = createUnifiedLog(); log.push('reparo-tentativa', t); log.push('reparo-resumo', r);
  assert.equal(log.list().length, 2);
}
// Rejeitado sem melhoria: evento existe, aceito=0.
{
  const events = []; const project = mk(bad);
  await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', fetchImpl: reply(bad), onProgress: e => events.push(e) });
  const t = events.find(e => e.phase === 'reparo-tentativa');
  assert.ok(t); assert.equal(t.aceito, 0); assert.equal(t.motivo, 'sem_melhoria');
  assert.equal(project.parts[0].translation, bad);
}
// Sem provedor: resumo com motivo, qaDepois ausente, zero despacho.
{
  const events = []; const project = mk(bad);
  await verifyFixLoop(project, { onProgress: e => events.push(e) });
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(r, 'resumo sem provedor ausente');
  assert.equal(r.motivoRodada, 'sem_provedor'); assert.equal(r.aiCalls, 0); assert.equal(r.fetches, 0);
  assert.ok(r.elegiveisNaoTentadas >= 1);
}
// Abort: resumo garantido, causa separada (parado).
{
  const events = []; const project = mk(bad);
  const ac = new AbortController(); ac.abort();
  await assert.rejects(verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', signal: ac.signal,
    fetchImpl: reply(good), onProgress: e => events.push(e) }));
  const r = events.find(e => e.phase === 'reparo-resumo');
  assert.ok(r, 'resumo abort ausente'); assert.equal(r.motivoRodada, 'parado'); assert.equal(events.filter(e=>e.phase==='reparo-resumo').length,1); assert.equal(r.completenessDecision,undefined); assert.equal(r.pdfRealComplete,undefined); assert.equal(r.guardadasCheckpoint,undefined);
}

// --- Matriz do sócio: causas separadas, nunca 'abortado' genérico.
const errReply = (status, message='erro') => async () => ({ ok:false, status, json: async () => ({ error:{ message } }) });
for (const [nome, fetchImpl, motivo] of [
  ['network', async () => { throw new Error('rede caiu'); }, 'network'],
  ['auth', errReply(401,'chave recusada'), 'auth'],
  ['fatal', errReply(400,'invalid argument: model'), 'fatal'],
]) {
  const events=[]; const project=mk(bad);
  await assert.rejects(verifyFixLoop(project,{provider:'gemini',apiKey:'x',fetchImpl,onProgress:e=>events.push(e)}), nome);
  const r=events.find(e=>e.phase==='reparo-resumo'); const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(r.motivoRodada, motivo, nome); assert.equal(t.motivo, motivo, nome);
  assert.equal(events.filter(e=>e.phase==='reparo-resumo').length,1,nome+' resumo único');
}
// Erro não classificado ≠ resposta vazia.
{
  const events=[]; const project=mk(bad);
  await verifyFixLoop(project,{provider:'gemini',apiKey:'x',fetchImpl:errReply(400,'conteúdo recusado'),onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.motivo,'erro_nao_classificado'); assert.equal(t.candidato,0); assert.equal(t.qaDepois,undefined);
}
// Sleep abortado separado de parado.
{
  const events=[]; const project=mk(bad); let n=0;
  const fetchImpl=async()=>{ n++; return {ok:false,status:503,json:async()=>({error:{message:'lotada'}})}; };
  await assert.rejects(verifyFixLoop(project,{provider:'gemini',apiKey:'x',fetchImpl,repairWaitMs:0,
    sleepImpl:async()=>{throw Object.assign(new Error('parou'),{code:'aborted'});},onProgress:e=>events.push(e)}));
  assert.equal(events.find(e=>e.phase==='reparo-resumo').motivoRodada,'sleep_abortado');
}
// Exceção inesperada: resumo garantido uma vez, sem inventar estado final.
{
  const events=[]; const project=mk(bad);
  await assert.rejects(verifyFixLoop(project,{provider:'gemini',apiKey:'x',fetchImpl:reply(good),
    onProgress:e=>{events.push(e); if(e.phase==='loop') throw new Error('boom');}}));
  const rs=events.filter(e=>e.phase==='reparo-resumo');
  assert.equal(rs.length,1); assert.equal(rs[0].motivoRodada,'erro_nao_classificado'); assert.equal(rs[0].pendentesDepois,undefined);
}
// Candidato vazio: qaDepois ausente, nunca 0.
{
  const events=[]; const project=mk(bad);
  await verifyFixLoop(project,{provider:'gemini',apiKey:'x',fetchImpl:reply(''),onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.candidato,0); assert.equal(t.qaDepois,undefined); assert.equal(t.motivo,'resposta_vazia');
}
// D+: sai da cópia com QA total piorando, sem crítico pior — aceito.
{
  const events=[]; const project=mk(page);
  await verifyFixLoop(project,{provider:'gemini',apiKey:'x',
    fetchImpl:reply('O herói Experiente Calejado rola the and with nesta página longa de regras para a mesa de jogo inteiro.'),
    onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.aceito,1); assert.equal(t.motivo,'saiu_de_copia'); assert.ok(t.qaDepois>t.qaAntes,'D+ qa sobe');
}
// E: total cai, críticos sobem — rejeitado; crítico pior não compensa.
{
  const g2=[...glossary,{original:'Weapon',translation:'Arma',forbidden:['Espada']},{original:'armor',translation:'Armadura',forbidden:['Couro']}];
  const p2=createProject({pages:['The Seasoned hero rolls 2d6+2 with the Weapon and the armor in this long page of rules text for the table.'],glossary:g2,pagesPerPart:1});
  p2.parts[0].translation='<!-- página 1 -->\nO herói Experiente Arma Armadura rola the and with nesta página longa de regras para a mesa de jogo inteiro sem marcador algum aqui.';
  const events=[];
  await verifyFixLoop(p2,{provider:'gemini',apiKey:'x',
    fetchImpl:reply('<!-- página 1 -->\nO herói Experiente Calejado Arma Espada Armadura Couro rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.'),
    onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.aceito,0); assert.equal(t.motivo,'criticos_subiram');
  assert.ok(t.qaDepois<t.qaAntes,'E total cai'); assert.ok(t.criticosDepois>t.criticosAntes,'E críticos sobem');
}
// Não-despacho: sem chave viva / soberania / sem entrada / orçamento pré / teto.
{
  const ev1=[]; await verifyFixLoop(mk(bad),{keyPool:[{provider:'gemini',apiKey:'x',poolIndex:0}],keyStats:[{disabled:true}],onProgress:e=>ev1.push(e)});
  assert.equal(ev1.find(e=>e.phase==='reparo-resumo').motivoRodada,'sem_chave_viva');
  const ev2=[]; const pr=mk(bad); pr.restricted=true;
  await verifyFixLoop(pr,{provider:'gemini',apiKey:'x',fetchImpl:reply(good),onProgress:e=>ev2.push(e)});
  assert.equal(ev2.find(e=>e.phase==='reparo-resumo').motivoRodada,'soberania');
  const ev3=[]; const stats=[{disabled:false}];
  await verifyFixLoop(mk(bad),{keyPool:[{provider:'gemini',apiKey:'x',poolIndex:0}],keyStats:stats,fetchImpl:reply(good),
    onProgress:e=>{ev3.push(e); if(e.phase==='loop') stats[0].disabled=true;}});
  const t3=ev3.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t3.motivo,'sem_entrada_viva'); assert.equal(t3.despachada,0); assert.equal(t3.fetches,0);
  const ev4=[]; await verifyFixLoop(mk(bad),{provider:'gemini',apiKey:'x',fetchImpl:reply(good),fetchBudget:{remaining:0},onProgress:e=>ev4.push(e)});
  const t4=ev4.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t4.motivo,'orcamento'); assert.equal(t4.despachada,0); assert.equal(t4.aiCalls,0); assert.equal(t4.fetches,0); assert.equal(t4.qaDepois,undefined);
  const ev5=[]; await verifyFixLoop(mk(bad),{provider:'gemini',apiKey:'x',fetchImpl:reply(good),maxRepairCalls:0,onProgress:e=>ev5.push(e)});
  const r5=ev5.find(e=>e.phase==='reparo-resumo');
  assert.equal(r5.motivoRodada,'teto_reparo'); assert.equal(r5.aiCalls,0); assert.ok(r5.elegiveisNaoTentadas>=1);
}
// Orçamento durante (Watson IAM já buscou): despachada=1, fetches>=1, aiCalls=0.
{
  const events=[]; const project=mk(bad);
  const fetchImpl=async url => String(url).includes('iam.cloud.ibm.com')
    ? {ok:true,json:async()=>({access_token:'tok',expires_in:3600})}
    : {ok:true,json:async()=>({results:[{generated_text:good}]})};
  await verifyFixLoop(project,{provider:'watson',apiKey:'x',projectId:'p',fetchImpl,fetchBudget:{remaining:1},onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.motivo,'orcamento'); assert.equal(t.despachada,1); assert.ok(t.fetches>=1); assert.equal(t.aiCalls,0); assert.equal(t.qaDepois,undefined);
}
// Retry transitório depois sucesso; retry consumindo teto.
{
  const events=[]; let n=0;
  const fetchImpl=async()=>{ n++; return n===1?{ok:false,status:503,json:async()=>({error:{message:'lotada'}})}:{ok:true,json:async()=>({candidates:[{content:{parts:[{text:good}]}}]})}; };
  const loop=await verifyFixLoop(mk(bad),{provider:'gemini',apiKey:'x',fetchImpl,repairWaitMs:0,sleepImpl:async()=>{},onProgress:e=>events.push(e)});
  const t=events.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t.aceito,1); assert.equal(t.aiCalls,2); assert.equal(t.fetches,2); assert.equal(loop.aiCalls,2);
  const ev2=[]; const loop2=await verifyFixLoop(mk(bad),{provider:'gemini',apiKey:'x',maxRepairCalls:1,repairWaitMs:0,sleepImpl:async()=>{},
    fetchImpl:async()=>({ok:false,status:503,json:async()=>({error:{message:'lotada'}})}),onProgress:e=>ev2.push(e)});
  const t2=ev2.find(e=>e.phase==='reparo-tentativa');
  assert.equal(t2.motivo,'transitorio_esgotado'); assert.equal(loop2.aiCalls,1);
}
// OFF × ON: observar não muda decisão/tradução/pending/aiCalls.
{
  const pOff=mk(bad); const off=await verifyFixLoop(pOff,{provider:'gemini',apiKey:'x',fetchImpl:reply(good)});
  const pOn=mk(bad); const events=[];
  const on=await verifyFixLoop(pOn,{provider:'gemini',apiKey:'x',fetchImpl:reply(good),onProgress:e=>events.push(e)});
  assert.equal(pOn.parts[0].translation,pOff.parts[0].translation);
  assert.deepEqual(pOn.pendingRepair,pOff.pendingRepair); assert.equal(on.aiCalls,off.aiCalls);
  assert.ok(events.some(e=>e.phase==='reparo-resumo'));
}
// Log: buffer 300, sem coalescência A1, render + cauda, sanitize malicioso.
{
  const log=createUnifiedLog();
  for(let i=0;i<305;i++) log.push('stage',{what:'etapa '+i});
  log.push('reparo-tentativa',{part:1,total:1,qaAntes:3,qaDepois:2,motivo:'qa_reduziu',despachada:1,aiCalls:1,fetches:1,candidato:1,aceito:1});
  log.push('reparo-tentativa',{part:1,total:1,qaAntes:3,qaDepois:2,motivo:'qa_reduziu',despachada:1,aiCalls:1,fetches:1,candidato:1,aceito:1});
  log.push('reparo-resumo',{partesTentadas:1,aiCalls:1,fetches:1,candidatosAvaliados:1,elegiveisNaoTentadas:0,pendentesDepois:0,prontasRam:1,completenessDecision:1,pdfRealComplete:0,verifyFixOk:1,guardadasCheckpoint:1,motivoRodada:'concluida'});
  assert.equal(log.list().filter(e=>e.kind==='reparo-tentativa').length,2,'A1 não coalesce');
  const lines=unifiedLogLines(log.list(),'pt');
  assert.ok(lines.some(l=>l.includes('reparo-resumo')&&l.includes('complete=1')&&l.includes('pdfReal=0')&&l.includes('checkpoint=1')),'cauda/render resumo');
  const s=sanitizeLogEntry('reparo-resumo',{motivoRodada:'concluida;segredo',provider:'gemini;chave',completenessDecision:1,apiKey:'x',what:'texto do livro'});
  assert.equal(s.data.motivoRodada,undefined); assert.equal(s.data.apiKey,undefined); assert.equal(s.data.completenessDecision,1);
}

// onProgress que lança ao receber resumo: erro propaga, sem segundo resumo.
{
  let resumos=0;
  await assert.rejects(verifyFixLoop(mk(bad),{provider:'gemini',apiKey:'x',fetchImpl:reply(good),
    onProgress:e=>{ if(e.phase==='reparo-resumo'){ resumos++; throw new Error('consumidor falhou'); } }}),
    /consumidor falhou/);
  assert.equal(resumos,1,'resumo único mesmo com callback lançando');
}

console.log('reparo-a1-observabilidade-11242 ok');
