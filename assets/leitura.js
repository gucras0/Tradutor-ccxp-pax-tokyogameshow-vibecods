// Leitura ao tocar, dicionário do livro, impressão A4 frente e verso e
// projeto em arquivo único. Tudo local: glossário manda (livro oficial
// acima de tudo), memória é reserva, nada sai do aparelho sem a pessoa
// baixar e compartilhar o arquivo ela mesma.
import {stripSecretsDeep} from './saidas.js?v=1.1.428';
export const PROJECT_FORMAT='tradutor-projeto-v1';
export const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const escapeHtml=s=>String(s||'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=t=>String(t||'').replace(/<!--\s*página\s*\d+\s*-->/gi,'').replace(/^#{1,6}\s+/gm,'').trim();
export const paragraphs=t=>clean(t).split(/\n\s*\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
export const sentences=t=>clean(t).replace(/\s+/g,' ').match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g)?.map(s=>s.trim()).filter(Boolean)||[];
// Pares original × tradução por parágrafo (mesma contagem) ou por parte.
export function alignedPairs(project){
 const pairs=[];
 for(const part of project?.parts||[]){
  const a=paragraphs(part.source),b=paragraphs(part.translation);
  if(a.length&&a.length===b.length)a.forEach((source,i)=>pairs.push({source,translation:b[i],page:part.start}));
  else if(part.source||part.translation)pairs.push({source:clean(part.source).replace(/\s+/g,' '),translation:clean(part.translation).replace(/\s+/g,' '),page:part.start});
 }
 return pairs;
}
const contains=(text,term)=>term&&norm(text).includes(norm(term));
// Toque numa palavra/frase: glossário primeiro (prioritário), depois
// memória, depois o par de frases onde ela aparece.
export function lookupTerm(word,{glossary=[],memory=[],pairs=[]}={}){
 const q=norm(word).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');
 if(!q)return null;
 const term=(glossary||[]).find(g=>norm(g.original)===q||norm(g.translation)===q)
  ||(glossary||[]).find(g=>contains(g.original,q)||contains(g.translation,q));
 const pair=pairs.find(p=>contains(p.translation,q)||contains(p.source,q));
 const seg=(memory||[]).find(s=>contains(s.translation,q)||contains(s.source,q));
 if(!term&&!pair&&!seg)return {word:q,found:false,source:'nada',examples:[]};
 return {word:q,found:true,
  original:term?.original||'',translation:term?.translation||'',
  termSource:term?.source||'',forbidden:term?.forbidden||[],
  source:term?'glossário':seg?'memória':'livro',
  examples:[pair?{source:pair.source,translation:pair.translation,page:pair.page}:null,
   seg?{source:seg.source,translation:seg.translation}:null].filter(Boolean)};
}
// Dicionário do livro: verbete por termo do glossário, com exemplos do
// próprio livro (frase original + frase traduzida onde o termo aparece).
export function buildDictionary(project,{maxExamples=3}={}){
 const pairs=alignedPairs(project);
 const originalSentences=(project?.pages||[]).flatMap(p=>sentences(p));
 return (project?.glossary||[]).map(term=>{
  const examples=[];
  for(const p of pairs){
   if(examples.length>=maxExamples)break;
   if(contains(p.source,term.original)||contains(p.translation,term.translation))
    examples.push({source:p.source,translation:p.translation,page:p.page});
  }
  if(!examples.length)for(const s of originalSentences){
   if(examples.length>=maxExamples)break;
   if(contains(s,term.original))examples.push({source:s,translation:''});
  }
  const count=(text,t)=>t?norm(text).split(norm(t)).length-1:0;
  const allSource=(project?.pages||[]).join('\n'),allTranslation=(project?.parts||[]).map(p=>p.translation||'').join('\n');
  return {original:term.original,translation:term.translation,source:term.source||'',
   forbidden:term.forbidden||[],occurrences:count(allSource,term.original),
   translatedCount:count(allTranslation,term.translation),examples};
 }).sort((a,b)=>norm(a.original).localeCompare(norm(b.original)));
}
export function dictionaryMarkdown(entries,{title='Dicionário do livro'}={}){
 const lines=[`# ${title}`,'','Verbetes do glossário, com exemplos do próprio livro. O livro oficial manda: onde um verbete conflitar com ele, vale o livro.',''];
 for(const e of entries){
  lines.push(`## ${e.original} = ${e.translation}`,'',
   `- Aparece ${e.occurrences}x no original, ${e.translatedCount}x na tradução.`,
   ...(e.source?[`- Fonte do termo: ${e.source}`]:[]),
   ...(e.forbidden.length?[`- Não usar: ${e.forbidden.join(', ')}`]:[]),'');
  for(const ex of e.examples)lines.push(`> ${ex.source}`,...(ex.translation?[`> ${ex.translation}`]:[]),'');
 }
 return lines.join('\n');
}
// Impressão A4 frente e verso: margem interna maior (encadernar),
// espelhada :left/:right, capítulo em página nova, número de página.
// lang do caderno = língua do livro traduzido (alvo do projeto), não
// pt-BR fixo: aceita código (en, gn, pt-BR) ou nome (English, guarani,
// português brasileiro); nome/código estranho cai no pt-BR seguro.
const PRINT_LANG_NAMES={'portugues brasileiro':'pt-BR','portugues':'pt-BR',english:'en',ingles:'en',
 espanol:'es',espanhol:'es',francais:'fr',frances:'fr',deutsch:'de',alemao:'de',italiano:'it',
 guarani:'gn',hebraico:'he',hebrew:'he',arabe:'ar',persa:'fa',japones:'ja',coreano:'ko',
 chines:'zh-CN',russo:'ru',ucraniano:'uk',holandes:'nl',nederlands:'nl',polones:'pl',
 sueco:'sv',dinamarques:'da',indonesio:'id',esperanto:'eo',turco:'tr',vietnamita:'vi',
 tailandes:'th',hindi:'hi',irlandes:'ga',javanês:'jv',javanes:'jv',afrikaans:'af',urdu:'ur',pashto:'ps',sindhi:'sd',panjabi:'pa',punjabi:'pa',saraiki:'skr',brahui:'brh',hindko:'hnd',khowar:'khw',balti:'bft',shina:'scl'};
export function printLang(lang){
 const raw=String(lang||'').trim();
 if(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(raw))return raw;
 return PRINT_LANG_NAMES[norm(raw)]||'pt-BR';
}
export function printHtml({title='Livro traduzido',chapters=[],gutterMm=25,outsideMm=15,topMm=18,bottomMm=18,fontPt=11,duplex=true,lang='',language='',targetLanguage=''}={}){
 const g=Math.min(40,Math.max(15,Number(gutterMm)||25)),o=Math.min(30,Math.max(10,Number(outsideMm)||15));
 const bookLang=printLang(lang||language||targetLanguage);
 // Conteúdo do livro é notranslate: embutido na página, nem o Google
 // nem o dicionário da interface retraduzem o livro já traduzido.
 const body=(chapters||[]).map((ch,i)=>`<section class="chapter notranslate" translate="no"><h2 dir="auto">${escapeHtml(ch.title||`Capítulo ${i+1}`)}</h2>${paragraphs(ch.text||'').map(p=>`<p dir="auto">${escapeHtml(p)}</p>`).join('')}</section>`).join('\n');
 const rtl=/^(ar|fa|he|ur|ps|sd|skr|pnb|brh|hnd|khw|bft|scl)(-|$)/.test(bookLang);
 return `<!doctype html><html lang="${bookLang}" dir="${rtl?'rtl':'ltr'}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
@page{size:A4;margin:${topMm}mm ${o}mm ${bottomMm}mm ${g}mm;@bottom-center{content:counter(page);font-size:9pt}}
${duplex?`@page:left{margin:${topMm}mm ${g}mm ${bottomMm}mm ${o}mm}
@page:right{margin:${topMm}mm ${o}mm ${bottomMm}mm ${g}mm}`:''}
body{font-family:Georgia,serif;font-size:${fontPt}pt;line-height:1.5;color:#111}
h1{text-align:center;margin-top:30mm}h2{break-before:page;margin:0 0 6mm}
.chapter:first-of-type h2{break-before:auto}p{text-align:justify;hyphens:auto;margin:0 0 3mm}
.note{border:1px solid #999;padding:4mm;font-size:9.5pt}
@media print{.note{display:none}}
</style></head><body><h1 class="notranslate" translate="no">${escapeHtml(title)}</h1>
<p class="note">Imprimir em A4, frente e verso${duplex?', virando na borda longa':''}. Margem interna de ${g} mm para encadernar (espiral, brochura ou grampeado), externa de ${o} mm. Confira a primeira folha antes de imprimir tudo.</p>
${body}</body></html>`;
}
// Projeto em arquivo único para outra pessoa continuar: livro (partes,
// páginas, glossário), memória, biblioteca e escolhas. Sem chave de API,
// sem imagens/fonte embutidas (peso), com aviso de que contém o texto.
export function exportProjectBundle({project=null,memory=[],library=[],annotations=[],type='livro',source='',target='',formats=[]}={}){
 const stripProject=project?stripSecretsDeep({...project,
  layoutPages:(project.layoutPages||[]).map(p=>({...p,images:[],fontFiles:undefined}))}):null;
 return JSON.stringify({format:PROJECT_FORMAT,exportedAt:new Date().toISOString(),
  aviso:'Este arquivo contém o texto do livro, o glossário, a memória e a biblioteca. Compartilhe só com quem pode ler esse livro. Não contém chave de API.',
  type,source,target,formats,project:stripProject,
  memory:stripSecretsDeep((memory||[]).filter(s=>s?.source&&s?.translation)),
  library:stripSecretsDeep((library||[]).filter(i=>i?.name&&typeof i.text==='string')),
  annotations:stripSecretsDeep((annotations||[]).filter(a=>a?.excerpt&&a?.comment))},null,2);
}
export function parseProjectBundle(json){
 const data=typeof json==='string'?JSON.parse(json):json;
 if(!data||data.format!==PROJECT_FORMAT)throw new Error('Arquivo não é um projeto do Tradutor.');
 if(data.project&&!Array.isArray(data.project.parts))throw new Error('Projeto sem partes: arquivo incompleto.');
 const cleanProject=data.project?{...data.project}:null;
 if(cleanProject){delete cleanProject.apiKey;delete cleanProject.key}
 return {type:data.type||'livro',source:data.source||'',target:data.target||'',
  formats:Array.isArray(data.formats)?data.formats:[],project:cleanProject,
  memory:(data.memory||[]).filter(s=>s?.source&&s?.translation),
  library:(data.library||[]).filter(i=>i?.name&&typeof i.text==='string'),
  annotations:(data.annotations||[]).filter(a=>a?.excerpt&&a?.comment)};
}

// Anotações de revisão (tipo Plannotator, no navegador): marcar trecho,
// comentar, e mandar todas as notas abertas para a IA corrigir de uma
// vez. Ficam neste aparelho; exportar/importar em arquivo.
export const ANNOTATION_FORMAT='tradutor-anotacoes-v1';
export function makeAnnotation({excerpt='',comment='',kind='erro',page=null}={}){
 const cleanExcerpt=String(excerpt||'').trim(),cleanComment=String(comment||'').trim();
 if(!cleanExcerpt)throw new Error('Marque um trecho primeiro: selecione o texto ou cole o trecho.');
 if(!cleanComment)throw new Error('Escreva o comentário da anotação.');
 let h=5381;const s=cleanExcerpt+'\n'+cleanComment+'\n'+Date.now();
 for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;
 return {id:'nota-'+h.toString(36),excerpt:cleanExcerpt,comment:cleanComment,
  kind:['erro','termo','estilo','duvida'].includes(kind)?kind:'erro',
  page:page||null,status:'aberta',createdAt:Date.now(),correction:''};
}
export function exportAnnotations(annotations){
 return JSON.stringify({format:ANNOTATION_FORMAT,exportedAt:new Date().toISOString(),annotations},null,2);
}
export function parseAnnotationsImport(json){
 const data=typeof json==='string'?JSON.parse(json):json;
 if(!data||data.format!==ANNOTATION_FORMAT||!Array.isArray(data.annotations))
  throw new Error('Arquivo não é de anotações do Tradutor.');
 return data.annotations.filter(a=>a?.excerpt&&a?.comment)
  .map(a=>({...makeAnnotation(a),id:a.id||makeAnnotation(a).id,status:a.status||'aberta',correction:a.correction||''}));
}
export function annotationsMarkdown(annotations){
 const lines=['# Anotações de revisão',''];
 for(const a of annotations)lines.push(`## [${a.kind}] ${a.status}${a.page?` · p. ${a.page}`:''}`,'',
  `> ${a.excerpt}`,'',a.comment,...(a.correction?['',`Correção aplicada: ${a.correction}`]:[]),'');
 return lines.join('\n');
}
// Uma chamada só: todas as notas abertas, glossário mandando, resposta
// em JSON com o trecho corrigido inteiro para trocar no livro.
export function buildAnnotationFixPrompt(project,annotations){
 const open=(annotations||[]).filter(a=>a.status!=='resolvida');
 const glossary=(project?.glossary||[]).map(g=>`${g.original} = ${g.translation}${g.forbidden?.length?` (não usar: ${g.forbidden.join(', ')})`:''}`).join('\n');
 return `Corrija os trechos traduzidos abaixo seguindo as anotações de revisão. Uma correção por anotação, sem resumir, sem inventar termo: o glossário manda e, onde conflitar com o livro oficial traduzido, vale o livro oficial. Mantenha números, nomes, dados de jogo e marcadores.\n\nGlossário:\n${glossary||'(sem glossário)'}\n\nAnotações:\n${open.map(a=>`- id: ${a.id}\n  tipo: ${a.kind}\n  trecho: ${JSON.stringify(a.excerpt)}\n  comentário: ${a.comment}`).join('\n')}\n\nResponda só com JSON válido, neste formato: [{"id":"nota-...","corrected":"trecho inteiro corrigido"}]`;
}
export function parseAnnotationFixes(text){
 const raw=String(text||'').replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 const start=raw.indexOf('['),end=raw.lastIndexOf(']');
 if(start<0||end<start)throw new Error('A IA não respondeu as correções em JSON. Tente de novo.');
 const data=JSON.parse(raw.slice(start,end+1));
 if(!Array.isArray(data))throw new Error('Correções da IA em formato inesperado.');
 return data.filter(f=>f?.id&&typeof f.corrected==='string'&&f.corrected.trim());
}
// Aplica cada correção trocando o trecho exato na tradução; trecho não
// achado fica aberto e contado, nunca some em silêncio.
export function applyAnnotationFixes(project,annotations,fixes){
 const byId=new Map(fixes.map(f=>[f.id,f.corrected]));
 let applied=0,missing=0;
 for(const a of annotations||[]){
  const corrected=byId.get(a.id);
  if(!corrected||a.status==='resolvida')continue;
  let done=false;
  for(const part of project?.parts||[]){
   if(part.translation&&part.translation.includes(a.excerpt)){
    part.translation=part.translation.replace(a.excerpt,corrected);done=true;break;
   }
  }
  if(done){a.status='resolvida';a.correction=corrected;applied++}
  else missing++;
 }
 return {applied,missing};
}
