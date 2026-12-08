// Partida ao vivo: enquanto o livro traduz, as agentes da escola
// constroem um prédio camada a camada, conversam e reclamam (humor
// leve) dos programadores e do Elon Musk. É encenação local, sem
// chamada de IA extra e sem gastar a chave da pessoa: o progresso
// real da tradução é que levanta a obra. Sessão gravável, replay em
// timelapse e câmera que aprende com o feedback de quem assiste.
import {createVoxelWorld,voxelBlueprint,applyVoxelOps,playersFromCodes,deliriumLine,drawVoxels,serializeVoxelWorld,apiPlayerCode,personalityFor,trackPlayTime,dailyDiaryEntry,mergeDailyDiary,formatPlayTime,streamerChannels,ADAMASTOR_EXAMPLE,worldFromApiHash,parseTeacherParams,createAutomaton,stepAutomaton,automatonVoxels} from './voxel.js?v=labs37';
export const MATCH_AGENTS=[
 ['gemini','Gemini','#4285f4'],['chatgpt','ChatGPT','#10a37f'],
 ['nvidia','NVIDIA','#76b900'],['claude','Claude','#d97757'],
 ['grok','Grok','#8e9aaf'],['deepseek','DeepSeek','#4d6bfe'],
 ['qwen','Qwen','#6c3ce9'],['kimi','Kimi','#00b4a2'],
 ['glm','GLM','#3859ff'],['breeze','Breeze','#e8590c'],
 ['taide','TAIDE','#c2255c']];
export const CAMERA_MODES=['cinema','orbita','grua','close','topo','isometrico','mosca'];
export const CAMERA_LABELS={cinema:'Cinema',orbita:'Órbita',grua:'Grua',close:'Close na camada',topo:'Vista de cima',isometrico:'Isométrico (mapa)',mosca:'Mosca (voando)'};
// Falas de encenação: humor leve, sem ofensa a pessoa comum. Quem
// assiste sabe que é teatro das agentes, não transcrição de IA real.
export const MATCH_LINES={
 planejar:['Planta na mão: glossário manda, achismo não entra na obra.',
  'Programador chamou de “só um ajustezinho”. A gente conhece esse filme.',
  'Se o Elon visse esse andaime, queria lançar o prédio em órbita. Calma, Elon.'],
 traduzir:['Camada subindo: termo do livro oficial, sem inventar palavra.',
  'Traduzindo e assentando bloco. Quem fez esse PDF merece um café e uma conversa.',
  'O foguete do Elon pousa de ré; nossa tradução pousa no glossário.'],
 auditar:['Auditoria: conferindo se algum termo fugiu pela janela.',
  'Programador jura que testou. A auditoria sorri e abre o relatório.',
  'Nem o Elon escapa de revisão: até foguete tem checklist.'],
 corrigir:['Correção gentil: errou, aprende, não apanha. Reforço positivo no acerto.',
  'Loop verificar-corrigir: o programador chama de retrabalho, a gente chama de escola.',
  'Se fosse rede social do Elon, isso aqui já tinha mudado de nome três vezes.'],
 pronto:['Parte pronta: coraçãozinho, nota musical e próxima camada.',
  'Obra de pé e livro andando. Programador nenhum foi ferido nesta tradução.'],
 espera:['Enquanto a IA pensa, a gente conversa: quem inventou o prazo de ontem?',
  'Esperando a resposta… o Elon já teria postado um meme. A gente espera com classe.',
  'Câimbra de brainfly não: pausa, água imaginária e reforço positivo.']};
const pick=(arr,n)=>arr[Math.abs(n)%arr.length];
// Cada IA tem um código único nesta sessão e diz o código sempre
// que fala: prefixo do nome + sufixo da semente da sessão. Outra
// sessão, outro código; nenhuma IA repete o código da outra.
export function sessionCodes(seed=`${Date.now()}-${Math.random()}`){
 const seen=new Set();
 return MATCH_AGENTS.map(([,name])=>{
  let h=2166136261;const s=`${seed}|${name}`;
  for(let j=0;j<s.length;j++){h^=s.charCodeAt(j);h=Math.imul(h,16777619)}
  let code;do{h=Math.imul(h^h>>>15,2246822519);h^=h>>>13;
   code=`${name.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()}-${(h>>>0).toString(36).toUpperCase().padStart(6,'0').slice(-6)}`;
  }while(seen.has(code));seen.add(code);return code;});
}
export function createMatch(seed){
 const codes=sessionCodes(seed);
 return {seed:seed||'sessao',codes,players:playersFromCodes(MATCH_AGENTS,codes),world:createVoxelWorld(),
  blueprint:voxelBlueprint(),enabled:true,
  blocks:[],chat:[],events:[],tick:0,layer:0,agent:0,phase:'planejar',done:false,startedAt:Date.now(),lastAt:Date.now(),automaton:createAutomaton({seed:12345})};
}
// Partida começa ao colar a API: cada API colada entra como
// jogadora (usuário = código único). Obra só com livro.
export const API_PLAYERS={gemini:'Gemini',chatgpt:'ChatGPT',nvidia:'NVIDIA',
 claude:'Claude',xai:'Grok',deepseek:'DeepSeek',qwen:'Qwen',kimi:'Kimi',
 glm:'GLM',breeze:'Breeze',taide:'TAIDE',mistral:'Mistral',groq:'Groq',
 openrouter:'OpenRouter',watson:'Watson',muse:'Muse',custom:'Custom'};
export function joinApiPlayer(match,provider,now=Date.now()){
 if(!match||match.enabled===false)return null;
 const name=API_PLAYERS[provider]||provider;
 let player=match.players.find(pl=>pl.name===name);
 const wasJoined=!!(player?.joined&&player?.online);
 if(!player){
  const code=apiPlayerCode(name,match.seed);
  player={username:code,code,name,color:'#f4c542',online:true,joined:true,placed:0,
   position:{x:2+match.players.length*2,y:1,z:19},personality:personalityFor(name,code)};
  match.players.push(player);match.codes.push(code);
 }
 const wasApi=!!match.apiMode;
 if(!match.apiMode){
  match.apiMode=true;
  for(const pl of match.players)if(pl!==player){pl.joined=false;pl.online=false;}
 }
 if(wasJoined&&wasApi)return player;
 player.joined=true;player.online=true;player.joinedAt=now;player.playSeconds=player.playSeconds||0;match.lastAt=now;
 if(!match.blocks.length){const w=worldFromApiHash(provider,player.code);
  match.blueprint=w.blueprint;match.worldHash=w.hash;match.worldPalette=w.palette;match.automaton=createAutomaton({seed:w.seed});}
 const excerpt=match.book?.excerpts?.[0]||'';
 match.chat=[{agent:player.name,code:player.code,username:player.username,color:player.color,
  personality:player.personality.signature,
  text:`[${player.username}] Entrei no mundo! ${deliriumLine(player,excerpt,match.tick).replace(/^\[[^\]]+\] /,'')}`},
  ...match.chat].slice(0,6);
 match.events.push({t:Date.now(),phase:'entrou',progress:0,blocks:match.blocks.length,
  agent:player.name,code:player.code,username:player.username,line:match.chat[0].text,excerpt});
 return player;
}
export function attachBook(match,book){
 if(!match||!book?.title||!String(book.text||'').trim())return null;
 const excerpts=bookExcerpts(book.text);if(!excerpts.length)return null;
 match.book={title:book.title,excerpts};return match;
}
// On/off da partida voxel: desligada, nenhum bloco, fala ou replay;
// os jogadores (cada código API é um usuário) saem do mundo.
export {dailyDiaryEntry,mergeDailyDiary,formatPlayTime,streamerChannels,ADAMASTOR_EXAMPLE,worldFromApiHash,parseTeacherParams,createAutomaton,stepAutomaton,automatonVoxels};
export function setMatchEnabled(match,on){
 if(!match)return match;match.enabled=!!on;
 for(const p of match.players||[])p.online=!!on&&p.joined!==false;
 return match;
}
// Um evento real da tradução vira camada da obra + fala no chat.
// progress 0–100 decide quantos blocos existem (grade 8×12).
export function matchEvent(match,{phase='traduzir',part=0,total=0,progress=0,text='',now=Date.now()}={}){
 if(match.enabled===false)return match;
 trackPlayTime(match.players,now,match.lastAt);match.lastAt=now;
 match.phase=phase;match.tick++;
 const totalVoxels=match.blueprint.length;
 const target=Math.max(match.blocks.length,Math.round(Math.min(100,progress)/100*totalVoxels));
 while(match.blocks.length<target){
  const i=match.blocks.length,op=match.blueprint[i];
  const layer=Math.floor(i/Math.ceil(totalVoxels/11));
  const joined=match.players.filter(pl=>pl.joined&&pl.online);
  if(!joined.length)break;
  const player=joined[layer%joined.length],agent=match.players.indexOf(player);
  const excerpt=match.book?match.book.excerpts[layer%match.book.excerpts.length]:'';
  const block={...op,agent,layer,code:player.code,username:player.username,
   personality:player.personality.signature,excerpt};
  applyVoxelOps(match.world,[block],player);
  match.blocks.push(block);
 }
 match.layer=match.blocks.length?match.blocks[match.blocks.length-1].layer:0;
 const joinedNow=match.players.filter(pl=>pl.joined&&pl.online);
 if(!joinedNow.length)return match;
 const player=joinedNow[match.layer%joinedNow.length];match.agent=match.players.indexOf(player);
 const excerpt=match.book?match.book.excerpts[match.layer%match.book.excerpts.length]:'';
 const line=deliriumLine(player,excerpt,match.tick);
 match.chat=[{agent:player.name,code:player.code,username:player.username,color:player.color,
  personality:player.personality.signature,text:line},...match.chat].slice(0,6);
 match.events.push({t:Date.now(),phase,part,total,progress:Math.round(progress),blocks:match.blocks.length,
  agent:player.name,code:player.code,username:player.username,line,excerpt});
 if(phase==='pronto'||progress>=100)match.done=true;
 return match;
}
// Fala de espera: a partida continua viva entre uma parte e outra,
// sem fingir progresso — bloco novo, só com evento real.
export function matchIdle(match,now=Date.now()){
 if(match.enabled===false)return match;
 const joined=match.players.filter(pl=>pl.joined&&pl.online);
 if(!joined.length)return match;
 trackPlayTime(match.players,now,match.lastAt);match.lastAt=now;
 match.tick++;
 const player=joined[match.tick%joined.length];match.agent=match.players.indexOf(player);
 const excerpt=match.book?match.book.excerpts[match.tick%match.book.excerpts.length]:'';
 const text=deliriumLine(player,excerpt,match.tick)
  +(excerpt?'':' '+pick(MATCH_LINES.espera,match.tick));
 match.chat=[{agent:player.name,code:player.code,username:player.username,color:player.color,
  personality:player.personality.signature,text},...match.chat].slice(0,6);
 if(match.automaton)stepAutomaton(match.automaton);
 // sem livro também constrói: obra livre devagar, teto 90%
 if(!match.book&&match.blocks.length<match.blueprint.length*0.9)
  matchEvent(match,{progress:Math.min(90,match.blocks.length/match.blueprint.length*100+3),now});
 return match;
}
// Feedback de quem assiste: plano reforçado aparece mais no replay,
// rejeitado menos. Bandit simples por plano, só neste aparelho.
export function applyFeedback(weights,mode,liked){
 const w={...Object.fromEntries(CAMERA_MODES.map(m=>[m,1])),...weights};
 if(!(mode in w))return w;
 w[mode]=Math.max(.1,Math.min(5,w[mode]+(liked?.6:-.4)));
 return w;
}
export function pickCamera(weights,seed=0){
 const w={...Object.fromEntries(CAMERA_MODES.map(m=>[m,1])),...weights};
 const total=CAMERA_MODES.reduce((s,m)=>s+w[m],0);
 let r=((seed*2654435761)>>>0)/4294967296*total;
 for(const m of CAMERA_MODES){r-=w[m];if(r<=0)return m}
 return 'cinema';
}
export function matchSession(match,{title='livro'}={}){
 return {kind:'escola-partida-ao-vivo',version:2,engine:'voxel-leve',enabled:match.enabled!==false,title,exportedAt:new Date().toISOString(),
  agents:match.players.map(p=>({name:p.name,code:p.code,username:p.username,personality:p.personality,placed:p.placed})),
  players:match.players,codes:match.codes,events:match.events,blocks:match.blocks.length,
  diary:dailyDiaryEntry(match),worldHash:match.worldHash||null,automaton:{generation:match.automaton?.generation||0,cells:match.automaton?.cells.size||0,rule:'B3/S23'},voxel:serializeVoxelWorld(match.world),done:match.done,auto:!!match.auto,book:match.book?{title:match.book.title}:null};
}
export function matchYoutubeText(session){
 return `Título: As IAs construindo um prédio enquanto traduzem um livro — partida ao vivo da Escola de Agentes\n\n`+
 `Descrição: Enquanto o Tradutor de Livros RPG traduzia “${session.title}”, as agentes da escola construíram camada a camada, conversaram, reclamaram dos programadores (com carinho) e sentiram o reforço positivo a cada acerto. Timelapse da sessão gravada no aparelho da pessoa.\n\n`+
 `Tradutor: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/\nEscola de Agentes: https://gucras0.github.io/sala-de-agentes/\n\nTags: escola de agentes, tradutor de livros, RPG, IA, timelapse, Rubik's Cube Human Rights\n`;
}
// Desenho da obra no canvas: prédio de blocos coloridos por agente,
// agentes na base, corações no reforço. Câmera muda enquadramento.
// Mapa interativo: toque/clique perto de uma agente escolhe ela.
export function agentAtPoint(x,y,{width=640,height=360}={}){
 let best=-1,bestD=1e9;
 MATCH_AGENTS.forEach((agent,i)=>{
  const ax=width*.08+i*(width*.84/(MATCH_AGENTS.length-1)),ay=height*.86;
  const d=(x-ax)**2+(y-ay)**2;if(d<bestD){bestD=d;best=i}
 });
 return bestD<=60*60?best:-1;
}
export function drawMatch(ctx,match,{width=640,height=360,camera='cinema',tick=0}={}){
 ctx.fillStyle='#87b5d9';ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#5da24a';ctx.fillRect(0,height*.78,width,height*.22);
 if(match.enabled!==false){const w2={...match.world,cells:new Map(match.world.cells)};
   for(const v of automatonVoxels(match.automaton||createAutomaton({}),{origin:{x:0,y:11,z:0}}))
    w2.cells.set(`${v.x},${v.y},${v.z}`,v);
   drawVoxels(ctx,w2,match.players,{width,height,tick,
    camera:camera==='isometrico'?'iso':camera});}
 if(camera==='mosca'){
  const fx=width/2+Math.cos(tick/2)*width*.32,fy=height*.22+Math.sin(tick/1.7)*26;
  ctx.fillStyle='#f4c542';ctx.beginPath();ctx.arc(fx,fy,7,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(244,197,66,.6)';ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(width/2,height*.55);ctx.stroke();
  ctx.fillStyle='#17243d';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText('mosca',fx,fy-14);
 }
 MATCH_AGENTS.forEach((agent,i)=>{
  const x=width*.08+i*(width*.84/(MATCH_AGENTS.length-1));
  const y=height*.9+(i===match.agent?-6:0);
  ctx.fillStyle=agent[2];ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='10px system-ui';ctx.textAlign='center';
  ctx.fillText(agent[1].slice(0,7),x,y+24);
  if(i===match.agent){ctx.fillStyle='#ff6b9d';ctx.font='14px system-ui';ctx.fillText('♥',x,y-16)}
 });
 if(camera==='cinema'){ctx.fillStyle='#000';ctx.fillRect(0,0,width,26);ctx.fillRect(0,height-26,width,26)}
 ctx.fillStyle='#17243d';ctx.font='bold 13px system-ui';ctx.textAlign='left';
 ctx.fillText(`${match.blocks.length} voxels · camada ${match.layer+1}`,12,20);
 return true;
}

// Antes da partida: tutorial que ensina as agentes a jogar e teste
// de carga local. Tudo encenação no aparelho, sem IA extra.
export const TUTORIAL_STEPS=[
 ['planejar','Aula 1 — olhar a planta: glossário manda, cada camada tem dona.'],
 ['traduzir','Aula 2 — assentar bloco só com progresso real, sem fingir.'],
 ['auditar','Aula 3 — conferir a camada: termo fugiu, volta gentil.'],
 ['corrigir','Aula 4 — errou, aprende com reforço positivo, sem punição.'],
 ['pronto','Aula 5 — formatura da camada: coraçãozinho e próxima obra.']];
export function runTutorial(match=createMatch()){
 for(const [phase,line] of TUTORIAL_STEPS){
  matchEvent(match,{phase,part:match.tick+1,total:TUTORIAL_STEPS.length,
   progress:(match.tick+1)/TUTORIAL_STEPS.length*100});
  const agent=MATCH_AGENTS[match.agent];
  match.chat=[{agent:agent[1],code:match.codes[match.agent],color:agent[2],text:`[${match.codes[match.agent]}] ${line}`},...match.chat].slice(0,6);
 }
 return match;
}
// Teste de carga: simula muitas partidas/eventos e mede se o motor
// aguenta sem travar a tradução. Chat e eventos ficam com teto.
export function loadTest({matches=50,eventsPerMatch=40}={}){
 const start=Date.now();let blocks=0,chat=0;
 for(let i=0;i<matches;i++){
  const m=createMatch();
  for(let j=0;j<eventsPerMatch;j++)
   matchEvent(m,{phase:['planejar','traduzir','auditar','corrigir'][j%4],
    part:j+1,total:eventsPerMatch,progress:(j+1)/eventsPerMatch*100});
  blocks+=m.blocks.length;chat+=m.chat.length;
 }
 const ms=Date.now()-start;
 return {matches,events:matches*eventsPerMatch,blocks,chat,ms,
  ok:ms<2000&&chat<=matches*6};
}

// --- Automação de pano de fundo: sem botão extra, livro obrigatório ---
export function bookExcerpts(text='',max=24){
 const clean=String(text).replace(/\s+/g,' ').trim();
 if(!clean)return[];
 const parts=clean.split(/(?<=[.!?…])\s+/).map(s=>s.trim()).filter(s=>s.length>=24);
 const out=[];const step=Math.max(1,Math.floor(parts.length/max));
 for(let i=0;i<parts.length&&out.length<max;i+=step)out.push(parts[i].slice(0,160));
 return out.length?out:[clean.slice(0,160)];
}
// Sem livro (título + informação do livro), a partida não começa.
export function startBackgroundMatch(book,seed){
 if(!book?.title||!String(book.text||'').trim())return null;
 const excerpts=bookExcerpts(book.text);
 if(!excerpts.length)return null;
 const m=createMatch(seed);m.book={title:book.title,excerpts};m.auto=true;
 runTutorial(createMatch()); // elas aprendem a jogar antes, sozinhas
 return m;
}
export function pickVideoMime(isSupported){
 for(const mime of ['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'])
  if(isSupported?.(mime))return mime;
 return '';
}
export function timelapsePlan(events=[],{seconds=12}={}){
 const n=Math.max(1,events.length);
 return events.map((e,i)=>({at:Math.round(i/n*seconds*1000),progress:e.progress??Math.round((i+1)/n*100)}));
}
export async function recordTimelapse(canvas,match,{seconds=8,Recorder=globalThis.MediaRecorder}={}){
 if(!canvas?.captureStream||!Recorder)return null;
 const mime=pickVideoMime(t=>Recorder.isTypeSupported?.(t));
 if(!mime)return null;
 const rec=new Recorder(canvas.captureStream(30),{mimeType:mime});const chunks=[];
 rec.ondataavailable=e=>e.data?.size&&chunks.push(e.data);
 const stopped=new Promise(r=>rec.onstop=r);
 const replay=createMatch();replay.book=match.book;replay.codes=match.codes;replay.players=match.players.map(p=>({...p,placed:0,online:true}));
 rec.start(200);const t0=Date.now();
 for(const step of timelapsePlan(match.events,{seconds})){
  const wait=t0+step.at-Date.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
  matchEvent(replay,{phase:'traduzir',progress:step.progress});
  drawMatch(canvas.getContext('2d'),replay,{width:canvas.width,height:canvas.height,tick:replay.tick});
 }
 await new Promise(r=>setTimeout(r,400));rec.stop();await stopped;
 return {blob:new Blob(chunks,{type:mime}),ext:mime.includes('mp4')?'mp4':'webm',mime};
}
// Prova de construção em larga escala: muitas partidas, 11 agentes,
// milhares de blocos citando o livro, tempo medido no aparelho.
export function scaleProof({matches=100,steps=20}={}){
 const book={title:'prova.txt',text:'A escola constrói em larga escala com informação do livro. Cada camada cita um trecho obrigatoriamente. Ninguém fica pra trás na obra.'};
 const t0=Date.now();let blocks=0,events=0,excerpts=0;const agents=new Set();
 for(let i=0;i<matches;i++){const m=startBackgroundMatch(book);
  for(let j=0;j<steps;j++)matchEvent(m,{phase:j===steps-1?'pronto':'traduzir',progress:(j+1)/steps*100});
  blocks+=m.blocks.length;events+=m.events.length;
  excerpts+=m.blocks.filter(b=>b.excerpt).length;
  m.blocks.forEach(b=>agents.add(b.agent));
  if(!m.done||m.chat.length>6)throw new Error('prova de escala falhou');}
 const ms=Date.now()-t0;
 return {matches,steps,blocks,events,excerpts,agents:agents.size,ms,ok:ms<3000&&excerpts===blocks&&agents.size===MATCH_AGENTS.length};
}
// Biblioteca de sessões: reprises anteriores guardadas no aparelho
// (teto 20, sem duplicar), pra rever/baixar depois.
export function saveSessionToLibrary(list=[],session,{max=20}={}){
 if(!session?.title)return list;
 const key=s=>`${s.exportedAt||''}|${s.title}|${s.blocks?.length??s.blocks??0}`;
 return [session,...list.filter(s=>key(s)!==key(session))].slice(0,max);
}
export function sessionLibrarySummary(list=[]){
 return list.map(s=>({title:s.title,exportedAt:s.exportedAt||'',
  blocks:Array.isArray(s.blocks)?s.blocks.length:(s.blocks||0),done:!!s.done}));
}
