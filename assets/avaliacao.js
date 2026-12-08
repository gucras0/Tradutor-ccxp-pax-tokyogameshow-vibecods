// Avaliação da tradução: roda um conjunto fixo de casos, mede e compara
// com a linha de base guardada. Código puro (sem DOM, sem rede própria):
// o tradutor é plugável, então o mesmo comando avalia modelo local, API
// ou o que vier depois.
//
// Formato de casos.jsonl (uma linha JSON por caso):
//   {"id":"gn-001","from":"gn","to":"pt","src":"...","ref":"...",
//    "glossary":{"termo":"tradução aprovada"},      // opcional
//    "revisadoPor":"nome ou iniciais","revisadoEm":"2026-12-08"}
// Caso SEM revisadoPor é rascunho: fica de fora da nota (a menos que
// se passe --incluir-rascunho), porque nota calculada sobre referência
// não revisada por falante mede o chute de quem escreveu, não o modelo.
//
// Uso:
//   node avaliacao.js --casos casos.jsonl --tradutor ./meu-tradutor.mjs
//        [--baseline base.json] [--salvar] [--tolerancia 0.02] [--lang gn]
//        [--incluir-rascunho] [--json]
// O módulo do tradutor exporta: export default async (src,{from,to,id}) => string
import {nfc,unicodeAudit,glossaryConsistency,tokenizeWords} from './qualidade.js';

// ───── métricas ─────
const norm=t=>nfc(String(t??'')).toLowerCase().replace(/\s+/g,' ').trim();
const letters=t=>[...nfc(String(t??'')).toLowerCase().replace(/\s+/g,'')];
export const exactMatch=(a,b)=>norm(a).replace(/[^\p{L}\p{M}\p{N} ]/gu,'')===norm(b).replace(/[^\p{L}\p{M}\p{N} ]/gu,'')?1:0;
// chrF (Popović 2015): F-beta (beta=2) sobre n-gramas de caracteres 1..6.
// Boa para línguas aglutinantes: não depende de cortar palavras.
export function chrF(hyp='',ref='',{maxN=6,beta=2}={}){
 const h=letters(hyp),r=letters(ref);
 if(!h.length&&!r.length)return 1;
 if(!h.length||!r.length)return 0;
 const grams=(s,n)=>{const m=new Map();for(let i=0;i+n<=s.length;i++){const g=s.slice(i,i+n).join('');m.set(g,(m.get(g)||0)+1)}return m};
 let P=0,R=0,used=0;
 for(let n=1;n<=maxN;n++){
  const A=grams(h,n),B=grams(r,n);
  const ta=[...A.values()].reduce((x,y)=>x+y,0),tb=[...B.values()].reduce((x,y)=>x+y,0);
  if(!ta||!tb)continue;
  let hit=0;for(const[g,c]of A)hit+=Math.min(c,B.get(g)||0);
  P+=hit/ta;R+=hit/tb;used++;}
 if(!used)return 0;P/=used;R/=used;
 if(!P&&!R)return 0;
 const b2=beta*beta;return (1+b2)*P*R/(b2*P+R);
}
const round=(x,d=4)=>Math.round(x*10**d)/10**d;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;

// ───── leitura dos casos ─────
export function parseCases(jsonl=''){
 const cases=[],errors=[];
 String(jsonl).split(/\r?\n/).forEach((line,i)=>{
  const t=line.trim();if(!t||t.startsWith('//'))return;
  let o;try{o=JSON.parse(t)}catch{errors.push(`linha ${i+1}: JSON inválido`);return}
  for(const k of['id','src','ref'])if(typeof o[k]!=='string'||!o[k].trim()){errors.push(`linha ${i+1}: falta ${k}`);return}
  // O formulário deixa origem/destino opcionais e exporta "" quando vazios:
  // "" não pode vencer o padrão (senão o relatório cria um grupo ">").
  const lang=(v,d)=>typeof v==='string'&&v.trim()?v.trim():d;
  cases.push({...o,from:lang(o.from,'gn'),to:lang(o.to,'pt'),
   glossary:o.glossary&&typeof o.glossary==='object'?o.glossary:undefined});});
 const seen=new Set();
 for(const c of cases){if(seen.has(c.id))errors.push(`id repetido: ${c.id}`);seen.add(c.id)}
 return {cases,errors};
}

// ───── execução ─────
// translate(src,{from,to,id}) -> string. Erro/timeout de um caso não
// derruba os outros: vira nota 0 e entra em `falhas`.
export async function evaluate(cases,translate,{includeDrafts=false,lang,timeoutMs=60000,onProgress}={}){
 const all=cases.filter(c=>!lang||c.from===lang||c.to===lang);
 const used=all.filter(c=>includeDrafts||c.revisadoPor);
 const skipped=all.filter(c=>!used.includes(c)).map(c=>c.id);
 const rows=[];
 for(const [i,c] of used.entries()){
  let hyp='',error=null,timer;
  try{
   hyp=await Promise.race([Promise.resolve().then(()=>translate(c.src,{from:c.from,to:c.to,id:c.id})),
    new Promise((_,rej)=>{timer=setTimeout(()=>rej(new Error(`timeout ${timeoutMs}ms`)),timeoutMs)})]);
   hyp=String(hyp??'');
  }catch(e){error=String(e?.message||e)}
  finally{clearTimeout(timer)}
  const ua=unicodeAudit(hyp);
  const g=c.glossary?glossaryConsistency([{src:c.src,tgt:hyp}],c.glossary):{ok:true,issues:[]};
  rows.push({id:c.id,from:c.from,to:c.to,hyp,error,
   chrf:error?0:round(chrF(hyp,c.ref)),exact:error?0:exactMatch(hyp,c.ref),
   empty:!hyp.trim(),
   glossaryOk:g.ok,glossaryIssues:g.issues.map(x=>x.term),
   unicodeOk:ua.ok,unicodeIssues:ua.issues,
   words:tokenizeWords(hyp).length});
  onProgress?.(i+1,used.length,c.id);}
 return {rows,skipped,summary:summarize(rows)};
}
export function summarize(rows=[]){
 const by={};
 for(const r of rows){const k=`${r.from}>${r.to}`;(by[k]??=[]).push(r)}
 const agg=rs=>({n:rs.length,
  chrf:round(mean(rs.map(r=>r.chrf))),exact:round(mean(rs.map(r=>r.exact))),
  glossaryOk:round(mean(rs.map(r=>r.glossaryOk?1:0))),
  unicodeOk:round(mean(rs.map(r=>r.unicodeOk?1:0))),
  empty:rs.filter(r=>r.empty).length,failed:rs.filter(r=>r.error).length});
 return {overall:agg(rows),perLanguage:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,agg(v)])),
  worst:[...rows].sort((a,b)=>a.chrf-b.chrf).slice(0,5).map(r=>({id:r.id,chrf:r.chrf}))};
}

// ───── baseline ─────
// Falha quando a nota CAI mais que `tolerance` (padrão 0,02 de chrF) ou
// quando glossário/Unicode pioram, ou quando aparece vazio/erro novo.
// Também falha se o conjunto de casos mudou muito (comparar maçã com
// laranja esconde regressão).
export function compareBaseline(base,current,{tolerance=0.02}={}){
 const problems=[],notes=[];
 const sets=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
 if(base.ids&&current.ids&&!sets(base.ids,current.ids))
  notes.push('o conjunto de casos mudou desde a linha de base: compare com cuidado (refaça a base com --salvar se foi de propósito)');
 const cmp=(label,b,c)=>{
  if(!b||!c){notes.push(`${label}: sem base para comparar`);return}
  const d=round(c.chrf-b.chrf);
  if(d<-tolerance)problems.push(`${label}: chrF caiu ${b.chrf} → ${c.chrf} (${d})`);
  if(c.glossaryOk<b.glossaryOk)problems.push(`${label}: glossário piorou ${b.glossaryOk} → ${c.glossaryOk}`);
  if(c.unicodeOk<b.unicodeOk)problems.push(`${label}: Unicode piorou ${b.unicodeOk} → ${c.unicodeOk}`);
  if(c.empty>b.empty)problems.push(`${label}: ${c.empty-b.empty} saída(s) vazia(s) nova(s)`);
  if(c.failed>b.failed)problems.push(`${label}: ${c.failed-b.failed} falha(s) nova(s)`);};
 cmp('geral',base.summary?.overall,current.summary?.overall);
 for(const k of Object.keys(current.summary?.perLanguage||{}))cmp(k,base.summary?.perLanguage?.[k],current.summary.perLanguage[k]);
 return {ok:!problems.length,problems,notes,
  delta:round((current.summary?.overall?.chrf??0)-(base.summary?.overall?.chrf??0))};
}
export const makeBaseline=(result,meta={})=>({version:1,savedAt:new Date().toISOString(),meta,
 ids:result.rows.map(r=>r.id),summary:result.summary});

// ───── relatório ─────
export function formatReport(result,cmp){
 const s=result.summary,L=[];
 L.push(`Casos avaliados: ${s.overall.n}${result.skipped.length?` (${result.skipped.length} rascunho(s) sem revisão de falante ficaram de fora)`:''}`);
 L.push(`chrF ${s.overall.chrf} · exato ${s.overall.exact} · glossário ${s.overall.glossaryOk} · Unicode ${s.overall.unicodeOk} · vazios ${s.overall.empty} · falhas ${s.overall.failed}`);
 for(const[k,v]of Object.entries(s.perLanguage))L.push(`  ${k}: n=${v.n} chrF ${v.chrf} exato ${v.exact}`);
 if(s.worst.length)L.push('Piores: '+s.worst.map(w=>`${w.id} (${w.chrf})`).join(', '));
 if(cmp){L.push(cmp.ok?`Contra a base: OK (Δ chrF ${cmp.delta})`:'Contra a base: REGRESSÃO');
  for(const p of cmp.problems)L.push('  ✗ '+p);for(const n of cmp.notes)L.push('  ! '+n);}
 return L.join('\n');
}

// ───── CLI ─────
async function main(argv){
 const {readFile,writeFile}=await import('node:fs/promises');
 const {pathToFileURL}=await import('node:url');
 const {resolve}=await import('node:path');
 const arg=(n,d)=>{const i=argv.indexOf('--'+n);return i<0?d:(argv[i+1]&&!argv[i+1].startsWith('--')?argv[i+1]:true)};
 const casesPath=arg('casos'),tradPath=arg('tradutor');
 if(!casesPath||!tradPath){console.error('uso: node avaliacao.js --casos casos.jsonl --tradutor ./tradutor.mjs [--baseline base.json] [--salvar] [--tolerancia 0.02] [--lang gn] [--incluir-rascunho] [--json]');return 2}
 const {cases,errors}=parseCases(await readFile(casesPath,'utf8'));
 if(errors.length){console.error('Casos inválidos:\n'+errors.join('\n'));return 2}
 const mod=await import(pathToFileURL(resolve(tradPath)).href);
 const translate=mod.default||mod.translate;
 if(typeof translate!=='function'){console.error('o módulo do tradutor precisa exportar uma função (default ou translate)');return 2}
 const result=await evaluate(cases,translate,{includeDrafts:!!arg('incluir-rascunho'),lang:arg('lang')});
 if(!result.rows.length){console.error('Nenhum caso revisado por falante para avaliar. Preencha "revisadoPor" nos casos ou use --incluir-rascunho só para testar o pipeline.');return 2}
 let cmp=null;const basePath=arg('baseline');
 if(basePath&&basePath!==true){
  if(arg('salvar')){await writeFile(basePath,JSON.stringify(makeBaseline(result,{casos:casesPath}),null,1));console.log(`Linha de base salva em ${basePath}`)}
  else{let base;try{base=JSON.parse(await readFile(basePath,'utf8'))}catch{console.error(`não consegui ler a base ${basePath} (use --salvar para criar)`);return 2}
   cmp=compareBaseline(base,makeBaseline(result),{tolerance:Number(arg('tolerancia',0.02))});}}
 console.log(arg('json')?JSON.stringify({summary:result.summary,cmp,rows:result.rows},null,1):formatReport(result,cmp));
 return cmp&&!cmp.ok?1:0;
}
if(typeof process!=='undefined'&&process.argv?.[1]&&import.meta.url===new URL('file://'+process.argv[1].replace(/\\/g,'/')).href){
 main(process.argv.slice(2)).then(c=>{process.exitCode=c},e=>{console.error(e);process.exitCode=2});
}
