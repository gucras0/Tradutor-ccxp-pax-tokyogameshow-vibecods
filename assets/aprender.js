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
 `Você é um professor paciente ensinando em ${language||'português brasileiro'}.`,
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
export function recordNode(graph,{title,status='aprendendo',topic=''}={}){
 const name=clean(title);if(!name)return graph;
 const id='no-'+name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const existing=graph.nodes.find(n=>n.id===id);
 if(existing){existing.status=status;existing.updatedAt=Date.now()}
 else graph.nodes.push({id,title:name,status,topic:clean(topic),updatedAt:Date.now()});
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
