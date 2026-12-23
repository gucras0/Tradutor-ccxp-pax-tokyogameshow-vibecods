// Busca estática tipo Pagefind, local: índice invertido no navegador,
// sem servidor e sem baixar modelo. Complementa a busca por significado.
import {normalize} from './biblioteca.js?v=1.1.491';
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
// Busca com estado nomeado (v489): termo curto nao volta vazio
// calado; total de ocorrencias e truncamento pelo limit avisados.
export function buscarComEstado(built, query, limit = 10) {
  const words = normalize(query).split(/[^a-z0-9]+/).filter(w => w.length > 2);
  if (!words.length) return { estado: 'termo-curto-sem-busca',
    total: 0, truncado: false, resultados: [] };
  const todos = searchIndex(built, query, Number.MAX_SAFE_INTEGER);
  return { estado: 'busca-concluida', total: todos.length,
    truncado: todos.length > limit,
    resultados: todos.slice(0, limit) };
}
