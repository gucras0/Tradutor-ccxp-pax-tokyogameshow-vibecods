// Aprender com o livro (ideia do LearnHarness que roda no GitHub Pages):
// a IA da pessoa, com a chave dela, primeiro descobre onde o entendimento
// para, depois ensina passo a passo — prever, explicar, conferir — com
// prática separada. O grafo do que foi aprendido fica no IndexedDB deste
// navegador, para exportar/importar e continuar depois. Nada sai do
// aparelho além da conversa com a IA que a própria pessoa escolheu.
export const GRAPH_FORMAT='tradutor-grafo-aprendizado-v1';
const DB='tradutor-aprender',STORE='grafo',KEY='atual';
const clean=s=>String(s||'').trim();
export function parseLearnJson(text){
 const raw=String(text||'').replace(/```(?:json)?/gi,'').trim();
 const start=raw.indexOf('{'),end=raw.lastIndexOf('}');
 if(start<0||end<=start)throw new Error('A IA não devolveu o passo em JSON. Tente de novo.');
 return JSON.parse(raw.slice(start,end+1));
}
const base=({topic,goal,language,bookText,sources,graph})=>[
 `Você é um professor paciente ensinando em ${language||'português brasileiro'}. Ensine nessa língua mesmo se o livro estiver em outra; termos do livro ficam no original, explicados na língua da pessoa.`,
 `Tema: ${topic||'o livro enviado'}. Objetivo da pessoa: ${goal||'entender de verdade, no ritmo dela'}.`,
 'Nada de aula expositiva longa: um passo de cada vez, linguagem de gente, sem humilhar quem erra.',
 (sources?.length||bookText)?`Use SOMENTE as fontes abaixo (livros subidos, referências e biblioteca local da pessoa). Não invente o que não está nelas. Cite a fonte em cada explicação no formato [nome do arquivo, p. N] quando houver página, ou [nome do arquivo] com um trecho curto entre aspas.\n\nFONTES:\n${(sources?.length?sources:[{name:'livro enviado',text:bookText}]).map(f=>`### ${f.name}\n${String(f.text||'').slice(0,30000)}`).join('\n\n').slice(0,60000)}`:'Sem livro enviado: ensine pelo tema, dizendo quando algo for incerto.',
 graph?.nodes?.length?`O que a pessoa já aprendeu (grafo local): ${graph.nodes.map(n=>`${n.title} (${n.status})`).join('; ')}.`:'',
].filter(Boolean).join('\n');
export function buildDiagnosticPrompt(ctx){
 return `${base(ctx)}\n\nPrimeiro descubra onde o entendimento para. Responda SÓ JSON:\n{"nivel":"resumo curto do ponto de partida provável","perguntas":["pergunta 1","pergunta 2","pergunta 3"]}\nTrês perguntas curtas, da mais básica à mais difícil, que revelem o que a pessoa já sabe.`;
}
export function buildPlanPrompt(ctx,answers){
 return `${base(ctx)}\n\nRespostas do diagnóstico:\n${answers}\n\nMonte o caminho a partir daí. Responda SÓ JSON:\n{"nivel":"onde o entendimento para, em uma frase","passos":[{"titulo":"nome curto do conceito do livro","fonte":"arquivo e página/trecho de onde o conceito vem","pergunta":"pergunta para a pessoa prever antes da explicação"}]}\nDe 3 a 6 passos, em ordem, cada um um conceito só.`;
}
export function buildExplainPrompt(ctx,step,prediction){
 return `${base(ctx)}\n\nPasso atual: ${step.titulo}. Pergunta feita: ${step.pergunta}\nPrevisão da pessoa: ${prediction}\n\nResponda SÓ JSON:\n{"explicacao":"reaja à previsão com respeito e explique o conceito em poucas frases, com um exemplo e a citação [arquivo, p. N] ou trecho curto","conferir":"uma pergunta curta para conferir se entendeu"}`;
}
export function buildCheckPrompt(ctx,step,answer){
 return `${base(ctx)}\n\nPasso: ${step.titulo}. Explicação dada: ${step.explicacao||''}\nPergunta de conferência: ${step.conferir||''}\nResposta da pessoa: ${answer}\n\nResponda SÓ JSON:\n{"entendeu":true,"retorno":"retorno curto e honesto; se não entendeu, explique de outro jeito, sem repetir igual"}`;
}
export function buildPracticePrompt(ctx,step){
 return `${base(ctx)}\n\nPrática separada do passo "${step.titulo}" (explicação: ${step.explicacao||''}).\nResponda SÓ JSON:\n{"exercicio":"um exercício novo, diferente do exemplo da explicação","gabarito":"resposta esperada, curta"}`;
}
export function buildPracticeCheckPrompt(ctx,step,answer){
 return `${base(ctx)}\n\nExercício de prática: ${step.exercicio||''}\nGabarito esperado: ${step.gabarito||''}\nResposta da pessoa: ${answer}\n\nResponda SÓ JSON:\n{"acertou":true,"retorno":"retorno curto; mostre onde acertou ou onde tropeçou"}`;
}
export function createGraph(){return {format:GRAPH_FORMAT,nodes:[],edges:[],updatedAt:Date.now()}}
export function recordNode(graph,{title,status='aprendendo',topic='',ease,intervalDays,repetitions,dueAt,lastGrade,reviewedAt,stability,difficulty,retrievability}={}){
 const name=clean(title);if(!name)return graph;
 const id='no-'+name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const existing=graph.nodes.find(n=>n.id===id);
 if(existing){existing.status=status;existing.updatedAt=Date.now();for(const [k,v] of Object.entries({ease,intervalDays,repetitions,dueAt,lastGrade,reviewedAt,stability,difficulty,retrievability}))if(v!=null)existing[k]=v}
 else graph.nodes.push({id,title:name,status,topic:clean(topic),updatedAt:Date.now(),...(ease!=null?{ease,intervalDays,repetitions,dueAt,lastGrade,reviewedAt,stability,difficulty,retrievability}:{})});
 graph.updatedAt=Date.now();return graph;
}
export function linkNodes(graph,fromTitle,toTitle){
 const find=t=>graph.nodes.find(n=>n.title===clean(t));
 const a=find(fromTitle),b=find(toTitle);
 if(a&&b&&a.id!==b.id&&!graph.edges.some(e=>e.from===a.id&&e.to===b.id))graph.edges.push({from:a.id,to:b.id});
 return graph;
}
export function exportGraph(graph){return JSON.stringify({...graph,format:GRAPH_FORMAT,exportedAt:new Date().toISOString()},null,2)}
export function parseGraphImport(json){
 const data=typeof json==='string'?JSON.parse(json):json;
 if(!data||data.format!==GRAPH_FORMAT||!Array.isArray(data.nodes))throw new Error('Arquivo não é um grafo de aprendizado do Tradutor.');
 const graph=createGraph();
 for(const n of data.nodes)if(n?.title)recordNode(graph,n);
 const byId=new Map((data.nodes||[]).map(n=>[n.id,n.title]));
 for(const e of data.edges||[])linkNodes(graph,byId.get(e.from),byId.get(e.to));
 return graph;
}
export function mergeGraph(a,b){
 const graph=createGraph();
 for(const n of [...(a?.nodes||[]),...(b?.nodes||[])])recordNode(graph,n);
 const titles=new Map([...(a?.nodes||[]),...(b?.nodes||[])].map(n=>[n.id,n.title]));
 for(const e of [...(a?.edges||[]),...(b?.edges||[])])linkNodes(graph,titles.get(e.from),titles.get(e.to));
 return graph;
}
function openDb(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined')return reject(new Error('IndexedDB indisponível neste navegador.'));
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}
async function tx(mode,fn){
 const db=await openDb();
 try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode);const r=fn(t.objectStore(STORE));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
 finally{db.close()}
}
export const graphStore={
 load:async()=>{const g=await tx('readonly',s=>s.get(KEY));return g&&Array.isArray(g.nodes)?g:createGraph()},
 save:graph=>tx('readwrite',s=>s.put(graph,KEY)),
 clear:()=>tx('readwrite',s=>s.delete(KEY)),
};

// Revisão espaçada (SM-2 simplificado): conceito aprendido volta antes de
// a pessoa esquecer. Nota 0=esqueci, 1=difícil, 2=bom, 3=fácil.
const DAY=86400000;
export function scheduleReview(graph,title,grade,now=Date.now()){
 recordNode(graph,{title,status:grade>0?'aprendido':'aprendendo'});
 const n=graph.nodes.find(x=>x.title===clean(title));if(!n)return graph;
 n.ease=n.ease||2.5;n.repetitions=n.repetitions||0;n.intervalDays=n.intervalDays||0;
 if(grade===0){n.repetitions=0;n.intervalDays=0;n.ease=Math.max(1.3,n.ease-0.2)}
 else{
  n.repetitions++;
  n.intervalDays=n.repetitions===1?1:n.repetitions===2?6:Math.round(n.intervalDays*(grade===1?1.2:grade===3?n.ease*1.3:n.ease));
  n.ease=Math.max(1.3,Math.min(2.8,n.ease+(grade===3?0.1:grade===1?-0.15:0)));
 }
 // FSRS simplificado: estabilidade (dias p/ lembrar ~90%), dificuldade 1-10.
 const elapsed=n.reviewedAt?Math.max(0,(now-n.reviewedAt)/DAY):0;
 n.stability=n.stability||0.4;
 n.difficulty=Math.max(1,Math.min(10,(n.difficulty||5)+(grade===0?1.2:grade===1?0.4:grade===3?-0.6:-0.1)));
 n.retrievability=elapsed?Math.pow(1+elapsed/(9*n.stability),-1):1;
 n.stability=grade===0?Math.max(0.4,n.stability*0.35):Math.max(0.5,n.stability*(grade===1?1.25:grade===3?2.6:1.9)*(11-n.difficulty)/6);
 n.intervalDays=grade===0?0:Math.max(1,Math.round(n.stability));
 n.lastGrade=grade;n.reviewedAt=now;n.dueAt=now+n.intervalDays*DAY;
 graph.updatedAt=now;return graph;
}
export function dueNodes(graph,now=Date.now()){
 return (graph?.nodes||[]).filter(n=>n.dueAt&&n.dueAt<=now).sort((a,b)=>a.dueAt-b.dueAt);
}
export function nextDue(graph,now=Date.now()){
 const future=(graph?.nodes||[]).filter(n=>n.dueAt&&n.dueAt>now).sort((a,b)=>a.dueAt-b.dueAt);
 return future[0]?.dueAt||null;
}
// Flashcards dos passos/conceitos: frente pergunta, verso explicação+fonte.
export function makeFlashcards(passos=[],graph=null){
 const cards=[];
 for(const s of passos||[])if(s?.titulo)cards.push({front:s.pergunta||s.titulo,back:[s.explicacao||s.titulo,s.fonte?`Fonte: ${s.fonte}`:''].filter(Boolean).join('\n'),tags:['tradutor-aprender']});
 if(!cards.length)for(const n of graph?.nodes||[])cards.push({front:`O que é ${n.title}?`,back:`${n.title} — ${n.status}${n.topic?` (${n.topic})`:''}`,tags:['tradutor-aprender']});
 return cards;
}
export function exportFlashcardsTsv(cards){
 const esc=s=>String(s||'').replace(/\t/g,' ').replace(/\r?\n/g,'<br>');
 return cards.map(c=>[esc(c.front),esc(c.back),(c.tags||[]).join(' ')].join('\t')).join('\n')+'\n';
}
export function exportFlashcardsJson(cards){return JSON.stringify({format:'tradutor-flashcards-v1',exportedAt:new Date().toISOString(),cards},null,2)}
// Modo prova: só prática, sem explicação, nota por capítulo/conceito.
export function buildExamPrompt(ctx,passos=[]){
 const chapters=(passos||[]).map(s=>s.titulo).filter(Boolean);
 return `${base(ctx)}\n\nModo prova: sem ensinar, só perguntar. Capítulos/conceitos: ${chapters.join('; ')||ctx.topic||'o livro'}.\nResponda SÓ JSON:\n{"perguntas":[{"capitulo":"nome do capítulo/conceito","pergunta":"pergunta de prova","gabarito":"resposta esperada curta"}]}\nUma ou duas perguntas por capítulo, no máximo 10.`;
}
export function buildExamCheckPrompt(ctx,perguntas,answers){
 return `${base(ctx)}\n\nCorrija a prova com honestidade, sem humilhar.\nPerguntas e gabaritos: ${JSON.stringify(perguntas)}\nRespostas da pessoa: ${answers}\nResponda SÓ JSON:\n{"resultados":[{"capitulo":"capítulo","acertou":true,"retorno":"curto"}],"resumo":"uma frase"}`;
}
export function scoreExam(resultados=[]){
 const byChapter={};let hits=0;
 for(const r of resultados){const c=r.capitulo||'geral';byChapter[c]=byChapter[c]||{acertos:0,total:0};byChapter[c].total++;if(r.acertou){byChapter[c].acertos++;hits++}}
 for(const c of Object.values(byChapter))c.nota=c.total?Math.round(10*c.acertos/c.total*10)/10:0;
 return {acertos:hits,total:resultados.length,nota:resultados.length?Math.round(10*hits/resultados.length*10)/10:0,porCapitulo:byChapter};
}
// Citação clicável: [arquivo, p. N] ou [arquivo] "trecho".
export function parseCitations(text){
 const out=[],re=/\[([^\],]+?)(?:,\s*p\.\s*(\d+))?\]/g;let m;
 while((m=re.exec(String(text||''))))out.push({raw:m[0],file:m[1].trim(),page:m[2]?Number(m[2]):null});
 return out;
}
export function findExcerpt(sources,citation){
 const src=(sources||[]).find(s=>s.name===citation.file||s.name.startsWith(citation.file)||citation.file.startsWith(s.name.replace(/ \(biblioteca local\)$/,'')));
 if(!src)return null;
 const text=String(src.text||'');
 if(citation.page){
  const marker=`[p. ${citation.page}]`,i=text.indexOf(marker);
  if(i>=0){const rest=text.slice(i+marker.length);const next=rest.search(/\n\[p\. \d+\]/);return {file:src.name,page:citation.page,excerpt:rest.slice(0,next>=0?next:1200).trim().slice(0,1200)}}
 }
 return {file:src.name,page:citation.page||null,excerpt:text.slice(0,1200).trim()};
}
// Mapa do grafo: posições determinísticas em círculo, para SVG clicável.
export function layoutGraph(graph,width=320,height=220){
 const nodes=graph?.nodes||[],cx=width/2,cy=height/2,r=Math.max(40,Math.min(cx,cy)-34);
 return nodes.map((n,i)=>{
  if(nodes.length===1)return {...n,x:cx,y:cy};
  const a=2*Math.PI*i/nodes.length-Math.PI/2;
  return {...n,x:Math.round(cx+r*Math.cos(a)),y:Math.round(cy+r*Math.sin(a))};
 });
}
// Sessão para continuar de onde parou: sem chave, sem fontes inteiras.
export function serializeSession(L,extra={}){
 const {phase,perguntas,respostas,nivel,passos,passo,previsao,resposta,retorno,exam}=L||{};
 return {format:'tradutor-aprender-sessao-v1',savedAt:Date.now(),phase,perguntas,respostas,nivel,passos,passo,previsao,resposta,retorno,exam:exam||null,...extra};
}
export function parseSession(data){
 if(!data||data.format!=='tradutor-aprender-sessao-v1'||!Array.isArray(data.passos))return null;
 return data;
}
export const sessionStore={
 load:async()=>parseSession(await tx('readonly',s=>s.get('sessao'))),
 save:session=>tx('readwrite',s=>s.put(session,'sessao')),
 clear:()=>tx('readwrite',s=>s.delete('sessao')),
};
