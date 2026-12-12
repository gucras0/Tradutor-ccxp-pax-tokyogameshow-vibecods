// Frente A auditoria auto-pausa: serious alivia sem virar tarefa longa,
// critical pausa, Android degradação, normal não dispara, 1ª fria fora
// da baseline, Retomar zero refazer pronta.
import assert from 'node:assert/strict';
import { autoPauseDecision, ocrPagesWith } from '../assets/manga.js';
const ok=ms=>({ms,code:null});
// 1ª página fria (motor carregando) não infla baseline: 30s,2,2,2,2 depois 9,9.5,10 degrada
const cold=autoPauseDecision([30000,2000,2000,2000,2000,9000,9500,10000].map(ok));
assert.equal(cold.pause,true,'primeira fria fora da baseline: degradação tem que pausar');
assert.ok(cold.baselineMs<=2100,'baseline sem a fria: '+cold.baselineMs);
// normal com fria não pausa
assert.equal(autoPauseDecision([30000,2000,2100,1900,2000,2200,2300,2100].map(ok)).pause,false);
// serious isolado/repetido alivia (yield) mas NÃO pausa por tarefa-longa do próprio alívio
{
 class Fake{constructor(cb){this.cb=cb;Fake.last=this}async observe(){}disconnect(){}}
 let t=0,n=0;
 const res=await ocrPagesWith([1,2,3,4,5],{now:()=>t,pressureObserver:Fake,pressureYieldMs:1600,
  renderPage:async()=>({width:10,height:10,ocrDensity:.2}),
  recognize:async()=>{t+=2000;if(++n<=2)Fake.last.cb([{state:'serious'}]);return{text:'página',confidence:90}}});
 assert.equal(res.length,5,'serious alivia, não pausa pelo drift do próprio yield');
}
// critical pausa limpo e Retomar pula pronta
{
 class Fake{constructor(cb){this.cb=cb;Fake.last=this}async observe(){}disconnect(){}}
 const store=new Map();const cache={get:async p=>store.get(p)??null,set:async(p,x)=>store.set(p,x)};
 let t=0,n=0;
 await assert.rejects(ocrPagesWith([1,2,3],{now:()=>t,pressureObserver:Fake,pressureYieldMs:1,ocrCache:cache,
  renderPage:async()=>({width:10,height:10,ocrDensity:.2}),
  recognize:async()=>{t+=2000;Fake.last.cb([{state:'critical'}]);return{text:'página',confidence:90}}}),
  e=>e.code==='auto-pausa-aparelho');
 n=0;const r=await ocrPagesWith([1,2,3],{now:()=>t,ocrCache:cache,
  renderPage:async()=>({width:10,height:10,ocrDensity:.2}),
  recognize:async()=>{n++;t+=2000;return{text:'página',confidence:90}}});
 assert.equal(n,2,'Retomar zero refazer pronta');assert.equal(r.filter(x=>x.cached).length,1);
}
console.log('frente-a-auto-pausa ok');
// Ponto cego Google 1-12: demora de rede/API/provedor lotado NÃO é
// sofrimento do aparelho — 429/503/lenta nunca pausa por calor.
{
 const apiSlow=[120000,130000,125000,140000,135000,150000,145000,160000].map(ms=>({ms,code:null,source:'api'}));
 assert.equal(autoPauseDecision(apiSlow).pause,false,'API lenta não pausa por calor');
 const lotado=[{ms:90000,code:'rate-limit',source:'api'},{ms:90000,code:'server',source:'api'},
  {ms:90000,code:'network',source:'api'},{ms:90000,code:'rate-limit',source:'reparo'}];
 assert.equal(autoPauseDecision(lotado).pause,false,'429/503/rede não pausa por calor');
 // degradação LOCAL medida segue pausando mesmo com API lenta no meio
 const mixed=[...[2000,2000,2000,2000].map(ok),{ms:120000,code:'rate-limit',source:'api'},
  ...[9000,9500,10000].map(ok)];
 assert.equal(autoPauseDecision(mixed).pause,true,'degradação local pausa');
 const {readFileSync}=await import('node:fs');
 assert.ok(!readFileSync(new URL('../assets/api.js',import.meta.url),'utf8').includes('auto-pausa-aparelho'),
  'tradução/reparo via API sem auto-pausa por demora do provedor');
}
console.log('frente-a ponto-cego api-lenta ok');
