// Busca estática tipo Pagefind, local: índice invertido no navegador,
// sem servidor e sem baixar modelo. Complementa a busca por significado.
import {normalize} from './biblioteca.js?v=impressao1';
export function buildIndex(docs=[]){
 const index=new Map();
 docs.forEach((doc,i)=>{
  const words=normalize(doc.name+'\n'+doc.text).split(/[^a-z0-9]+/).filter(w=>w.length>2);
  const counts=new Map();for(const w of words)counts.set(w,(counts.get(w)||0)+1);
  for(const [w,n] of counts){if(!index.has(w))index.set(w,[]);index.get(w).push([i,n])}
 });
 return {docs,index};
}
export function searchIndex(built,query,limit=10){
 const words=normalize(query).split(/[^a-z0-9]+/).filter(w=>w.length>2);
 if(!words.length)return [];
 const scores=new Map();
 for(const w of words)for(const [i,n] of built.index.get(w)||[])scores.set(i,(scores.get(i)||0)+Math.log(1+n));
 return [...scores.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit)
  .map(([i,score])=>({item:built.docs[i],score,snippet:built.docs[i].text.slice(0,180).replace(/\s+/g,' ')+'…'}));
}
