// Memória de tradução, retomar onde parou, glossário vivo e conferência
// de números/nomes/termos — tudo no navegador da pessoa (IndexedDB),
// zero servidor, zero KV. Limpar os dados do site apaga: exportar guarda.
import {stripSecretsDeep} from './saidas.js?v=1.1.407';
export const TM_FORMAT='tradutor-memoria-traducao-v1';
const DB='tradutor-memoria',STORES=['segmentos','estado'];
// Grafia: NFC + apóstrofo reto — tupi/guarani (î, ỹ, ') e sumério
// (ĝ, š, à) casam na memória mesmo se o arquivo vier em NFD ou com ’
// ou saltillo U+A78C. Dobra é só da chave: saída nunca é reescrita aqui.
export const normalizeText=s=>String(s||'').normalize('NFC').replace(/[’‘ʼʻʾ`´\uA78B\uA78C]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
// 1.1.86: memória entre sessões não mistura modo/glossário. A chave
// inclui língua-alvo, modo (normal/juramentado ou outro declarado) e
// assinatura do glossário; segmento antigo sem contexto só casa com
// normal+sem glossário, nunca com juramentado/glossário novo.
export function glossarySignature(glossary=[]){
 const rows=(glossary||[]).map(t=>[normalizeText(t?.original),normalizeText(t?.translation),normalizeText(t?.definition),normalizeText(t?.source),(t?.forbidden||[]).map(normalizeText).sort().join('|')].join('\u0001')).sort();
 let h=5381;const sig=rows.join('\n');for(let i=0;i<sig.length;i++)h=((h<<5)+h+sig.charCodeAt(i))>>>0;
 return rows.length?h.toString(36)+'-'+sig.length:'sem-glossario';
}
export function memoryContext(input={},overrides={}){
 const src={...(input||{}),...(overrides||{})};
 const mode=String(src.mode||(src.sworn?'juramentado':'normal')).trim().toLowerCase()||'normal';
 const glossaryHash=src.glossaryHash||glossarySignature(src.glossary||[]);
 return {mode,glossaryHash};
}
const contextKey=context=>{
 if(!context)return 'normal\nsem-glossario';
 const c=typeof context==='string'?{mode:context}:memoryContext(context);
 return c.mode+'\n'+c.glossaryHash;
};
export function segmentId(source,target='',context=''){let h=5381;const s=target+'\n'+contextKey(context)+'\n'+normalizeText(source);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'seg-'+h.toString(36)+'-'+s.length}
const paragraphs=t=>String(t||'').split(/\n\s*\n/).map(x=>x.trim()).filter(x=>x&&!/^<!-- página \d+ -->$/.test(x));
// Procedência do caso revisado viaja junto (14/12/2026): caseId +
// reviewer + context só quando existem — nunca inventar revisor.
export function provenanceOf(src){
 const out={};
 const caseId=String(src?.caseId||'').trim(),reviewer=String(src?.reviewer||'').trim();
 if(caseId)out.caseId=caseId;
 if(reviewer)out.reviewer=reviewer;
 if(src?.context&&typeof src.context==='object'&&!Array.isArray(src.context))out.context={...src.context};
 return out;
}
export function segmentsFromProject(project,target='',context){
 const ctx=memoryContext(project,context);
 const out=[];
 // F19: parte suspeita/pendente/incerta não propaga pra memória
 // nem pack — senão o erro volta como se fosse tradução válida.
 const blocked=new Set([...(project?.suspectParts||[]),...(project?.pendingRepair||[]),
  ...(project?.uncertainParts||[]),...(project?.uncertain||[])].map(Number));
 for(const [idx,part] of (project?.parts||[]).entries()){
  if(blocked.has(idx+1)||['suspeita','pendente','incerta'].includes(part.status))continue;
  if(part.source&&part.translation)out.push({id:segmentId(part.source,target,ctx),source:part.source,translation:part.translation,target,...ctx,origin:part.origin||'mt',...provenanceOf(part),updatedAt:Date.now()});
  const a=paragraphs(part.source),b=paragraphs(part.translation);
  if(a.length===b.length)a.forEach((source,i)=>{if(source.length>20)out.push({id:segmentId(source,target,ctx),source,translation:b[i],target,...ctx,origin:part.origin||'mt',...provenanceOf(part),updatedAt:Date.now()})});
 }
 return out;
}
export function applyMemory(project,segments,target='',context){
 const ctx=memoryContext(project,context);
 // Segmento inteiro (não só o texto): a procedência viaja junto —
 // trecho revisado/comunitário não volta a ser "máquina" ao reusar.
 // Quem vem depois na lista vence: pack comunitário entra por último.
 const byId=new Map((segments||[]).filter(s=>!target||!s.target||s.target===target).map(s=>[segmentId(s.source,s.target||target,memoryContext(s)),s]));
 let reused=0;
 for(const part of project?.parts||[]){
  if(part.translation)continue;
  const hit=byId.get(segmentId(part.source,target,ctx));
  if(hit?.translation){part.translation=hit.translation;part.origin=hit.origin||'comunidade';Object.assign(part,provenanceOf(hit));part.status='memória';reused++}
 }
 return reused;
}
export function exportMemory(segments){return JSON.stringify({format:TM_FORMAT,exportedAt:new Date().toISOString(),segments},null,2)}
export function parseMemoryImport(json){
 const data=typeof json==='string'?JSON.parse(json):json;
 if(!data||data.format!==TM_FORMAT||!Array.isArray(data.segments))throw new Error('Arquivo não é uma memória de tradução do Tradutor.');
 return data.segments.filter(s=>s?.source&&s?.translation).map(s=>{const ctx=memoryContext(s);return{id:segmentId(s.source,s.target||'',ctx),source:s.source,translation:s.translation,target:s.target||'',...ctx,origin:s.origin||'comunidade',...provenanceOf(s),updatedAt:s.updatedAt||Date.now()}});
}
// Glossário vivo: onde cada termo aparece no original e na tradução.
export function glossaryOccurrences(project){
 const count=(text,term)=>{if(!term)return 0;const hay=normalizeText(text),needle=normalizeText(term);if(!needle)return 0;let n=0,i=0;while((i=hay.indexOf(needle,i))>=0){n++;i+=needle.length}return n};
 return (project?.glossary||[]).map(term=>{
  const pages=[];
  (project.pages||[]).forEach((page,i)=>{const n=count(page,term.original);if(n)pages.push({page:i+1,count:n})});
  const translated=(project.parts||[]).map(p=>p.translation||'').join('\n');
  return {original:term.original,translation:term.translation,source:term.source||'',occurrences:pages.reduce((n,p)=>n+p.count,0),pages,translatedCount:count(translated,term.translation),
   forbidden:(term.forbidden||[]).map(f=>({term:f,count:count(translated,f)})).filter(f=>f.count)};
 });
}
// Conferência números/nomes/termos: o que estava no original tem que
// continuar na tradução — número sumido ou nome trocado aparece aqui.
export function checkNumbersNamesTerms(project){
 const issues=[];
 const numbers=t=>[...String(t||'').matchAll(/\b\d+(?:[.,]\d+)?(?:d\d+(?:[+-]\d+)?)?\b|\b\d*d\d+(?:[+-]\d+)?\b/gi)].map(m=>m[0].toLowerCase());
 const names=t=>[...String(t||'').matchAll(/\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,}(?:\s[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,})+\b/g)].map(m=>m[0]);
 for(const [i,part] of (project?.parts||[]).entries()){
  if(!part.translation)continue;
  const label=`Parte ${i+1} (páginas ${part.start}–${part.end})`;
  const inTranslation=new Map();for(const n of numbers(part.translation))inTranslation.set(n,(inTranslation.get(n)||0)+1);
  for(const n of numbers(part.source)){
   if(inTranslation.get(n))inTranslation.set(n,inTranslation.get(n)-1);
   else issues.push(`${label}: número/dado "${n}" do original não aparece na tradução.`);
  }
  for(const name of new Set(names(part.source)))
   if(!part.translation.includes(name))issues.push(`${label}: nome próprio "${name}" não aparece igual na tradução — confira se foi traduzido de propósito.`);
 }
 for(const occ of glossaryOccurrences(project)){
  if(occ.occurrences&&!occ.translatedCount)issues.push(`Termo "${occ.original} = ${occ.translation}" aparece ${occ.occurrences}x no original e nenhuma vez na tradução.`);
  for(const f of occ.forbidden)issues.push(`Termo proibido "${f.term}" aparece ${f.count}x na tradução; usar "${occ.translation}".`);
 }
 return issues;
}
function openDb(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined')return reject(new Error('IndexedDB indisponível neste navegador.'));
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>{for(const s of STORES)req.result.createObjectStore(s,s==='segmentos'?{keyPath:'id'}:undefined)};
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}
async function tx(store,mode,fn){
 const db=await openDb();
 try{return await new Promise((resolve,reject)=>{const t=db.transaction(store,mode);const r=fn(t.objectStore(store));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
 finally{db.close()}
}
// 1.1.186: lote atômico — saveAll era uma transação por segmento,
// aba morta no meio deixava lote parcial. Uma transação só: item
// inválido (put sem id) aborta e nada do lote fica gravado.
async function txLote(store,mode,fn){
 const db=await openDb();
 try{return await new Promise((resolve,reject)=>{
  let t;try{t=db.transaction(store,mode)}catch(e){return reject(e)}
  t.oncomplete=()=>resolve();
  t.onerror=()=>reject(t.error);
  t.onabort=()=>reject(t.error||new Error('lote abortado: nada foi gravado'));
  try{fn(t.objectStore(store))}catch(e){try{t.abort()}catch{}reject(e)}
 })}
 finally{db.close()}
}
export const memoryStore={
 list:async()=>(await tx('segmentos','readonly',s=>s.getAll()))||[],
 saveAll:segments=>txLote('segmentos','readwrite',store=>{for(const s of segments)store.put(s)}),
 clear:()=>tx('segmentos','readwrite',s=>s.clear()),
};
export const resumeStore={
 save:state=>tx('estado','readwrite',s=>s.put(state,'atual')),
 load:()=>tx('estado','readonly',s=>s.get('atual')),
 clear:()=>tx('estado','readwrite',s=>s.delete('atual')),
};
// Estado retomável sem o peso das imagens/fonte embutidas: texto, partes,
// glossário e escolhas. Reexportar depois de retomar usa o layout salvo
// sem arte recolocada — o relatório de alinhamento conta isso.
export function resumableState({project,type,source,target,formats}){
 const strip=pages=>(pages||[]).map(p=>({...p,images:[],fontFiles:undefined}));
 return stripSecretsDeep({savedAt:Date.now(),type,source,target,formats,
  project:{...project,layoutPages:strip(project.layoutPages)}});
}
