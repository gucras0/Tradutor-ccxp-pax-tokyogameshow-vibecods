// Frente F: PDF ToUnicode acento, Tagged sem promessa falsa, EPUB
// mimetype/cover, MOBI mantido, ZIP sequencial, restrito zero fetch
// (inclusive NVIDIA), modelo local sem fallback silencioso, baseline
// custo TOTAL com retries, usage desconhecido nunca zero,
// Retry-After curto espera / longo failover / 500 / Parar na espera.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDocument, parseMarkdownBlocks, renderPdfDocument } from '../assets/layout.js';
import { exportEpub, exportMobi } from '../assets/exportar.js';
import { translateWithProvider } from '../assets/api.js';
import { createTokenBaseline, tokenBaselineVerdict, normalizeUsage } from '../assets/token-base.js';
import { criarClienteModeloLocal } from '../assets/modelo-local.js';
let pdfLib=null;for(const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',process.env.HOME+'/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])try{pdfLib=await import(c);break}catch{}
// PDF acento: ToUnicode presente (extração), sem StructTree fingido
if (pdfLib) {
 const doc=createDocument({title:'Ação',pages:[{width:612,height:792,number:1,columns:1,
  blocks:parseMarkdownBlocks('# Ação e coração\n\nO herói Experiente não fugiu da vila.')}]});
 const r=await renderPdfDocument(doc,pdfLib,{language:'português brasileiro'});
 const loaded=await pdfLib.PDFDocument.load(r.pdfBytes);
 const txt=[...loaded.context.enumerateIndirectObjects()].map(([,o])=>String(o)).join('\n');
 assert.match(txt,/WinAnsiEncoding|ToUnicode/,'PDF extraível com acento');
 assert.ok(r.renderedChars>20);
 assert.ok(!/StructTreeRoot/.test(txt)||/MarkInfo/.test(txt),'Tagged só se estruturado');
} else console.log('pdf-lib CDN fora: ToUnicode não provado aqui');
// EPUB/MOBI válidos em mock
{
 const png=new Uint8Array([137,80,78,71,13,10,26,10,1]);
 const doc=createDocument({title:'Livro',pages:[{width:486,height:747,number:1,columns:1,
  images:[{bytes:png,format:'png',width:10,height:10}],blocks:parseMarkdownBlocks('# Um\n\nAção.')}]});
 const epub=exportEpub(doc,{});const dv=new DataView(epub.buffer,epub.byteOffset,epub.byteLength);
 assert.equal(dv.getUint16(8,true),0,'mimetype stored');
 assert.match(new TextDecoder().decode(epub),/cover-image/);
 const mobi=exportMobi(doc);assert.equal(new TextDecoder('latin1').decode(mobi.subarray(60,64)),'BOOK','MOBI mantido');
}
// restrito zero fetch, inclusive NVIDIA (Parse/chat hospedado proibido)
{
 let fetches=0;const fetchImpl=async()=>{fetches++;throw new Error('não devia')};
 await assert.rejects(translateWithProvider({provider:'nvidia',apiKey:'x',prompt:'segredo',
  restricted:true,fetchImpl,maxRetries:0}));
 assert.equal(fetches,0,'restrito zero fetch');
 const src=readFileSync(new URL('../assets/providers.js',import.meta.url),'utf8');
 assert.match(src,/trialWarning.*restrito|Não envie livro restrito/);
}
// modelo local: sem carregar = erro, zero fallback API; apagar via worker
{
 const cliente=criarClienteModeloLocal({WorkerImpl:class{postMessage(m){this.onmessage?.({data:{id:m.id,tipo:'ok',texto:'sim'}})}terminate(){}}});
 await assert.rejects(cliente.gerar({prompt:'oi'}),/nenhuma API externa/);
 await cliente.apagarCache('smollm2-360m');
}
// baseline: total inclui retry falho; desconhecido nunca zero/economia
{
 const b=createTokenBaseline();
 b.record({unit:1,usage:{promptTokens:100,outputTokens:50,thoughtsTokenCount:10,totalTokens:160},ok:false});
 b.record({unit:1,usage:{promptTokens:100,outputTokens:50,totalTokens:150},ok:true});
 b.record({unit:2,usage:null,ok:true});
 const s=b.summary();assert.equal(s.totalTokens,310,'total com retries');
 assert.equal(s.usageUnknown,1);assert.equal(s.perUnit[2].totalTokens,null,'desconhecido não é zero');
 assert.equal(s.thinkingTokens,10,'thoughts separado');
 assert.equal(tokenBaselineVerdict({totalTokens:400,usageUnknown:0,qualityOk:1,qualityBad:0},s).economy,false);
}
// Retry-After: 3s espera mesma chave; 60s failover; 500; Parar na espera
const resp=(status,ra,body={})=>({ok:status<300,status,headers:{get:k=>k==='retry-after'?ra:'application/json'},json:async()=>body});
{
 let calls=0;const waits=[];
 const fetchImpl=async()=>{calls++;return calls===1?resp(429,'3',{error:{message:'limit'}})
  :resp(200,null,{candidates:[{content:{parts:[{text:'Olá'}]}}]})};
 const out=await translateWithProvider({provider:'gemini',apiKey:'x',prompt:'hi',fetchImpl,
  maxRetries:2,sleepImpl:async ms=>waits.push(ms)});
 assert.equal(out,'Olá');assert.equal(calls,2);assert.ok(waits[0]>=3000&&waits[0]<=30000,'curto espera com teto');
}
{
 const seen=[];const waits=[];
 const fetchImpl=async(url)=>{seen.push(String(url));
  return String(url).includes('sambanova')?resp(429,'60',{error:{message:'limit'}})
   :resp(200,null,{candidates:[{content:{parts:[{text:'Olá'}]}}]})};
 const out=await translateWithProvider({provider:'sambanova',apiKey:'x',prompt:'hi',fetchImpl,
  maxRetries:2,sleepImpl:async ms=>waits.push(ms),
  alternates:[{provider:'gemini',apiKey:'y',poolIndex:1}]});
 assert.equal(out,'Olá');assert.equal(seen.filter(u=>u.includes('sambanova')).length,1,'60s não espera na mesma chave');
 assert.ok(!waits.some(w=>w>30000));
}
{
 let calls=0;const fetchImpl=async()=>{calls++;return resp(500,'60',{error:{message:'boom'}})};
 await assert.rejects(translateWithProvider({provider:'gemini',apiKey:'x',prompt:'hi',fetchImpl,
  maxRetries:2,sleepImpl:async()=>{}}),e=>e.status===500);
 assert.equal(calls,1,'500 Retry-After longo não loop na mesma chave');
}
{
 const ctl=new AbortController();let calls=0;
 const fetchImpl=async()=>{calls++;return resp(429,'3',{error:{message:'limit'}})};
 const p=translateWithProvider({provider:'gemini',apiKey:'x',prompt:'hi',fetchImpl,maxRetries:2,
  signal:ctl.signal,sleepImpl:()=>new Promise(()=>{})});
 setTimeout(()=>ctl.abort(),20);
 await assert.rejects(p,e=>e.code==='aborted');assert.equal(calls,1,'Parar cancela espera');
}
console.log('pdf-epub-local ok');

for(const f of ['modelo-local.js','worker-pool.js','diagrama.js','zip.js']){
 const s=readFileSync(new URL('../assets/'+f,import.meta.url),'utf8');
 assert.ok(!/worker\.js\?v=1\.1\./.test(s),f+' sem versão hardcoded');
 assert.ok(!s.includes("worker.js', import.meta"),f+' worker versionado fonte única');
}
console.log('worker fonte unica ok');

// thinkingInOutput: OpenAI não dobra, Gemini soma, Anthropic cache
assert.equal(normalizeUsage({prompt_tokens:100,completion_tokens:50,
 completion_tokens_details:{reasoning_tokens:20}}).totalTokens,150,'OpenAI reasoning dentro output');
assert.equal(normalizeUsage({promptTokenCount:100,candidatesTokenCount:50,
 thoughtsTokenCount:20}).totalTokens,170,'Gemini thoughts separado soma');
assert.equal(normalizeUsage({input_tokens:80,output_tokens:50,
 cache_read_input_tokens:20,cache_creation_input_tokens:10}).totalTokens,160,'Anthropic cache no total');
assert.equal(normalizeUsage({}),null,'desconhecido nunca zero');
console.log('thinkingInOutput ok');

// summary useful/retry/incomplete; verdict paridade + incompleto bloqueia
{
 const b=createTokenBaseline();
 b.record({unit:1,usage:{prompt_tokens:100,completion_tokens:50},ok:true});
 b.record({unit:1,usage:{prompt_tokens:40,completion_tokens:10},ok:false});
 b.record({unit:2,usage:{output_tokens:9},ok:true});
 const s=b.summary();
 assert.equal(s.usefulTokens,159);assert.equal(s.retryTokens,50);
 assert.equal(s.totalTokens,s.usefulTokens+s.retryTokens,'total = soma conferível');
 assert.equal(s.usageIncomplete,1);
 const full={totalTokens:300,okAttempts:2,qualityOk:2,qualityBad:0};
 assert.equal(tokenBaselineVerdict(full,{...s,okAttempts:2}).economy,false,'incompleto bloqueia');
 assert.equal(tokenBaselineVerdict(full,{totalTokens:200,okAttempts:1,qualityOk:2,qualityBad:0}).economy,false,'parcial sem paridade bloqueia');
 const v=tokenBaselineVerdict(full,{totalTokens:200,usefulTokens:180,retryTokens:20,okAttempts:2,qualityOk:2,qualityBad:0});
 assert.equal(v.economy,true);assert.equal(v.savedTokens,100);
 assert.equal(v.usefulTokens+v.retryTokens,v.totalTokens);
}
console.log('token summary verdict ok');

// EPUB texto sem imagem: capa condicional, não quebra, mimetype 1º
{
 const doc=createDocument({title:'Só texto',pages:[{width:486,height:747,number:1,columns:1,
  blocks:parseMarkdownBlocks('# Um\n\nAção sem capa.')} ]});
 const epub=exportEpub(doc,{});const s=new TextDecoder('latin1').decode(epub);
 assert.ok(s.indexOf('mimetype')<s.indexOf('content.opf'),'mimetype primeiro');
 assert.equal(new DataView(epub.buffer,epub.byteOffset).getUint16(8,true),0,'stored');
 assert.ok(!/cover-image/.test(s),'sem imagem, sem cover fingida');
}
// Restrito: despachador LLM/OCR/VLM/NVIDIA zero fetch (contando)
for(const provider of ['nvidia','gemini','openai','anthropic']){
 let fetches=0;
 await assert.rejects(translateWithProvider({provider,apiKey:'x',prompt:'segredo',
  restricted:true,maxRetries:0,fetchImpl:async()=>{fetches++;throw new Error('não devia')}}));
 assert.equal(fetches,0,'restrito zero fetch '+provider);
}
{
 const api=readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
 assert.match(api,/vlmRegionsByPage && !project\.restricted/,'VLM barrado restrito');
 assert.match(api,/assertEgressUrl\(egressMeta/,'OCR hospedado barrado restrito');
 assert.ok(!/alpn/i.test(api)||/diagn/i.test(api),'ALPN só diagnóstico');
}
console.log('epub sem capa + restrito despachador ok');
