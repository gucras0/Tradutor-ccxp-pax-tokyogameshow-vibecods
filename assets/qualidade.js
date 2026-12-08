// Qualidade avançada, código puro e testável (sem DOM): golden do plano
// de diagramação, cota de disco, auditoria i18n/RTL, version skew,
// axe-lite estático, higiene de memória e reparo de cache do SW.
// Nada aqui gasta chave nem rede; a tela só chama o que precisa.
// Arquivo idêntico nos dois repos (sala-de-agentes e Tradutor): corrigiu
// num, copia pro outro — o teste de qualidade confere os dois iguais.
export function fnv1a(text=''){let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
// Golden: retrato determinístico do plano (páginas/linhas/posições).
// No CI compara com o retrato guardado: texto encavalado, caractere
// quebrado ou margem deslocada muda o retrato e barra o commit. A
// comparação é do corpo inteiro (hash de 32 bits sozinho colide); o
// hash é só o resumo curto pra mensagem.
export function goldenSnapshot(plan={}){
 const pages=(plan.pages||plan.entries||[]).map(p=>({
  w:Math.round(p.width||p.page?.width||0),h:Math.round(p.height||p.page?.height||0),
  lines:(p.lines||[]).map(l=>[Math.round((l.x||0)*10)/10,Math.round((l.y||0)*10)/10,Math.round((l.size||0)*10)/10,String(l.text??l.str??'')])}));
 const body=JSON.stringify(pages);
 return {hash:fnv1a(body),pages:pages.length,lines:pages.reduce((n,p)=>n+p.lines.length,0),body};
}
export function compareGolden(actual,expected){
 const a=actual?.hash?actual:goldenSnapshot(actual),e=expected?.hash?expected:goldenSnapshot(expected);
 // Corpo presente dos dois lados decide; hash é reserva (golden antigo
 // guardado só com hash continua comparável, sem undefined na mensagem).
 const ok=a.body&&e.body?a.body===e.body:a.hash===e.hash;
 const n=v=>v??'?';
 return {ok,actual:a.hash,expected:e.hash,
  diff:ok?[]:[`golden mudou: ${e.hash} -> ${a.hash} (${n(e.pages)}->${n(a.pages)} páginas, ${n(e.lines)}->${n(a.lines)} linhas)`]};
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
 // persisted() antes de persist(): no Firefox persist() pode abrir
 // prompt; se já está persistido, não pede de novo.
 let persisted=false;
 try{persisted=await storage.persisted?.()||false}catch{}
 if(!persisted){try{persisted=await storage.persist?.()||false}catch{}}
 let estimate={};try{estimate=await storage.estimate?.()||{}}catch{}
 return {...storageCheck(estimate,neededBytes),persisted};
}
// Version skew: toda tag ?v= de arquivo local (.js/.css/.json) tem que
// ser a mesma. Link externo (youtube.com/watch?v=...) não é versão nossa.
export function versionSkew(sources={}){
 const found={};
 for(const[name,text]of Object.entries(sources)){
  const vs=[...String(text).matchAll(/[\w./-]+\.(?:js|mjs|css|json)\?v=([A-Za-z0-9._-]+)/g)].map(m=>m[1]);
  if(vs.length)found[name]=[...new Set(vs)];}
 const all=[...new Set(Object.values(found).flat())];
 return {ok:all.length<=1,versions:all,found};
}
// Línguas sem espaço entre palavras: a frase inteira é um "token" só,
// então o teste de palavra gigante não vale pra elas (o CSS já usa
// overflow-wrap:anywhere onde o texto pode vazar em 360px).
const NO_SPACE_LANGS=/^(ja|zh|th|km|lo|my)(-|$)/;
const placeholders=s=>[...String(s).matchAll(/\{[^{}]*\}|%[sd]/g)].map(m=>m[0]).sort().join(' ');
// i18n: paridade de chaves e de placeholders ({0}, %s), vazio e risco
// de estourar 360px (token gigante sem espaço não quebra e vaza).
export function i18nAudit(dicts={},base){
 const codes=Object.keys(dicts);const ref=base&&dicts[base]?base:codes[0];
 const refKeys=Object.keys(dicts[ref]||{});const issues=[];
 for(const code of codes){const d=dicts[code]||{};
  for(const k of refKeys){
   if(!Object.hasOwn(d,k))issues.push(`${code}: falta ${k}`);
   else if(!String(d[k]).trim())issues.push(`${code}: vazio ${k}`);
   else{
    if(placeholders(d[k])!==placeholders(dicts[ref][k]))
     issues.push(`${code}: ${k} placeholders diferem (${placeholders(dicts[ref][k])||'nenhum'} -> ${placeholders(d[k])||'nenhum'})`);
    if(!NO_SPACE_LANGS.test(code)){
     const longest=Math.max(...String(d[k]).split(/\s+/).map(w=>w.length));
     if(longest>42)issues.push(`${code}: ${k} tem palavra de ${longest} letras (risco de vazar em 360px)`);}}}
  for(const k of Object.keys(d))if(!refKeys.includes(k))issues.push(`${code}: chave extra ${k}`);}
 return {ok:!issues.length,languages:codes.length,keys:refKeys.length,issues};
}
// RTL: CSS tem que usar propriedades lógicas, não left/right fixos.
// Comentário não conta; vale margin/padding/border-*-left/right (com
// -width/-style/-color), cantos border-*-left/right-radius,
// text-align/float/clear left|right e left/right de posição.
export function rtlCssIssues(css=''){
 const clean=String(css).replace(/\/\*[\s\S]*?\*\//g,'');
 const issues=[];
 const re=/(?:margin|padding|border)(?:-(?:top|bottom))?-(?:left|right)(?:-(?:width|style|color|radius))?\s*:|border-(?:top|bottom)-(?:left|right)-radius\s*:|(?:text-align|float|clear)\s*:\s*(?:left|right)\b|(?<![-\w])(?:left|right)\s*:/g;
 for(const m of clean.matchAll(re))
  issues.push(`CSS físico ${m[0].trim()} — use *-inline-start/end (RTL ar/fa/he)`);
 return issues;
}
// Axe-lite estático: o que dá pra barrar sem navegador (CI). O axe de
// verdade roda no Playwright; aqui é a rede de segurança barata.
export function axeLite({html='',css=''}={}){
 const issues=[];
 const cleanHtml=String(html).replace(/<!--[\s\S]*?-->/g,'');
 const cleanCss=String(css).replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of cleanHtml.matchAll(/<img\b[^>]*>/gi))
  // alt de verdade (alt, alt="", alt='x'); data-alt não é alt.
  if(!/(?:^|\s)alt(?:\s*=|\s|\/?>)/i.test(m[0]))issues.push(`img sem alt: ${m[0].slice(0,60)}`);
 for(const m of cleanHtml.matchAll(/tabindex\s*=\s*(?:"([1-9]\d*)"|'([1-9]\d*)'|([1-9]\d*))/gi))
  issues.push(`tabindex positivo ${m[1]||m[2]||m[3]} quebra a ordem do teclado`);
 if(html&&!/aria-live/.test(cleanHtml))issues.push('sem aria-live: status não é anunciado');
 if(css&&!/:focus-visible/.test(cleanCss))issues.push('sem :focus-visible: teclado sem foco visível');
 // outline:none apaga o foco do teclado mesmo com :focus-visible em
 // outro lugar — é o problema real, então barra direto.
 for(const m of cleanCss.matchAll(/outline\s*:\s*(?:none|0)\b[^;}]*[;}]/g))
  issues.push(`outline apagado (${m[0].trim()}) — foco do teclado some`);
 return {ok:!issues.length,issues};
}
// Higiene: cleanup/destroy/revoke SEMPRE, inclusive no erro, e na
// ordem: cleanup() do pdf.js é Promise — espera antes do destroy().
export async function withCleanup(resource,fn){
 try{return await fn(resource)}
 finally{try{await resource?.cleanup?.()}catch{}try{await resource?.destroy?.()}catch{}
  try{if(resource?.url&&typeof URL!=='undefined')URL.revokeObjectURL(resource.url)}catch{}}
}
// Reparar cache: apaga só os caches DESTE app (prefixo do nome). Os
// dois sites moram na mesma origem do GitHub Pages: apagar tudo
// derrubaria o offline do outro. Sem prefixo, não apaga nada.
// IndexedDB (memória/glossário/biblioteca) não é tocado.
export async function repairCache(cachesLike,prefixes=[]){
 if(!cachesLike?.keys)return {ok:false,deleted:[]};
 const names=await cachesLike.keys();const deleted=[];
 for(const n of names)
  if(prefixes.some(p=>n.startsWith(p))&&await cachesLike.delete(n))deleted.push(n);
 return {ok:true,deleted,kept:names.filter(n=>!deleted.includes(n))};
}
