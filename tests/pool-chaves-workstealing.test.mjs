// Pool heterogêneo: fila única já existia; chave fixa por worker
// fazia chave lenta segurar worker e chaves extras ficarem só de
// reserva. Agora checkout por latência/falha, sem hedged request
// (duplicar chamada dobra custo, não entra por padrão).
import assert from 'node:assert';
import { createProject, automateTranslation } from '../assets/api.js';
const book = Array.from({length:8},(_,i)=>`Pagina ${i+1} texto simples para traduzir conferir bem. `.repeat(300));
let calls=0;
const fetchImpl=async(url,init)=>{calls++;const slow=String(url).includes('generativelanguage');
  await new Promise(r=>setTimeout(r,slow?250:1));
  const text=JSON.parse(init.body).contents?.[0]?.parts?.[0]?.text||JSON.parse(init.body).messages?.[0]?.content||'';
  const n=text.match(/Pagina (\d+)/)[1];
  const out=`<!-- página ${n} -->\nTraduzido `+'texto '.repeat(80);
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>slow?
    {candidates:[{content:{parts:[{text:out}]}}]}:{choices:[{message:{content:out}}]}};};
const project=createProject({pages:book,glossary:[]});
const r=await automateTranslation(project,{provider:'gemini',apiKey:'x',targetLanguage:'português brasileiro',
  concurrency:2,fetchImpl,maxFixRounds:0,
  keyPool:[{provider:'gemini',apiKey:'lenta'},{provider:'groq',apiKey:'rapida'}]});
assert.ok(r.metrics.keyStats.length===2,'stats por chave sem expor chave');
assert.ok(!JSON.stringify(r.metrics.keyStats).includes('lenta'),'sem chave no relatório');
const fast=r.metrics.keyStats[1], slow=r.metrics.keyStats[0];
assert.ok(fast.calls>slow.calls,`chave rápida pega mais partes: ${JSON.stringify(r.metrics.keyStats)}`);
assert.ok(calls<=8,'sem hedged request duplicando chamada: '+calls);
console.log('ok pool-chaves',r.metrics.keyStats,'calls',calls);
assert.equal(r.metrics.hedges,0,'hedging nunca por padrão');
assert.ok(r.metrics.narrativeParts+r.metrics.criticalParts>=1,'classificação narrativa/crítica nas métricas');
assert.ok(r.metrics.keyStats.every(k=>'emaMs' in k),'EMA por chave');
console.log('ok ema/cooldown/classificação, hedges',r.metrics.hedges);
