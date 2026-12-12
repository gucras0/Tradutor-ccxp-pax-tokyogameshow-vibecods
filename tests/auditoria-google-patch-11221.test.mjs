// 1.1.229 patch Google auditado: ia-labs details/thought/503,
// onUsage em MAX_TOKENS/blocked, resumePlan OCR, sensores, SW core.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { geminiOcrChunk } from '../assets/ia-labs-documentos.js';
import { translateWithProvider } from '../assets/api.js';
import { resumePlan } from '../assets/ocr-rota.js';
import { coletarSensores, mergeSinaisContadores, sinaisDoLog } from '../assets/sensores-ticket.js';

const resp=(ok,status,body)=>({ok,status,headers:{get:()=>null},json:async()=>body,clone(){return{json:async()=>body}}});
// thought não entra no OCR
{
  const pages=await geminiOcrChunk({apiKey:'AIzaFAKE0000000000',chunkBytes:new Uint8Array([1]),count:1,
    fetchImpl:async()=>resp(true,200,{candidates:[{content:{parts:[{thought:true,text:'SEGREDO'},{text:'=== PÁGINA 1 ===\nTexto'}]}}],usageMetadata:{totalTokenCount:9}})});
  assert.equal(pages[0],'Texto');
}
// error.details no OCR: retryDelay sem teto 60s + quotaDaily
await assert.rejects(geminiOcrChunk({apiKey:'AIzaFAKE0000000000',chunkBytes:new Uint8Array([1]),
  fetchImpl:async()=>resp(false,429,{error:{details:[
    {'@type':'type.googleapis.com/google.rpc.RetryInfo',retryDelay:'90s'},
    {'@type':'type.googleapis.com/google.rpc.QuotaFailure',violations:[{quotaId:'GenerateRequestsPerDayPerProject'}]}]}})}),
  e=>e.retryAfterMs>=90000&&e.quotaDaily===true);
// 503/quota no orquestrador (fonte: comportamento coberto por mock de campo)
{
  const src=readFileSync(new URL('../assets/ia-labs-documentos.js',import.meta.url),'utf8');
  assert.match(src,/status !== 429 && e\?\.status !== 503|status===503|status !== 503/,'503 retenta');
  assert.match(src,/deadKeys|quotaDaily/,'quota diária pausa chave');
}
// onUsage mesmo em MAX_TOKENS e blocked (gasto real não some)
for(const body of [
  {candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'x'}]}}],usageMetadata:{promptTokenCount:10,candidatesTokenCount:5,totalTokenCount:15}},
  {promptFeedback:{blockReason:'SAFETY'},usageMetadata:{promptTokenCount:10,totalTokenCount:10}}]){
  let usage=null;
  await assert.rejects(translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',
    onUsage:u=>usage=u,fetchImpl:async()=>resp(true,200,body)}));
  assert.ok(usage?.totalTokens>=10,'usage registrado antes do throw: '+JSON.stringify(usage));
}
// resumePlan conta marcador OCR
{
  const p=resumePlan({totalPages:4,totalParts:1,saved:['<!-- OCR página 1 --> a <!-- OCR página 2 --> b <!-- página 3 --> c']});
  assert.equal(p.pages,3);
}
// sensores: estimativa não corta em 9999; tentativas contador manda
{
  const s=await coletarSensores({progresso:{estimativaMin:514250,estimativaMax:935500},
    nav:{},win:{},doc:{documentElement:{lang:'pt-BR'}}});
  assert.equal(s.progresso.estimativaMax,935500);
  const log=sinaisDoLog('parte despachada pra gemini ⇢ despacho ⇢ fetch');
  assert.equal(mergeSinaisContadores(log,{tentativasTotais:1}).tentativasTotais,1,
    'contador de sessão é autoridade, log não infla');
  assert.equal(mergeSinaisContadores(log,{}).tentativasTotais,log.tentativasTotais);
}
// SW core cobre imports estáticos do boot + agpl.html
{
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  const core=sw.match(/const CORE_ESSENTIAL = \[([\s\S]*?)\];/)[1];
  for(const m of ['basico','ocr-rota','providers','terminal','sensores-ticket','api','layout','cdn','zip','exportar','audiolivro','concordancia','diagrama','srd','qualidade','token-base'])
    assert.ok(core.includes(`assets/${m}.js`),`CORE sem ${m}`);
  assert.ok(sw.includes("'agpl.html'"),'agpl.html no precache');
}
console.log('auditoria-google-patch-11221 ok');
