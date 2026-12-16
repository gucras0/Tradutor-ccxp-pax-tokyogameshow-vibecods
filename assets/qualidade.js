// Qualidade avançada, código puro e testável (sem DOM): golden do plano
// de diagramação, cota de disco, auditoria i18n/RTL, version skew,
// axe-lite estático, higiene de memória e reparo de cache do SW.
// + Língua indígena: Unicode (NFC, apóstrofos, fonte legada), glifos,
// tokenização, glossário, procedência, retrotradução, soberania e TMX.
// Nada aqui gasta chave nem rede; a tela só chama o que precisa.
// Mesmo arquivo nos dois repos (Sala e Tradutor): mexeu num, copia pro
// outro — o teste de qualidade confere os dois iguais (md5).
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const u=ch=>'U+'+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0');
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
 const n=v=>v??'?'; // golden guardado só com hash não tem páginas/linhas
 // Corpo decide quando os dois têm corpo: colisão do hash de 32 bits
 // não pode deixar plano diferente passar.
 const ok=a.body&&e.body?a.body===e.body:a.hash===e.hash;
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
 let persisted=false;
 try{persisted=await storage.persisted?.()||false}catch{}
 // persist() pode abrir prompt (Firefox): só pede se ainda não é persistente.
 if(!persisted){try{persisted=await storage.persist?.()||false}catch{}}
 let estimate={};try{estimate=await storage.estimate?.()||{}}catch{}
 return {...storageCheck(estimate,neededBytes),persisted};
}
// Version skew: toda tag ?v= dos assets LOCAIS tem que ser a mesma.
// Ignora links externos (ex.: youtube.com/watch?v=...) e CDNs.
const ASSET=/([^\s"'`()<>]+?\.(?:m?js|css|json|webmanifest|wasm|svg|png|jpe?g|webp|woff2?))\?([^\s"'`()<>#]*)/g;
export function versionSkew(sources={}){
 const found={};
 for(const[name,text]of Object.entries(sources)){
  const vs=[];
  for(const m of String(text).matchAll(ASSET)){
   if(/^(?:https?:)?\/\//i.test(m[1]))continue;
   const v=m[2].match(/(?:^|&(?:amp;)?)v=([A-Za-z0-9._-]+)/);
   if(v)vs.push(v[1]);}
  if(vs.length)found[name]=[...new Set(vs)];}
 const all=[...new Set(Object.values(found).flat())];
 return {ok:all.length<=1,versions:all,found};
}
// i18n: paridade de chaves, vazio, placeholders e risco de estourar
// 360px (token gigante sem espaço não quebra e vaza da tela no celular).
// Escritas sem espaço (ja/zh/th...) quebram em qualquer ponto: não entram.
const NOSPACE=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const PLACEHOLDER=/\{\{[^{}]+\}\}|\{[^{}\s]+\}|%(?:\d+\$)?[sdif]/g;
const ph=s=>[...String(s).matchAll(PLACEHOLDER)].map(m=>m[0]).sort().join('|');
export function i18nAudit(dicts={},base){
 const codes=Object.keys(dicts);const ref=base&&dicts[base]?base:codes[0];
 const refDict=dicts[ref]||{};const refKeys=Object.keys(refDict);const issues=[];
 for(const code of codes){const d=dicts[code]||{};
  for(const k of refKeys){
   if(!has(d,k)){issues.push(`${code}: falta ${k}`);continue}
   if(typeof d[k]!=='string'){issues.push(`${code}: ${k} não é texto`);continue}
   const s=d[k];
   if(!s.trim()){issues.push(`${code}: vazio ${k}`);continue}
   const longest=Math.max(0,...s.trim().split(/\s+/).filter(w=>!NOSPACE.test(w)).map(w=>[...w].length));
   if(longest>42)issues.push(`${code}: ${k} tem palavra de ${longest} letras (risco de vazar em 360px)`);
   if(code!==ref&&typeof refDict[k]==='string'&&ph(refDict[k])!==ph(s))
    issues.push(`${code}: ${k} com placeholders diferentes de ${ref} (${ph(refDict[k])||'nenhum'} vs ${ph(s)||'nenhum'})`);}
  for(const k of Object.keys(d))if(!has(refDict,k))issues.push(`${code}: chave extra ${k}`);}
 return {ok:!issues.length,languages:codes.length,keys:refKeys.length,issues};
}
// RTL: CSS tem que usar propriedades lógicas, não left/right fixos.
const RTL_RULES=[
 [/(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-[a-z]+)?\s*:/gi,'*-inline-start/end'],
 [/border-(?:top|bottom)-(?:left|right)-radius\s*:/gi,'border-start-start-radius e similares'],
 [/(?<![-\w.#:])(?:left|right)\s*:/gi,'inset-inline-start/end'],
 [/text-align\s*:\s*(?:left|right)\b/gi,'text-align:start/end'],
 [/(?:float|clear)\s*:\s*(?:left|right)\b/gi,'inline-start/end']];
export function rtlCssIssues(css=''){
 // Não é falso positivo disfarçado: físico continua barrado por padrão.
 // Só sai da conta o que já pensou em direção ou não depende dela:
 // /* rtl:ignore */ antes da declaração, regra com TODOS os seletores
 // escopados em [dir=...]/:dir(...), texto em string (content:"left:")
 // e par simétrico com o mesmo valor no mesmo bloco (left:0;right:0).
 let clean=String(css)
  .replace(/\/\*\s*rtl:ignore\s*\*\/\s*[-\w]+\s*:[^;{}]+;?/gi,'')
  .replace(/\/\*[\s\S]*?\*\//g,'')
  .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""');
 clean=clean.replace(/([^{}]+)\{([^{}]*)\}/g,(rule,selector,body)=>{
  const parts=selector.split(',').map(x=>x.trim()).filter(Boolean);
  return parts.length&&parts.every(x=>/\[\s*dir\s*=|:dir\s*\(/i.test(x))?'':rule;});
 const PAIRS=[['left','right'],['margin-left','margin-right'],['padding-left','padding-right'],
  ['border-left','border-right'],['border-left-width','border-right-width'],
  ['border-left-style','border-right-style'],['border-left-color','border-right-color'],
  ['scroll-margin-left','scroll-margin-right'],['scroll-padding-left','scroll-padding-right']];
 clean=clean.replace(/\{([^{}]*)\}/g,(m,body)=>{
  let b=body;
  for(const[a,z]of PAIRS){
   const decl=prop=>new RegExp(`(?<![-\\w])${prop}\\s*:\\s*([^;{}]+);?`,'i');
   const ma=b.match(decl(a)),mz=b.match(decl(z));
   if(ma&&mz&&ma[1].trim().toLowerCase()===mz[1].trim().toLowerCase())
    b=b.replace(decl(a),'').replace(decl(z),'');}
  return '{'+b+'}';});
 const issues=[];
 for(const[re,hint]of RTL_RULES)for(const m of clean.matchAll(re))
  issues.push(`CSS físico ${m[0].trim()} — use ${hint} (RTL ar/fa/he)`);
 return issues;
}
// Axe-lite estático: o que dá pra barrar sem navegador (CI). O axe de
// verdade roda no Playwright; aqui é a rede de segurança barata.
export function axeLite({html='',css='',dynamic}={}){
 const issues=[];
 const h=String(html).replace(/<!--[\s\S]*?-->/g,''),c=String(css).replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of h.matchAll(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi))
  if(!/\salt(?=[\s=\/>])/i.test(m[0]))issues.push(`img sem alt: ${m[0].slice(0,60)}`);
 for(const m of h.matchAll(/tabindex\s*=\s*["']?([1-9]\d*)/gi))
  issues.push(`tabindex positivo ${m[1]} quebra a ordem do teclado`);
 if(/<html\b(?![^>]*\slang\s*=)/i.test(h))issues.push('<html> sem lang: leitor de tela não sabe a língua (ex.: gn, pt-BR)');
 // aria-live só é exigido onde há conteúdo dinâmico/status pra anunciar:
 // página estática acessível não é problema. `dynamic:true/false` força
 // a decisão de quem chama; sem ele, vale o indício no HTML (id/classe
 // de status, <output>, aria-busy, data-live/status). Comentário não conta.
 const hasLive=/aria-live|role\s*=\s*["']?(?:status|alert|log)/i.test(h);
 const dynamicHint=/<output\b|\baria-busy\b|\bdata-(?:live|status)\b|(?:id|class)\s*=\s*["'][^"']*(?:status|progress|result|resultado|resposta|answer|message|mensagem|erro|error|aviso|alert|toast|notifica)/i.test(h);
 if((dynamic??dynamicHint)&&!hasLive)issues.push('sem aria-live: status não é anunciado');
 if(c&&!/:focus-visible/.test(c))issues.push('sem :focus-visible: teclado sem foco visível');
 // outline:none/0 apaga o foco do teclado mesmo com :focus-visible em
 // outro lugar — é o problema real, então barra direto.
 for(const m of c.matchAll(/outline\s*:\s*(?:none|0)\b[^;}]*[;}]/gi))
  issues.push(`outline removido (outline apagado: ${m[0].trim()}) — foco do teclado some`);
 return {ok:!issues.length,issues};
}
// Higiene: destroy/cleanup/revoke SEMPRE, inclusive no erro. Cada passo
// é esperado (cleanup() do pdf.js devolve Promise) e falha isolada:
// limpeza que quebra não troca o resultado nem esconde o erro original.
export async function withCleanup(resource,fn){
 try{return await fn(resource)}
 finally{
  const steps=[()=>resource?.cleanup?.(),()=>resource?.destroy?.(),
   ()=>{if(resource?.url&&typeof URL!=='undefined'
     &&typeof URL.revokeObjectURL==='function')URL.revokeObjectURL(resource.url)}];
  for(const step of steps){try{await step()}catch{}}}
}
// Reparar cache: apaga só CacheStorage; IndexedDB (memória/glossário/
// biblioteca) não é tocado. Use `prefix` para não apagar o cache de
// outro app na mesma origem (ex.: dois projetos em usuario.github.io).
export async function repairCache(cachesLike,options){
 // Aceita ['prefixo-','outro-'] (chamadas dos apps), 'prefixo-' ou
 // {prefix,filter}. Sem seletor, não apaga nada: os dois sites dividem
 // a origem do GitHub Pages e um não pode derrubar o offline do outro.
 const prefixes=Array.isArray(options)?options:typeof options==='string'?[options]:options?.prefix?[options.prefix]:[];
 const filter=options&&!Array.isArray(options)?options.filter:undefined;
 const deleted=[],kept=[];
 if(!cachesLike?.keys)return {ok:false,deleted,kept};
 try{
  for(const n of await cachesLike.keys()){
   if((!prefixes.length&&!filter)||(prefixes.length&&!prefixes.some(p=>n.startsWith(p)))||(filter&&!filter(n))){kept.push(n);continue}
   if(await cachesLike.delete(n))deleted.push(n);}
  return {ok:true,deleted,kept};
 }catch(error){return {ok:false,deleted,kept,error:String(error?.message||error)}}
}

// ───────────── Língua indígena ─────────────
// Texto em NFC: o mesmo "ẽ" pode ser 1 ou 2 caracteres. Sem normalizar,
// busca, glossário, memória de tradução e hash do golden divergem.
export const nfc=(t='')=>String(t).normalize('NFC');
// Apóstrofos: em várias ortografias é LETRA (puso/saltillo), não pontuação.
const APOS=["'",'\u2019','\u02BC','\u2018','\u02BB','`','\u00B4','\uA78B','\uA78C'];
const count=(s,re)=>(s.match(re)||[]).length;
// Audita um texto (página, segmento, glossário). Só aponta; nunca converte.
export function unicodeAudit(text='',{apostrophe}={}){
 const s=String(text),issues=[];
 if(s!==s.normalize('NFC'))issues.push('texto fora de NFC (letras com til/acento decompostas): busca, glossário e hash vão divergir — use nfc()');
 const ap={};for(const ch of s)if(APOS.includes(ch))ap[ch]=(ap[ch]||0)+1;
 const used=Object.keys(ap),list=cs=>cs.map(c=>`${u(c)} ×${ap[c]}`).join(', ');
 if(apostrophe){const bad=used.filter(c=>c!==apostrophe);
  if(bad.length)issues.push(`apóstrofo diferente do padrão ${u(apostrophe)}: ${list(bad)}`);}
 else if(used.length>1)issues.push(`mistura de apóstrofos (${list(used)}): pode ser letra da língua — escolha um padrão e não converta automático`);
 const fffd=count(s,/\uFFFD/g);if(fffd)issues.push(`${fffd}× U+FFFD: codificação quebrada (caractere perdido na leitura/OCR)`);
 const moji=count(s,/Ã[\u0080-\u00BF]|â€/g);if(moji)issues.push(`${moji}× sinal de mojibake (UTF-8 lido como Latin-1)`);
 const pua=count(s,/[\uE000-\uF8FF]/g);if(pua)issues.push(`${pua}× caractere de uso privado: fonte legada do PDF (letras indígenas em código próprio) — o texto copiado sai errado`);
 const inv=count(s,/[\u00AD\u200B-\u200D\u2060\uFEFF]/g);if(inv)issues.push(`${inv}× invisível (hífen suave/largura zero/BOM): quebra busca e comparação`);
 const orphan=count(s,/(?:^|[\s\p{P}])\p{M}/gu);if(orphan)issues.push(`${orphan}× diacrítico solto, sem letra-base (OCR/PDF separou o acento)`);
 return {ok:!issues.length,issues,stats:{nfc:s===s.normalize('NFC'),apostrophes:ap}};
}
// Cobertura de fonte: `supported` = string de caracteres, Set/array ou
// função (ch)=>boolean (ex.: medir no canvas com a fonte real). Letras
// com marca combinante (g̃) exigem a base E a marca.
export function missingGlyphs(text='',supported){
 // Entrada inválida (número, objeto solto, booleano…) não quebra a
 // auditoria: sem cobertura conhecida, tudo conta como faltando —
 // apontar demais é seguro, fingir cobertura é que não pode.
 let ok;
 if(typeof supported==='function')
  ok=c=>{try{return !!supported(c)}catch{return false}};
 else{
  const set=new Set();
  try{
   const entries=typeof supported==='string'?[supported]
    :supported&&typeof supported[Symbol.iterator]==='function'?supported:[];
   for(const e of entries){
    if(typeof e==='string')for(const c of e)set.add(c);
    else if(Number.isInteger(e)&&e>=0&&e<=0x10FFFF)set.add(String.fromCodePoint(e));}
  }catch{set.clear()}
  ok=c=>set.has(c);}
 const miss=new Map();
 for(const ch of nfc(text??'')){
  if(/[\s\p{Cc}\p{Cf}]/u.test(ch))continue;
  if(!ok(ch))miss.set(ch,(miss.get(ch)||0)+1);}
 return {ok:!miss.size,missing:[...miss].map(([char,n])=>({char,code:u(char),count:n}))};
}
// Palavra Unicode-aware: \w NÃO enxerga ã, ũ, ỹ nem ʼ e racha "mba'e".
// Mantém apóstrofo/hífen no meio da palavra (mba'e, pytũ-guasu).
const WORD=/[\p{L}\p{M}\p{N}]+(?:['\u2019\u02BC\u02BB\-\u2010][\p{L}\p{M}\p{N}]+)*/gu;
// Mesma definição de fronteira do tokenizeWords: apóstrofo/hífen ENTRE
// letras é parte da palavra (mba'e, pytũ-guasu); nas pontas é pontuação.
const JOINERS=new Set(["'",'\u2019','\u02BC','\u02BB','-','\u2010']);
export const tokenizeWords=(t='')=>nfc(t).match(WORD)||[];
export const wordCount=(t='')=>tokenizeWords(t).length;
// Glossário: todo segmento cujo original tem o termo precisa ter uma das
// traduções aprovadas. Por padrão busca por trecho (as línguas aglutinam:
// yvy → yvykuéra); com wholeWord só palavra inteira.
export function glossaryConsistency(segments=[],glossary={},{wholeWord=false}={}){
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const isWordChar=c=>/[\p{L}\p{M}\p{N}]/u.test(c||'');
 const find=(text,term)=>{const t=nfc(term).trim();if(!t)return false;
  const s=nfc(text);
  for(const m of s.matchAll(new RegExp(esc(t),'giu'))){
   if(!wholeWord)return true;
   const pre=[...s.slice(0,m.index)],post=[...s.slice(m.index+m[0].length)];
   // "mba" dentro de "mba'e" e "pytũ" dentro de "pytũ-guasu" NÃO são
   // palavra inteira; "'mba'" entre aspas é. Igual ao tokenizeWords.
   const leftBad=isWordChar(pre.at(-1))||(JOINERS.has(pre.at(-1))&&isWordChar(pre.at(-2)));
   const rightBad=isWordChar(post[0])||(JOINERS.has(post[0])&&isWordChar(post[1]));
   if(!leftBad&&!rightBad)return true;}
  return false};
 const issues=[];
 segments.forEach((seg,i)=>{
  for(const[term,approved]of Object.entries(glossary)){
   if(!find(seg?.src??'',term))continue;
   const list=[].concat(approved);
   if(!list.some(a=>find(seg?.tgt??'',a)))issues.push({index:i,term,expected:list,
    message:`segmento ${i+1}: "${term}" deve virar ${list.map(a=>`"${a}"`).join(' ou ')}`});}});
 return {ok:!issues.length,issues};
}
// Procedência: toda tradução diz de onde veio. Máquina (mt) é rascunho.
const ORIGINS=['mt','revisado','comunidade','manual'];
export function provenanceReport(segments=[],{origins=ORIGINS}={}){
 const counts={},unlabeled=[],unknown=[];
 segments.forEach((s,i)=>{const o=s?.origin;
  if(!o){unlabeled.push(i);return}
  if(!origins.includes(o))unknown.push(i);
  counts[o]=(counts[o]||0)+1;});
 const reviewed=(counts.revisado||0)+(counts.comunidade||0)+(counts.manual||0);
 // Quem sustentou o termo (14/12/2026): só segmento com caseId entra;
 // sem caso, nada é inventado.
 const reviewedCases=segments.map((s,i)=>s?.caseId?{index:i,caseId:String(s.caseId),reviewer:String(s.reviewer||'')}:null).filter(Boolean);
 return {ok:!unlabeled.length&&!unknown.length,counts,unlabeled,unknown,reviewedCases,
  pendingReview:counts.mt||0,reviewedRatio:segments.length?reviewed/segments.length:1};
}
// Retrotradução: similaridade de Dice sobre bigramas de LETRAS entre o
// original e a tradução de volta (aguenta aglutinação). Espaço e
// pontuação ficam fora — fronteira de palavra é ignorada de propósito,
// então "abc def" e "abcdef" dão 1. É heurística de caracteres, não
// semântica: entre línguas diferentes o sinal é fraco. Só SINALIZA
// trecho suspeito para um falante revisar; nota baixa não prova erro.
const squash=t=>nfc(t).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'');
export function diceSimilarity(a='',b=''){
 const x=[...squash(a)],y=[...squash(b)];
 if(x.join('')===y.join(''))return 1;
 if(x.length<2||y.length<2)return 0;
 const bi=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const g=s[i]+s[i+1];m.set(g,(m.get(g)||0)+1)}return m};
 const A=bi(x),B=bi(y);let inter=0;
 for(const[g,n]of A)inter+=Math.min(n,B.get(g)||0);
 return 2*inter/((x.length-1)+(y.length-1));
}
// Nome explícito da heurística; diceSimilarity fica por compatibilidade.
export const characterBigramSimilarity=diceSimilarity;
export function backTranslationFlags(items=[],{min=0.5}={}){
 const flags=[];
 items.forEach((it,i)=>{const score=diceSimilarity(it?.src,it?.back);
  if(score<min)flags.push({index:i,score:Math.round(score*100)/100});});
 return {ok:!flags.length,flags,min};
}
// Soberania: livro marcado como restrito/só local nunca sai do aparelho
// (nem para API de tradução). Chame antes de QUALQUER envio de rede.
export function egressAllowed(meta={},destination='local'){
 if(destination==='local')return {allowed:true,reason:''};
 if(meta?.restricted||meta?.localOnly)return {allowed:false,
  reason:'Este livro está marcado como restrito/só local: nada dele sai do aparelho (nem para tradução online).'};
 return {allowed:true,reason:''};
}
export function assertEgress(meta,destination){
 const r=egressAllowed(meta,destination);if(!r.allowed)throw new Error(r.reason);return true;
}
// Destino pelo endereço real: só loopback inequívoco é "local". LAN
// (192.168…) sai do aparelho, então livro restrito também não vai pra
// lá. Qualquer dúvida (sem endereço, esquema estranho, host que não
// dá pra provar local) classifica como 'network': barrar demais é
// seguro, liberar demais vaza o livro.
const isLoopbackHost=host=>{
 let h=String(host||'').toLowerCase().replace(/\.$/,'');
 if(h.startsWith('[')&&h.endsWith(']'))h=h.slice(1,-1);
 if(h==='localhost'||h.endsWith('.localhost'))return true;
 if(/^127(?:\.\d{1,3}){3}$/.test(h))return h.split('.').every(n=>Number(n)<=255);
 if(!h.includes(':'))return false;
 // IPv6 expandido: ::1 em qualquer escrita e ::ffff:127.x (mapeado).
 const dotted=h.match(/^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
 if(dotted)h=dotted[1]+((Number(dotted[2])<<8)|Number(dotted[3])).toString(16)
  +':'+((Number(dotted[4])<<8)|Number(dotted[5])).toString(16);
 const halves=h.split('::');
 if(halves.length>2)return false;
 const head=halves[0]?halves[0].split(':'):[];
 const tail=halves.length===2&&halves[1]?halves[1].split(':'):[];
 if(halves.length===1&&head.length!==8)return false;
 if(head.length+tail.length>8)return false;
 const g=[...head,...Array(8-head.length-tail.length).fill('0'),...tail]
  .map(x=>/^[0-9a-f]{1,4}$/.test(x)?parseInt(x,16):NaN);
 if(g.some(Number.isNaN))return false;
 if(g.slice(0,7).every(n=>n===0)&&g[7]===1)return true;
 return g.slice(0,5).every(n=>n===0)&&g[5]===0xffff&&(g[6]>>8)===127;
};
export function egressDestination(url=''){
 const u=(url instanceof URL?url.href:typeof url==='string'?url:'')
  .replace(/[\t\r\n]/g,'').trim();
 if(!u)return 'network';
 if(/^(?:data|blob|about):/i.test(u))return 'local';
 // Caminho relativo (assets/…) é o próprio site; '//host' não é.
 if(!u.startsWith('//')&&!/^[a-z][a-z0-9+.-]*:/i.test(u))return 'local';
 try{const p=new URL(u.startsWith('//')?'https:'+u:u);
  if(!['http:','https:','ws:','wss:'].includes(p.protocol))return 'network';
  return isLoopbackHost(p.hostname)?'local':'network';
 }catch{return 'network'}
}
export const assertEgressUrl=(meta,url)=>assertEgress(meta,egressDestination(url));
// Exportar a memória em formato aberto: a comunidade leva os dados.
const xmlText=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'')
 .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Código de língua razoável (BCP 47 leve): 'gn', 'pt-BR', 'zh-TW',
// 'tup', 'gn-x-orto'. 'pt_BR' vira 'pt-BR'. Nome por extenso,
// vazio ou com aspas/espaço é erro claro — TMX com xml:lang inválido
// só quebra na ferramenta da comunidade, longe daqui.
const langTag=(value,name)=>{
 const tag=String(value??'').trim().replace(/_/g,'-');
 if(tag.length>35||!/^(?:[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*|[xXiI](?:-[A-Za-z0-9]{1,8})+)$/.test(tag))
  throw new Error(`${name} inválido para TMX: use código de língua (ex.: gn, pt-BR), não "${String(value??'')}".`);
 return tag.split('-').map((p,i)=>i===0?p.toLowerCase()
  :p.length===2||/^\d{3}$/.test(p)?p.toUpperCase()
  :p.length===4?p[0].toUpperCase()+p.slice(1).toLowerCase():p.toLowerCase()).join('-');
};
export function toTMX(segments=[],{srcLang='gn',tgtLang='pt',tool='qualidade.js'}={}){
 const src=langTag(srcLang,'srcLang'),tgt=langTag(tgtLang,'tgtLang');
 const tuv=(lang,t)=>`<tuv xml:lang="${xmlText(lang)}"><seg>${xmlText(nfc(t??''))}</seg></tuv>`;
 const tu=(Array.isArray(segments)?segments:[]).map(s=>`<tu>${s?.origin?`<prop type="x-origin">${xmlText(s.origin)}</prop>`:''}${tuv(src,s?.src)}${tuv(tgt,s?.tgt)}</tu>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<tmx version="1.4"><header creationtool="${xmlText(tool)}" creationtoolversion="1" segtype="sentence" o-tmf="unknown" adminlang="pt-BR" srclang="${xmlText(src)}" datatype="plaintext"/><body>\n${tu}\n</body></tmx>\n`;
}
// CSV com BOM (Excel lê UTF-8). Sufixos como "-kuéra" começam com "-" e o
// Excel tenta calcular como fórmula; `safeExcel` prefixa ' nessas células.
// Para ida e volta sem alterar nada, prefira o TMX.
export function toCSV(segments=[],{safeExcel=true}={}){
 const guard=v=>safeExcel&&/^[=+\-@\t\r]/.test(v)?"'"+v:v;
 const q=v=>`"${guard(String(v??'')).replace(/"/g,'""')}"`;
 const rows=segments.map(s=>[nfc(s?.src??''),nfc(s?.tgt??''),s?.origin??''].map(q).join(','));
 return '\uFEFF'+['src,tgt,origin',...rows].join('\r\n')+'\r\n';
}
// Detector semântico leve en→pt (LIC-264): listas fechadas de cores
// e antônimos, frase curta, 0 rede/fichinha. Marca conferir
// (SUSPEITA no gate), nunca rejeita sozinho nem substitui falante.
// Idiomatismo de cor conhecido não acusa.
const COLOR_IDIOM_EN = /\b(?:out of the blue|feel(?:s|ing)? blue|felt blue|once in a blue moon|black market|black sheep|white lie|red tape|red-handed|green light|green with envy|gr[ae]y area)\b/i;
const COLORS_EN_PT = [
 ['blue', ['azul', 'azuis']],
 ['black', ['preto', 'preta', 'pretos', 'pretas', 'negro', 'negra', 'negros', 'negras']],
 ['white', ['branco', 'branca', 'brancos', 'brancas']],
 ['red', ['vermelho', 'vermelha', 'vermelhos', 'vermelhas', 'tinto', 'tinta', 'tintos', 'tintas']],
 ['green', ['verde', 'verdes']],
 ['yellow', ['amarelo', 'amarela', 'amarelos', 'amarelas']],
 ['brown', ['marrom', 'marrons']],
 ['gray', ['cinza', 'cinzas']], ['grey', ['cinza', 'cinzas']],
];
// LIC-265 (Google08): formas conjugadas exatas — 'abra' é abrir
// certo no imperativo, não antônimo; prefixo solto acusaria
// 'abraço'/'abrigar'. Presente (opens/fecha) também entra.
const OPEN_OK = ['aberto','aberta','abertos','abertas','abrir','abriu','abra','abre','abram','abrindo'];
const CLOSED_OK = ['fechado','fechada','fechados','fechadas','fechar','fechou','feche','fecha','fechem','fechando','cerrado','cerrada','cerrados','cerradas'];
// LIC-267: listas exatas (patch auditado) — prefixo 'viv'/'mort'
// acusaria 'vivência'/'mortalidade'; quente/frio entram.
const ALIVE_OK = ['vivo','viva','vivos','vivas','viver','vive','vivem','viveu','vivendo','vivia'];
const DEAD_OK = ['morto','morta','mortos','mortas','morrer','morre','morrem','morreu','morrendo','falecido','falecida','falecidos','falecidas'];
const HOT_OK = ['quente','quentes','calor','aquecido','aquecida','aquecidos','aquecidas'];
const COLD_OK = ['frio','fria','frios','frias','gelado','gelada','gelados','geladas'];
const ANTONYMS_EN_PT = [
 { src: ['open', 'opened', 'opens'], oppSrc: ['closed', 'closes', 'shut'], ok: OPEN_OK, opp: CLOSED_OK, exact: true, label: 'open → fechada' },
 { src: ['closed', 'closes', 'shut'], oppSrc: ['open', 'opened', 'opens'], ok: CLOSED_OK, opp: [...OPEN_OK, 'destrancado', 'destrancada'], exact: true, label: 'closed → aberta' },
 { src: ['alive'], oppSrc: ['dead'], ok: ALIVE_OK, opp: DEAD_OK, exact: true, label: 'alive → morto' },
 { src: ['dead'], oppSrc: ['alive'], ok: DEAD_OK, opp: ALIVE_OK, exact: true, label: 'dead → vivo' },
 { src: ['hot'], oppSrc: ['cold'], ok: HOT_OK, opp: COLD_OK, exact: true, label: 'hot → fria' },
 { src: ['cold'], oppSrc: ['hot'], ok: COLD_OK, opp: HOT_OK, exact: true, label: 'cold → quente' },
 { src: ['full'], oppSrc: ['empty'], ok: ['chei'], opp: ['vazi'], label: 'full → vazio' },
 { src: ['empty'], oppSrc: ['full'], ok: ['vazi'], opp: ['chei'], label: 'empty → cheio' },
];
// LIC-273 ZIP29: guarani entra (blue->hũ passou gateComplete=1).
// LIC-274: hovy cobre azul E verde (não é mapa 1:1); green entra
// com o mesmo hovy, senão verde->hũ escapava em silêncio.
// Procedência: hovy/hu do campo ZIP29 + fixture G0 conferida;
// moroti/pyta/sayju e antônimos abaixo = INCERTO, sem fonte
// lexical citada no código — dicionário/falante segue pendente,
// detector só marca conferir, nunca promove termo.
// Formas dobradas sem acento: hovy=azul/verde, hu=preto,
// moroti=branco, pyta=vermelho, sayju=amarelo;
// ojepe'a=aberta, nemboty=fechada.
const COLORS_EN_GN = [
 ['blue', ['hovy']], ['green', ['hovy']], ['black', ['hu']],
 ['white', ['moroti']], ['red', ['pyta']], ['yellow', ['sayju']],
];
const ANTONYMS_EN_GN = [
 { src: ['open', 'opened', 'opens'], oppSrc: ['closed', 'closes', 'shut'], ok: ['ojepe', 'ipea', 'jepea'], opp: ['onemboty', 'nemboty', 'mboty'], exact: true, label: 'open → oñemboty' },
 { src: ['closed', 'closes', 'shut'], oppSrc: ['open', 'opened', 'opens'], ok: ['onemboty', 'nemboty', 'mboty'], opp: ['ojepe', 'ipea', 'jepea'], exact: true, label: 'closed → ojepe\'a' },
 { src: ['alive'], oppSrc: ['dead'], ok: ['oikove', 'ikove'], opp: ['omano', 'mano'], exact: true, label: 'alive → omano' },
 { src: ['dead'], oppSrc: ['alive'], ok: ['omano', 'mano'], opp: ['oikove', 'ikove'], exact: true, label: 'dead → oikove' },
 { src: ['hot'], oppSrc: ['cold'], ok: ['haku', 'aku'], opp: ['roysa'], exact: true, label: 'hot → ro\'ysã' },
 { src: ['cold'], oppSrc: ['hot'], ok: ['roysa'], opp: ['haku', 'aku'], exact: true, label: 'cold → haku' },
 { src: ['full'], oppSrc: ['empty'], ok: ['henyhe'], opp: ['nandi'], exact: true, label: 'full → nandi' },
 { src: ['empty'], oppSrc: ['full'], ok: ['nandi'], opp: ['henyhe'], exact: true, label: 'empty → henyhẽ' },
];
export function semanticContrastCheck({ source = '', translation = '',
  sourceLanguage = '', targetLanguage = '' } = {}) {
 const fold = s => String(s || '').toLowerCase().normalize('NFD')
   .replace(/[\u0300-\u036f]/g, '');
 const lang = s => fold(s).trim();
 const isPt = /^(pt|portugues|portuguese)/.test(lang(targetLanguage));
 const isGn = /^(gn|guarani)/.test(lang(targetLanguage));
 // LIC-275 campo G0 imagem: origem automática (vazia) desligava o
 // detector e azul/verde->hu passava. Sem lingua declarada, palavra
 // inglesa fechada de cor/antonimo no original liga o detector en.
 // LIC-278 ZIP36: OCR cola copula+polo ("isopen"/"isclosad") e
 // o detector nao via open/closed. Normaliza so forma fechada.
 const unglue = t => fold(t)
   .replace(/\b(is|was|are|were)(open|opened|closed|closad)\b/g,
     (m, a, b) => `${a} ${b === 'closad' ? 'closed' : b}`)
   .replace(/\bclosad\b/g, 'closed');
 const srcFold0 = unglue(source);
 const autoEn = !lang(sourceLanguage) &&
   /\b(blue|green|black|white|red|yellow|open|closed|alive|dead|hot|cold|full|empty)\b/.test(srcFold0);
 if ((!autoEn && !/^(en|ingles|english)/.test(lang(sourceLanguage))) || (!isPt && !isGn)) return [];
 // Nota do tradutor nao e texto traduzido: fora da contagem de
 // palavras (nota longa estourava o teto e calava o detector).
 translation = String(translation || '').replace(/\[N\. do T\.:[^\]]*\]/gi, ' ');
 const COLORS = isGn ? COLORS_EN_GN : COLORS_EN_PT;
 const ANTONYMS = isGn ? ANTONYMS_EN_GN : ANTONYMS_EN_PT;
 const wordsOf = s => unglue(s).match(/[a-z]+/g) || [];
 // LIC-265: negação explícita em oração curta; idiomatismo
 // conhecido e prefixo negativo pt (in-/im-/des-) não acusam.
 const NEG_IDIOM = /\b(not only|not bad|never mind|cannot help|can t help|no problem|no wonder)\b/;
 const NEG_EN = /\b(not|never|cannot|can t|won t|don t|doesn t|didn t|isn t|aren t|wasn t|weren t|couldn t|wouldn t|shouldn t|hasn t|haven t|hadn t|mustn t|needn t|mightn t|daren t|oughtn t|ain t)\b/;
 const NEG_PT = /\b(nao|nunca|jamais|nem|nenhum|nenhuma|ninguem|nada|sem|tampouco)\b/;
 // LIC-269: prefixo genérico (iniciaram/descobriu/imediatamente)
// escondia inversão — lista fechada de negativos pt reais.
 const NEG_PREFIX_PT = /\b(incapaz(?:es)?|impossivel|impossiveis|infeliz(?:es)?|injust[oa]s?|incorret[oa]s?|incomplet[oa]s?|invisivel|invisiveis|ilegal|ilegais|irregular(?:es)?|desonest[oa]s?|desconhecid[oa]s?|desnecessari[oa]s?|desigual|desiguais|inaceitavel|inaceitaveis|indesejavel|indesejaveis|improvavel|improvaveis|impraticavel|impraticaveis|inutil|inuteis|inadequad[oa]s?|insuficiente(?:s)?|desfavoravel|desfavoraveis|desagradavel|desagradaveis|desativad[oa]s?|desligad[oa]s?)\b/;
 // LIC-267: negação acrescentada (en sem negação, pt com
 // não/nunca/jamais) também inverte. Correção ao patch: negação
 // implícita inglesa (refused/keep out/without/unable...) e
 // pergunta não acusam — 'refused'→'não aceitou' é certo.
 const NEG_IMPLICIT_EN = /\b(no|none|nothing|nobody|nowhere|neither|nor|without|hardly|barely|scarcely|unless|unable|impossible|invisible|incorrect|incomplete|unfair|unknown|unhappy|illegal|irregular|dishonest)\b|\b(stop|avoid|prevent|refrain|lack|miss|forget|fail|refus|deni|reject|forbid|prohibit|ban)[a-z]*\b|\b(?:keep|kept|stay(?:ed|s)?|remain(?:ed|s)?)\s+(?:out|away|inside)\b/;
 const NEG_PT_STRICT = /\b(nao|nunca|jamais)\b/;
 const checkClause = (src, dst) => {
  const srcW = wordsOf(src), dstW = wordsOf(dst);
  if (!srcW.length || srcW.length > 24 || dstW.length > 32) return [];
  const issues = [];
  if (!COLOR_IDIOM_EN.test(src)) {
   for (const [enColor, ptExpected] of COLORS) {
    if (!srcW.includes(enColor) || dstW.some(w => ptExpected.includes(w))) continue;
    for (const [otherEn, otherPts] of COLORS) {
     if (otherEn === enColor || srcW.includes(otherEn)) continue;
     // LIC-266: 'dark bread' -> 'pão preto' é certo; dark isenta preto.
     if (otherEn === 'black' && srcW.includes('dark')) continue;
     const hit = dstW.find(w => otherPts.includes(w));
     if (hit) { issues.push(`cor trocada (${enColor} → ${hit}) — conferir sentido`); break; }
    }
   }
  }
  const hitTerm = (rule, list) => rule.exact
    ? list.some(w => dstW.includes(w))
    : list.some(p => dstW.some(w => w.startsWith(p)));
  for (const rule of ANTONYMS) {
   if (!rule.src.some(w => srcW.includes(w))) continue;
   // LIC-266: oposto também no original ('closed eyes, open mind')
   // explica o termo na tradução — não é inversão.
   if (rule.oppSrc?.some(w => srcW.includes(w))) continue;
   if (hitTerm(rule, rule.ok)) continue;
   if (hitTerm(rule, rule.opp))
    issues.push(`antônimo / sentido oposto (${rule.label}) — conferir sentido`);
  }
  // LIC-268: fold mantém apóstrofo (didn't), NEG_EN espera espaço
  // (didn t) — contração falhava dos dois lados. Normaliza ' ’ ʼ `
  // para espaço antes de testar negação/idiomatismo.
  const fSrc = fold(src).replace(/['\u2019\u02BC`]/g, ' '), fDst = fold(dst);
  if (isPt && srcW.length <= 18 && NEG_EN.test(fSrc) && !NEG_IDIOM.test(fSrc)
      && !NEG_PT.test(fDst) && !NEG_PREFIX_PT.test(fDst))
   issues.push('negação pode ter invertido — conferir sentido');
  if (isPt && srcW.length <= 18 && !String(src).includes('?')
      && !NEG_EN.test(fSrc) && !NEG_IMPLICIT_EN.test(fSrc)
      && !NEG_IDIOM.test(fSrc) && NEG_PT_STRICT.test(fDst))
   issues.push('negação pode ter invertido — conferir sentido');
  return issues;
 };
 const srcW = wordsOf(source), dstW = wordsOf(translation);
 // LIC-278 ZIP36: aberto+fechado na mesma parte se cancelavam no
 // saco inteiro (oppSrc presente calava os dois). Frase pareada
 // decide primeiro; sem pareamento, cai no saco abaixo.
 const srcS0 = String(source || '').split(/[.!?;:\n]+/).map(x => x.trim()).filter(Boolean);
 const dstS0 = String(translation || '').split(/[.!?;:\n]+/).map(x => x.trim()).filter(Boolean);
 if (srcS0.length > 1 && srcS0.length === dstS0.length) {
  const paired = [...new Set(srcS0.flatMap((x, i) => checkClause(x, dstS0[i])))];
  if (paired.length) return paired;
 }
 if (srcW.length <= 24 && dstW.length <= 32) return checkClause(source, translation);
 // LIC-265: parágrafo comum passa de 24 palavras — fatia frase a
 // frase só com pareamento 1:1; sem pareamento, silêncio seguro
 // (saco-de-palavras de 5 frases acusaria cor de outra frase).
 // LIC-266: ';' e ':' também separam oração — sem isso, tradução
 // que junta com ponto-e-vírgula escapava do pareamento.
 const srcSents = String(source || '').split(/[.!?;:\n]+/).map(x => x.trim()).filter(Boolean);
 const dstSents = String(translation || '').split(/[.!?;:\n]+/).map(x => x.trim()).filter(Boolean);
 if (srcSents.length > 1 && srcSents.length === dstSents.length) {
  const paired = [...new Set(srcSents.flatMap((x, i) => checkClause(x, dstSents[i])))];
  if (paired.length) return paired;
 }
 // LIC-275: sem pareamento (OCR/nota/ingles sobrando), cor em saco
 // fechado ainda acusa: original blue/green sem hovy e com hu na
 // traducao e cor trocada, nao silencio. Preto legitimo nao acusa
 // porque black no original explica o hu.
 if (!COLOR_IDIOM_EN.test(source)) {
  const issues = [];
  for (const [enColor, expected] of COLORS) {
   if (!srcW.includes(enColor) || dstW.some(w => expected.includes(w))) continue;
   for (const [otherEn, otherPts] of COLORS) {
    if (otherEn === enColor || srcW.includes(otherEn)) continue;
    if (otherEn === 'black' && srcW.includes('dark')) continue;
    const hit = dstW.find(w => otherPts.includes(w));
    if (hit) { issues.push(`cor trocada (${enColor} → ${hit}) — conferir sentido`); break; }
   }
  }
  if (issues.length) return issues;
 }
 return [];
}
