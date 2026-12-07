// Biblioteca local (ideia do Paperless que roda no GitHub Pages): referências
// e glossários já subidos ficam no IndexedDB do navegador da pessoa, com
// busca no texto extraído, para reusar na próxima tradução sem reupload.
// Nada sai do aparelho, zero KV. Limpar os dados do site apaga — por isso
// exportar/importar em arquivo.
export const LIBRARY_FORMAT='tradutor-biblioteca-local-v1';
const DB='tradutor-biblioteca',STORE='referencias';
export const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function makeId(name,text){let h=5381;const s=name+'\n'+text.length+'\n'+text.slice(0,4096);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'ref-'+h.toString(36)+'-'+text.length}
export function makeItem({name,size=0,type='',text='',addedAt=Date.now()}){
 const clean=String(text||'');
 return {id:makeId(name,clean),name:String(name||'referencia'),size:Number(size)||clean.length,type:String(type||''),addedAt,text:clean};
}
export function searchLibrary(items,query){
 const q=normalize(query).trim();
 if(!q)return items.map(item=>({item,snippet:item.text.slice(0,140)}));
 const out=[];
 for(const item of items){
  const hay=normalize(item.name+'\n'+item.text),at=hay.indexOf(q);
  if(at<0)continue;
  const start=Math.max(0,at-60);
  out.push({item,snippet:(start?'…':'')+item.text.slice(start,at+q.length+80).replace(/\s+/g,' ')+'…'});
 }
 return out;
}
export function exportLibrary(items){return JSON.stringify({format:LIBRARY_FORMAT,exportedAt:new Date().toISOString(),items},null,2)}
export function parseLibraryImport(json){
 const data=typeof json==='string'?JSON.parse(json):json;
 if(!data||data.format!==LIBRARY_FORMAT||!Array.isArray(data.items))throw new Error('Arquivo não é uma biblioteca local do Tradutor.');
 return data.items.filter(i=>i&&i.name&&typeof i.text==='string').map(i=>makeItem(i));
}
function openDb(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined')return reject(new Error('IndexedDB indisponível neste navegador.'));
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}
async function tx(mode,fn){
 const db=await openDb();
 try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode);const r=fn(t.objectStore(STORE));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
 finally{db.close()}
}
export const library={
 list:async()=>{const all=await tx('readonly',s=>s.getAll());return (all||[]).sort((a,b)=>b.addedAt-a.addedAt)},
 save:item=>tx('readwrite',s=>s.put(item)),
 remove:id=>tx('readwrite',s=>s.delete(id)),
 clear:()=>tx('readwrite',s=>s.clear()),
};

// Busca por significado sem baixar modelo: embedding leve por hashing de
// palavras+bigramas (TF) e cosseno. Não é rede neural — é o fallback
// honesto que roda em qualquer Android, offline, zero KV.
export function embedText(text,dim=256){
 const v=new Float32Array(dim);const words=normalize(text).split(/[^a-z0-9]+/).filter(w=>w.length>2);
 const feats=[...words,...words.slice(1).map((w,i)=>words[i]+' '+w)];
 for(const f of feats){let h=5381;for(let i=0;i<f.length;i++)h=((h<<5)+h+f.charCodeAt(i))>>>0;v[h%dim]+=1}
 const norm=Math.hypot(...v)||1;for(let i=0;i<dim;i++)v[i]/=norm;
 return v;
}
export function cosine(a,b){let s=0;for(let i=0;i<Math.min(a.length,b.length);i++)s+=a[i]*b[i];return s}
export function searchSemantic(items,query,limit=10){
 const q=String(query||'').trim();if(!q)return searchLibrary(items,'');
 const qv=embedText(q);
 const scored=items.map(item=>({item,score:cosine(qv,embedText(item.name+'\n'+item.text.slice(0,20000)))}))
  .filter(x=>x.score>0.02).sort((a,b)=>b.score-a.score).slice(0,limit);
 if(!scored.length)return searchLibrary(items,query).map(x=>({...x,score:0}));
 return scored.map(({item,score})=>({item,score,snippet:item.text.slice(0,180).replace(/\s+/g,' ')+'…'}));
}
