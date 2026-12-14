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
 return {bytes:concatBytes(parts),type:'audio/wav',ext:'wav'};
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
export async function opfsStatus(nav=globalThis.navigator){
 try{ if(!nav?.storage?.getDirectory) return {available:false};
  await nav.storage.getDirectory();
  const est=await nav.storage.estimate?.().catch(()=>null);
  return {available:true,usage:est?.usage??null,quota:est?.quota??null};
 }catch{ return {available:false} }
}
export const NLLB_CODES={'português brasileiro':'por_Latn','português':'por_Latn',inglês:'eng_Latn',espanhol:'spa_Latn',guarani:'grn_Latn',japonês:'jpn_Jpan',chinês:'zho_Hans',coreano:'kor_Hang',árabe:'arb_Arab',russo:'rus_Cyrl',ucraniano:'ukr_Cyrl',alemão:'deu_Latn',francês:'fra_Latn',italiano:'ita_Latn',hebraico:'heb_Hebr',iorubá:'yor_Latn',suaíli:'swh_Latn',amárico:'amh_Ethi',haúça:'hau_Latn',zulu:'zul_Latn',tupi:'tup_Latn'};
export const nllbCode=name=>NLLB_CODES[String(name||'').toLowerCase()]||(/^[a-z]{3}_[A-Z][a-z]{3}$/.test(name||'')?name:null);
export const NLLB_MODEL='Xenova/nllb-200-distilled-600M';
export async function loadNllb({onProgress,nav=globalThis.navigator}={}){
 const gpu=await detectWebGpu(nav); const opfs=await opfsStatus(nav);
 onProgress?.(`Baixando o NLLB-200 local (~600 MB, só desta vez; ${gpu.available?'WebGPU':'WASM — pode demorar'}${opfs.available?', OPFS disponível':''})…`);
 const {pipeline,env}=await import(/* @vite-ignore */CDN.transformers);
 if(env) env.useBrowserCache=true; // pesos no cache/OPFS do navegador
 const pipe=await pipeline('translation',NLLB_MODEL,
  {dtype:gpu.available?'q4':'q8',...(gpu.available?{device:'webgpu'}:{})});
 return async (text,{src='eng_Latn',tgt='por_Latn'}={})=>{
  const out=await pipe(text,{src_lang:src,tgt_lang:tgt});
  return out?.[0]?.translation_text||'' };
}
