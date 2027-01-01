// IA local opcional, só sob clique e com aviso de peso: nada baixa na
// abertura. Transformers.js (Whisper p/ transcrever, modelo pequeno p/
// texto) e Kokoro (voz do audiolivro sem chave) rodam no aparelho da
// pessoa; WebLLM fica como opção pesada declarada. LGPD: áudio/texto não
// sai do navegador — só o modelo vem do CDN, quando a pessoa aceita.
export const LOCAL_AI_OPTIONS=[
 {id:'transformers-texto',label:'IA de texto local (Transformers.js)',peso:'~100–500 MB de modelo, uma vez',aviso:'Baixa o modelo para o seu aparelho e roda nele. No celular pode demorar e esquentar.'},
 {id:'webllm',label:'IA de texto local pesada (WebLLM)',peso:'~1–4 GB de modelo',aviso:'Só para computador com GPU. No celular, provavelmente não vale a pena. Modelo Llama sob licença comunitária da Meta (não é software livre) — opcional, nunca exigido.'},
 {id:'whisper',label:'Transcrever áudio local (Whisper)',peso:'~40–150 MB de modelo',aviso:'O áudio não sai do aparelho. Modelo pequeno erra mais; confira a transcrição.'},
 {id:'nllb',label:'Tradutor local NLLB-200 (200 línguas, sem chave)',peso:'~600 MB de modelo, uma vez (OPFS/cache)',aviso:'Opt-in pesado: baixa uma vez, roda neste aparelho (WebGPU se houver, senão WASM lento). Qualidade abaixo de IA grande; confira termo no glossário. Licença do modelo NLLB: CC-BY-NC 4.0 (não comercial, não é software livre) — opcional, nunca exigido.'},
 {id:'kokoro',label:'Voz local do audiolivro (Kokoro, MP3 sem chave)',peso:'~80–330 MB de modelo',aviso:'Gera a voz no seu aparelho, sem chave e sem custo por uso. Pode demorar por capítulo.'},
];
const CDN={transformers:'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2',kokoro:'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1',webllm:'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79'};
// Travamento 01/01/2027: promessa local sem prazo prendia a pagina
// em "processando". Prazo nomeado + batimento de progresso: download
// vivo renova, espera morta sai ERR_LOCAL_TIMEOUT e o chamador poe o
// motor contaminado em quarentena (resultado tardio nunca e usado).
export function comPrazoLocal(fn,{ms=120000,nome='motor-local',signal=null,onTimeout=null}={}){
 return new Promise((resolve,reject)=>{
  let fim=false,timer=null;
  const encerrar=(cb,v)=>{if(fim)return;fim=true;clearTimeout(timer);
   signal?.removeEventListener?.('abort',aoAbortar);cb(v);};
  const armar=()=>{clearTimeout(timer);timer=setTimeout(()=>{
   try{onTimeout?.();}catch{}
   encerrar(reject,Object.assign(new Error(
    `ERR_LOCAL_TIMEOUT: ${nome} sem progresso por ${Math.round(ms/1000)}s; etapa nomeada, guardado intacto, motor em quarentena`),
    {code:'ERR_LOCAL_TIMEOUT',etapa:nome}));},Math.max(1,ms));};
  const aoAbortar=()=>encerrar(reject,Object.assign(
   new Error('Neurotradução cancelada pelo usuário'),{name:'AbortError',code:'aborted'}));
  if(signal?.aborted)return aoAbortar();
  signal?.addEventListener?.('abort',aoAbortar,{once:true});
  armar();
  Promise.resolve().then(()=>fn(armar)).then(
   v=>encerrar(resolve,v),e=>encerrar(reject,e));
 });
}
export async function loadLocalText({onProgress}={}){
 onProgress?.('Baixando o modelo local (só desta vez)…');
 const {pipeline}=await import(/* @vite-ignore */CDN.transformers);
 const pipe=await pipeline('text-generation','HuggingFaceTB/SmolLM2-360M-Instruct',{dtype:'q4'});
 return async prompt=>{
  const out=await pipe([{role:'user',content:prompt}],{max_new_tokens:512});
  return out?.[0]?.generated_text?.at?.(-1)?.content||String(out?.[0]?.generated_text||'');
 };
}
export async function transcribeLocal(file,{onProgress,language='portuguese'}={}){
 onProgress?.('Baixando o Whisper local (só desta vez)…');
 const {pipeline}=await import(/* @vite-ignore */CDN.transformers);
 const asr=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{dtype:'q8'});
 const url=URL.createObjectURL(file);
 try{const out=await asr(url,{language,task:'transcribe',chunk_length_s:30});return out?.text||''}
 finally{URL.revokeObjectURL(url)}
}
export async function kokoroMp3(chapters,{onProgress,voice='pf_dora'}={}){
 onProgress?.('Baixando a voz Kokoro local (só desta vez)…');
 const {KokoroTTS}=await import(/* @vite-ignore */CDN.kokoro);
 const tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8'});
 const texts=(chapters||[]).flatMap(c=>c.chunks?.length?c.chunks:[c.text||c.title||'']).filter(Boolean);
 const parts=[];
 for(const [i,text] of texts.entries()){
  onProgress?.(`Voz local — trecho ${i+1} de ${texts.length}…`);
  const audio=await tts.generate(text,{voice});
  parts.push(audio.toWav?new Uint8Array(await audio.toWav().arrayBuffer()):new Uint8Array(audio.data||[]));
 }
 // WAV concatenado simples quando MP3 local não está disponível: o
 // chamador nomeia pelo tipo devolvido, sem fingir MP3.
 return {bytes:mergeWavParts(parts),type:'audio/wav',ext:'wav'};
}
// 403: WAVs completos concatenados só tocavam o 1º trecho (cada um
// com cabeçalho RIFF). Funde os chunks data num WAV só, mesmo fmt.
export function mergeWavParts(parts = []) {
  const parsed = parts.filter(p => p?.length).map(p => {
    const v = new DataView(p.buffer, p.byteOffset, p.byteLength);
    if (p.length < 44 || v.getUint32(0, false) !== 0x52494646)
      throw new Error('audiolivro: trecho sem cabeçalho WAV (RIFF); não junto fingindo.');
    let fmt = null, data = null;
    for (let pos = 12; pos + 8 <= p.length;) {
      const id = String.fromCharCode(p[pos], p[pos+1], p[pos+2], p[pos+3]);
      const size = v.getUint32(pos + 4, true);
      if (id === 'fmt ') fmt = p.subarray(pos + 8, pos + 8 + size);
      if (id === 'data') data = p.subarray(pos + 8, Math.min(p.length, pos + 8 + size));
      pos += 8 + size + (size % 2);
    }
    if (!fmt || !data) throw new Error('audiolivro: WAV sem fmt/data; não junto fingindo.');
    return { fmt, data };
  });
  if (!parsed.length) throw new Error('audiolivro: nenhum trecho de voz gerado.');
  const fmt0 = parsed[0].fmt;
  for (const p of parsed)
    if (p.fmt.length !== fmt0.length || p.fmt.some((b, i) => b !== fmt0[i]))
      throw new Error('audiolivro: trechos WAV com formato diferente; não junto fingindo.');
  const dataLen = parsed.reduce((n, p) => n + p.data.length, 0);
  const out = new Uint8Array(44 + dataLen), v = new DataView(out.buffer);
  const tag = (pos, s) => { for (let i = 0; i < 4; i++) out[pos + i] = s.charCodeAt(i); };
  tag(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); tag(8, 'WAVE');
  tag(12, 'fmt '); v.setUint32(16, 16, true); out.set(fmt0.subarray(0, 16), 20);
  tag(36, 'data'); v.setUint32(40, dataLen, true);
  let at = 44; for (const p of parsed) { out.set(p.data, at); at += p.data.length; }
  return out;
}
function concatBytes(parts){const total=parts.reduce((n,p)=>n+p.length,0);const out=new Uint8Array(total);let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out}
export async function loadWebLlm({onProgress}={}){
 onProgress?.('Baixando o WebLLM (modelo pesado, só desta vez)…');
 const webllm=await import(/* @vite-ignore */CDN.webllm);
 const engine=await webllm.CreateMLCEngine('Llama-3.2-1B-Instruct-q4f16_1-MLC',{initProgressCallback:r=>onProgress?.(r.text||'')});
 return async prompt=>{
  const out=await engine.chat.completions.create({messages:[{role:'user',content:prompt}]});
  return out?.choices?.[0]?.message?.content||'';
 };
}

// WebGPU/OPFS medidos, sem fingir: detecção real, fallback WASM.
export async function detectWebGpu(nav=globalThis.navigator){
 try{ if(!nav?.gpu) return {available:false,motivo:'sem navigator.gpu'};
  const adapter=await nav.gpu.requestAdapter();
  return adapter?{available:true}:{available:false,motivo:'sem adaptador GPU'};
 }catch(e){ return {available:false,motivo:String(e?.message||e)} }
}
// OPFS auditado 26/12: Qwen/Hy ja gravam pesos em OPFS com
// streaming retomavel; status nomeia livre/persistido/motivo e
// estimate invalido vira null (nao-medido), nunca numero inventado.
// Quota e compartilhada OPFS+IDB+Cache; persistido nao e garantia.
export async function opfsStatus(nav=globalThis.navigator){
 const base={available:false,usage:null,quota:null,livre:null,
  persisted:null,motivo:'sem-opfs'};
 try{ if(!nav?.storage?.getDirectory) return base;
  await nav.storage.getDirectory();
  const est=await nav.storage.estimate?.().catch(()=>null);
  const num=v=>Number.isFinite(v)&&v>=0?v:null;
  const usage=num(est?.usage),quota=num(est?.quota);
  const persisted=(await nav.storage.persisted?.()
   .catch(()=>null))??null;
  return {available:true,usage,quota,
   livre:usage!==null&&quota!==null?Math.max(0,quota-usage):null,
   persisted:typeof persisted==='boolean'?persisted:null,motivo:null};
 }catch(e){ return {...base,motivo:'opfs-erro:'+
  String(e?.name||e?.message||e).slice(0,60)} }
}
export const NLLB_CODES={'português brasileiro':'por_Latn','português':'por_Latn',inglês:'eng_Latn',espanhol:'spa_Latn',español:'spa_Latn',guarani:'grn_Latn',japonês:'jpn_Jpan',chinês:'zho_Hans',coreano:'kor_Hang',árabe:'arb_Arab',russo:'rus_Cyrl',ucraniano:'ukr_Cyrl',alemão:'deu_Latn',francês:'fra_Latn',italiano:'ita_Latn',hebraico:'heb_Hebr',iorubá:'yor_Latn',suaíli:'swh_Latn',amárico:'amh_Ethi',haúça:'hau_Latn',zulu:'zul_Latn',tupi:'tup_Latn',urdu:'urd_Arab',pashto:'pbt_Arab',sindhi:'snd_Arab',panjabi:'pan_Guru',shahmukhi:'pnb_Arab',dari:'prs_Arab',persa:'pes_Arab',
 // nomes em ingles e ISO: cascata/UI nem sempre falam portugues
 'brazilian portuguese':'por_Latn',portuguese:'por_Latn',english:'eng_Latn',spanish:'spa_Latn',japanese:'jpn_Jpan',chinese:'zho_Hans',korean:'kor_Hang',arabic:'arb_Arab',russian:'rus_Cyrl',ukrainian:'ukr_Cyrl',german:'deu_Latn',french:'fra_Latn',italian:'ita_Latn',hebrew:'heb_Hebr',yoruba:'yor_Latn',swahili:'swh_Latn',amharic:'amh_Ethi',hausa:'hau_Latn',persian:'pes_Arab',
 pt:'por_Latn','pt-br':'por_Latn',en:'eng_Latn',es:'spa_Latn',ja:'jpn_Jpan',zh:'zho_Hans',ko:'kor_Hang',ar:'arb_Arab',ru:'rus_Cyrl',uk:'ukr_Cyrl',de:'deu_Latn',fr:'fra_Latn',it:'ita_Latn',he:'heb_Hebr',gn:'grn_Latn',yo:'yor_Latn',sw:'swh_Latn',am:'amh_Ethi',ha:'hau_Latn',zu:'zul_Latn',ur:'urd_Arab',ps:'pbt_Arab',sd:'snd_Arab',pa:'pan_Guru',fa:'pes_Arab'};
export const nllbCode=name=>{
 const raw=String(name||'').trim();
 const norm=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 for(const [k,v] of Object.entries(NLLB_CODES))
  if(k.normalize('NFD').replace(/[\u0300-\u036f]/g,'')===norm)return v;
 return /^[a-z]{3}_[A-Z][a-z]{3}$/.test(raw)?raw:null;};
// NLLB no G15: WASM q8 1 fio sempre. WebGPU q4 do decoder NLLB
// ja foi relatado gerando lixo e GPU obtida nao e util medida;
// CPU/WASM e o caminho provavel, sem esquentar com threads.
export const NLLB_CONFIG=Object.freeze({device:'wasm',dtype:'q8',threads:1});
// ARM auditado 26/12: Android nao prova ARM e desktop ARM nao sobe
// fios sem medicao de calor/velocidade. Fraco = Android ou RAM<=4:
// WASM q8, 1 fio, trecho de 280; folga mantem 420. Temperatura e
// GPU util sem instrumento = null, nunca numero inventado.
export function planoNllbArm({userAgent='',deviceMemoryGB=null,cores=null}={}){
 const ua=String(userAgent||'');
 const android=/android/i.test(ua);
 const arm=/aarch64|arm64|armv[78]|\barm\b|apple silicon/i.test(ua);
 const mem=Number(deviceMemoryGB)||null;
 const fraco=android||(mem!==null&&mem<=4);
 return Object.freeze({device:'wasm',dtype:'q8',threads:1,arm,fraco,
  maxChars:fraco?280:420,temperatura:null,gpuUtil:null,
  calorEstado:'sem-api-web-nao-medido',
  motivo:fraco?'fraco-1-fio-wasm-q8-trecho-280':'folga-1-fio-wasm-q8-trecho-420'});}
export function maxCharsNllbArm(cfg){return cfg?.fraco?280:420;}
export const NLLB_MODEL='Xenova/nllb-200-distilled-600M';
// LIC-265 (Google08 Q2): pré-voo antes do degrau 1 parágrafo.
// Tamanho é estimativa declarada (~600 MB, como a tela já dizia),
// não medição; licença CC-BY-NC-4.0 do modelo, nunca escondida.
export const NLLB_META={model:NLLB_MODEL,
 estimatedBytes:600*1024*1024,license:'CC-BY-NC-4.0'};
// Ticket #141: NLLB é modelo de FRASE (~512 tokens); parte de até
// 16.000 caracteres inteira truncava e traduzia mal. Fatia por
// parágrafo/frase em trechos curtos, marcador de página e quebra
// de parágrafo fora do modelo, remontagem na ordem.
export function splitNeuralChunks(text='',maxChars=420){
 const chunks=[]; const push=(t,translate,sep='')=>{
  if(t||sep)chunks.push({text:t,translate,sep}); };
 const packSentences=(para,sepAfter)=>{
  let units;
  try{units=[...new Intl.Segmenter(undefined,{granularity:'sentence'})
   .segment(para)].map(x=>x.segment);}
  catch{units=para.split(/(?<=[.!?…])\s+/);}
  let cur='';
  const flush=sep=>{if(cur.trim())push(cur.trim(),true,sep);cur='';};
  for(const unit of units){
   let rest=unit;
   while(rest.length>maxChars){ // frase gigante: corta em espaço
    if(cur)flush(' ');
    let cut=rest.lastIndexOf(' ',maxChars);
    if(cut<maxChars/2)cut=maxChars;
    push(rest.slice(0,cut).trim(),true,' ');
    rest=rest.slice(cut).trimStart(); }
   if(cur&&(cur+' '+rest).trim().length>maxChars)flush(' ');
   cur=cur?cur+' '+rest.trim():rest; }
  flush(sepAfter); };
 for(const seg of String(text||'').split(/(<!-- página \d+ -->)/g)){
  if(!seg)continue;
  if(seg.startsWith('<!--')){push(seg,false,'\n');continue;}
  const paras=seg.split(/(\n{2,})/);
  paras.forEach((para,i)=>{
   if(/^\n{2,}$/.test(para))return;
   if(!para.trim()){if(para)push('',false,para);return;}
   packSentences(para.trim(),/^\n{2,}$/.test(paras[i+1]||'')?'\n\n':''); }); }
 return chunks.length?chunks:[{text:String(text||''),translate:!!String(text||'').trim(),sep:''}];}
// Ticket #141: download de ~600 MB sem progresso parecia travado.
// Soma loaded/total por arquivo do progress_callback do
// Transformers.js e nomeia MB + % medidos (nunca inventados).
export function nllbDownloadProgressText(files){
 let loaded=0,total=0;
 for(const f of (files?.values?.()||[])){
  loaded+=Number(f?.loaded)||0; total+=Number(f?.total)||0; }
 const mb=n=>Math.round(n/1048576);
 if(!total)return `Baixando o modelo local… ${mb(loaded)} MB (só desta vez)`;
 return `Baixando o modelo local… ${mb(loaded)} MB de ${mb(total)} MB (${Math.min(100,Math.round(loaded/total*100))}%, só desta vez)`;
}
let loadedNllb=null,loadedNllbName=null,loadedNllbPipe=null;
export function clearLocalAiCache(){loadedNllb=null;loadedNllbName=null;loadedNllbPipe=null;}
// Cascata NLLB+Qwen: um residente por vez — dispose real do
// pipeline antes da Qwen entrar (cache de pesos fica, guardado fica).
export async function unloadNllb(){
 const pipe=loadedNllbPipe; clearLocalAiCache();
 try{ await pipe?.dispose?.();
  return {confirmado:true,motorId:'nllb',estado:pipe?'descarregado':'nenhum-residente'};
 }catch(e){ return {confirmado:false,motorId:'nllb',
  estado:'descarregar-erro',erro:String(e?.message||e).slice(0,160)}; } }
const abortErr=()=>Object.assign(
 new Error('Neurotradução cancelada pelo usuário'),{name:'AbortError'});
export async function checkLocalAiStorage(nav=globalThis.navigator,
 neededBytes=NLLB_META.estimatedBytes){
 try{
  const est=await nav?.storage?.estimate?.();
  if(!est||typeof est.quota!=='number')
   return {ok:null,freeBytes:null,neededBytes,persisted:null};
  const freeBytes=Math.max(0,est.quota-(est.usage||0));
  const persisted=(await nav?.storage?.persisted?.().catch(()=>null))??null;
  const usageRatio=est.quota?(est.usage||0)/est.quota:null;
  if(usageRatio!=null&&usageRatio>=0.95)
   return {ok:false,freeBytes,neededBytes,persisted,usageRatio,
    motivo:'cota-quase-cheia'};
  return {ok:freeBytes>=neededBytes,freeBytes,neededBytes,persisted,
   usageRatio,motivo:freeBytes>=neededBytes?'folga':'sem-espaco'};
 }catch{return {ok:null,freeBytes:null,neededBytes,persisted:null}}
}
export async function loadNllb({onProgress,nav=globalThis.navigator,
 signal,checkStorage=false,confirmDownload=false,model=NLLB_MODEL,
 semProgressoMs=120000,timeoutInferMs=120000}={}){
 if(signal?.aborted)throw abortErr();
 // Já carregado nesta sessão: sem novo download, sem reconfirmar.
 if(loadedNllb&&loadedNllbName===model)return loadedNllb;
 if(!confirmDownload)throw new Error(
  'Download do modelo local (~600 MB, licença CC-BY-NC-4.0) exige confirmação explícita — nada foi baixado.');
 if(checkStorage){
  const st=await checkLocalAiStorage(nav,NLLB_META.estimatedBytes);
  if(st.ok===false)throw new Error(
   `Espaço insuficiente para o modelo local (~${Math.round(NLLB_META.estimatedBytes/1048576)} MB) — nada foi baixado e o pronto segue guardado.`);
 }
 if(signal?.aborted)throw abortErr();
 const opfs=await opfsStatus(nav);
 const cfg=planoNllbArm({userAgent:nav?.userAgent,deviceMemoryGB:nav?.deviceMemory,cores:nav?.hardwareConcurrency});
 onProgress?.(`Baixando o NLLB-200 local (~600 MB, só desta vez; device=${cfg.device} dtype=${cfg.dtype} threads=${cfg.threads} trecho=${cfg.maxChars} ${cfg.motivo}${opfs.available?`, cache do navegador/OPFS disponível livre=${opfs.livre!==null?Math.round(opfs.livre/1048576)+'MB':'nao-medido'} persistido=${opfs.persisted===null?'nao-medido':opfs.persisted}`:`, OPFS ${opfs.motivo||'indisponivel'}`})…`);
 const {pipeline,env}=await import(/* @vite-ignore */CDN.transformers);
 if(signal?.aborted)throw abortErr();
 if(env){env.useBrowserCache=true; // pesos no cache do navegador
  try{env.backends.onnx.wasm.numThreads=cfg.threads;}catch{}}
 const downloadFiles=new Map(); let lastProgressAt=0,carregamentoMorto=false,batimentoCarregamento=null;
 const criacao=pipeline('translation',model,
  {dtype:cfg.dtype,device:cfg.device,
   progress_callback:r=>{
    batimentoCarregamento?.();
    if(r?.file&&(r.loaded!=null||r.total!=null))
     downloadFiles.set(r.file,{loaded:r.loaded||0,total:r.total||0});
    const now=Date.now();
    if(now-lastProgressAt<500&&r?.status!=='done')return;
    lastProgressAt=now;
    onProgress?.(nllbDownloadProgressText(downloadFiles)); }});
 // Se o prazo estourar, pipeline tardio e descartado, nunca cacheado.
 criacao.then(p=>{if(carregamentoMorto)p?.dispose?.().catch?.(()=>{});},()=>{});
 const pipe=await comPrazoLocal(batimento=>{
   batimentoCarregamento=batimento;return criacao;},
  {ms:semProgressoMs,nome:'nllb-carregamento',signal,
   onTimeout:()=>{carregamentoMorto=true;}});
 if(signal?.aborted)throw abortErr();
 // Persistencia best-effort: pedir nao prova que o navegador
 // guardou; resultado nomeado, falha nao bloqueia nem apaga nada.
 let persistido=null;
 try{persistido=await nav?.storage?.persist?.()??null;}catch{persistido=null;}
 // Frio/aquecido medidos nas chamadas reais da pessoa, sem
 // inferencia extra de warm-up esquentando o aparelho.
 const medicao={chamadas:0,primeiroMs:null,segundoMs:null,
  temperatura:null,gpuUtil:null,campo:'nao-provado',persistido,plano:cfg};
 const fn=async (text,{src='eng_Latn',tgt='por_Latn',timeoutMs=null}={})=>{
  if(signal?.aborted)throw abortErr();
  const t0=performance.now();
  const out=await comPrazoLocal(()=>pipe(text,{src_lang:src,tgt_lang:tgt}),
   {ms:timeoutMs||timeoutInferMs,nome:'nllb-inferencia',signal,
    onTimeout:()=>{clearLocalAiCache();
     try{pipe?.dispose?.().catch?.(()=>{});}catch{}}});
  const ms=Math.round(performance.now()-t0); medicao.chamadas++;
  if(medicao.chamadas===1)medicao.primeiroMs=ms;
  if(medicao.chamadas===2)medicao.segundoMs=ms;
  return out?.[0]?.translation_text||'' };
 fn.medicaoNllb=medicao;
 loadedNllb=fn;loadedNllbName=model;loadedNllbPipe=pipe;
 return fn;
}
