// Biblioteca local / arquivo buscável (ideias do Paperless-ngx, GPL-3.0,
// reimplementadas em código próprio AGPL, nada copiado; servidor pesado não
// roda no GitHub Pages nem no Moto G15): referências e glossários já subidos
// ficam no IndexedDB do navegador da pessoa, com OCR/texto extraído buscável,
// etiquetas, tipo de documento, correspondente e busca ranqueada no texto,
// para reusar na próxima tradução sem reupload.
// Nada sai do aparelho, zero KV. Limpar os dados do site apaga — por isso
// exportar/importar em arquivo.
export const LIBRARY_FORMAT='tradutor-biblioteca-local-v1';
const DB='tradutor-biblioteca',STORE='referencias';
export const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function makeId(name,text){let h=5381;const s=name+'\n'+text.length+'\n'+text.slice(0,4096);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'ref-'+h.toString(36)+'-'+text.length}
const STOP=new Set('para com uma que dos das pelo pela como mais muito sobre entre depois antes tambem foram sendo esta este isso esse essa seus suas nosso nossa livro texto pagina capitulo'.split(' '));
export function suggestTags({name='',type='',text=''}={}){
 const tags=[];const add=t=>{t=normalize(t).replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'');if(t&&t.length>2&&!tags.includes(t))tags.push(t)};
 const ext=String(name).toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
 if(ext==='pdf'||String(type).includes('pdf'))add('pdf');else if(['txt','md','csv','json'].includes(ext))add('texto');
 else if(['epub','mobi','cbz'].includes(ext))add('livro');
 const counts=new Map();
 for(const w of normalize(name+' '+String(text).slice(0,20000)).split(/[^a-z0-9]+/))
  if(w.length>4&&!STOP.has(w)&&!/^\d+$/.test(w))counts.set(w,(counts.get(w)||0)+1);
 for(const [w] of [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5))add(w);
 return tags.slice(0,8);
}

// Campos financeiros estilo TaxHacker (MIT, ideias reimplementadas, nada
// copiado): extração determinística local do texto já extraído/OCR.
// Sem IA, sem rede, sem inventar: campo ausente é null nomeado.
export function extractFinancialFields(text=''){
 const t=String(text||'');const low=normalize(t);
 const tipo=/nota fiscal|nf-e|danfe/.test(low)?'nota-fiscal':/recibo/.test(low)?'recibo':/fatura|invoice/.test(low)?'fatura':null;
 const money=s=>{if(!s)return null;const n=Number(s.replace(/\./g,'').replace(',','.'));return Number.isFinite(n)?n:null};
 const totalM=t.match(/total[^0-9R$]{0,20}(?:R\$\s*)?([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+[.,][0-9]{2})/i);
 const taxM=t.match(/(?:imposto|tributo|icms|iss)[^0-9R$]{0,20}(?:R\$\s*)?([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}|[0-9]+[.,][0-9]{2})/i);
 const dateM=t.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
 const total=money(totalM?.[1]);
 if(!tipo&&total===null)return{tipo:null,data:null,total:null,moeda:null,imposto:null,confianca:'sem-campo-financeiro'};
 return{tipo:tipo||'financeiro',data:dateM?`${dateM[3]}-${dateM[2]}-${dateM[1]}`:null,
  total,moeda:/R\$|BRL|reais/i.test(t)?'BRL':/US\$|USD/.test(t)?'USD':/€|EUR/.test(t)?'EUR':null,
  imposto:money(taxM?.[1]),confianca:'deterministica-local'};
}
export function makeItem({name,size=0,type='',text='',addedAt=Date.now(),tags,docType='',correspondent=''}={}){
 const clean=String(text||'');const nome=String(name||'referencia');
 const cleanTags=Array.isArray(tags)&&tags.length?[...new Set(tags.map(t=>normalize(t).trim()).filter(Boolean))]
  :suggestTags({name:nome,type,text:clean});
 const searchable=clean.trim().length>0;const finance=extractFinancialFields(clean);
 if(finance.tipo&&!cleanTags.includes('financeiro'))cleanTags.push('financeiro');
 return {id:makeId(nome,clean),name:nome,size:Number(size)||clean.length,type:String(type||''),addedAt,text:clean,
  tags:cleanTags,docType:String(docType||finance.tipo||'documento'),finance,correspondent:String(correspondent||''),
  ocrSearchable:searchable,archive:{estado:searchable?'buscavel':'sem-texto-ocr',fonte:'texto-extraido-local'}};
}
// Busca de arquivo estilo Paperless: texto inteiro ranqueado + filtros
// tag:x tipo:y de:z, trecho com o termo destacado entre colchetes.
// Item antigo sem metadados entra normal (guardado nunca é apagado).
export function archiveSearch(items,query='',limit=50){
 const raw=String(query||'');const filters={tag:[],tipo:[],de:[]};const terms=[];
 for(const tok of raw.split(/\s+/).filter(Boolean)){
  const m=tok.match(/^(tag|tipo|de):(.+)$/i);
  if(m)filters[m[1].toLowerCase()].push(normalize(m[2]));else terms.push(normalize(tok));
 }
 const out=[];
 for(const item of items||[]){
  const tags=(item.tags||[]).map(normalize);
  if(filters.tag.some(t=>!tags.includes(t)))continue;
  if(filters.tipo.some(t=>normalize(item.docType||'documento')!==t))continue;
  if(filters.de.some(t=>!normalize(item.correspondent||'').includes(t)))continue;
  const hay=normalize(item.name+'\n'+tags.join(' ')+'\n'+(item.text||''));
  let score=0,at=-1;
  for(const term of terms){let i=hay.indexOf(term),n=0;while(i>=0&&n<20){n++;if(at<0)at=i;i=hay.indexOf(term,i+term.length)}if(!n){score=-1;break}score+=n+(normalize(item.name).includes(term)?5:0)+(tags.includes(term)?3:0)}
  if(score<0)continue;
  const text=String(item.text||'');const pos=at<0?0:Math.max(0,at-String(item.name).length-1);
  const start=Math.max(0,pos-60);let snippet=text.slice(start,pos+120).replace(/\s+/g,' ');
  for(const term of terms)snippet=snippet.replace(new RegExp('('+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig'),'[$1]');
  out.push({item,score,snippet:(start?'…':'')+snippet+'…'});
 }
 return out.sort((a,b)=>b.score-a.score||(b.item.addedAt||0)-(a.item.addedAt||0)).slice(0,limit);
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
