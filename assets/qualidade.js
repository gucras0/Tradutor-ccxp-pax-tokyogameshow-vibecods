// Qualidade avançada, código puro e testável (sem DOM): golden do plano
// de diagramação, cota de disco, auditoria i18n/RTL, version skew,
// axe-lite estático, higiene de memória e reparo de cache do SW.
// Nada aqui gasta chave nem rede; a tela só chama o que precisa.
export function fnv1a(text=''){let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
// Golden: retrato determinístico do plano (páginas/linhas/posições).
// No CI compara com o retrato guardado: texto encavalado, caractere
// quebrado ou margem deslocada muda o hash e barra o commit.
export function goldenSnapshot(plan={}){
 const pages=(plan.pages||plan.entries||[]).map(p=>({
  w:Math.round(p.width||p.page?.width||0),h:Math.round(p.height||p.page?.height||0),
  lines:(p.lines||[]).map(l=>[Math.round((l.x||0)*10)/10,Math.round((l.y||0)*10)/10,Math.round((l.size||0)*10)/10,String(l.text??l.str??'')])}));
 const body=JSON.stringify(pages);
 return {hash:fnv1a(body),pages:pages.length,lines:pages.reduce((n,p)=>n+p.lines.length,0),body};
}
export function compareGolden(actual,expected){
 const a=actual?.hash?actual:goldenSnapshot(actual),e=expected?.hash?expected:goldenSnapshot(expected);
 return {ok:a.hash===e.hash,actual:a.hash,expected:e.hash,
  diff:a.hash===e.hash?[]:[`golden mudou: ${e.hash} -> ${a.hash} (${e.pages}->${a.pages} páginas, ${e.lines}->${a.lines} linhas)`]};
}
// Cota de disco: avisar ANTES de baixar modelo/salvar livro grande.
export function storageCheck(estimate={},neededBytes=0){
 const quota=Number(estimate.quota)||0,usage=Number(estimate.usage)||0,free=Math.max(0,quota-usage);
 const ratio=quota?usage/quota:0;
 return {quota,usage,free,ratio,needed:neededBytes,
  ok:!quota||free>=neededBytes,warn:!!quota&&(ratio>0.85||free<neededBytes*1.2),
  message:!quota?'Este navegador não informa o espaço livre.':
   free<neededBytes?`Falta espaço neste aparelho: livres ${Math.round(free/1048576)} MB, precisa de ${Math.round(neededBytes/1048576)} MB. Apague downloads antigos e tente de novo.`:
   ratio>0.85?`Espaço quase cheio neste aparelho (${Math.round(ratio*100)}% usado). O navegador pode apagar o guardado offline.`:
   `Espaço livre neste aparelho: ${Math.round(free/1048576)} MB.`};
}
export async function ensureStorage(nav,neededBytes=0){
 const storage=nav?.storage;if(!storage)return storageCheck({},neededBytes);
 let persisted=false;try{persisted=await storage.persist?.()||false}catch{}
 let estimate={};try{estimate=await storage.estimate?.()||{}}catch{}
 return {...storageCheck(estimate,neededBytes),persisted};
}
// Version skew: toda tag ?v= tem que ser a mesma em todos os arquivos.
export function versionSkew(sources={}){
 const found={};
 for(const[name,text]of Object.entries(sources)){
  const vs=[...String(text).matchAll(/[?&]v=([A-Za-z0-9._-]+)/g)].map(m=>m[1]);
  if(vs.length)found[name]=[...new Set(vs)];}
 const all=[...new Set(Object.values(found).flat())];
 return {ok:all.length<=1,versions:all,found};
}
// i18n: paridade de chaves, vazio e risco de estourar 360px (token
// gigante sem espaço não quebra e vaza da tela no celular).
export function i18nAudit(dicts={},base){
 const codes=Object.keys(dicts);const ref=base&&dicts[base]?base:codes[0];
 const refKeys=Object.keys(dicts[ref]||{});const issues=[];
 for(const code of codes){const d=dicts[code]||{};
  for(const k of refKeys){if(!(k in d))issues.push(`${code}: falta ${k}`);
   else if(!String(d[k]).trim())issues.push(`${code}: vazio ${k}`);
   else{const longest=Math.max(...String(d[k]).split(/\s+/).map(w=>w.length));
    if(longest>42)issues.push(`${code}: ${k} tem palavra de ${longest} letras (risco de vazar em 360px)`);}}
  for(const k of Object.keys(d))if(!refKeys.includes(k))issues.push(`${code}: chave extra ${k}`);}
 return {ok:!issues.length,languages:codes.length,keys:refKeys.length,issues};
}
// RTL: CSS tem que usar propriedades lógicas, não left/right fixos.
export function rtlCssIssues(css=''){
 const issues=[];
 for(const m of String(css).matchAll(/(margin|padding|border)-(left|right)\s*:|(?<![-\w])(left|right)\s*:/g))
  issues.push(`CSS físico ${m[0]} — use *-inline-start/end (RTL ar/fa/he)`);
 return issues;
}
// Axe-lite estático: o que dá pra barrar sem navegador (CI). O axe de
// verdade roda no Playwright; aqui é a rede de segurança barata.
export function axeLite({html='',css=''}={}){
 const issues=[];
 for(const m of String(html).matchAll(/<img\b[^>]*>/gi))
  if(!/\balt\s*=/.test(m[0]))issues.push(`img sem alt: ${m[0].slice(0,60)}`);
 for(const m of String(html).matchAll(/tabindex\s*=\s*"([1-9]\d*)"/gi))
  issues.push(`tabindex positivo ${m[1]} quebra a ordem do teclado`);
 if(html&&!/aria-live/.test(html))issues.push('sem aria-live: status não é anunciado');
 if(css&&!/:focus-visible/.test(css))issues.push('sem :focus-visible: teclado sem foco visível');
 return {ok:!issues.length,issues};
}
// Higiene: destroy/cleanup/revoke SEMPRE, inclusive no erro.
export async function withCleanup(resource,fn){
 try{return await fn(resource)}
 finally{try{resource?.cleanup?.()}catch{}try{await resource?.destroy?.()}catch{}
  try{if(resource?.url&&typeof URL!=='undefined')URL.revokeObjectURL(resource.url)}catch{}}
}
// Reparar cache: apaga só CacheStorage; IndexedDB (memória/glossário/
// biblioteca) não é tocado.
export async function repairCache(cachesLike){
 if(!cachesLike?.keys)return {ok:false,deleted:[]};
 const names=await cachesLike.keys();const deleted=[];
 for(const n of names)if(await cachesLike.delete(n))deleted.push(n);
 return {ok:true,deleted};
}
