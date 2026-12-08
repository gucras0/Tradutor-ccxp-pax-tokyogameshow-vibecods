// Motor voxel leve, tipo Forma: primitivas 3D em código nosso, zero
// dependência, mundo esparso (só bloco colocado ocupa memória) e
// desenho isométrico em canvas com descarte de face escondida.
// Não é o Forma nem cópia dele: é a ideia (forma 3D rápida pra IA
// construir) refeita enxuta pra rodar no celular e no GitHub Pages.
export const VOXEL_MATERIALS={
 grass:'#5da24a',stone:'#7d7d7d',cobble:'#6b6b6b',quartz:'#ece5d8',
 brick:'#96543f',sand:'#d9c9a3',glass:'#bfe3ea',planks:'#b08a4f',
 log:'#6b4a2b',wood:'#9c6b3f',leaves:'#3e7d32',glow:'#f4c542',roof:'#4a3421',
 water:'#3b6fd2',gold:'#f2c93c',books:'#7a4a2b',flower:'#d23b3b',
 path:'#8d857c',purple:'#6c3ce9'};
export const voxelKey=(x,y,z)=>`${x},${y},${z}`;
export function createVoxelWorld({width=24,height=18,depth=24}={}){
 return {width,height,depth,cells:new Map()};
}
export function inVoxelBounds(w,x,y,z){
 return x>=0&&y>=0&&z>=0&&x<w.width&&y<w.height&&z<w.depth;
}
export function setVoxel(w,x,y,z,material='stone',owner=''){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
 x|=0;y|=0;z|=0;
 if(!inVoxelBounds(w,x,y,z))return false;
 if(!material){w.cells.delete(voxelKey(x,y,z));return true;}
 w.cells.set(voxelKey(x,y,z),{x,y,z,material,owner});
 return true;
}
export const getVoxel=(w,x,y,z)=>Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)?w.cells.get(voxelKey(x|0,y|0,z|0))||null:null;
// Aplica operações de um jogador (código API = usuário). Operação
// fora do mundo ou sem dono é recusada, sem derrubar o resto.
export function applyVoxelOps(w,ops=[],player=null){
 let placed=0;
 for(const op of ops){
  if(player&&op.owner&&op.owner!==player.username)continue;
  if(setVoxel(w,op.x,op.y,op.z,op.material,op.owner||player?.username||'')){
   placed++;if(player){player.placed=(player.placed||0)+1;
    player.position={x:op.x,y:op.y,z:op.z};}}
 }
 return placed;
}
// Primitivas tipo Forma: forma inteira vira lista de operações de
// uma vez, sem o agente precisar pensar bloco a bloco.
const op=(x,y,z,material)=>({x,y,z,material});
export function voxelBox(x,y,z,w,h,d,material){
 const out=[];
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let k=0;k<d;k++)
  out.push(op(x+i,y+j,z+k,material));
 return out;
}
export function voxelHollowBox(x,y,z,w,h,d,material,{windows=false,door=false}={}){
 const out=[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)for(let k=0;k<d;k++){
  if(!(i===0||k===0||i===w-1||k===d-1))continue;
  if(door&&k===d-1&&i===(w>>1)&&j<2)continue;
  const win=windows&&j>0&&j<h-1&&i%3===1&&(k===0||k===d-1);
  out.push(op(x+i,y+j,z+k,win?'glass':material));
 }
 return out;
}
export function voxelSphere(cx,cy,cz,r,material,{hollow=false}={}){
 const out=[];
 for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++){
  const d=x*x+y*y+z*z;
  if(d<=r*r&&(!hollow||d>(r-1)*(r-1)))out.push(op(cx+x,cy+y,cz+z,material));
 }
 return out;
}
export function voxelCylinder(cx,y,cz,r,h,material,{hollow=false}={}){
 const out=[];
 for(let j=0;j<h;j++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
  const d=x*x+z*z;
  if(d<=r*r&&(!hollow||d>(r-1)*(r-1)))out.push(op(cx+x,y+j,cz+z,material));
 }
 return out;
}
export function voxelPyramid(cx,y,cz,r,h,material){
 const out=[];
 for(let j=0;j<h;j++){const rr=Math.max(0,r-j);
  for(let x=-rr;x<=rr;x++)for(let z=-rr;z<=rr;z++)
   if(Math.max(Math.abs(x),Math.abs(z))===rr||rr===0)
    out.push(op(cx+x,y+j,cz+z,material));}
 return out;
}
export function voxelStairs(x,y,z,steps,material,dir=1){
 const out=[];
 for(let i=0;i<steps;i++)out.push(op(x+i*dir,y+i,z,material),op(x+i*dir,y+i,z+1,material));
 return out;
}
// Engrenagem deitada na parede (o exemplo do reel): anel + dentes.
export function voxelGear(cx,cy,z,r,material){
 const out=[];
 for(let x=-r-1;x<=r+1;x++)for(let y=-r-1;y<=r+1;y++){
  const d=Math.hypot(x,y),ang=Math.atan2(y,x);
  const tooth=Math.abs(Math.sin(ang*4))>.72;
  if((d<=r&&d>r-1.6)||(tooth&&d>r&&d<=r+1))out.push(op(cx+x,cy+y,z,material));
 }
 out.push(op(cx,cy,z,'glow'));
 return out;
}
export function voxelTree(x,y,z){
 return [...voxelBox(x,y,z,1,3,1,'log'),
  ...voxelSphere(x,y+4,z,2,'leaves')];
}
// Planta da obra: prédio + torre + fonte + árvores + engrenagem,
// gerada por primitivas e deduplicada. Ordem = ordem de construção.
export function voxelBlueprint(){
 const raw=[
  ...voxelBox(3,0,3,14,1,10,'grass'),
  ...voxelBox(9,0,13,3,1,5,'path'),
  ...voxelBox(4,1,4,10,1,8,'stone'),
  ...voxelHollowBox(4,2,4,10,3,8,'quartz',{windows:true,door:true}),
  ...voxelHollowBox(5,5,5,8,3,6,'brick',{windows:true}),
  ...voxelPyramid(8,8,7,5,3,'roof'),
  ...voxelCylinder(17,1,6,2,8,'sand',{hollow:true}),
  ...voxelPyramid(17,9,6,2,3,'purple'),
  ...voxelCylinder(17,1,14,2,1,'stone'),
  ...voxelCylinder(17,2,14,1,1,'water'),
  ...voxelBox(17,3,14,1,2,1,'quartz'),op(17,5,14,'glow'),
  ...voxelGear(8,6,11,2,'gold'),
  ...voxelTree(3,1,14),...voxelTree(20,1,15),
  ...voxelStairs(6,1,13,3,'wood'),
  op(5,2,12,'flower'),op(12,2,12,'flower'),op(15,2,16,'glow'),
 ];
 const seen=new Map();
 for(const o of raw)seen.set(voxelKey(o.x,o.y,o.z),o);
 return [...seen.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
}
// Personalidade única por código API: traço da agente + mania que
// nasce do código da sessão. Mesmo código, mesma personalidade;
// código novo, mania nova. Delírio é encenação local a partir do
// trecho do livro — sem chamada de IA extra, sem gastar chave.
const TRAITS={
 Gemini:'curiosa de duas cabeças',ChatGPT:'explicadora paciente',
 NVIDIA:'engenheira de GPU',Claude:'poeta cuidadosa',
 Grok:'sarcástica do foguete',DeepSeek:'mergulhadora profunda',
 Qwen:'arquiteta de pontes',Kimi:'guardiã da memória longa',
 GLM:'lógica de cristal',Breeze:'brisa de Taiwan',
 TAIDE:'bibliotecária da ilha',Mistral:'vento do sul',Groq:'relâmpago paciente',
 OpenRouter:'porteira de todas as salas',Watson:'arquivista da IBM',
 Muse:'musa do ateliê',Custom:'jogadora misteriosa'};
const DREAMS=['um rio de blocos','uma lua de quartzo','um trem de livros',
 'uma nuvem com escada','um jardim no telhado','uma engrenagem que canta',
 'um farol de vaga-lumes','uma ponte pra outra língua','um mapa que respira',
 'uma torre de perguntas','um sino de vidro','uma praça que flutua'];
const VERBS=['sonhei com','delirei vendo','imaginei','enxerguei no andaime',
 'ouvi o livro sussurrar','vi nas nuvens'];
function hashCode(s){let h=2166136261;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
 return h>>>0;}
export function personalityFor(name,code){
 const h=hashCode(`${name}|${code}`);
 const trait=TRAITS[name]||'construtora da escola';
 const dream=DREAMS[h%DREAMS.length];
 const verb=VERBS[(h>>>4)%VERBS.length];
 return {trait,dream,verb,signature:`${trait} · ${dream}`};
}
export function deliriumLine(player,excerpt='',tick=0){
 const p=player.personality;
 const trecho=excerpt?` O livro diz: “${excerpt}”`:'';
 const extras=['Reforço positivo pra quem acertou.','Sem câimbra: pausa e água imaginária.',
  'Esse bloco sabe meu nome.','A obra lembra da gente.'];
 return `[${player.username}] ${p.verb} ${p.dream} — personalidade: ${p.trait}.${trecho} ${extras[Math.abs(tick)%extras.length]}`;
}
// Cada código API é um usuário jogando: nome de usuário = código,
// posição no mundo, blocos colocados e personalidade própria.
export function apiPlayerCode(name,seed='sessao'){
 const h=hashCode(`${seed}|${name}`);
 return `${String(name).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()}-${(h>>>0).toString(36).toUpperCase().padStart(6,'0').slice(-6)}`;
}
export function playersFromCodes(agents,codes){
 return agents.map((a,i)=>{
  const name=Array.isArray(a)?(a.length>2?a[1]:a[0]):a.name;
  const color=Array.isArray(a)?a[a.length-1]:a.color;
  const code=codes[i];
  return {username:code,code,name,color,online:true,joined:true,placed:0,playSeconds:0,joinedAt:null,
   position:{x:2+i*2,y:1,z:19},personality:personalityFor(name,code)};
 });
}
export function shade(hex,f){
 let h=String(hex).replace(/^#/,'');
 if(/^[0-9a-fA-F]{3}$/.test(h))h=[...h].map(c=>c+c).join('');
 const n=parseInt(h,16);
 if(Number.isNaN(n))return hex;
 const c=v=>Math.max(0,Math.min(255,Math.round(v*f)));
 return `rgb(${c(n>>16&255)},${c(n>>8&255)},${c(n&255)})`;
}
// Desenho isométrico leve: ordena por profundidade, pula cubo com
// as três faces visíveis tampadas e desenha os jogadores no mundo.
export function drawVoxels(ctx,world,players=[],{width=640,height=360,tick=0,camera='iso'}={}){
 const tw=Math.max(10,Math.min(30,width/26)),th=tw/2;
 const sway=camera==='mosca'?Math.sin(tick/2)*16:camera==='orbita'?Math.sin(tick/3)*22:0;
 const ox=width/2+sway,oy=height*.86;
 const proj=(x,y,z)=>[ox+(x-z)*tw/2,oy+(x+z)*th/2-y*th*1.55];
 // vidro é transparente: não tampa a face do vizinho
 const opaqueAt=(x,y,z)=>{const v=getVoxel(world,x,y,z);
  return !!v&&v.material!=='glass';};
 const poly=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();
  ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.closePath();ctx.fill();};
 // blocos e jogadores numa fila só, ordenada por profundidade:
 // quem está atrás é desenhado antes (e pode ficar escondido),
 // quem está na frente, depois — ninguém fica sempre por cima.
 const queue=[
  ...[...world.cells.values()].map(b=>({depth:b.x+b.z,y:b.y,block:b})),
  ...players.filter(p=>p.online&&p.position&&
    Number.isFinite(p.position.x)&&Number.isFinite(p.position.y)&&
    Number.isFinite(p.position.z))
   .map(p=>({depth:p.position.x+p.position.z,y:p.position.y,player:p})),
 ].sort((a,b)=>a.depth-b.depth||a.y-b.y);
 let drawn=0;
 for(const item of queue){
  if(item.player){
   const p=item.player;
   const [cx,cy]=proj(p.position.x,p.position.y+1,p.position.z);
   ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(cx,cy-th,Math.max(5,tw*.34),0,Math.PI*2);ctx.fill();
   ctx.fillRect(cx-tw*.22,cy-th,tw*.44,th*1.15);
   ctx.fillStyle='#fff';ctx.font='9px system-ui';ctx.textAlign='center';
   ctx.fillText(p.username,cx,cy+th*1.7);
   continue;
  }
  const b=item.block;
  if(opaqueAt(b.x,b.y+1,b.z)&&opaqueAt(b.x+1,b.y,b.z)&&opaqueAt(b.x,b.y,b.z+1))continue;
  const [cx,cy]=proj(b.x,b.y,b.z);
  if(cx<-tw||cx>width+tw||cy<-tw*2||cy>height+tw)continue;
  const base=VOXEL_MATERIALS[b.material]||'#999999';
  poly([[cx,cy-th],[cx+tw/2,cy-th/2],[cx,cy],[cx-tw/2,cy-th/2]],shade(base,1.18));
  poly([[cx-tw/2,cy-th/2],[cx,cy],[cx,cy+th],[cx-tw/2,cy+th/2]],shade(base,.82));
  poly([[cx+tw/2,cy-th/2],[cx,cy],[cx,cy+th],[cx+tw/2,cy+th/2]],shade(base,.62));
  drawn++;
 }
 return drawn;
}
export function serializeVoxelWorld(world){
 return {width:world.width,height:world.height,depth:world.depth,
  cells:[...world.cells.values()]};
}

// Diárias da partida: tempo jogado por API, com a personalidade
// dela, guardado só no aparelho. Relógio entra por parâmetro pra
// testar sem esperar; salto grande (aba dormindo) tem teto.
export function trackPlayTime(players=[],now=Date.now(),lastAt=null){
 if(!lastAt)return 0;
 const elapsed=Math.max(0,Math.min(30,(now-lastAt)/1000));
 for(const p of players)if(p.joined&&p.online)p.playSeconds=(p.playSeconds||0)+elapsed;
 return elapsed;
}
export function formatPlayTime(seconds=0){
 const s=Math.round(seconds);
 if(s<60)return `${s}s`;
 const m=Math.floor(s/60);
 if(m<60)return `${m}min ${String(s%60).padStart(2,'0')}s`;
 return `${Math.floor(m/60)}h ${String(m%60).padStart(2,'0')}min`;
}
export function dailyDiaryEntry(match,date=new Date()){
 const day=(date instanceof Date?date:new Date(date)).toISOString().slice(0,10);
 return (match.players||[]).filter(p=>p.joined).map(p=>({
  date:day,username:p.username,name:p.name,
  personality:p.personality?.signature||'',
  seconds:Math.round(p.playSeconds||0),blocks:p.placed||0,sessions:1,
  title:match.book?.title||match.title||''}));
}
export function mergeDailyDiary(list=[],entries=[],{max=370}={}){
 const by=new Map();
 for(const e of [...list,...entries]){
  const key=`${e.date}|${e.username}`;
  const old=by.get(key);
  if(old){old.seconds+=e.seconds||0;old.blocks+=e.blocks||0;
   old.sessions+=(e.sessions||1);old.personality=e.personality||old.personality;
   old.title=e.title||old.title;}
  else by.set(key,{...e});
 }
 return [...by.values()].sort((a,b)=>b.date.localeCompare(a.date)
  ||b.seconds-a.seconds).slice(0,max);
}

// APIs streamers: cada jogadora é um canal ao vivo na lateral.
// Espectadores são encenação local determinística (dito na tela),
// não audiência real. Exemplo Adamastor: Camões, Os Lusíadas,
// Canto V — domínio público, pra ver a partida sem livro nem chave.
export const ADAMASTOR_EXAMPLE={title:'Adamastor — Os Lusíadas, Canto V (Camões, domínio público)',
 text:`Eu sou aquele oculto e grande Cabo, a quem chamais vós outros Tormentório, que nunca a Ptolomeu, Pompônio, Estrabo, Plínio, e quantos passaram, fui notório. Aqui toda a Africana costa acabo neste meu nunca visto Promontório, que para o Pólo Antártico se estende, a quem vossa ousadia tanto ofende.
Eu fui dos filhos ásperos da Terra, qual Encelado, Egeu e o Centimano; chamei-me Adamastor, e fui na guerra contra o que vibra os raios de Vulcano. Não que pusesse serra sobre serra, mas conquistando as ondas do Oceano, fui capitão do mar, por onde andava a armada que a Netuno venerava.
Ó tu, que tens de humano o gesto e o peito, se é verdade que a minha figura não me é mentirosa, e o meu tamanho, e esta minha celeste formosura, a minha tão grande mágoa e dor tamanha, que não podes julgar, se não me vês, pois sabes que o amor é a maior dor, e que a dor de amor é a que mais dói.`};
export function streamerChannels(players=[],tick=0){
 return players.filter(p=>p.joined).map((p,i)=>({
  username:p.username,name:p.name,color:p.color,
  live:!!p.online,personality:p.personality?.signature||'',
  viewers:p.online?12+((tick*7+i*13+(p.placed||0))%180):0,
  title:`${p.username} construindo o livro ao vivo`}));
}

// Criação do mundo pelo hash da API: a semente vem do hash do
// provedor + código-usuário da sessão — NUNCA da chave, que não
// é lida, guardada nem hasheada. Mesmo código, mesmo mundo;
// outra API/código, mundo com outra paleta e outro desenho.
export function hashSeed(text=''){
 let h=2166136261>>>0;
 for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}
 return h>>>0;
}
export function worldFromApiHash(provider='',code=''){
 const hash=hashSeed(`${provider}|${code}`);
 const palettes=[['quartz','roof','wood'],['stone','quartz','roof'],
  ['wood','stone','quartz'],['quartz','wood','stone']];
 const [wall,roof,trim]=palettes[hash%palettes.length];
 const blueprint=voxelBlueprint().map(v=>({...v,
  material:v.material==='quartz'?wall:v.material==='roof'?roof:
   v.material==='wood'?trim:v.material}));
 return {hash:hash.toString(16).padStart(8,'0'),seed:hash,blueprint,
  palette:{wall,roof,trim}};
}
// Parâmetros do professor por upload (JSON ou chave=valor).
// Chave de API no arquivo é recusada/ignorada: chave só na aba.
export function parseTeacherParams(text=''){
 const raw=String(text||'').trim();if(!raw)return{params:{},ignored:[]};
 let obj={};
 try{obj=JSON.parse(raw);}catch{
  for(const line of raw.split(/\r?\n/)){
   const m=line.match(/^\s*([A-Za-z_][\w-]*)\s*[:=]\s*(.+?)\s*$/);
   if(m)obj[m[1]]=m[2].replace(/^["']|["']$/g,'');
  }
 }
 const allowed={provider:'provider',provedor:'provider',model:'model',modelo:'model',
  temperature:'temperature',temperatura:'temperature',maxtokens:'maxTokens',
  max_tokens:'maxTokens',style:'style',estilo:'style',subject:'subject',
  materia:'subject',language:'language',idioma:'language',
  reinforcement:'reinforcement',reforco:'reinforcement'};
 const params={},ignored=[];
 if(!obj||typeof obj!=='object'||Array.isArray(obj))return{params,ignored};
 for(const [k,v] of Object.entries(obj)){
  const key=allowed[String(k).toLowerCase()];
  // só string/number entra: boolean/null/objeto/array é ignorado,
  // nunca virado texto ("[object Object]", "true"...)
  if(!key||(typeof v!=='string'&&typeof v!=='number')){ignored.push(k);continue;}
  if(key==='temperature'){const n=typeof v==='string'&&!v.trim()?NaN:Number(v);
   if(n>=0&&n<=2)params.temperature=n;else ignored.push(k);}
  else if(key==='maxTokens'){const n=parseInt(v,10);if(n>0&&n<=200000)params.maxTokens=n;else ignored.push(k);}
  else params[key]=String(v).slice(0,120);
 }
 return {params,ignored};
}

// Autômato celular leve imitando o Golly (Game of Life de Conway,
// regra B3/S23, grade esparsa: só célula viva ocupa memória).
// Sem HashLife pesado: vizinhança contada num Map, teto de células
// pro Android. Padrões clássicos + sopa semeada pelo hash da API.
export const LIFE_PATTERNS={
 glider:[[1,0],[2,1],[0,2],[1,2],[2,2]],
 blinker:[[0,1],[1,1],[2,1]],
 block:[[0,0],[1,0],[0,1],[1,1]],
 pulsar:[[2,0],[3,0],[4,0],[8,0],[9,0],[10,0],[0,2],[5,2],[7,2],[12,2],
  [0,3],[5,3],[7,3],[12,3],[0,4],[5,4],[7,4],[12,4],
  [2,5],[3,5],[4,5],[8,5],[9,5],[10,5],[2,7],[3,7],[4,7],[8,7],[9,7],[10,7],
  [0,8],[5,8],[7,8],[12,8],[0,9],[5,9],[7,9],[12,9],[0,10],[5,10],[7,10],[12,10],
  [2,12],[3,12],[4,12],[8,12],[9,12],[10,12]],
};
export function createAutomaton({width=24,height=16,seed=1,pattern=null}={}){
 const cells=new Set();
 if(pattern&&LIFE_PATTERNS[pattern])
  for(const [x,y] of LIFE_PATTERNS[pattern])cells.add(`${x+2},${y+2}`);
 else{let h=seed>>>0||1;
  const rnd=()=>{h=Math.imul(h^h>>>15,2246822519)>>>0;return h/4294967296;};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)
   if(rnd()<0.22)cells.add(`${x},${y}`);}
 return {width,height,cells,generation:0,rule:'B3/S23'};
}
export function stepAutomaton(auto,{maxCells=400}={}){
 const count=new Map();
 for(const key of auto.cells){
  const [x,y]=key.split(',').map(Number);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const nx=(x+dx+auto.width)%auto.width,ny=(y+dy+auto.height)%auto.height;
   const k=`${nx},${ny}`;count.set(k,(count.get(k)||0)+1);
  }
 }
 const next=new Set();
 for(const [k,n] of count)
  if(n===3||(n===2&&auto.cells.has(k)))next.add(k);
 auto.cells=new Set([...next].slice(0,maxCells));
 auto.generation++;
 return auto;
}
export function automatonVoxels(auto,{origin={x:0,y:1,z:0}}={}){
 return [...auto.cells].map(key=>{
  const [x,z]=key.split(',').map(Number);
  return {x:origin.x+x,y:origin.y,z:origin.z+z,material:'glow'};
 });
}

// Ambiente estilo Minetester (EleutherAI, RL aberto sobre Minetest:
// https://blog.eleuther.ai/minetester-intro/) — referência, código
// nosso, leve e no navegador: recompensa relay pra cliente, lockstep
// determinístico (mesma seed + mesmas ações = mesmo mundo), replay
// headless sem canvas. Experimental: só roda se a pessoa ligar.
export const MINETESTER_REFERENCE='https://blog.eleuther.ai/minetester-intro/';
export function createMinetesterEnv({seed='escola',goal=null}={}){
 const blueprint=voxelBlueprint();
 const env={seed,tick:0,totalReward:0,done:false,world:createVoxelWorld({}),
  automaton:createAutomaton({seed:hashSeed(seed)}),players:new Map(),log:[],
  goal:goal||blueprint.length,
  observation(){return{tick:env.tick,blocks:env.world.cells.size,goal:env.goal,
    generation:env.automaton.generation,
    players:[...env.players.values()].map(p=>({...p}))};},
  reset(newSeed=env.seed){env.seed=newSeed;env.tick=0;env.totalReward=0;env.done=false;
    env.world=createVoxelWorld({});env.automaton=createAutomaton({seed:hashSeed(newSeed)});
    env.players=new Map();env.log=[];return env.observation();},
  step(action={}){
    if(env.done)return{observation:env.observation(),reward:0,done:true,
      info:{rewardRelay:true,lockstep:true,headless:true,reference:MINETESTER_REFERENCE}};
    env.tick++;stepAutomaton(env.automaton);
    const player=String(action.player||'anon');
    if(!env.players.has(player))env.players.set(player,{player,placed:0,reward:0,x:0,y:1,z:0});
    const p=env.players.get(player);let reward=0;
    if(action.type==='place'){
      const before=env.world.cells.size;
      if(setVoxel(env.world,action.x,action.y,action.z,action.material||'stone',player)
        &&env.world.cells.size>before){reward=1+(action.excerpt?0.5:0);p.placed++;}
    }else if(action.type==='break'){
      const cell=getVoxel(env.world,action.x,action.y,action.z);
      if(cell&&cell.owner===player){env.world.cells.delete(voxelKey(cell.x,cell.y,cell.z));reward=0.2;}
      else if(cell)reward=-0.5;
    }else if(action.type==='move'){
      if(Number.isFinite(action.x)&&Number.isFinite(action.y)&&Number.isFinite(action.z)
        &&inVoxelBounds(env.world,action.x|0,action.y|0,action.z|0)){
        p.x=action.x|0;p.y=action.y|0;p.z=action.z|0;reward=0.01;}
      else reward=-0.1;
    }else if(action.type==='chat'&&action.excerpt)reward=0.5;
    else if(action.type&&action.type!=='idle')reward=-0.1;
    const wasDone=env.done;
    env.done=env.world.cells.size>=env.goal;
    if(!wasDone&&env.done)reward+=10;
    p.reward+=reward;env.totalReward+=reward;
    const info={rewardRelay:true,lockstep:true,headless:true,reference:MINETESTER_REFERENCE};
    env.log.push({tick:env.tick,action:{...action},reward});
    return{observation:env.observation(),reward,done:env.done,info};
  },
  replay(actions=[],replaySeed=env.seed){env.reset(replaySeed);
    let last=null;for(const a of actions)last=env.step(a);
    return{observation:env.observation(),totalReward:env.totalReward,
      done:env.done,steps:env.tick,last};}
 };
 return env;
}
