// Conferência achado por achado (IA externa, 08/12/2026):
// normalizeKeyLimit/google_translate no pool/slice(0,60) cego NÃO
// existem na 1.1.8 (leitura velha); reais: prefixo deepseek: não
// resolvia sk- ambíguo, Retry-After não chegava ao pool, chave
// morta 401/403 não desligava, sem tier pra rotear.
import assert from 'node:assert';
import { AI_PROVIDERS, detectProvider, stripProviderHint } from '../assets/providers.js';
import { buildPrompt, createProject, automateTranslation, translateWithProvider } from '../assets/api.js';
assert.equal(detectProvider('deepseek:sk-abc123456789'), 'deepseek');
assert.equal(stripProviderHint('deepseek:sk-abc').key, 'sk-abc');
assert.equal(detectProvider('chatgpt:sk-abc123456789'), 'chatgpt');
assert.equal(detectProvider('sk-1234567890abcdef1234567890abcdef'), 'deepseek');
assert.ok(AI_PROVIDERS.gemini.tier && AI_PROVIDERS.claude.tier);
assert.equal(AI_PROVIDERS.gemini.supportsSystemPrompt, true);
// glossário >60: termo 61 presente entra, ausente não entra
const glossary = Array.from({length:70},(_,i)=>({original:'Termo'+i,translation:'Trad'+i}));
const prompt = buildPrompt({source:'<!-- página 1 -->\nUsa Termo69 aqui.'}, glossary);
assert.ok(prompt.includes('Termo69 = Trad69'), 'termo além de 60 presente entra');
assert.ok(!prompt.includes('Termo0 ='), 'termo ausente não gasta prompt');
// 429 carrega Retry-After no erro estruturado
await assert.rejects(translateWithProvider({provider:'groq',apiKey:'x',prompt:'oi',maxRetries:0,
  fetchImpl:async()=>({ok:false,status:429,headers:{get:h=>h==='retry-after'?'17':null},json:async()=>({})})}),
  e=>e.code==='rate-limit' && e.retryAfterMs===17000);
// chave morta gira pra reserva e desliga no pool
const book = Array.from({length:4},(_,i)=>`Pagina ${i+1} texto simples para traduzir conferir bem. `.repeat(600));
const fetchImpl=async(url,init)=>{ const dead=String(url).includes('generativelanguage');
  const text=JSON.parse(init.body).contents?.[0]?.parts?.[0]?.text||JSON.parse(init.body).messages?.[0]?.content||'';
  const n=text.match(/Pagina (\d+)/)[1];
  if(dead) return {ok:false,status:401,headers:{get:()=>null},json:async()=>({error:{message:'chave morta'}})};
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:`<!-- página ${n} -->\nTraduzido `+'texto '.repeat(80)}}]})};};
const project=createProject({pages:book,glossary:[]});
const r=await automateTranslation(project,{provider:'gemini',apiKey:'morta',targetLanguage:'português brasileiro',
  concurrency:2,fetchImpl,maxFixRounds:0,keyPool:[{provider:'gemini',apiKey:'morta'},{provider:'groq',apiKey:'viva'}]});
assert.ok(r.metrics.keyStats[0].disabled,'chave 401 desligada no pool');
assert.ok(r.metrics.keyStats[1].calls>=2,'reserva traduziu tudo');
console.log('ok revisao-providers-pool', r.metrics.keyStats);
// nota dentro do valor do glossário não repete nem trava QA
import { normalizeGlossary, qaTranslation } from '../assets/api.js';
assert.equal(normalizeGlossary([{original:'fumble',translation:'fumble [N. do T.: falha crítica]'}])[0].translation,'fumble');
assert.equal(normalizeGlossary('fumble,fumble [N. do T.: falha crítica]')[0].translation,'fumble');
const qa=qaTranslation({start:1,end:1,source:'<!-- página 1 -->\nOn a fumble, drop it.',
  translation:'<!-- página 1 -->\nNum fumble, largue. '+'texto '.repeat(30)},
  [{original:'fumble',translation:'fumble [N. do T.: falha crítica]'}],{targetLanguage:'português brasileiro'});
assert.ok(!qa.issues.some(i=>/fumble/i.test(i)),'QA sem exigir nota repetida: '+qa.issues);
// 1 livro, 1 chave: paralelismo real dentro de automateTranslation
let inflight=0,maxInflight=0;
const slowFetch=async(url,init)=>{inflight++;maxInflight=Math.max(maxInflight,inflight);
  await new Promise(r=>setTimeout(r,30));inflight--;
  const text=JSON.parse(init.body).messages[0].content;const n=text.match(/Pagina (\d+)/)[1];
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({choices:[{message:{content:`<!-- página ${n} -->\nTraduzido `+'texto '.repeat(80)}}]})};};
await automateTranslation(createProject({pages:book,glossary:[]}),
  {provider:'groq',apiKey:'x',targetLanguage:'português brasileiro',fetchImpl:slowFetch,maxFixRounds:0});
assert.ok(maxInflight>1,'1 livro traduz em paralelo por padrão: '+maxInflight);
console.log('ok nota-glossario/paralelismo-1-livro maxInflight',maxInflight);
