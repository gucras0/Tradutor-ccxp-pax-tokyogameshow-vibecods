// Abertura leve: só a visual novel. Os motores (api/layout/manga/legendas/
// exportar/audiolivro e os CDN PDF.js/Tesseract/JSZip) entram sob demanda,
// no clique de começar/ouvir — nunca na abertura.
import {AI_PROVIDERS,detectProvider,stripProviderHint,localEndpoint} from './providers.js?v=labs45';
import {isMangaFile,isSubtitleFile,measuredLimits,TYPES,REFERENCE_ACCEPT} from './tipos.js?v=labs45';
import {createMusic,SPOTIFY_PLAYLIST_URL} from './musica.js?v=labs45';
import {library,makeItem,searchLibrary,searchSemantic,exportLibrary,parseLibraryImport} from './biblioteca.js?v=labs45';
import {shouldSendStats,statsOptedOut,setStatsOptOut,autoSaveOff,setAutoSaveOff} from './privacidade.js?v=labs45';
import {loadA11y,saveA11y,applyA11y,speakInterface,stopInterfaceVoice} from './acessibilidade.js?v=labs45';
// partida.js (e o voxel.js que ele traz) é preguiçoso: só entra via
// load('partida') quando a partida está ligada ou é necessária
// (colar API com IA Labs ON, botão Minecraft, exemplo Adamastor,
// parâmetros do professor). IA Labs começa OFF em toda abertura
// (matchOn:false): colar a chave sozinha não liga nem carrega nada.
import {LANGUAGES,LANGUAGE_STORAGE_KEY,detectLanguage,languageName,languageLabel,isRtlCode,isOwnLanguage,loadDictionary,loadSourceLabels,translateDom,applyGoogleFallback,removeGoogleFallback} from './idioma.js?v=labs45';
let a11y=applyA11y(loadA11y(localStorage));
const lazy={};
const load=name=>lazy[name]??=import(`./${name}.js?v=labs45`);
// Apelidos da partida, preenchidos no primeiro load('partida').
// Enquanto partida for null, nenhum código da partida roda: quem
// precisa chama ensureMatch() e espera; o painel mostra só o botão.
let partida=null;
let createMatch,matchEvent,matchIdle,drawMatch,applyFeedback,pickCamera,matchSession,matchYoutubeText,CAMERA_MODES,CAMERA_LABELS,agentAtPoint,MATCH_AGENTS,runTutorial,loadTest,startBackgroundMatch,recordTimelapse,saveSessionToLibrary,sessionLibrarySummary,setMatchEnabled,joinApiPlayer,attachBook,mergeDailyDiary,formatPlayTime,streamerChannels,ADAMASTOR_EXAMPLE;
async function ensureMatch(){
 if(!partida){partida=await load('partida');
  ({createMatch,matchEvent,matchIdle,drawMatch,applyFeedback,pickCamera,matchSession,matchYoutubeText,CAMERA_MODES,CAMERA_LABELS,agentAtPoint,MATCH_AGENTS,runTutorial,loadTest,startBackgroundMatch,recordTimelapse,saveSessionToLibrary,sessionLibrarySummary,setMatchEnabled,joinApiPlayer,attachBook,mergeDailyDiary,formatPlayTime,streamerChannels,ADAMASTOR_EXAMPLE}=partida);}
 if(!state.match){state.match=createMatch();if(!state.matchOn)setMatchEnabled(state.match,false)}
 return partida;
}
// Select/datalist sem HTML cru: opção nasce por DOM, texto é texto.
function selectWithOptions(tag,options){
 const s=document.createElement(tag);
 for(const [value,label,data] of options){
  const o=document.createElement('option');o.value=value;
  if(label!=null)o.textContent=label;
  if(data)for(const [k,v] of Object.entries(data))o.dataset[k]=v;
  s.append(o);
 }
 return s;
}
// SVG do diagrama entra parseado como XML e importado como nó —
// nunca como HTML cru na página. Parse falhou, preview fica vazio.
function insertSvg(preview,svgText){
 try{
  const doc=new DOMParser().parseFromString(svgText,'image/svg+xml');
  const svg=doc.documentElement;
  if(svg&&svg.localName==='svg'&&!doc.querySelector('parsererror')){
   preview.replaceChildren(document.importNode(svg,true));return;
  }
 }catch{}
 preview.replaceChildren();
}
const $=id=>document.getElementById(id);
// O index é só a abertura (~2 KB): música, seletor de língua, créditos e
// sugestões de língua nascem aqui, quando o app carrega sob demanda.
if(!document.querySelector('link[rel=manifest]')){const m=el0('link');m.rel='manifest';m.href='manifest.webmanifest';document.head.append(m)}
function el0(tag){return document.createElement(tag)}
if(!$('language')){const box=el0('div');box.id='language-box';const lab=el0('label');lab.id='language-label';lab.htmlFor='language';lab.textContent=languageLabel('pt-BR');
 const sel=selectWithOptions('select',LANGUAGES.map(l=>[l.name,l.name,{lang:l.code}]));
 sel.id='language';sel.className='notranslate';sel.setAttribute('translate','no');sel.setAttribute('aria-label','Língua da tradução');
 box.append(lab,sel);$('app').append(box);
 const dl=selectWithOptions('datalist',['português brasileiro','japonês','inglês','espanhol','guarani','yanomami','quéchua','suaíli','hebraico','árabe','persa'].map(v=>[v]));
 dl.id='languages';$('app').append(dl);
 // Créditos do rodapé montados por DOM: mesmos links, ids, classes
 // e textos de antes, sem HTML cru.
 const end=el0('footer');end.id='credits-end';const credits=el0('p');credits.id='credits-text';
 const small=el0('small');
 const creditLink=(href,text,id,cls)=>{const a=el0('a');a.href=href;a.textContent=text;if(id)a.id=id;if(cls)a.className=cls;return a};
 const storyToggle=el0('button');storyToggle.type='button';storyToggle.id='story-toggle';storyToggle.className='story-btn';storyToggle.textContent='skin visual novel (opcional)';
 small.append("Feito por guca0, Rubik's Cube Human Rights, Claude, Muse e Google AI. ",
  creditLink('https://www.patreon.com/c/rubikscubehumanrights','Patreon'),' · ',
  creditLink('https://humanrights.bio.link/','Website da banda','band-link'),' · ',
  creditLink('https://tradutor-livros-rpg-api.guca0.workers.dev/statistics','Estatísticas','stats-link'),' · ',
  creditLink('funcionalidades.html?lang=pt-BR','botão da união soviética','uniao-link','uniao-btn'),' · ',
  creditLink('https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/blob/main/docs/privacidade-lgpd.md','Privacidade (LGPD)','privacy-link'),' · ',
  creditLink(SPOTIFY_PLAYLIST_URL,'Playlist no Spotify','spotify-link'),' · ',storyToggle,' · ');
 const mkOpt=(id,label,key)=>{const l=el0('label');const c=el0('input');c.type='checkbox';c.id=id;try{c.checked=localStorage.getItem(key)!=='0'}catch{c.checked=true}c.onchange=()=>{try{localStorage.setItem(key,c.checked?'1':'0')}catch{}};const sp=el0('span');sp.id=id+'-label';sp.textContent=' '+label+' ON/OFF';l.append(c,sp);return l};
 small.append(mkOpt('music-on','🎵 música','tradutor-musica-on'),' · ',mkOpt('capas-on','🖼️ capas','tradutor-capas-on'));
 // Dois branches, duas opções: 1.1 (esta página, a que o GitHub Pages
 // serve) e Experimental (branch no GitHub). Pages serve um branch só:
 // o link experimental abre o branch no GitHub para rodar local ou
 // baixar pacote — sem fingir troca de versão dentro da página.
 const branchBox=el0('p');branchBox.id='branch-box';
 const branchLabel=el0('span');branchLabel.id='branch-label';branchLabel.textContent='Versão: ';
 const branch11=creditLink('./','1.1 em desenvolvimento (esta página)','branch-11-link');
 branch11.setAttribute('aria-current','page');
 const branchExp=creditLink('https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/tree/experimental','Experimental (branch no GitHub)','branch-experimental-link');
 branchExp.target='_blank';branchExp.rel='noopener';
 const branchNote=el0('small');branchNote.id='branch-note';
 branchNote.textContent='O GitHub Pages serve um branch só: a Experimental abre no GitHub para rodar local ou baixar pacote, não troca dentro desta página.';
 branchBox.append(branchLabel,branch11,' · ',branchExp,' — ',branchNote);
 credits.append(branchBox);
 credits.append(small);
 const iaLabs=el0('div');iaLabs.className='ia-labs';
 const iaLink=el0('a');iaLink.href='https://www.patreon.com/c/rubikscubehumanrights';iaLink.target='_blank';iaLink.rel='noopener';iaLink.textContent='🧪 IA Labs — donate for more';
 const iaLabel=el0('label');const iaOn=el0('input');iaOn.type='checkbox';iaOn.id='iaLabsOn';
 iaOn.checked=false; // experimental começa OFF a cada abertura: tradução primeiro
 iaOn.onchange=()=>{try{localStorage.setItem('tradutor-voxel-on',iaOn.checked?'1':'0')}catch{}
  try{state.matchOn=iaOn.checked;if(iaOn.checked)ensureMatch().then(()=>{setMatchEnabled(state.match,true);ensureBgCanvas().hidden=false;bgStartFromBook();bgDraw();render()}).catch(()=>{});
  else{if(state.match)setMatchEnabled(state.match,false);if(bgCanvas)bgCanvas.hidden=true;render()}}catch{}};
 iaLabel.append(iaOn,document.createTextNode(' experimental ON/OFF'));iaLabs.append(iaLink,iaLabel);document.body.append(iaLabs);
 end.append(credits);$('app').append(end);
 // Capas dos álbuns da banda rodiziando de pano de fundo (utilitário):
// WebP 500px embutido no próprio repositório (assets/capas.js, módulo
// preguiçoso pré-cacheado offline) — sem hotlink nem IP entregue a CDN
// de terceiro. Véu claro por cima no CSS, cartão opaco legível.
if(!$('capas-fundo')){const cf=el0('div');cf.hidden=(()=>{try{return localStorage.getItem('tradutor-capas-on')==='0'}catch{return false}})();const capasToggle=$('capas-on');if(capasToggle)capasToggle.addEventListener('change',()=>{cf.hidden=!capasToggle.checked});cf.id='capas-fundo';cf.setAttribute('aria-hidden','true');
 $('app').prepend(cf);
 import('./capas.js?v=labs45').then(({CAPAS})=>{
  for(const src of CAPAS){const im=el0('img');im.dataset.src=src;im.alt='';im.decoding='async';im.loading='lazy';cf.append(im)}
  let capa=Math.floor(Math.random()*cf.children.length);
  const showCapa=i=>{const im=cf.children[i];if(!im.src)im.src=im.dataset.src;im.classList.add('on');const nx=cf.children[(i+1)%cf.children.length];if(!nx.src)setTimeout(()=>{if(!nx.src)nx.src=nx.dataset.src},4000)};
  showCapa(capa);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(document.hidden||cf.hidden||!document.body.classList.contains('skin-utilitaria'))return;cf.children[capa].classList.remove('on');capa=(capa+1)%cf.children.length;showCapa(capa)},8000);
 }).catch(()=>{})}
const uniaoBtn=$('uniao-link');if(uniaoBtn)uniaoBtn.onclick=e=>{e.preventDefault();toggleSkin()};}
// Um player só: música de fundo YouTube rolando automática (musica.js).
// Spotify nos créditos é só link — dois players quebravam o autoplay.
// Sem barra de botões no topo: botão sem explicação confunde e
// duplica o menu. Cada coisa mora no seu menu — Traduzir (livro,
// mangá, comic, legenda) e Aprender com o livro no menu inicial
// (cena 0), continuar de onde parou nos cartões de livro/Aprender,
// e o botão da união soviética nos créditos, alternando entre o
// tradutor direto e utilitário (padrão; visual novel é skin
// opcional) e a explicação direta de cada função
// (funcionalidades.html), ida e volta com o idioma.

// Botão da união soviética = mod/skin do aplicativo inteiro, não
// página separada: aperta, a explicação direta (cada função
// explicada + roadmap) cobre a tela; aperta de novo, tudo some e
// volta ao tradutor. Nada recarrega: cena, arquivos, estado
// e música continuam exatamente onde estavam. O conteúdo vem da
// funcionalidades.html (mesma fonte da página direta), buscado só
// no primeiro aperto e traduzido pelo dicionário próprio.
let skinEl=null,skinLoaded=false;
async function toggleSkin(force){
 if(!skinEl){
  skinEl=el0('section');skinEl.id='skin-explicativa';skinEl.hidden=true;
  skinEl.setAttribute('aria-label','Explicação direta: cada função explicada sem sair do aplicativo. Aperta de novo e volta ao tradutor.');
  const bar=el0('div');bar.className='skin-bar';
  const btn=el0('button');btn.type='button';btn.className='uniao-btn skin-toggle';
  btn.textContent=t('soviet','botão da união soviética');
  btn.title='Aperta de novo: tudo some e volta ao tradutor, do mesmo lugar.';
  btn.onclick=()=>toggleSkin(false);
  bar.append(btn);skinEl.append(bar);
  const body=el0('div');body.className='skin-body';skinEl.append(body);
  $('app').append(skinEl);
 }
 const open=force!==undefined?force:skinEl.hidden;
 if(open&&!skinLoaded){
  skinLoaded=true;
  try{
   const html=await(await fetch('funcionalidades.html')).text();
   const doc=new DOMParser().parseFromString(html,'text/html');
   const main=doc.querySelector('main');
   main.querySelector('.langbox')?.remove();
   skinEl.querySelector('.skin-body').append(...main.childNodes);
   paintSkin();
   skinEl.querySelectorAll('a.uniao').forEach(a=>{a.href='#';a.onclick=e=>{e.preventDefault();toggleSkin(false)}});
  }catch{skinEl.querySelector('.skin-body').textContent='Não consegui abrir a skin explicativa agora (conexão?). Aperta o botão de novo para voltar.';skinLoaded=false}
 }
 skinEl.hidden=!open;
 document.body.classList.toggle('skin-aberta',open);
 if(open)skinEl.scrollTop=0;
}
function paintSkin(){
 if(!skinEl)return;
 // Dicionário é texto puro (nenhum valor traz marcação): textContent.
 skinEl.querySelectorAll('[data-i18n]').forEach(el=>{const v=dict[el.dataset.i18n];if(v)el.textContent=v});
 const btn=skinEl.querySelector('.skin-toggle');if(btn)btn.textContent=t('soviet','botão da união soviética');
}
const music=createMusic({bgMount:$('credits-end')}); // persistente fora do diálogo
{const mt=$('music-on');const applyMusic=()=>music.setEnabled(!mt||mt.checked);if(mt)mt.addEventListener('change',applyMusic);applyMusic();}
// Padrão utilitário direto; visual novel é skin opcional.
let storySkin=false;try{storySkin=localStorage.getItem('tradutor-skin-v1')==='historia'}catch{}
let film=null;
async function applyStorySkin(){
 document.body.classList.toggle('skin-historia',storySkin);
 document.body.classList.toggle('skin-utilitaria',!storySkin);
 const stage=$('stage');if(stage)stage.hidden=!storySkin;
 const btn=$('story-toggle');if(btn){btn.textContent=t('storySkin','skin visual novel (opcional)');btn.setAttribute('aria-pressed',String(storySkin))}
 if(storySkin&&!film){const m=await load('filme');film=m.createFilm({stage:$('stage'),img:$('goat')});film.setScene(state.scene)}
}
const storyBtn=$('story-toggle');
if(storyBtn)storyBtn.onclick=async()=>{storySkin=!storySkin;try{localStorage.setItem('tradutor-skin-v1',storySkin?'historia':'utilitario')}catch{}await applyStorySkin();render()};
const STATS_URL='https://tradutor-livros-rpg-api.guca0.workers.dev/v1/stats/event';
// Economia de KV (escritas são o gargalo do plano gratuito): a fila
// mora no aparelho e sai em lote grande — no máximo um POST a cada
// 5 min por aparelho, ou 25 eventos, ou ao sair da página. Esconder
// a aba (trocar de app no Android) não manda nada. Cada evento leva
// o dia em que aconteceu, então atrasar o envio não muda o número:
// só atrasa, sem maquiar. Desligar a estatística joga a fila fora.
const STATS_QUEUE_KEY='tradutor-stats-fila-v1',STATS_SENT_KEY='tradutor-stats-ultimo-envio-v1';
const statsQueue=(()=>{try{const q=JSON.parse(localStorage.getItem(STATS_QUEUE_KEY)||'[]');return Array.isArray(q)?q.slice(-500):[]}catch{return[]}})();
let statsLastSent=(()=>{try{return Number(localStorage.getItem(STATS_SENT_KEY))||0}catch{return 0}})();
function saveStatsQueue(){try{statsQueue.length?localStorage.setItem(STATS_QUEUE_KEY,JSON.stringify(statsQueue.slice(-500))):localStorage.removeItem(STATS_QUEUE_KEY)}catch{}}
let statsFlushing=false;
function flushStats(force=false){try{
 if(statsFlushing||!statsQueue.length)return; // um voo só: pagehide+intervalo não embaralham a fila
 if(!shouldSendStats({storage:localStorage,nav:navigator})){statsQueue.length=0;saveStatsQueue();return}
 const now=Date.now();
 if(!force&&statsQueue.length<25&&now-statsLastSent<300000)return; // lote ainda pequeno e envio recente: espera
 const events=statsQueue.splice(0,200);saveStatsQueue();statsLastSent=now;statsFlushing=true;
 try{localStorage.setItem(STATS_SENT_KEY,String(now))}catch{}
 fetch(STATS_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events}),keepalive:true})
  .then(r=>{if(!r.ok)throw new Error('stats')})
  .catch(()=>{statsQueue.unshift(...events);if(statsQueue.length>500)statsQueue.splice(500);saveStatsQueue()}) // falhou: volta pra frente da fila, na ordem
  .finally(()=>{statsFlushing=false});
}catch{}}
function stats(event,extra={}){try{if(!shouldSendStats({storage:localStorage,nav:navigator}))return;const aparelho=event==='visita'?(innerWidth<700?'celular':innerWidth<1100?'tablet':'computador'):undefined;statsQueue.push({event,dia:new Date().toISOString().slice(0,10),...(aparelho?{aparelho}:{}),...extra});if(statsQueue.length>500)statsQueue.splice(0,statsQueue.length-500);saveStatsQueue();flushStats()}catch{}}
setInterval(()=>flushStats(),60000); // sessão longa: um lote a cada 5 min, não a cada clique
addEventListener('pagehide',()=>{if(Date.now()-statsLastSent>=60000||statsQueue.length>=25)flushStats(true)});
// match nasce no ensureMatch() (só ligada/necessária); matchOn
// começa false: IA Labs OFF em toda abertura, mesmo colando a API.
// Só liga quem apertar o ON/OFF do IA Labs (ou o botão Minecraft).
const state={scene:window.__scene||0,provider:'',apiKey:'',apiKeyRaw:'',endpoint:'',watsonProjectId:'',school:false,teacherProvider:'',teacherKey:'',teacherKeyRaw:'',teacherEndpoint:'',teacherProjectId:'',teacherParams:{},files:[],source:'detectar automaticamente',target:'português brasileiro',status:'',progress:0,noLimits:false,type:null,reviewOcr:true,ocrScanned:false,review:null,formats:['pdf','markdown'],pdfProfile:'caseira',showCreditFooter:true,chapters:[],audioText:'',audioChapter:0,uploadsOpen:innerWidth>560,library:[],libraryQuery:'',libraryStatus:'',learnTopic:'',learnGoal:'',project:null,resume:null,memoryCount:0,learn:{phase:'inicio',perguntas:[],respostas:'',nivel:'',passos:[],passo:0,previsao:'',resposta:'',retorno:'',graph:{nodes:[],edges:[]},busy:false,exam:null,session:null,excerpt:null,sources:[],reviewTitle:'',hint:'',hintLevel:0,askQuestion:'',askAnswer:'',errorLessons:[]},learnLanguage:'',tapResult:null,tapWord:'',dictQuery:'',gutterMm:25,offlineStatus:'',annotations:(()=>{try{return JSON.parse(localStorage.getItem('tradutor-anotacoes-v1')||'[]')}catch{return[]}})(),noteExcerpt:'',noteComment:'',noteKind:'erro',legalQuery:'',legalLaw:'',legalUrl:'',legalText:'',srdQuery:'',srdId:'dnd',srdText:'',agents:{active:false,role:'planejar',part:0,total:0,log:[],docPart:0},match:null,matchCamera:'cinema',matchWeights:(()=>{try{return JSON.parse(localStorage.getItem('tradutor-partida-camera-v1')||'{}')}catch{return{}}})(),matchReplay:false,matchOn:false,localOnly:false};
// Salvar automático: cena, tipo, línguas e tema voltam ao reabrir —
// conexão ruim ou fechar a aba não perde o lugar. Sem cadastro, sem
// chave para ver: chave só entra na hora de automatizar a tradução.
try{const saved=JSON.parse(localStorage.getItem('tradutor-estado-v1')||'null');
 if(saved)for(const k of ['scene','type','source','target','learnTopic','learnGoal','formats','pdfProfile','showCreditFooter'])
  if(saved[k]!==undefined)state[k]=saved[k];
 if(!['digital','caseira','grafica','booklet'].includes(state.pdfProfile))state.pdfProfile='caseira';
 state.showCreditFooter=state.showCreditFooter!==false}catch{}
// Atalhos do PWA (manifest.webmanifest): ?atalho=traduzir abre a tela
// KISS de traduzir (cena 0, cartão do livro); ?atalho=aprender abre a
// tela Aprender de verdade (tipo aprender, cena final com o cartão
// Aprender: tema, objetivo e botão de começar). Sem atalho, vale o
// estado guardado. Hash (#traduzir/#aprender) funciona igual.
const atalho=new URLSearchParams(location.search).get('atalho')||location.hash.slice(1);
if(atalho==='traduzir'){state.scene=0;if(state.type==='aprender')state.type='livro'}
else if(atalho==='aprender'){state.type='aprender';state.scene=4}
const SPEAKERS=['Vygotsky, chegando no apartamento em Moema','Muse e as outras IAs, na sala','Freud (com Luria na cozinha)','Piaget, sussurrando no quarto','Na porta de saída: o livro entregue'];
const IMAGES=['moema-1-chegada','moema-2-sala','moema-3-cozinha','moema-4-quarto','moema-5-saida'];
const ALTS=['Cena ficcional gerada por IA: a turma chegando na porta do apartamento em Moema, tour de imobiliária','Cena ficcional gerada por IA: a turma andando pela sala do apartamento em Moema diante da tela','Cena ficcional gerada por IA: a turma na cozinha e no corredor do apartamento em Moema','Cena ficcional gerada por IA: a turma na porta do quarto em Moema, moradores dormindo, sussurrando diante da tela','Cena ficcional gerada por IA: na porta de saída, pessoa de terno e máscara chromakey verde entrega o livro traduzido'];
let dict={};const t=(key,fallback)=>dict[key]||fallback;
const scenes=[
 'Chegamos: na calçada, diante da porta, a turma de terno encara o tablet brilhante das IAs de pelúcia. Tour de imobiliária num apartamento de classe média em Moema — cena impossível, ficção gerada por IA, não é foto real nem encontro histórico. Eu, Vygotsky, na porta, digo o óbvio que o poder finge esquecer: língua se aprende com os outros. Quem impõe uma língua só fecha a escola, o tribunal, o contrato e a brincadeira; quem traduz abre a porta. Aqui a gente abre: livro de RPG em PDF, mangá, comic ou legenda SRT, VTT e ASS, na sua língua — ou aprender com o livro, passo a passo, sem pedir licença à metrópole. A banda Rubik’s Cube Human Rights assina embaixo. Primeiro: o que você quer traduzir?',
 'Muse falando, já dentro da sala: fileira de ternos e fardas diante da tela de gráficos, robô e IA de pelúcia no canto, todo mundo grudado na tela como quem olha outra dimensão. O corretor jurou que a sala tinha vista; era só o portal. Toque numa IA para fazer login e volte; para automatizar tudo, coloque a sua chave de API na opção avançada. A chave é sua e continua sua — ninguém nesta sala, nem Freud interpretando, fica com ela. Quem domina a ferramenta manda; aqui a ferramenta fica na sua mão.',
 'Freud aqui, na cozinha de azulejos, Luria ao lado conferindo o cérebro da operação entre a coifa e o corredor. Todo arquivo reprimido aparece aqui. Faça upload do que vai traduzir e dos livros de referência: no inconsciente de cada termo mora um livro oficial, e é ele que manda no vocabulário — nada de inventar termo, nada de obedecer ao chute da máquina. Na barra de uploads, marque Traduzir ou Referência. Módulo de SWADE? Entram o livro básico, os compêndios e o resto da linha já traduzida. Onde o glossário conflitar com o livro oficial, vale o livro.',
 'Piaget, sussurrando na porta do quarto, drone e robô diante da tela azul para não acordar os moradores. O corretor chamou de visita noturna; eu chamo de aprendizagem: aprende-se por etapas, construindo, e até dormindo se sonha em outra língua. Em qualquer língua do planeta — inclusive língua indígena pouco conhecida, guarani vivo, que não é peça de museu, ou hebraico da direita para a esquerda. Nenhuma lista de menu decide por você: escreva livremente, de qual língua para qual língua?',
 'Fim do tour, porta de saída, placa de tour encerrado na parede: uma pessoa de terno e máscara chromakey verde entrega o livro traduzido, capa e tudo. É o corretor mais estranho de Moema. Lenin, Stalin, Vladimir, Pablo Escobar e Kim Il-sung, líder antijaponês, estão só de figuração ficcional; na ficção da visual novel, até o FSB veio pedir para mudar o visual, e a turma do tour atendeu rindo — sem glorificar crime, violência ou império, e ninguém aqui manda na sua língua. Aperte “Estou com sorte”: sai o livro para imprimir e enfrentar o colonialismo, o mangá, o comic ou a legenda, em PDF, DOCX, EPUB, MOBI, HTML, Markdown ou TXT, com audiolivro por capítulos e Estatísticas públicas agregadas. ⚠ Ouvir usa a voz do seu aparelho; MP3 só com TTS e chave sua.'
];
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
// Conteúdo do livro da pessoa não é interface: notranslate + translate=no
// para nem o dicionário próprio nem o Google (fora das 37) mexerem nele.
const noTranslate=node=>{node.classList.add('notranslate');node.setAttribute('translate','no');return node};
const button=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const plural=(n,singular,pluralForm)=>n===1?singular:pluralForm; // concordância de número nas mensagens
// Busca não re-renderiza a cada tecla: espera a pessoa parar de
// digitar (debounce) — no Android, render por tecla travava a tela.
const debounce=(fn,ms=180)=>{let timer;return(...args)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),ms)}};
// Um campo só de API: colou a chave, a empresa é detectada pelo
// formato dela (detectProvider, local, sem sondar ninguém). Sem
// seletor de empresa. Desconhecida mostra "API ?" e não é chutada.
function apiKeyField(value,placeholder,apply){
 const key=el('input');key.type='password';key.autocomplete='off';key.spellcheck=false;
 key.placeholder=placeholder;key.value=value||'';
 const status=el('small','');status.setAttribute('aria-live','polite');
 const paint=()=>{const v=key.value.trim(),id=detectProvider(v);
  status.textContent=v?(id?'✓ '+AI_PROVIDERS[id].name:'API ?'):'';return{id,key:stripProviderHint(v).key};};
 // Montagem só pinta o status: apply/apiJoin só na edição da pessoa,
 // senão cada render() re-disparava a entrada na partida. Colar já
 // dispara input no navegador — sem onpaste duplicado.
 paint();
 key.oninput=()=>{const{id,key:clean}=paint();apply(clean,id,key.value.trim());};
 return[key,status];
}
// Perfil do PDF da tela final: 'caseira' é o padrão de sempre (margem
// espelhada frente/verso, sem sangria — igual ao sem-perfil do layout).
const pdfExportOptions=()=>({profile:state.pdfProfile,showCreditFooter:state.showCreditFooter,gutterMm:state.gutterMm});
// Resumo visual do preflight guardado em project.preflight (api.js):
// ok/avisos/erros + cada checagem, tudo textContent, sem HTML cru.
function renderPreflightSummary(){
 const pre=state.project?.preflight;
 if(!pre||!Array.isArray(pre.checks))return null;
 const okCount=pre.checks.filter(c=>c.level==='ok').length;
 const warnCount=pre.summary?.warnings??pre.checks.filter(c=>c.level==='aviso').length;
 const errCount=pre.summary?.errors??pre.checks.filter(c=>c.level==='erro').length;
 const box=el('div',null,'preflight-summary'+(errCount?' has-errors':warnCount?' has-warnings':' is-ok'));
 box.setAttribute('role','status');
 const counts=el('div',null,'preflight-counts');
 for(const [icon,n,label] of [['✓',okCount,'ok'],['⚠',warnCount,'avisos'],['✗',errCount,'erros']]){
  const item=el('span',null,'preflight-count');
  item.append(document.createTextNode(`${icon} ${n} `),el('span',label));
  counts.append(item);
 }
 box.append(el('strong','Conferência de impressão (preflight)'),
  el('small',errCount?'Preflight com erros: confira os itens abaixo antes de imprimir.':'Preflight aprovado: sem erros.'),counts);
 const list=el('ul',null,'preflight-checks');
 for(const check of pre.checks){
  const item=el('li',null,'preflight-check level-'+(check.level||'ok'));
  item.append(el('span',check.level==='erro'?'✗':check.level==='aviso'?'⚠':'✓','preflight-icon'),
   noTranslate(el('span',String(check.message||''))));
  list.append(item);
 }
 box.append(list);
 return box;
}
// Um caminho principal por tela: o secundário mora recolhido aqui,
// num toque só — nada some, só sai da frente do botão amarelo.
const moreOptions=(label,...nodes)=>{const d=el('details',null,'more-options');d.append(el('summary',label),...nodes);return d};
// OCR de livro escaneado: opcional e desligado por padrão (não fica
// guardado entre sessões). Mora em Mais opções — a primeira página
// perfeita não muda. Só página sem texto extraível passa por OCR.
// Soberania: livro restrito/só local (ritual, sagrado, da comunidade)
// não sai do aparelho — sem IA online, sem pesquisa de fontes, sem
// glossário gerado online. Memória, pack comunitário e IA local valem.
const localOnlyToggleNodes=()=>{const label=el('label');const toggle=el('input');toggle.type='checkbox';toggle.checked=state.localOnly;
 toggle.setAttribute('aria-label','Livro restrito / só local: nada sai deste aparelho');
 toggle.onchange=()=>state.localOnly=toggle.checked;
 label.append(toggle,document.createTextNode(' 🔒 Livro restrito / só local (nada sai deste aparelho)'));
 return [label,el('small','Para texto restrito da comunidade: sem IA online e sem pesquisa na internet — nem o título. Traduz só com memória deste aparelho, pack comunitário ou IA local (Ollama/LM Studio). Parte que faltar para aqui e avisa, sem enviar nada.')]};
const ocrToggleNodes=()=>{const label=el('label');const toggle=el('input');toggle.type='checkbox';toggle.checked=state.ocrScanned;
 toggle.setAttribute('aria-label','OCR das páginas escaneadas do livro (opcional, desligado por padrão)');
 toggle.onchange=()=>state.ocrScanned=toggle.checked;
 label.append(toggle,document.createTextNode(' OCR das páginas escaneadas do livro (opcional, desligado por padrão)'));
 return [label,el('small','Só para PDF escaneado/só imagem, sem texto: reconhece o texto página a página neste aparelho (Tesseract). Pode levar minutos — cerca de meio minuto a um minuto por página no celular — e o texto reconhecido entra marcado para você conferir, porque OCR erra. Página com texto normal não passa por OCR.')] };
function download(name,bytes,type){const a=el('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

// Cofre Obsidian: biblioteca + grafo em Markdown ligado + Canvas,
// num ZIP só, gerado no aparelho (assets/obsidian.js sob demanda).
async function exportObsidian(){
 const [{buildObsidianVault},{createZip},learn]=await Promise.all([load('obsidian'),load('zip'),load('aprender')]);
 const graph=state.learn.graph?.nodes?.length?state.learn.graph:await learn.graphStore.load().catch(()=>state.learn.graph);
 const files=buildObsidianVault({library:state.library,graph});
 download('cofre-obsidian-tradutor.zip',createZip(files),'application/zip');
}

// Relatório visual: tradução + aprendizado em slides HTML num
// arquivo só (assets/relatorio.js sob demanda).
async function exportVisualReport(){
 const r=await load('relatorio');
 const html=r.buildVisualReport({project:state.project,learn:{graph:state.learn.graph,passos:state.learn.passos,exam:state.learn.exam,topic:state.learnTopic,goal:state.learnGoal},libraryCount:state.library.length,annotations:state.annotations});
 download('relatorio-visual-tradutor.html',new TextEncoder().encode(html),'text/html;charset=utf-8');
}
function renderUploads(){
 let bar=$('uploads');
 if(!bar){bar=el('details',null,'uploads');bar.id='uploads';$('app').append(bar);
  // details nativo: recolhido no Android, sem botão nem re-render.
  bar.ontoggle=()=>{state.uploadsOpen=bar.open};}
 const mb=role=>state.files.filter(x=>!role||x.role===role).reduce((n,x)=>n+x.file.size,0)/1048576;
 const totalMB=mb(),translateMB=mb('traduzir'),refMB=mb('referencia');
 const lim=measuredLimits({deviceMemory:navigator.deviceMemory,hardwareConcurrency:navigator.hardwareConcurrency,jsHeapLimit:performance.memory?.jsHeapSizeLimit});
 bar.hidden=!state.files.length&&state.scene<2;bar.className='uploads';bar.open=!!state.uploadsOpen;bar.replaceChildren(el('summary',`Uploads (${state.files.length}) · ${totalMB.toFixed(1)} MB`),el('small',state.noLimits?`Traduzir: ${translateMB.toFixed(1)} MB (sem limite)`:`Traduzir: ${translateMB.toFixed(1)} MB (limite recomendado: ${lim.translate} MB)`),el('small',state.noLimits?`Referências: ${refMB.toFixed(1)} MB (sem limite)`:`Referências: ${refMB.toFixed(1)} MB (limite recomendado: ${lim.reference} MB)`),el('small',state.noLimits?`Total: ${totalMB.toFixed(1)} MB (sem limite)`:`Total: ${totalMB.toFixed(1)} MB (limite recomendado: ${lim.total} MB${lim.measured?`, medido: ${lim.measured}`:''})`));
 const label=el('label');const toggle=el('input');toggle.type='checkbox';toggle.checked=state.noLimits;toggle.onchange=()=>{state.noLimits=toggle.checked;render()};label.append(toggle,document.createTextNode(' Tirar os limites (computador melhor)'));bar.append(label);
 if(!state.noLimits&&(translateMB>lim.translate||refMB>lim.reference||totalMB>lim.total))bar.append(el('small','Passou do limite recomendado: pode faltar memória. Traduza por partes e coloque menos referências de cada vez.'));
 if(!state.files.length)bar.append(el('small','Nenhum arquivo ainda.'));
 state.files.forEach((item,i)=>{
  const row=el('div',null,'upload-row');row.append(noTranslate(el('span',item.file.name)));
  const select=selectWithOptions('select',[['traduzir','Traduzir'],['referencia','Referência'],['par-original','Par: original'],['par-traduzido','Par: traduzido']]);select.value=item.role;
  select.onchange=()=>{item.role=select.value;render()};
  row.append(select,button('Tirar',()=>{state.files.splice(i,1);render()},'secondary'));bar.append(row);
 });
 // Biblioteca local: referências salvas no IndexedDB deste navegador.
 const lib=el('div',null,'library');
 lib.append(el('strong',`Biblioteca local (${state.library.length})`),
  el('small','Seus livros de referência ficam aqui, neste aparelho, para a próxima tradução não começar do zero. Busque, use de novo, apague quando quiser — nada sai do seu celular. ⚠ Só um aviso: limpar os dados do site apaga a biblioteca junto, então exporte para guardar.'));
 const search=el('input');search.type='search';search.placeholder='Procurar um termo ou livro…';search.value=state.libraryQuery;
 search.oninput=debounce(()=>{state.libraryQuery=search.value;renderUploads();const n=document.querySelector('.library input[type=search]');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}});
 lib.append(search);
 for(const {item,snippet} of (state.libraryQuery.trim()?searchSemantic(state.library,state.libraryQuery):searchLibrary(state.library,state.libraryQuery))){
  const row=el('div',null,'upload-row');
  row.append(noTranslate(el('span',item.name)),noTranslate(el('small',snippet)));
  row.append(button('Usar como referência',()=>{if(!state.files.some(x=>x.libraryId===item.id))state.files.push({file:new File([item.text],item.name.replace(/\.pdf$/i,'')+'.txt',{type:'text/plain'}),role:'referencia',libraryId:item.id,libraryText:item.text});render()},'secondary'),
   button('Apagar',async()=>{await library.remove(item.id).catch(()=>{});state.library=state.library.filter(x=>x.id!==item.id);render()},'secondary'));
  lib.append(row);
 }
 const libRow=el('div',null,'grid');
 libRow.append(button('Guardar referências atuais',async()=>{
   try{state.libraryStatus='Guardando na biblioteca local…';renderUploads();
    const api=await load('api');
    for(const x of state.files.filter(x=>x.role==='referencia')){
     const text=x.libraryText??(/\.pdf$/i.test(x.file.name)?(await api.extractPdfDocument(x.file,{textOnly:true})).pages.join('\n'):await x.file.text().catch(()=>''));
     if(text.trim())await library.save(makeItem({name:x.file.name,size:x.file.size,type:x.file.type,text}));
    }
    state.library=await library.list();state.libraryStatus='Referências guardadas neste aparelho.';
   }catch(e){state.libraryStatus='Não deu para guardar: '+e.message}
   render();
  },'secondary'),
  button('Exportar biblioteca',()=>download('biblioteca-local-tradutor.json',new TextEncoder().encode(exportLibrary(state.library)),'application/json'),'secondary'),
  button('Exportar cofre Obsidian (.zip)',()=>exportObsidian(),'secondary'),button('Compartilhar',shareSite,'secondary'));
 const importInput=el('input');importInput.type='file';importInput.accept='.json,application/json';
 importInput.onchange=async()=>{try{const items=parseLibraryImport(await importInput.files[0].text());for(const i of items)await library.save(i);state.library=await library.list();state.libraryStatus=`${items.length} ${plural(items.length,'referência importada','referências importadas')}.`}catch(e){state.libraryStatus=e.message}render()};
 lib.append(libRow,el('small','Importar biblioteca exportada:'),importInput);
 if(state.libraryStatus)lib.append(el('small',state.libraryStatus));
 const uploadsMore=moreOptions('Mais opções: biblioteca, privacidade e acessibilidade');uploadsMore.append(lib);bar.append(uploadsMore);

 // Privacidade neste aparelho (LGPD): interruptores e direitos da pessoa.
 const priv=el('div',null,'library');
 priv.append(el('strong','Privacidade neste aparelho'),
  el('small','A estatística é só contador agregado e anônimo — e mesmo assim você pode desligar. Biblioteca, memória, retomada e grafo ficam só aqui; guardar sozinho também desliga. Exportar e apagar tudo é aqui, sem pedir licença.'));
 const mkToggle=(label,checked,onchange)=>{const l=el('label');const t=el('input');t.type='checkbox';t.checked=checked;t.onchange=()=>onchange(t.checked);l.append(t,document.createTextNode(' '+label));return l};
 priv.append(mkToggle('Não enviar estatística',statsOptedOut(localStorage),off=>{setStatsOptOut(localStorage,off);if(off){statsQueue.length=0;saveStatsQueue()}render()}),
  mkToggle('Não guardar sozinho neste aparelho',autoSaveOff(localStorage),off=>{setAutoSaveOff(localStorage,off);render()}));
 const privRow=el('div',null,'grid');
 privRow.append(button('Exportar tudo deste aparelho',async()=>{
   const m=await load('memoria'),learn=await load('aprender');
   const pacote={format:'tradutor-dados-do-aparelho-v1',exportedAt:new Date().toISOString(),
    biblioteca:JSON.parse((await import('./biblioteca.js?v=labs45')).exportLibrary(state.library)),
    memoria:JSON.parse(m.exportMemory(await m.memoryStore.list().catch(()=>[]))),
    grafo:JSON.parse(learn.exportGraph(state.learn.graph)),sessaoAprender:await learn.sessionStore.load().catch(()=>null),
    retomada:await m.resumeStore.load().catch(()=>null)};
   download('meus-dados-tradutor.json',new TextEncoder().encode(JSON.stringify(pacote,null,2)),'application/json');
  },'secondary'),
  button('Apagar tudo deste aparelho',async()=>{
   const m=await load('memoria'),learn=await load('aprender');
   await Promise.allSettled([library.clear(),m.memoryStore.clear(),m.resumeStore.clear(),learn.graphStore.clear(),learn.sessionStore.clear()]);
   state.library=[];state.memoryCount=0;state.resume=null;state.annotations=[];saveAnnotations();state.learn.graph=learn.createGraph();state.learn.session=null;
   state.libraryStatus='Apagado: biblioteca, memória, retomada e grafo saíram deste aparelho.';render();
  },'secondary'));
 priv.append(privRow,el('small','A chave de API nunca é guardada: vive só na aba aberta e vai direto para a IA que você escolheu. O livro também: só para essa IA, em trechos.'));
 uploadsMore.append(priv);
 // Acessibilidade + offline: preferências neste aparelho, voz do aparelho.
 const acc=el('div',null,'library');
 acc.append(el('strong','Acessibilidade'),
  el('small','Fonte amigável à dislexia, contraste alto, texto grande e menos movimento. Fica guardado só neste aparelho.'));
 const mkA11y=(label,key)=>{const l=el('label');const t=el('input');t.type='checkbox';t.checked=!!a11y[key];
  t.onchange=()=>{a11y=saveA11y(localStorage,{...a11y,[key]:t.checked});applyA11y(a11y);render()};
  l.append(t,document.createTextNode(' '+label));return l};
 acc.append(mkA11y('Fonte para dislexia','dislexia'),mkA11y('Contraste alto','contraste'),
  mkA11y('Texto grande','grande'),mkA11y('Menos movimento','movimento'),
  mkA11y('Ler a tela em voz alta ao trocar de cena','voz'));
 const voiceRow=el('div',null,'grid');
 voiceRow.append(button('Ouvir esta tela',()=>speakInterface(`${$('speaker').textContent}. ${$('text').textContent} ${state.status||''}`),'secondary'),
  button('Parar a voz',()=>stopInterfaceVoice(),'secondary'));
 acc.append(voiceRow);
 const off=el('div',null,'library');
 off.append(el('strong','Offline de verdade'),
  el('small',navigator.onLine?'Você está online agora. Guarde o site no aparelho e ele abre sem internet depois: telas, motores e biblioteca local. Vídeo das cenas e música continuam precisando de rede.':'Você está offline: o site guardado neste aparelho continua abrindo. Biblioteca, memória e grafo locais seguem aqui.'));
 if(state.offlineStatus)off.append(el('small',state.offlineStatus));
 off.append(button('Guardar para usar offline',async()=>{
   try{
    if(!('serviceWorker' in navigator))throw new Error('Este navegador não guarda site offline.');
    const reg=await navigator.serviceWorker.ready;
    const sw=reg.active||navigator.serviceWorker.controller;
    if(!sw)throw new Error('Recarregue a página uma vez e tente de novo.');
    const q=await import('./qualidade.js?v=labs45').then(m=>m.ensureStorage(navigator,30_000_000)).catch(()=>null);
    if(q&&!q.ok)throw new Error(q.message);
    state.offlineStatus='Guardando telas e motores neste aparelho…'+(q?.warn?' '+q.message:'');renderUploads();
    const reply=await new Promise((resolve,reject)=>{const ch=new MessageChannel();
     ch.port1.onmessage=e=>resolve(e.data);setTimeout(()=>reject(new Error('Demorou demais para guardar.')),30000);
     sw.postMessage({type:'precache'},[ch.port2])});
    state.offlineStatus=reply?.ok?`Guardado: ${reply.cached} arquivos neste aparelho. Sem internet, o site abre igual.`:'Não deu para guardar tudo agora.';
   }catch(e){state.offlineStatus=e.message}
   render();
  },'secondary'));
 off.append(button(t('repairCache','Reparar cache do app'),async()=>{
   try{const m=await import('./qualidade.js?v=labs45');const r=await m.repairCache(window.caches,['tradutor-livros-rpg-','tradutor-runtime-']);
    state.offlineStatus=r.ok?`Cache reparado (${r.deleted.length} guardado(s) apagado(s)). Memória, glossário e biblioteca não foram tocados. Recarregue a página.`:'Este navegador não deixou reparar o cache.';
   }catch(e){state.offlineStatus=e.message}render();
  },'secondary'));
 acc.append(off);
 uploadsMore.append(acc);
}
// Audiolivro sempre visível na tela final, junto da exportação: antes de
// traduzir explica o que faz e mostra a advertência; depois da tradução
// ganha os controles de leitura por capítulos.
const AUDIOBOOK_WARNING='⚠ Advertência: ouvir na tela usa a voz do seu aparelho. Baixar MP3 de verdade usa TTS com sua chave ChatGPT/OpenAI (custa na sua conta); com Gemini/Claude/Muse, baixe o roteiro.';
function renderAudiobookCard(){
 const audio=el('div',null,'card');
 if(!state.chapters.length){
  audio.append(el('strong','Audiolivro'),
   el('p','Depois de traduzir, o audiolivro lê o livro traduzido por capítulos aqui nesta tela: ouvir, pausar, trocar de capítulo, ajustar velocidade e tom, e baixar o roteiro de narração.'),
   el('strong',AUDIOBOOK_WARNING));
  return audio;
 }
 audio.append(el('strong',`Audiolivro (${state.chapters.length} ${plural(state.chapters.length,'capítulo','capítulos')}) — vozes do aparelho`));
 const now=noTranslate(el('p',state.audioText||state.chapters[state.audioChapter]?.chunks[0]||''));
 const withPlayer=async fn=>{if(!state.audioPlayer){const {createAudiobookPlayer}=await load('audiolivro');state.audioPlayer=createAudiobookPlayer(state.chapters,{language:navigator.language||'pt-BR',onChunk:(chapter,chunk,text)=>{state.audioChapter=chapter;state.audioText=text;if(now.isConnected)now.textContent=`Capítulo ${chapter+1}: ${state.chapters[chapter].title} — ${text}`},onEnd:()=>{state.audioText='Fim do audiolivro.'}})}fn(state.audioPlayer)};
 const row=el('div',null,'grid');
 row.append(button('Ouvir',()=>{stats('audiolivro',{tipo:'livro'});withPlayer(p=>p.play())}),button('Pausar',()=>withPlayer(p=>p.pause()),'secondary'),button('Continuar',()=>withPlayer(p=>p.resume()),'secondary'),button('Capítulo anterior',()=>withPlayer(p=>p.previous()),'secondary'),button('Próximo capítulo',()=>withPlayer(p=>p.next()),'secondary'),button('Parar',()=>withPlayer(p=>p.stop()),'secondary'));
 const rate=el('input');rate.type='range';rate.min='0.5';rate.max='2';rate.step='0.1';rate.value='1';rate.oninput=()=>withPlayer(p=>p.setRate(Number(rate.value)));
 const pitch=el('input');pitch.type='range';pitch.min='0.5';pitch.max='1.5';pitch.step='0.1';pitch.value='1';pitch.oninput=()=>withPlayer(p=>p.setPitch(Number(pitch.value)));
 const scriptRow=el('div',null,'grid');
 const script=async format=>{const {narrationScript}=await load('audiolivro');download(`roteiro-narracao.${format}`,new TextEncoder().encode(narrationScript(state.chapters,{format})),format==='md'?'text/markdown':'text/plain')};
 scriptRow.append(button('Roteiro de narração (.md)',()=>script('md'),'secondary'),button('Roteiro (.txt)',()=>script('txt'),'secondary'),
  button('Voz local Kokoro sem chave (~80–330 MB)',async()=>{try{const l=await load('local-ia');const out=await l.kokoroMp3(state.chapters,{onProgress:m=>{state.status=m;render()}});download('audiolivro-local.'+out.ext,out.bytes,out.type);state.status='Audiolivro local pronto, sem chave.'}catch(e){state.status='Parou aqui: '+e.message}render()},'secondary'),
  button('Baixar MP3 (TTS com sua chave)',async()=>{try{const {synthesizeMp3}=await load('audiolivro');state.status='Gerando MP3 trecho a trecho...';render();const mp3=await synthesizeMp3(state.chapters,{provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,localOnly:state.localOnly,onProgress:({chunk,total})=>{state.status=`Gerando MP3 — trecho ${chunk} de ${total}...`;render()}});download('audiolivro.mp3',mp3,'audio/mpeg');stats('mp3',{tipo:'livro',formato:'mp3'});state.status='MP3 pronto e baixado.'}catch(e){state.status=e.message}render()},'secondary'));
 audio.append(now,row,el('small','Velocidade'),rate,el('small','Tom'),pitch,scriptRow,el('strong',AUDIOBOOK_WARNING));
 return audio;
}
function renderReviewCard(){
 const review=state.review;
 const card=el('div',null,'card');
 card.append(el('strong',`Mapa de balões — página ${review.page} de ${review.total}`),
  el('small','Revisão lado a lado: arraste para mudar a ordem de leitura (ou use ↑ ↓), mexa na posição com as setas, edite a tradução. A limpeza do texto usa a cor ao redor do balão.'));
 const font=selectWithOptions('select',[['quadrinhos','Fonte de quadrinhos'],['manga','Fonte mangá'],['classica','Fonte clássica']]);font.value=state.comicFont||'quadrinhos';font.onchange=()=>state.comicFont=font.value;
 card.append(font);
 const upLabel=el('label');const up=el('input');up.type='checkbox';up.checked=state.upscale!==false;up.onchange=()=>state.upscale=up.checked;
 upLabel.append(up,document.createTextNode(' Upscale Lanczos leve em página pequena'));card.append(upLabel);
 const ocrInput=el('input');ocrInput.type='file';ocrInput.accept='image/*';
 ocrInput.onchange=async()=>{try{const l=await load('leitor');state.status='manga-ocr opcional (~117 MB na primeira vez)…';render();const text=await l.mangaOcrLocal(ocrInput.files[0],{onProgress:m=>{state.status=m;render()}});state.status='manga-ocr: '+text.slice(0,400)}catch(e){state.status='Parou aqui: '+e.message}render()};
 card.append(el('small','OCR mangá especializado opcional (~117 MB, nunca padrão):'),ocrInput);
 review.bubbles.forEach((b,i)=>{
  const wrap=el('div',null,'upload-row');wrap.draggable=true;
  wrap.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i));
  wrap.ondragover=e=>e.preventDefault();
  wrap.ondrop=e=>{e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain'));const [item]=review.bubbles.splice(from,1);review.bubbles.splice(i,0,item);render()};
  const cols=el('div',null,'grid');
  const original=noTranslate(el('small',`${i+1}. Original${b.confidence!=null?` (OCR ${Math.round(b.confidence)}%)`:''}: ${b.text}`));
  const text=noTranslate(el('textarea'));text.value=b.translation||'';text.rows=2;text.oninput=()=>b.translation=text.value;
  cols.append(original,text);
  const type=selectWithOptions('select',[['fala','Fala (desenha no balão)'],['onomatopeia','Onomatopeia (arte intacta + rodapé)']]);type.value=b.type||'fala';type.onchange=()=>b.type=type.value;
  const row=el('div',null,'grid');
  const swap=j=>{if(j<0||j>=review.bubbles.length)return;[review.bubbles[i],review.bubbles[j]]=[review.bubbles[j],review.bubbles[i]];render()};
  const nudge=(dx,dy)=>{if(b.bbox)b.bbox={x0:b.bbox.x0+dx,y0:b.bbox.y0+dy,x1:b.bbox.x1+dx,y1:b.bbox.y1+dy};render()};
  row.append(button('↑ ordem',()=>swap(i-1),'secondary'),button('↓ ordem',()=>swap(i+1),'secondary'),
   button('← posição',()=>nudge(-12,0),'secondary'),button('→ posição',()=>nudge(12,0),'secondary'),
   button('↑ posição',()=>nudge(0,-12),'secondary'),button('↓ posição',()=>nudge(0,12),'secondary'));
  wrap.append(cols,type,row);card.append(wrap);
 });
 card.append(button('Continuar e desenhar',()=>{const out=review.bubbles.map(b=>({text:b.text,originalText:b.text,translation:b.translation,type:b.type,bbox:b.bbox}));state.review=null;review.resolve(out)}));
 return card;
}
// Oficina de legendas: sincronia, sobreposição, duração, CPS, falante/ASS,
// revisão junto do vídeo local e Whisper local opcional.
function renderSubtitleToolsCard(){
 const card=el('div',null,'card');
 card.append(el('strong','Oficina de legendas'),
  el('small','Suba uma legenda para deslocar a sincronia, consertar sobreposição/duração e conferir a leitura por segundo. Com vídeo local, a fala atual aparece junto. Nada sai do aparelho.'));
 const subInput=el('input');subInput.type='file';subInput.accept='.srt,.vtt,.ass,.ssa';
 const videoInput=el('input');videoInput.type='file';videoInput.accept='video/*';
 const out=el('div');
 const show=async()=>{
  const leg=await load('legendas');const doc=state.subtitleDoc;if(!doc)return;
  const stats=leg.cueStats(doc);const warn=stats.filter(s=>s.warnings.length);
  out.replaceChildren(el('small',`${doc.cues.length} falas · falantes: ${leg.speakersOf(doc).join(', ')||'—'} · ${warn.length} com aviso de leitura/duração.`),
   ...warn.slice(0,12).map(s=>el('small',`⚠ ${s.index}. ${s.start} (${s.cps} caracteres/segundo): ${s.warnings.join('; ')}`)));
 };
 subInput.onchange=async()=>{try{const leg=await load('legendas');state.subtitleDoc=leg.parseSubtitles(await subInput.files[0].text(),subInput.files[0].name);state.subtitleName=subInput.files[0].name;await show()}catch(e){state.status=e.message}render()};
 const row=el('div',null,'grid');
 const shift=ms=>async()=>{const leg=await load('legendas');if(state.subtitleDoc){leg.shiftCues(state.subtitleDoc,ms);await show();render()}};
 row.append(button('−0,5s sincronia',shift(-500),'secondary'),button('+0,5s sincronia',shift(500),'secondary'),
  button('Consertar sobreposição/duração',async()=>{const leg=await load('legendas');if(state.subtitleDoc){const r=leg.fixOverlaps(state.subtitleDoc);state.status=`Sobreposição/duração: ${r.fixed} ajustes.`;await show()}render()},'secondary'),
  button('Baixar legenda ajustada',async()=>{const leg=await load('legendas');if(state.subtitleDoc)download(state.subtitleName||'legenda.srt',new TextEncoder().encode(leg.exportSubtitles(state.subtitleDoc)),'text/plain')},'secondary'));
 const whisperInput=el('input');whisperInput.type='file';whisperInput.accept='audio/*,video/*';
 whisperInput.onchange=async()=>{try{const l=await load('local-ia');state.status='Transcrevendo no aparelho (Whisper local, ~40–150 MB na primeira vez)…';render();const text=await l.transcribeLocal(whisperInput.files[0],{onProgress:m=>{state.status=m;render()}});state.status='Transcrição local: '+text.slice(0,600)}catch(e){state.status='Parou aqui: '+e.message}render()};
 card.append(el('small','Legenda:'),subInput,row,out,
  el('small','Vídeo para revisar junto (fica no aparelho):'),videoInput,
  el('small','Transcrever áudio/vídeo local (Whisper opcional):'),whisperInput);
 let videoUrl=null,videoEl=null,nowEl=null;
 videoInput.onchange=()=>{
  if(videoUrl)URL.revokeObjectURL(videoUrl); // trocar o vídeo não vaza a URL antiga
  videoEl?.remove();nowEl?.remove();
  const video=document.createElement('video');video.controls=true;video.style.width='100%';
  videoUrl=URL.createObjectURL(videoInput.files[0]);video.src=videoUrl;videoEl=video;
  const now=el('p','');nowEl=now;
  video.ontimeupdate=async()=>{const leg=await load('legendas');const ms=video.currentTime*1000;const cue=(state.subtitleDoc?.cues||[]).find(c=>leg.parseTime(c.start)<=ms&&ms<=leg.parseTime(c.end));now.textContent=cue?`${cue.speaker?cue.speaker+': ':''}${cue.text}`:''};
  card.append(video,now);
 };
 return card;
}
// Aprender com o livro: diagnóstico -> passo a passo (prever, explicar,
// conferir) -> prática separada. Fonte: livros subidos, referências e
// biblioteca local, com citação de página/trecho. Grafo local no aparelho.
async function learnSources(api){
 const sources=[];
 const addFile=async item=>{
  const f=item.file||item;
  if(item.libraryText){sources.push({name:f.name,text:item.libraryText});return}
  if(/\.pdf$/i.test(f.name)){const d=await api.extractPdfDocument(f,{textOnly:true});sources.push({name:f.name,text:d.pages.map((t,i)=>`[p. ${i+1}]\n${t}`).join('\n\n')})}
  else sources.push({name:f.name,text:await f.text().catch(()=>'')});
 };
 for(const x of state.files)await addFile(x);
 for(const item of state.library)if(!sources.some(s=>s.name===item.name))sources.push({name:item.name+' (biblioteca local)',text:item.text});
 return sources.filter(s=>s.text.trim());
}
async function learnAsk(build,...args){
 const api=await load('api'),learn=await load('aprender');
 if(!state.learn.ctx){
  const sources=await learnSources(api);
  state.learn.sources=sources;state.learn.ctx={topic:state.learnTopic||state.files.find(x=>x.role==='traduzir')?.file.name||'',goal:state.learnGoal,language:state.learnLanguage||state.target,sources,graph:state.learn.graph,errorLessons:state.learn.errorLessons};
 }
 state.learn.ctx.graph=state.learn.graph;
 const prompt=build(state.learn.ctx,...args);
 const text=state.localAsk?await state.localAsk(prompt):await api.translateWithProvider({provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,localOnly:state.localOnly,prompt});
 return {learn,data:learn.parseLearnJson(text)};
}
async function saveGraph(learn){if(!autoSaveOff(localStorage))await learn.graphStore.save(state.learn.graph).catch(()=>{})}
async function saveLearnSession(){try{const learn=await load('aprender');const sess=learn.serializeSession(state.learn,{topic:state.learnTopic,goal:state.learnGoal,language:state.learnLanguage||state.target});state.learn.session=sess;if(!autoSaveOff(localStorage))await learn.sessionStore.save(sess)}catch{}}
async function startLearn(){
 if(state.learn.busy){showStatus('Já estou preparando o diagnóstico. Espera um pouquinho — não precisa apertar de novo.');return}
 if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Falta a IA para começar: volte à etapa da IA e coloque sua chave de API, ou carregue a IA local no cartão Aprender abaixo. Login no chat sozinho não deixa o site apertar os botões dentro da IA.');return}
 if(!String(state.learnTopic||'').trim()&&!state.files.length&&!state.library.length){showStatus('Falta o tema: escreva o que você quer aprender no cartão Aprender abaixo, suba um livro ou guarde referências na biblioteca local. Depois aperte “Começar a aprender” de novo.');return}
 try{
  stats('comecou',{tipo:'aprender',origem:state.source,destino:state.target});
  state.learn={...state.learn,phase:'inicio',ctx:null,busy:true,retorno:''};
  showStatus(state.localAsk&&!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey?'IA local lendo as fontes e descobrindo onde o seu entendimento para… No celular pode demorar.':'Lendo os livros subidos e descobrindo onde o seu entendimento para…');
  const {data}=await learnAsk((await load('aprender')).buildDiagnosticPrompt);
  const perguntas=(Array.isArray(data.perguntas)?data.perguntas:[]).map(q=>String(q||'').trim()).filter(Boolean);
  if(!perguntas.length)throw new Error('A IA respondeu sem as perguntas do diagnóstico. Aperte “Começar a aprender” de novo; se repetir, confira a chave ou carregue a IA local.');
  state.learn.perguntas=perguntas;state.learn.nivel=data.nivel||'';state.learn.phase='diagnostico';state.learn.busy=false;
  showStatus('Responda do seu jeito, sem medo de errar: é assim que a gente acha o ponto de partida.');
 }catch(e){state.learn.busy=false;showStatus(`Parou aqui: ${e.message}`)}
}
function renderLearnCard(){
 const L=state.learn,card=el('div',null,'card');
 card.append(el('strong','Aprender com o livro'));
 const area=(value,set,placeholder)=>{const t=el('textarea');t.rows=3;t.value=value;t.placeholder=placeholder;t.oninput=()=>set(t.value);return t};
 const busy=fn=>async()=>{if(L.busy)return;L.busy=true;render();let falhou=false;try{await fn();await saveLearnSession()}catch(e){falhou=true;state.status=`Parou aqui: ${e.message}`}L.busy=false;render();if(falhou)document.querySelector('.status-card')?.scrollIntoView({block:'nearest',behavior:'smooth'})};
 if(L.phase==='inicio'){
  card.append(el('p','A sua IA lê os livros que você subiu, as referências e a biblioteca local, descobre onde o seu entendimento para e ensina passo a passo, citando página e trecho: você prevê, ela explica, você confere. A prática é separada, a revisão volta na hora certa, e o grafo do que você aprendeu fica neste aparelho.'));
  const topic=el('input');topic.placeholder='Tema (ex.: regras de combate do SWADE)';topic.value=state.learnTopic;topic.oninput=()=>state.learnTopic=topic.value;
  const goal=el('input');goal.placeholder='Seu objetivo (ex.: mestrar sem consultar o livro toda hora)';goal.value=state.learnGoal;goal.oninput=()=>state.learnGoal=goal.value;
  card.append(el('strong','O que você quer aprender?'),topic,goal,el('small','Escreva o tema aqui mesmo, sem voltar de tela. Livro é opcional; depois aperte o botão amarelo “Começar a aprender”.'));
  const lang=el('input');lang.placeholder='Língua em que quer aprender (ex.: guarani, inglês…)';lang.value=state.learnLanguage;lang.setAttribute('list','languages');lang.oninput=()=>state.learnLanguage=lang.value;
  card.append(el('small','Aprender em outra língua: a lição vem nela, os termos do livro ficam no original.'),lang);
  const localBox=el('div',null,'library');
  localBox.append(el('strong','IA local opcional (sem chave)'),
   el('small','⚠ Só baixa modelo se você apertar, com o peso avisado. Roda no seu aparelho: texto/áudio não sai dele. No celular pode demorar.'));
  const localRow=el('div',null,'grid');
  localRow.append(button('IA de texto local (~100–500 MB)',busy(async()=>{const l=await load('local-ia');state.localAsk=await l.loadLocalText({onProgress:m=>{state.status=m;render()}});state.status='IA local pronta neste aparelho. Ela é pequena: confira as respostas no livro.'}),'secondary'),
   button('WebLLM pesado (~1–4 GB)',busy(async()=>{const l=await load('local-ia');state.localAsk=await l.loadWebLlm({onProgress:m=>{state.status=m;render()}});state.status='WebLLM pronto neste aparelho.'}),'secondary'));
  const audioInput=el('input');audioInput.type='file';audioInput.accept='audio/*';
  audioInput.onchange=async()=>{try{const l=await load('local-ia');state.status='Transcrevendo no aparelho (Whisper local, ~40–150 MB na primeira vez)…';render();const text=await l.transcribeLocal(audioInput.files[0],{onProgress:m=>{state.status=m;render()}});state.learnTopic=(state.learnTopic+' '+text.slice(0,200)).trim();state.status='Transcrição local: '+text.slice(0,500)}catch(e){state.status='Parou aqui: '+e.message}render()};
  localBox.append(localRow,el('small','Transcrever áudio local (Whisper, sem sair do aparelho):'),audioInput);
  card.append(moreOptions('Mais opções: IA local sem chave e transcrever áudio',localBox));
  if(L.session?.passos?.length){const sumBox=el('div');card.append(sumBox);
  load('aprender').then(learn=>{if(!sumBox.isConnected)return;const sum=learn.sessionSummary(L.session,L.graph);
   if(sum)sumBox.replaceChildren(el('small',`Você parou em ${sum.percent}%${sum.nextTitle?` — próximo: ${sum.nextTitle}`:''} · domínio ${sum.mastery}%${sum.due?` · ${sum.due} ${plural(sum.due,'revisão vencida','revisões vencidas')}`:''}.`))}).catch(()=>{});
  card.append(button('Continuar de onde parou',()=>{Object.assign(L,{phase:L.session.phase==='fim'?'fim':(L.session.phase||'passo'),perguntas:L.session.perguntas||[],respostas:L.session.respostas||'',nivel:L.session.nivel||'',passos:L.session.passos,passo:L.session.passo||0,previsao:L.session.previsao||'',resposta:L.session.resposta||'',retorno:L.session.retorno||'',exam:L.session.exam||null,ctx:null});state.learnTopic=L.session.topic||state.learnTopic;state.learnGoal=L.session.goal||state.learnGoal;state.learnLanguage=L.session.language||state.learnLanguage;state.status='Sessão retomada neste aparelho.';render()}))}
 }
 if(L.phase==='diagnostico'){
  if(L.nivel)card.append(noTranslate(el('p',L.nivel)));
  L.perguntas.forEach((q,i)=>card.append(noTranslate(el('p',`${i+1}. ${q}`))));
  card.append(area(L.respostas,v=>L.respostas=v,'Suas respostas, do seu jeito…'),
   button('Montar meu caminho',busy(async()=>{
    const {data}=await learnAsk((await load('aprender')).buildPlanPromptV2,L.respostas);
    L.nivel=data.nivel||L.nivel;L.passos=data.passos||[];L.passo=0;L.phase=L.passos.length?'passo':'fim';
    state.status=L.passos.length?`Onde o entendimento para: ${L.nivel}`:'A IA não montou passos. Tente de novo.';
   })));
 }
 const step=L.passos[L.passo];
 if(step&&['passo','explicacao','retorno','pratica','pratica-retorno'].includes(L.phase)){
  card.append(el('strong',`Passo ${L.passo+1} de ${L.passos.length}: ${step.titulo}`));
  if(step.fonte)card.append(el('small',`Fonte: ${step.fonte}`));
  if(step.preRequisito||step.erroComum||step.minutos)card.append(el('small',[step.preRequisito?`Pré-requisito: ${step.preRequisito}`:'',step.erroComum?`Erro comum: ${step.erroComum}`:'',step.minutos?`~${step.minutos} min`:''].filter(Boolean).join(' · ')));
 }
 if(L.phase==='passo'&&step)card.append(noTranslate(el('p',step.pergunta)),
  area(L.previsao,v=>L.previsao=v,'Sua previsão, antes da explicação…'),
  button('Revelar a explicação',busy(async()=>{
   const {data}=await learnAsk((await load('aprender')).buildExplainPrompt,step,L.previsao);
   Object.assign(step,data);L.phase='explicacao';L.resposta='';
  })));
 if(L.phase==='explicacao'&&step){card.append(noTranslate(el('p',step.explicacao||'')),...(Array.isArray(step.jeitos)?step.jeitos.slice(0,3).map((j,i)=>noTranslate(el('p',`${i+1}. ${j}`))):[]),noTranslate(el('p',step.conferir||'')));
  const cites=[...new Map([...(step.explicacao||'').matchAll(/\[([^\],]+?)(?:,\s*p\.\s*(\d+))?\]/g)].map(m=>[m[0],{raw:m[0],file:m[1].trim(),page:m[2]?Number(m[2]):null}])).values()];
  if(step.fonte&&!cites.length)cites.push({raw:step.fonte,file:String(step.fonte).split(',')[0].trim(),page:Number((String(step.fonte).match(/p\.\s*(\d+)/)||[])[1])||null});
  if(cites.length){const crow=el('div',null,'grid');for(const c of cites)crow.append(button(`Abrir trecho ${c.raw}`,busy(async()=>{const learn=await load('aprender');if(!L.sources?.length)L.sources=await learnSources(await load('api'));L.excerpt=learn.findExcerpt(L.sources,c)||{file:c.file,page:c.page,excerpt:'Trecho não achado nas fontes subidas. Suba o livro de novo para abrir a página.'}}),'secondary'));card.append(crow)}
  card.append(
  area(L.resposta,v=>L.resposta=v,'Sua resposta…'),
  button('Conferir',busy(async()=>{
   const {learn,data}=await learnAsk((await load('aprender')).buildCheckPrompt,step,L.resposta);
   L.retorno=data.retorno||'';
   learn.recordNode(L.graph,{title:step.titulo,status:data.entendeu?'aprendido':'aprendendo',topic:state.learnTopic});learn.scheduleReview(L.graph,step.titulo,data.entendeu?2:0);
   if(!data.entendeu)L.errorLessons.push(learn.makeErrorLesson(L.graph,{concept:step.titulo,error:L.resposta,correction:data.retorno||''}));
   if(L.passo>0)learn.linkNodes(L.graph,L.passos[L.passo-1].titulo,step.titulo);
   await saveGraph(learn);L.phase='retorno';
  })))}
 if(L.phase==='retorno'&&step){
  card.append(noTranslate(el('p',L.retorno)));
  const row=el('div',null,'grid');
  row.append(button('Prática separada',busy(async()=>{
    const {data}=await learnAsk((await load('aprender')).buildPracticePrompt,step);
    Object.assign(step,data);L.phase='pratica';L.resposta='';
   }),'secondary'),
   button(L.passo+1<L.passos.length?'Próximo passo':'Terminar',()=>{L.passo++;L.previsao='';L.retorno='';L.phase=L.passo<L.passos.length?'passo':'fim';if(L.phase==='fim')stats('terminou',{tipo:'aprender'});render()}));
  card.append(row);
 }
 if(L.phase==='pratica'&&step)card.append(noTranslate(el('p',step.exercicio||'')),
  ...(L.hint?[el('small',`Dica ${L.hintLevel}/3: ${L.hint}`)]:[]),
  button('Pedir uma dica',busy(async()=>{
   if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)throw new Error('Para a dica com a sua IA, coloque sua chave de API na etapa da IA.');
   L.hintLevel=Math.min(3,(L.hintLevel||0)+1);
   const {data}=await learnAsk((await load('aprender')).buildHintPrompt,step,L.hintLevel);
   L.hint=data.dica||'';
  }),'secondary'),
  area(L.resposta,v=>L.resposta=v,'Sua resposta do exercício…'),
  button('Conferir a prática',busy(async()=>{
   const {learn,data}=await learnAsk((await load('aprender')).buildPracticeCheckPrompt,step,L.resposta);
   L.retorno=data.retorno||'';
   step.lastCorrect=!!data.acertou;learn.scheduleReview(L.graph,step.titulo,data.acertou?3:1);if(!data.acertou)L.errorLessons.push(learn.makeErrorLesson(L.graph,{concept:step.titulo,error:L.resposta,correction:data.retorno||''}));await saveGraph(learn);
   L.phase='pratica-retorno';
  })));
 if(L.phase==='pratica-retorno'&&step){
  card.append(noTranslate(el('p',L.retorno)));
  card.append(button(L.passo+1<L.passos.length?'Próximo passo':'Terminar',()=>{L.passo++;L.previsao='';L.retorno='';L.phase=L.passo<L.passos.length?'passo':'fim';if(L.phase==='fim')stats('terminou',{tipo:'aprender'});render()}));
 }
 if(L.phase==='fim')card.append(el('p','Caminho terminado por agora. O grafo abaixo guarda o que você aprendeu neste aparelho — exporte para continuar em outro lugar.'));
 if(L.busy)card.append(el('small','A sua IA está pensando…'));
 if(L.excerpt)card.append(el('strong',`Trecho — ${L.excerpt.file}${L.excerpt.page?`, p. ${L.excerpt.page}`:''}`),noTranslate(el('p',L.excerpt.excerpt)));
 // Revisão espaçada, flashcards e modo prova.
 const tools=el('div',null,'library');
 tools.append(el('strong','Revisar, flashcards e prova'),
  el('small','Conceito aprendido volta para revisão antes de você esquecer. Flashcards exportam em TSV (Anki) e JSON. A prova é só prática, com nota por capítulo. Tudo neste aparelho.'));
 const due=L.graph.nodes.filter(n=>n.dueAt&&n.dueAt<=Date.now());
 const masteryBox=el('div');tools.append(masteryBox);
 load('aprender').then(learn=>{if(!masteryBox.isConnected)return;
  const m=learn.graphMastery(L.graph),f=learn.reviewForecast(L.graph);
  masteryBox.replaceChildren(el('small',m.total?`Domínio estimado: ${m.percent}% (${m.learned}/${m.total} aprendidos)${m.weakest.length?` · reforçar: ${m.weakest.map(w=>`${w.title} ${w.mastery}%`).join(', ')}`:''}`:'Domínio aparece depois do primeiro conceito.'),
   el('small',`Revisões: ${f.overdue} vencidas · ${f.next7} nos próximos 7 dias · ${f.next30} em 30 dias.`));
 }).catch(()=>{});
 tools.append(el('small',due.length?`${due.length} ${plural(due.length,'conceito esperando revisão','conceitos esperando revisão')} agora.`:'Nenhuma revisão vencida agora.'));
 const trow=el('div',null,'grid');
 if(due.length)trow.append(button('Revisar agora',()=>{L.reviewTitle=due[0].title;L.phase='revisao';L.resposta='';render()}));
 trow.append(button('Flashcards TSV (Anki)',async()=>{const learn=await load('aprender');download('flashcards-aprender.tsv',new TextEncoder().encode(learn.exportFlashcardsTsv(learn.makeFlashcards(L.passos,L.graph))),'text/tab-separated-values')},'secondary'),
  button('Flashcards JSON',async()=>{const learn=await load('aprender');download('flashcards-aprender.json',new TextEncoder().encode(learn.exportFlashcardsJson(learn.makeFlashcards(L.passos,L.graph))),'application/json')},'secondary'),
  button('Flashcards cloze TSV',async()=>{const learn=await load('aprender');download('flashcards-cloze.tsv',new TextEncoder().encode(learn.exportFlashcardsTsv(learn.makeClozeCards(L.passos))),'text/tab-separated-values')},'secondary'));
 if(L.passos.length||L.graph.nodes.length)trow.append(button('Modo prova',busy(async()=>{
   if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)throw new Error('Para a prova com a sua IA, coloque sua chave de API na etapa da IA.');
   const {data}=await learnAsk((await load('aprender')).buildExamPrompt,L.passos.length?L.passos:L.graph.nodes.map(n=>({titulo:n.title})));
   L.exam={perguntas:data.perguntas||[],respostas:'',resultados:null,score:null};L.phase='prova';
  }),'secondary'));
 tools.append(trow);
 const trailBox=el('div');tools.append(trailBox);
 load('aprender').then(learn=>{if(!trailBox.isConnected)return;
  const trail=learn.goalTrail(L.passos,L.graph,state.learnGoal);
  const chapters=learn.chapterProgress(L.passos,L.graph);
  const daily=learn.dailyReviewProgress(L.graph);
  trailBox.replaceChildren(
   el('strong',`Trilha do objetivo${state.learnGoal?`: ${state.learnGoal}`:''} — ${trail.percent}%`),
   ...trail.milestones.map(m=>el('small',`${m.done?'●':'○'} ${m.step}. ${m.title}${m.minutos?` (~${m.minutos} min)`:''}`)),
   ...(chapters.length?[el('small',`Progresso por capítulo: ${chapters.map(c=>`${c.title} ${c.percent}%`).join(' · ')}`)]:[]),
   el('small',`Revisão do dia: ${daily.percent}% (${daily.reviewedToday} feitas, ${daily.due} vencidas).`),
   ...(L.errorLessons.length?[el('small',`Erros que viraram lição: ${L.errorLessons.map(e=>e.concept).join(', ')} — o que mais tropeça vira foco da próxima lição e volta na revisão.` )]:[]));
 }).catch(()=>{});
 const askBox=el('div',null,'library');
 askBox.append(el('strong','Perguntar ao livro (só com citação)'),
  el('small','A IA só responde com o que está nas fontes subidas, citando página. Se não estiver lá, ela diz que não achou — sem completar de memória.'));
 const askInput=el('input');askInput.placeholder='Sua pergunta sobre o livro…';askInput.value=L.askQuestion;
 askInput.oninput=()=>L.askQuestion=askInput.value;
 askBox.append(askInput,button('Perguntar com citação',busy(async()=>{
   if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)throw new Error('Para perguntar com a sua IA, coloque sua chave de API na etapa da IA.');
   if(!L.askQuestion.trim())throw new Error('Escreva a pergunta primeiro.');
   const {learn,data}=await learnAsk((await load('aprender')).buildAskPrompt,L.askQuestion);
   L.askAnswer=data.resposta||'';
   if(!L.sources?.length)L.sources=await learnSources(await load('api'));
   const audit=learn.auditCitations(L.askAnswer,L.sources);
   const bad=audit.filter(a=>!a.ok);
   if(bad.length)L.askAnswer+=` ⚠ Citação para conferir: ${bad.map(b=>`${b.raw} (${b.problem})`).join(', ')}.`;
  }),'secondary'));
 if(L.askAnswer)askBox.append(noTranslate(el('p',L.askAnswer)));
 tools.append(askBox);
 if(L.passos.length){
  const summaryRow=el('div',null,'grid');
  summaryRow.append(button('Resumo de 1 página do passo atual',busy(async()=>{
    if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)throw new Error('Para o resumo com a sua IA, coloque sua chave de API na etapa da IA.');
    const chapter=(L.passos[L.passo]||L.passos[0]).titulo;
    const {learn,data}=await learnAsk((await load('aprender')).buildChapterSummaryPrompt,chapter);
    download(`resumo-1-pagina-${chapter.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.md`,
     new TextEncoder().encode(learn.chapterSummaryMarkdown(chapter,data.resumo||'')),'text/markdown');
    state.status=`Resumo de 1 página de “${chapter}” baixado.`;
   }),'secondary'),
   button('Exemplo do próprio livro',busy(async()=>{
    const learn=await load('aprender');
    if(!L.sources?.length)L.sources=await learnSources(await load('api'));
    const chapter=(L.passos[L.passo]||L.passos[0]).titulo;
    const found=learn.findBookExample(L.sources,chapter);
    L.askAnswer=found?`Exemplo do livro — ${found.file}${found.page?`, p. ${found.page}`:''}: “${found.example}”`:`Não achei “${chapter}” literal nas fontes subidas.`;
   }),'secondary'));
  tools.append(summaryRow);
 }
 if(L.phase==='revisao'){
  const node=L.graph.nodes.find(n=>n.title===L.reviewTitle)||due[0];
  if(node){card.append(el('strong',`Revisão: ${node.title}`),el('p','Tente lembrar sem olhar. Depois diga como foi, com honestidade — é isso que marca a próxima volta.'),
   area(L.resposta,v=>L.resposta=v,'O que você lembra…'));
   const grow=el('div',null,'grid');
   for(const [label,grade] of [['Esqueci',0],['Difícil',1],['Bom',2],['Fácil',3]])grow.append(button(label,busy(async()=>{const learn=await load('aprender');learn.scheduleReview(L.graph,node.title,grade);await saveGraph(learn);const next=learn.dueNodes(L.graph)[0];L.reviewTitle=next?.title||'';L.resposta='';if(!next){L.phase=L.passos.length?'fim':'inicio';state.status='Revisão em dia. O próximo conceito volta na hora certa.'}}),'secondary'));
   card.append(grow)}
 }
 if(L.phase==='prova'&&L.exam){
  card.append(el('strong','Prova — só prática, sem explicação'));
  L.exam.perguntas.forEach((q,i)=>card.append(noTranslate(el('p',`${i+1}. [${q.capitulo}] ${q.pergunta}`))));
  if(!L.exam.resultados)card.append(area(L.exam.respostas,v=>L.exam.respostas=v,'Suas respostas, numeradas…'),
   button('Corrigir a prova',busy(async()=>{
    const {learn,data}=await learnAsk((await load('aprender')).buildExamCheckPrompt,L.exam.perguntas,L.exam.respostas);
    L.exam.resultados=data.resultados||[];L.exam.resumo=data.resumo||'';L.exam.score=learn.scoreExam(L.exam.resultados);
    for(const r of L.exam.resultados)learn.scheduleReview(L.graph,r.capitulo,r.acertou?2:0);
    await saveGraph(learn);
   })));
  else{
   card.append(el('p',`Nota: ${L.exam.score.nota} (${L.exam.score.acertos} de ${L.exam.score.total}). ${L.exam.resumo||''}`));
   for(const [cap,s] of Object.entries(L.exam.score.porCapitulo))card.append(el('small',`${cap}: nota ${s.nota} (${s.acertos}/${s.total})`));
   for(const r of L.exam.resultados)card.append(el('small',`${r.acertou?'✓':'✗'} ${r.capitulo} — ${r.retorno||''}`));
   if(L.exam.resultados.some(r=>!r.acertou))card.append(button('Refazer só os capítulos errados',busy(async()=>{
    if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey)throw new Error('Para refazer a prova com a sua IA, coloque sua chave de API na etapa da IA.');
    const {data}=await learnAsk((await load('aprender')).buildRetestPrompt,L.exam.resultados);
    L.exam={perguntas:data.perguntas||[],respostas:'',resultados:null,score:null};
   }),'secondary'));
  }
 }
 // Grafo de conhecimento local: conceitos do livro e ligações entre eles.
 const graph=el('div',null,'library');
 graph.append(el('strong',`Grafo do que você aprendeu (${L.graph.nodes.length})`),
  el('small','Fica neste aparelho. ⚠ Limpar os dados do site apaga o grafo junto, então exporte para guardar.'));
 if(!L.graph.nodes.length)graph.append(el('small','Nenhum conceito ainda. Comece a aprender e eles aparecem aqui.'));
 for(const n of L.graph.nodes)graph.append(el('small',`${n.status==='aprendido'?'●':'○'} ${n.title} — ${n.status}${n.dueAt?` · revisão ${new Date(n.dueAt).toLocaleDateString()}`:''}`));
 if(L.graph.nodes.length){
  // Grafo interativo: tocar no nó abre a lição/revisão, arrastar move
  // o nó, arrastar o fundo desloca, pinça/roda/botões dão zoom e o
  // mapa atual exporta em SVG. O visualizador de diagramas abaixo
  // continua igual.
  const W=320,H=220,nodes=L.graph.nodes,cx=W/2,cy=H/2,r=Math.max(40,Math.min(cx,cy)-36);
  const pos=new Map(nodes.map((n,i)=>{const a=nodes.length===1?0:2*Math.PI*i/nodes.length-Math.PI/2;return [n.id,{x:nodes.length===1?cx:cx+r*Math.cos(a),y:nodes.length===1?cy:cy+r*Math.sin(a)}]}));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('class','graph-map');svg.setAttribute('role','img');svg.setAttribute('aria-label','Mapa interativo do grafo de conceitos: toque num nó, arraste para mover, pinça para zoom');
  const mk=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
  const view=mk('g',{class:'graph-view'});svg.append(view);
  const viewState={k:1,x:0,y:0};
  const applyView=()=>view.setAttribute('transform',`translate(${viewState.x} ${viewState.y}) scale(${viewState.k})`);
  const edgeEls=[];
  for(const e of L.graph.edges){const a=pos.get(e.from),b=pos.get(e.to);if(a&&b){const line=mk('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'graph-edge'});line.dataset.from=e.from;line.dataset.to=e.to;edgeEls.push(line);view.append(line)}}
  const paintEdges=()=>{for(const line of edgeEls){const a=pos.get(line.dataset.from),b=pos.get(line.dataset.to);line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);line.setAttribute('x2',b.x);line.setAttribute('y2',b.y)}};
  const toSvg=ev=>{const rect=svg.getBoundingClientRect();return {x:(ev.clientX-rect.left)/rect.width*W,y:(ev.clientY-rect.top)/rect.height*H}};
  const toWorld=ev=>{const p=toSvg(ev);return {x:(p.x-viewState.x)/viewState.k,y:(p.y-viewState.y)/viewState.k}};
  let drag=null;const pointers=new Map();let pinch=null;
  svg.addEventListener('pointerdown',ev=>{pointers.set(ev.pointerId,toSvg(ev));svg.setPointerCapture?.(ev.pointerId);
   if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:viewState.k};drag=null}
   else if(!drag)drag={kind:'pan',start:toSvg(ev),x:viewState.x,y:viewState.y,moved:false}});
  svg.addEventListener('pointermove',ev=>{
   if(pointers.has(ev.pointerId))pointers.set(ev.pointerId,toSvg(ev));
   if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>0)viewState.k=Math.max(.4,Math.min(4,pinch.k*d/pinch.d));applyView();return}
   if(!drag)return;const p=toSvg(ev);
   if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>4)drag.moved=true;
   if(drag.kind==='pan'){viewState.x=drag.x+(p.x-drag.start.x);viewState.y=drag.y+(p.y-drag.start.y);applyView()}
   else if(drag.kind==='node'){const w=toWorld(ev);const at=pos.get(drag.id);at.x=w.x-drag.dx;at.y=w.y-drag.dy;drag.el.setAttribute('transform',`translate(${at.x-drag.ox} ${at.y-drag.oy})`);paintEdges()}
  });
  const endPointer=ev=>{pointers.delete(ev.pointerId);if(pointers.size<2)pinch=null;
   if(drag&&drag.kind==='node'&&!drag.moved)drag.jump();
   if(pointers.size===0)drag=null};
  svg.addEventListener('pointerup',endPointer);svg.addEventListener('pointercancel',endPointer);
  svg.addEventListener('wheel',ev=>{ev.preventDefault();viewState.k=Math.max(.4,Math.min(4,viewState.k*(ev.deltaY<0?1.12:0.89)));applyView()},{passive:false});
  for(const n of nodes){const p=pos.get(n.id);const g=mk('g',{class:'graph-node',tabindex:'0',role:'button','aria-label':n.title});
   g.append(mk('circle',{cx:p.x,cy:p.y,r:16,class:n.status==='aprendido'?'graph-dot done':'graph-dot'}));
   const t=mk('text',{x:p.x,y:p.y+30,'text-anchor':'middle',class:'graph-label'});t.textContent=n.title.length>18?n.title.slice(0,17)+'…':n.title;g.append(t);
   const jump=()=>{const i=L.passos.findIndex(s=>s.titulo===n.title);if(i>=0){L.passo=i;L.phase='passo';L.previsao=''}else{L.reviewTitle=n.title;L.phase='revisao';L.resposta=''}render()};
   g.addEventListener('pointerdown',ev=>{ev.stopPropagation();pointers.set(ev.pointerId,toSvg(ev));svg.setPointerCapture?.(ev.pointerId);const w=toWorld(ev),at=pos.get(n.id);drag={kind:'node',id:n.id,el:g,ox:at.x,oy:at.y,dx:w.x-at.x,dy:w.y-at.y,start:toSvg(ev),moved:false,jump}});
   g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();jump()}});
   view.append(g)}
  const tools=el('div',null,'grid');
  const zoom=f=>()=>{viewState.k=Math.max(.4,Math.min(4,viewState.k*f));applyView()};
  tools.append(button('Zoom +',zoom(1.25),'secondary'),button('Zoom −',zoom(0.8),'secondary'),
   button('Recentrar',()=>{viewState.k=1;viewState.x=0;viewState.y=0;applyView()},'secondary'),
   button('Exportar mapa atual (SVG)',()=>{
    const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',W*2);clone.setAttribute('height',H*2);
    const style=document.createElementNS('http://www.w3.org/2000/svg','style');
    style.textContent='.graph-edge{stroke:#b8860b;stroke-width:2}.graph-dot{fill:#fffdf4;stroke:#b8860b;stroke-width:2.4}.graph-dot.done{fill:#f7d774}.graph-label{font:600 11px system-ui,sans-serif;fill:#2b1d05}';
    clone.prepend(style);
    download('mapa-grafo-atual.svg',new TextEncoder().encode(new XMLSerializer().serializeToString(clone)),'image/svg+xml');
   },'secondary'));
  graph.append(el('small','Mapa interativo: toque num conceito para ir à lição ou revisar; arraste o nó para mover, arraste o fundo para deslocar, pinça ou botões para zoom.'),svg,tools);
 }
 // Diagramas do Aprender: mapa de conceitos e fluxo do livro, exportáveis
 // em SVG (vetor) e PNG, gerados no aparelho a partir do grafo local.
 if(L.graph.nodes.length||L.passos.length){
  const diagramBox=el('div',null,'diagram-box');
  diagramBox.append(el('strong','Diagrama dos conceitos'),
   el('small','Mapa ou fluxo do que você está aprendendo, para guardar, imprimir ou mostrar. Sai em SVG e PNG, gerado aqui no aparelho — sem inventar conceito: desenha só o grafo e os passos da lição.'));
  const preview=el('div',null,'diagram-preview');diagramBox.append(preview);
  const draw=async type=>{const d=await load('diagramas');
   return d.buildDiagram({graph:L.graph,passos:L.passos,topic:state.learnTopic,goal:state.learnGoal,type})};
  load('diagramas').then(async d=>{if(preview.isConnected)insertSvg(preview,d.diagramSvg(await draw('mapa')))}).catch(()=>{});
  const drow=el('div',null,'grid');
  for(const [label,type,ext] of [['Mapa SVG','mapa','svg'],['Mapa PNG','mapa','png'],['Fluxo SVG','fluxo','svg'],['Fluxo PNG','fluxo','png']])
   drow.append(button(label,busy(async()=>{const d=await load('diagramas');const diagram=await draw(type);
    insertSvg(preview,d.diagramSvg(diagram));
    if(ext==='svg')download(d.diagramFileName(diagram,'svg'),new TextEncoder().encode(d.diagramSvg(diagram)),'image/svg+xml');
    else download(d.diagramFileName(diagram,'png'),await d.diagramPngBytes(diagram),'image/png');
    state.status=`Diagrama ${type} baixado em ${ext.toUpperCase()}.`}),'secondary'));
  diagramBox.append(drow);graph.append(diagramBox);
 }
 const title=id=>L.graph.nodes.find(n=>n.id===id)?.title||id;
 for(const e of L.graph.edges)graph.append(el('small',`${title(e.from)} → ${title(e.to)}`));
 const row=el('div',null,'grid');
 row.append(button('Exportar grafo',async()=>{const learn=await load('aprender');download('grafo-aprendizado.json',new TextEncoder().encode(learn.exportGraph(L.graph)),'application/json')},'secondary'),
   button('Exportar cofre Obsidian (.zip)',()=>exportObsidian(),'secondary'),
   button('Exportar relatório visual (HTML)',()=>exportVisualReport(),'secondary'),
  button('Apagar grafo',async()=>{const learn=await load('aprender');await learn.graphStore.clear().catch(()=>{});await learn.sessionStore.clear().catch(()=>{});L.graph=learn.createGraph();L.session=null;render()},'secondary'));
 const importInput=el('input');importInput.type='file';importInput.accept='.json,application/json';
 importInput.onchange=async()=>{try{const learn=await load('aprender');L.graph=learn.mergeGraph(L.graph,learn.parseGraphImport(await importInput.files[0].text()));await saveGraph(learn);state.status='Grafo importado e juntado ao seu.'}catch(e){state.status=e.message}render()};
 graph.append(row,el('small','Importar grafo exportado:'),importInput);
 card.append(moreOptions('Mais opções do Aprender: revisar, flashcards, prova, grafo e diagramas',tools,graph));
 return card;
}
// Revisão lado a lado, glossário vivo, conferência e memória local:
// depois de traduzir (ou retomar), a pessoa confere parte por parte,
// edita e reexporta sem traduzir de novo.
function renderReaderCard(){
 const card=el('div',null,'card');
 card.append(el('strong','Ler o livro aqui (foliate-js)'),
  el('small','EPUB, MOBI ou CBZ abrem no navegador. O leitor só baixa quando você abre um livro; o arquivo não sai do aparelho.'));
 const input=el('input');input.type='file';input.accept='.epub,.mobi,.azw3,.cbz,.fb2';
 const mount=noTranslate(el('div')); // livro aberto no foliate: conteúdo, não interface
 input.onchange=async()=>{try{const l=await load('leitor');await l.openReader(input.files[0],mount,{onProgress:m=>{state.status=m;render()}});state.status='Livro aberto no leitor local.'}catch(e){state.status='Parou aqui: '+e.message}render()};
 const searchInput=el('input');searchInput.type='search';searchInput.placeholder='Buscar na biblioteca (índice local tipo Pagefind)…';
 const results=el('div');
 let cachedIndex=null,cachedFor=null;
 searchInput.oninput=debounce(async()=>{const b=await load('busca');
  // Índice uma vez por biblioteca, não a cada tecla.
  if(cachedFor!==state.library){cachedFor=state.library;cachedIndex=b.buildIndex(state.library);}
  const hits=b.searchIndex(cachedIndex,searchInput.value);
  results.replaceChildren(...hits.map(h=>noTranslate(el('small',`${h.item.name} — ${h.snippet}`))))});
 card.append(input,mount,el('small','Busca estática local na biblioteca:'),searchInput,results);
 return card;
}

// Leitor com tradução ao tocar + dicionário do livro + impressão A4 +
// projeto em arquivo único (leitura.js). Glossário manda na consulta.
async function tapLookup(word){
 const leitura=await load('leitura'),m=await load('memoria');
 const memory=await m.memoryStore.list().catch(()=>[]);
 state.tapWord=word;
 state.tapResult=leitura.lookupTerm(word,{glossary:state.project?.glossary||[],memory,pairs:leitura.alignedPairs(state.project)});
 render();
}
function wordAtPoint(event){
 const sel=getSelection();const selected=sel?.toString().trim();
 if(selected&&selected.length<80)return selected;
 const range=document.caretRangeFromPoint?.(event.clientX,event.clientY);
 const node=range?.startContainer;
 if(node?.nodeType===3){
  const text=node.textContent;let i=range.startOffset;
  const isWord=c=>/[\p{L}\p{N}'-]/u.test(c||'');
  while(i>0&&isWord(text[i-1]))i--;
  let j=i;while(j<text.length&&isWord(text[j]))j++;
  return text.slice(i,j);
 }
 return '';
}
function renderTapReaderCard(project){
 const card=el('div',null,'card');
 card.append(el('strong','Ler tocando: tradução da palavra'),
  el('small','Toque numa palavra da tradução: primeiro o glossário responde (o livro oficial manda), depois a memória, depois o trecho original × tradução.'));
 const searchRow=el('div',null,'grid');
 const input=el('input');input.placeholder='Ou digite a palavra…';input.value=state.tapWord;
 input.oninput=()=>state.tapWord=input.value;
 searchRow.append(input,button('Consultar',()=>tapLookup(state.tapWord),'secondary'));
 card.append(searchRow);
 if(state.tapResult){
  const r=state.tapResult,box=el('div',null,'verbete');
  if(!r.found)box.append(el('p',`“${r.word}” não apareceu no glossário, na memória nem no livro. Termo sem fonte fica provisório — nada de inventar.`));
  else{
   if(r.original||r.translation)box.append(noTranslate(el('strong',`${r.original} = ${r.translation}`)));
   box.append(el('small',`Fonte da resposta: ${r.source}${r.termSource?` · termo de: ${r.termSource}`:''}${r.forbidden?.length?` · não usar: ${r.forbidden.join(', ')}`:''}`));
   for(const ex of r.examples)box.append(noTranslate(el('small',`Original${ex.page?` (p. ${ex.page})`:''}: ${ex.source}`)),noTranslate(el('small',`Tradução: ${ex.translation}`)));
  }
  card.append(box);
 }
 const pairsBox=noTranslate(el('div')); // parágrafos do livro traduzido
 load('leitura').then(leitura=>{
  if(!pairsBox.isConnected)return;
  const pairs=leitura.alignedPairs(project).filter(x=>x.translation).slice(0,60);
  pairsBox.replaceChildren(...pairs.map(pair=>{
   const para=el('p',pair.translation,'tap-para');para.tabIndex=0;
   para.title='Toque numa palavra';
   para.onclick=e=>{const w=wordAtPoint(e);if(w)tapLookup(w)};
   para.onkeydown=e=>{if(e.key==='Enter')tapLookup(getSelection()?.toString()||pair.translation.split(/\s+/)[0])};
   return para;
  }));
 }).catch(()=>{});
 card.append(pairsBox);
 return card;
}
function renderDictionaryCard(project){
 const card=el('div',null,'card');
 card.append(el('strong','Dicionário do livro'),
  el('small','Cada termo do glossário vira verbete, com exemplos do próprio livro. Onde conflitar com o livro oficial, vale o livro.'));
 const search=el('input');search.type='search';search.placeholder='Procurar verbete…';search.value=state.dictQuery;
 search.oninput=debounce(()=>{state.dictQuery=search.value;render();const n=document.querySelector('[data-dict-search]');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}});
 search.dataset.dictSearch='1';card.append(search);
 const box=el('div');card.append(box);
 load('leitura').then(leitura=>{
  if(!box.isConnected)return;
  const entries=leitura.buildDictionary(project)
   .filter(e=>!state.dictQuery.trim()||leitura.norm(e.original+' '+e.translation).includes(leitura.norm(state.dictQuery)));
  box.replaceChildren(el('small',entries.length?`${entries.length} ${plural(entries.length,'verbete','verbetes')}.`:'Nenhum verbete: glossário vazio ou busca sem resultado.'),
   ...entries.slice(0,80).map(e=>{
    const v=noTranslate(el('div',null,'verbete'));
    v.append(el('strong',`${e.original} = ${e.translation}`),
     el('small',`${e.occurrences}x no original · ${e.translatedCount}x na tradução${e.source?` · fonte: ${e.source}`:''}${e.forbidden.length?` · não usar: ${e.forbidden.join(', ')}`:''}`));
    for(const ex of e.examples.slice(0,2))v.append(el('small',`“${ex.source}”`),...(ex.translation?[el('small',`“${ex.translation}”`)]:[]));
    return v;
   }));
 }).catch(()=>{});
 card.append(button('Baixar dicionário (.md)',async()=>{
  const leitura=await load('leitura');
  download('dicionario-do-livro.md',new TextEncoder().encode(leitura.dictionaryMarkdown(leitura.buildDictionary(project),{title:`Dicionário — ${project.pdfName||'livro'}`})),'text/markdown');
 },'secondary'));
 return card;
}
function renderPrintCard(project){
 const card=el('div',null,'card');
 card.append(el('strong','Imprimir: caderno A4 frente e verso'),
  el('small','Margem interna maior para encadernar, espelhada frente/verso, capítulo em página nova e número de página. Imprima virando na borda longa e confira a primeira folha.'));
 const gutter=selectWithOptions('select',[['20','Margem interna 20 mm (grampo)'],['25','Margem interna 25 mm (espiral)'],['30','Margem interna 30 mm (brochura)']]);
 gutter.value=String(state.gutterMm);gutter.onchange=()=>state.gutterMm=Number(gutter.value);
 card.append(gutter);
 const row=el('div',null,'grid');
 const build=async()=>{
  const leitura=await load('leitura'),api=await load('api');
  const chapters=state.chapters.length?state.chapters:api.splitChapters(api.translatedPages(project));
  return leitura.printHtml({title:(project.pdfName||'Livro traduzido').replace(/\.pdf$/i,''),chapters,gutterMm:state.gutterMm,duplex:true,lang:project.targetLanguage||state.target});
 };
 row.append(button('Abrir para imprimir',async()=>{
   const html=await build();const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
   const win=open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),60000);if(!win)download('livro-a4-frente-verso.html',new TextEncoder().encode(html),'text/html');
   state.status='Caderno A4 aberto: imprimir frente e verso, borda longa.';render();
  }),
  button('Baixar HTML de impressão',async()=>download('livro-a4-frente-verso.html',new TextEncoder().encode(await build()),'text/html'),'secondary'));
 card.append(row);
 return card;
}
function renderShareProjectCard(){
 const card=el('div',null,'card');
 card.append(el('strong','Compartilhar projeto em arquivo único'),
  el('small','Um arquivo só com livro, glossário, memória e biblioteca, para outra pessoa continuar de onde você parou. ⚠ Contém o texto do livro: compartilhe só com quem pode ler. Chave de API nunca entra.'));
 const row=el('div',null,'grid');
 row.append(button('Baixar projeto (.json)',async()=>{
   const leitura=await load('leitura'),m=await load('memoria');
   download('projeto-tradutor.json',new TextEncoder().encode(leitura.exportProjectBundle({
    project:state.project,memory:await m.memoryStore.list().catch(()=>[]),library:state.library,
    type:state.type||'livro',source:state.source,target:state.target,formats:state.formats,annotations:state.annotations})),'application/json');
   state.status='Projeto baixado num arquivo só, sem chave de API.';render();
  },'secondary'));
 const input=el('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{
  try{
   const leitura=await load('leitura'),m=await load('memoria'),api=await load('api');
   const bundle=leitura.parseProjectBundle(await input.files[0].text());
   if(bundle.project){state.project=bundle.project;state.chapters=api.splitChapters(api.translatedPages(bundle.project))}
   state.type=bundle.type||state.type;state.source=bundle.source||state.source;
   state.target=bundle.target||state.target;state.formats=bundle.formats.length?bundle.formats:state.formats;
   if(bundle.memory.length&&!autoSaveOff(localStorage))await m.memoryStore.saveAll(bundle.memory.map(s=>({id:s.id||m.segmentId(s.source,s.target||state.target),...s}))).catch(()=>{});
   for(const item of bundle.library)if(!autoSaveOff(localStorage))await library.save(makeItem(item)).catch(()=>{});
   state.library=await library.list().catch(()=>state.library);
   if(bundle.annotations?.length){const ids=new Set(state.annotations.map(a=>a.id));state.annotations.push(...bundle.annotations.filter(a=>!ids.has(a.id)));saveAnnotations()}
   state.memoryCount=(await m.memoryStore.list().catch(()=>[])).length;
   state.status='Projeto importado: livro, glossário, memória e biblioteca no lugar. Continue de onde a outra pessoa parou.';
  }catch(e){state.status=e.message}
  render();
 };
 card.append(row,el('small','Importar projeto de outra pessoa:'),input);
 return card;
}

function saveAnnotations(){try{localStorage.setItem('tradutor-anotacoes-v1',JSON.stringify(state.annotations))}catch{}}
function renderAnnotationsCard(project){
 const card=el('div',null,'card');
 const open=state.annotations.filter(a=>a.status!=='resolvida');
 card.append(el('strong',`Anotações de revisão (${open.length} ${plural(open.length,'aberta','abertas')})`),
  el('small','Marque um trecho da tradução, comente o que está errado e mande todas as notas para a sua IA corrigir de uma vez só. As anotações ficam neste aparelho; exporte para guardar ou mandar para outra pessoa.'));
 const excerpt=noTranslate(el('textarea'));excerpt.rows=3;excerpt.placeholder='Trecho marcado (selecione no leitor acima e aperte “Usar seleção”, ou cole aqui)…';
 excerpt.value=state.noteExcerpt;excerpt.oninput=()=>state.noteExcerpt=excerpt.value;
 const comment=el('textarea');comment.rows=2;comment.placeholder='Comentário: o que corrigir e por quê…';
 comment.value=state.noteComment;comment.oninput=()=>state.noteComment=comment.value;
 const kind=selectWithOptions('select',[['erro','Erro'],['termo','Termo do glossário'],['estilo','Estilo'],['duvida','Dúvida']]);
 kind.value=state.noteKind;kind.onchange=()=>state.noteKind=kind.value;
 const row=el('div',null,'grid');
 row.append(button('Usar seleção',()=>{const sel=getSelection()?.toString().trim();
   if(sel){state.noteExcerpt=sel;render()}else{state.status='Selecione um trecho no leitor tocável acima primeiro.';render()}},'secondary'),
  button('Adicionar anotação',async()=>{
   try{const leitura=await load('leitura');
    state.annotations.push(leitura.makeAnnotation({excerpt:state.noteExcerpt,comment:state.noteComment,kind:state.noteKind}));
    state.noteExcerpt='';state.noteComment='';saveAnnotations();
    state.status='Anotação guardada neste aparelho.';
   }catch(e){state.status=e.message}
   render();
  }));
 card.append(excerpt,comment,kind,row);
 for(const a of state.annotations){
  const box=el('div',null,'verbete');
  box.append(el('strong',`[${a.kind}] ${a.status}`),noTranslate(el('small',`“${a.excerpt}”`)),noTranslate(el('small',a.comment)));
  if(a.correction)box.append(noTranslate(el('small',`Correção: “${a.correction}”`)));
  box.append(button('Apagar nota',()=>{state.annotations=state.annotations.filter(x=>x.id!==a.id);saveAnnotations();render()},'secondary'));
  card.append(box);
 }
 const actions=el('div',null,'grid');
 actions.append(button('Enviar notas para a IA corrigir de uma vez',async()=>{
   if(!open.length){state.status='Nenhuma anotação aberta para corrigir.';render();return}
   if(!state.apiKey&&!state.localAsk&&!AI_PROVIDERS[state.provider]?.noKey){state.status='Para a IA corrigir, coloque sua chave de API na etapa da IA ou carregue a IA local no Aprender. A chave é sua e continua sua.';render();return}
   try{
    const leitura=await load('leitura'),api=await load('api'),m=await load('memoria');
    state.status=`Mandando ${open.length} ${plural(open.length,'nota','notas')} para a sua IA corrigir de uma vez…`;render();
    const prompt=leitura.buildAnnotationFixPrompt(project,state.annotations);
    const reply=state.localAsk?await state.localAsk(prompt):await api.translateWithProvider({provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,localOnly:state.localOnly,prompt});
    const result=leitura.applyAnnotationFixes(project,state.annotations,leitura.parseAnnotationFixes(reply));
    saveAnnotations();
    state.chapters=api.splitChapters(api.translatedPages(project));
    if(!autoSaveOff(localStorage)){
     await m.memoryStore.saveAll(m.segmentsFromProject(project,state.target)).catch(()=>{});
     await m.resumeStore.save(m.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
    }
    state.status=`Correções aplicadas: ${result.applied}. ${result.missing?`${result.missing} ${plural(result.missing,'nota não achou o trecho exato e continua aberta','notas não acharam o trecho exato e continuam abertas')} — confira e ajuste o trecho marcado.`:'Todas as notas resolvidas.'} Reexporte nos formatos marcados quando quiser.`;
   }catch(e){state.status=`Parou aqui: ${e.message}`}
   render();
  }),
  button('Exportar anotações (.md)',async()=>{const leitura=await load('leitura');
   download('anotacoes-revisao.md',new TextEncoder().encode(leitura.annotationsMarkdown(state.annotations)),'text/markdown')},'secondary'),
  button('Exportar anotações (.json)',async()=>{const leitura=await load('leitura');
   download('anotacoes-revisao.json',new TextEncoder().encode(leitura.exportAnnotations(state.annotations)),'application/json')},'secondary'));
 const input=el('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{try{const leitura=await load('leitura');
   const imported=leitura.parseAnnotationsImport(await input.files[0].text());
   const ids=new Set(state.annotations.map(a=>a.id));
   state.annotations.push(...imported.filter(a=>!ids.has(a.id)));saveAnnotations();
   state.status=`${imported.length} ${plural(imported.length,'anotação importada','anotações importadas')}.`;
  }catch(e){state.status=e.message}render()};
 card.append(actions,el('small','Importar anotações de outra pessoa:'),input);
 return card;
}

function renderLegalCard(){
 const card=el('div',null,'card');
 card.append(el('strong','Referência jurídica brasileira pública'),
  el('small','Busque a legislação nas fontes oficiais, copie o artigo e guarde como referência com artigo e linha verificáveis. Hierarquia: livro oficial e glossário mandam; legislação pública fica abaixo deles. Não é aconselhamento jurídico.'));
 const query=el('input');query.placeholder='Buscar lei, artigo ou tema (ex.: LGPD art. 7)…';query.value=state.legalQuery;
 query.oninput=()=>state.legalQuery=query.value;
 const links=el('div',null,'grid');
 card.append(query,links);
 load('juridico').then(j=>{
  if(!links.isConnected)return;
  const paint=()=>{
   links.replaceChildren(...j.legalSearchLinks(state.legalQuery).map(link=>{
    const a=el('a',link.name);a.href=link.url;a.target='_blank';a.rel='noopener';return a;
   }),...j.KNOWN_LAWS.map(law=>{
    const a=el('a',law.name);a.href=j.lexmlUrl(law.urn);a.target='_blank';a.rel='noopener';return a;
   }));
  };
  query.oninput=()=>{state.legalQuery=query.value;paint()};
  paint();
 }).catch(()=>{});
 const law=el('input');law.placeholder='Nome da lei (ex.: LGPD — Lei nº 13.709/2018)';law.value=state.legalLaw;law.oninput=()=>state.legalLaw=law.value;
 const url=el('input');url.placeholder='URL oficial (LexML, Planalto, Senado, Câmara)';url.value=state.legalUrl;url.oninput=()=>state.legalUrl=url.value;
 const text=el('textarea');text.rows=5;text.placeholder='Cole aqui o artigo copiado da fonte oficial…';
 text.value=state.legalText;text.oninput=()=>state.legalText=text.value;
 card.append(law,url,text,button('Guardar como referência verificável',async()=>{
  try{
   if(!state.legalText.trim())throw new Error('Cole o artigo da fonte oficial primeiro — sem texto, não há linha para verificar.');
   const j=await load('juridico');
   const ref=j.legalReferenceText({law:state.legalLaw,url:state.legalUrl,text:state.legalText});
   const name=`juridico-${(state.legalLaw||'legislacao').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60)}.md`;
   const item=makeItem({name,text:ref.text});
   await library.save(item).catch(()=>{});
   state.library=await library.list().catch(()=>state.library);
   if(!state.files.some(x=>x.libraryId===item.id))
    state.files.push({file:new File([ref.text],name,{type:'text/markdown'}),role:'referencia',libraryId:item.id,libraryText:ref.text});
   const arts=ref.articles.map(a=>`art. ${a.article} (linha ${a.startLine})`).join(', ');
   state.status=`Referência jurídica guardada (${ref.lines} linhas${arts?`; ${arts}`:''}), abaixo do livro oficial e do glossário.`;
  }catch(e){state.status=e.message}
  render();
 },'secondary'));
 return card;
}

function renderSrdCard(){
 const card=el('div',null,'card');
 card.append(el('strong','SRDs de RPG abertos oficiais'),
  el('small','Referências abertas oficiais, atuais e antigas (D&D 5e/3.5, d20 Modern, Pathfinder/Starfinder atuais e 1e, Fate, OpenD6, Fudge, True20, GUMSHOE, Dungeon World, Traveller, BRP, Blades, Ironsworn, Cairn): abra a fonte, copie o trecho e guarde como referência. Livro oficial e glossário mandam; SRD fica abaixo deles. Savage Worlds e 2d20 não têm SRD aberto de cópia — só licença própria, sem reproduzir o livro.'));
 const query=el('input');query.placeholder='Buscar sistema ou termo (ex.: Fate, Pathfinder)…';query.value=state.srdQuery;
 const links=el('div',null,'grid');const select=el('select');
 card.append(query,links,select);
 load('srd').then(m=>{
  if(!links.isConnected)return;
  select.replaceChildren(...m.SRD_CATALOG.map(e=>{const o=el('option',`${e.name} — ${e.license}`);o.value=e.id;return o}));
  select.value=state.srdId;select.onchange=()=>state.srdId=select.value;
  const paint=()=>links.replaceChildren(...m.srdSearchLinks(state.srdQuery).map(e=>{
   const a=el('a',`${e.name} (${e.license})`);a.href=e.searchUrl;a.target='_blank';a.rel='noopener';return a;}));
  query.oninput=()=>{state.srdQuery=query.value;paint()};paint();
 }).catch(()=>{});
 const text=el('textarea');text.rows=5;text.placeholder='Cole aqui o trecho copiado da fonte oficial do SRD…';
 text.value=state.srdText;text.oninput=()=>state.srdText=text.value;
 card.append(text,button('Guardar SRD como referência',async()=>{
  try{
   const m=await load('srd');const ref=m.srdReferenceText({id:state.srdId,text:state.srdText});
   const name=`srd-${ref.entry.id}.md`;const item=makeItem({name,text:ref.text});
   await library.save(item).catch(()=>{});state.library=await library.list().catch(()=>state.library);
   if(!state.files.some(x=>x.libraryId===item.id))
    state.files.push({file:new File([ref.text],name,{type:'text/markdown'}),role:'referencia',libraryId:item.id,libraryText:ref.text});
   state.status=`SRD guardado como referência (${ref.entry.license}, ${ref.lines} linhas), abaixo do livro oficial e do glossário.`;
  }catch(e){state.status=e.message}
  render();
 },'secondary'));
 return card;
}

// Projeto único: glossário, memória e biblioteca com os mesmos
// nomes em todo o site, progresso visível e exportar no mesmo lugar.
function renderProjectHub(){
 const card=el('div',null,'card project-hub');
 const parts=state.project?.parts||[],done=parts.filter(x=>x.translation).length;
 const nodes=state.learn.graph?.nodes||[],learned=nodes.filter(n=>n.status==='aprendido').length;
 const total=parts.length+nodes.length,progressTotal=done+learned;
 card.append(el('strong','Projeto'),
  el('small',`Glossário: ${state.project?.glossary?.length||0} termos · Memória: ${state.memoryCount} trechos · Biblioteca: ${state.library.length} referências`));
 const prog=el('progress');prog.max=Math.max(1,total);prog.value=progressTotal;prog.setAttribute('aria-label','Progresso do projeto');
 card.append(prog,el('small',total?`Progresso: ${progressTotal}/${total} (partes traduzidas + conceitos aprendidos)`:'Progresso: comece pelo menu inicial.'));
 return card;
}
function renderBookToolsCard(){
 const wrap=el('div');
 const mem=el('div',null,'card');
 mem.append(el('strong','Memória e retomar'),
  el('small',`Memória de tradução neste aparelho: ${state.memoryCount} ${plural(state.memoryCount,'trecho guardado','trechos guardados')} — trecho igual não é traduzido de novo. ⚠ Limpar os dados do site apaga memória e retomada; exporte para guardar.`));
 const memRow=el('div',null,'grid');
 memRow.append(button('Exportar memória',async()=>{const m=await load('memoria');download('memoria-traducao.json',new TextEncoder().encode(m.exportMemory(await m.memoryStore.list())),'application/json')},'secondary'),
  button('Apagar memória',async()=>{const m=await load('memoria');await m.memoryStore.clear().catch(()=>{});state.memoryCount=0;render()},'secondary'),
  button('Exportar relatório visual (HTML)',()=>exportVisualReport(),'secondary'));
 const memImport=el('input');memImport.type='file';memImport.accept='.json,application/json';
 memImport.onchange=async()=>{try{const m=await load('memoria');const segs=m.parseMemoryImport(await memImport.files[0].text());await m.memoryStore.saveAll(segs);state.memoryCount=(await m.memoryStore.list()).length;state.status=`Memória importada: ${segs.length} ${plural(segs.length,'trecho','trechos')}.`}catch(e){state.status=e.message}render()};
 mem.append(memRow,el('small','Importar memória exportada:'),memImport);
 const interopRow=el('div',null,'grid');
 interopRow.append(
  button('Exportar XLIFF',async()=>{const m=await load('memoria'),x=await load('interop');download('memoria.xlf',new TextEncoder().encode(x.exportXliff(await m.memoryStore.list(),{targetLang:state.target})),'application/xliff+xml')},'secondary'),
  button('Exportar TMX',async()=>{const m=await load('memoria'),x=await load('interop');download('memoria.tmx',new TextEncoder().encode(x.exportTmx(await m.memoryStore.list(),{targetLang:state.target})),'application/xml')},'secondary'),
  button('Exportar glossário TBX',async()=>{const x=await load('interop');download('glossario.tbx',new TextEncoder().encode(x.exportTbx(state.project?.glossary||[],{targetLang:state.target})),'application/xml')},'secondary'));
 const interopImport=el('input');interopImport.type='file';interopImport.accept='.xlf,.xliff,.tmx,.tbx,application/xml,text/xml';
 interopImport.onchange=async()=>{try{const x=await load('interop'),m=await load('memoria');const parsed=x.parseInterop(interopImport.files[0].name,await interopImport.files[0].text());
   if(parsed.kind==='memoria'){await m.memoryStore.saveAll(parsed.segments.map(sg=>({id:m.segmentId(sg.source,state.target),...sg,target:state.target,updatedAt:Date.now()})));state.memoryCount=(await m.memoryStore.list()).length;state.status=`Memória importada: ${parsed.segments.length} trechos.`}
   else{const item=makeItem({name:'glossario-tbx-importado.csv',text:parsed.glossary.map(g=>`${g.original},${g.translation}`).join('\n')});await library.save(item);state.library=await library.list().catch(()=>state.library);state.status=`Glossário TBX guardado como referência (${parsed.glossary.length} termos). Livro oficial continua mandando: onde conflitar, vale o livro.`}
  }catch(e){state.status=e.message}render()};
 mem.append(el('strong','Trocar com outras ferramentas (XLIFF/TMX/TBX)'),
  el('small','Glossário continua prioritário: TBX é só troca de arquivo. O livro oficial manda no vocabulário, e o glossário vivo/auditoria seguem conferindo cada termo.'),
  interopRow,el('small','Importar XLIFF, TMX ou TBX:'),interopImport);
 if(state.resume&&!state.project){
  mem.append(el('p',`Trabalho guardado neste aparelho: ${state.resume.project?.pdfName||'livro'} (${new Date(state.resume.savedAt).toLocaleString()}).`),
   button('Retomar onde parou',async()=>{
    state.project=state.resume.project;state.type=state.resume.type||'livro';state.source=state.resume.source;state.target=state.resume.target;state.formats=state.resume.formats||state.formats;
    const api=await load('api');state.chapters=api.splitChapters(api.translatedPages(state.project));
    state.status='Retomado. Confira lado a lado, edite e reexporte — ou aperte Estou com sorte para continuar traduzindo o que falta.';render();
   }));
 }
 wrap.append(mem,renderShareProjectCard(),renderSrdCard(),renderLegalCard());
 if(!state.project)return wrap;
 const project=state.project;
 const review=el('div',null,'card');
 review.append(el('strong','Revisão CAT — original em cima, tradução embaixo'),
  el('small','Glossário destacado e tocável no original, prévia da memória embaixo da tradução. Edite e salve: a memória aprende o trecho corrigido.'));
 project.parts.forEach((part,i)=>{
  const row=el('div',null,'upload-row');
  row.append(el('strong',`Parte ${i+1} · páginas ${part.start}–${part.end} · ${part.status} · procedência: ${{mt:'máquina (rascunho — revisar)',revisado:'revisada por pessoa',comunidade:'comunidade/pack',manual:'manual'}[part.origin||'mt']||part.origin}`));
  // GUI CAT no celular: original em cima (glossário destacado e
  // tocável), tradução editável embaixo, prévia da memória.
  const original=noTranslate(el('div',null,'cat-original'));
  const termInfo=noTranslate(el('small',null,'cat-term-info'));
  const terms=(project.glossary||[]).filter(g=>g.original&&part.source.toLowerCase().includes(g.original.toLowerCase()))
   .sort((a,b)=>b.original.length-a.original.length);
  if(terms.length){
   const pattern=new RegExp('('+terms.map(g=>g.original.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
   for(const piece of part.source.split(pattern)){
    const hit=terms.find(g=>g.original.toLowerCase()===piece.toLowerCase());
    if(hit){const b=button(piece,()=>{termInfo.textContent=`${hit.original} = ${hit.translation}${hit.source?` · fonte: ${hit.source}`:' · glossário manda; livro oficial acima dele'}`},'term-highlight');b.title=`${hit.original} = ${hit.translation}`;original.append(b)}
    else original.append(document.createTextNode(piece));
   }
  }else original.textContent=part.source;
  const edited=noTranslate(el('textarea'));edited.rows=5;edited.value=part.translation||'';
  const memoryPreview=noTranslate(el('div',null,'cat-memory'));
  load('memoria').then(async m=>{
   if(!memoryPreview.isConnected)return;
   const segs=await m.memoryStore.list().catch(()=>[]);
   const hits=segs.filter(sg=>sg.source&&sg.translation&&sg.source.length>12&&(part.source.includes(sg.source)||sg.source.includes(part.source.slice(0,80)))).slice(0,3);
   if(!hits.length){memoryPreview.append(el('small','Memória: nenhuma prévia para esta parte.'));return}
   memoryPreview.append(el('strong','Prévia da memória'));
   for(const sg of hits)memoryPreview.append(el('small',sg.translation.slice(0,240)),button('Usar prévia',()=>{edited.value=sg.translation},'secondary'));
  }).catch(()=>{});
  row.append(el('small','Original (toque num termo destacado)'),original,termInfo,el('small','Tradução (editável)'),edited,memoryPreview,
   button('Salvar edição',async()=>{
    const api=await load('api'),m=await load('memoria');
    api.setTranslation(project,i,edited.value,{origin:'revisado'});
    if(!autoSaveOff(localStorage))await m.memoryStore.saveAll(m.segmentsFromProject(project,state.target)).catch(()=>{});
    state.memoryCount=(await m.memoryStore.list().catch(()=>[])).length;
    if(!autoSaveOff(localStorage))await m.resumeStore.save(m.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
    state.chapters=api.splitChapters(api.translatedPages(project));
    state.status=`Parte ${i+1} salva como revisada e guardada na memória.`;render();
   },'secondary'));
  review.append(row);
 });
 review.append(button('Reexportar nos formatos marcados',async()=>{
  try{const api=await load('api');state.status='Reexportando…';render();
   const files=await api.exportBookFormats(project,state.formats.length?state.formats:['pdf'],pdfExportOptions());
   for(const f of files)download(f.name,f.data,f.mime);
   state.status=`Reexportado: ${files.map(f=>f.name).join(', ')}.`;
  }catch(e){state.status=e.message}render();
 }));
 wrap.append(review);
 // Glossário vivo + conferência, calculados na hora do projeto atual.
 const tools=el('div',null,'card');tools.append(el('strong','Glossário vivo e conferência'));
 const glossBox=noTranslate(el('div')),checkBox=noTranslate(el('div'));
 tools.append(glossBox,checkBox);
 load('memoria').then(m=>{
  if(!glossBox.isConnected)return;
  const occ=m.glossaryOccurrences(project);
  glossBox.replaceChildren(el('small',occ.length?'Onde cada termo aparece:':'Sem glossário neste projeto.'),
   ...occ.map(o=>el('small',`${o.original} = ${o.translation}: ${o.occurrences}x no original${o.pages.length?` (p. ${o.pages.map(p=>p.page).join(', ')})`:''}, ${o.translatedCount}x na tradução${o.forbidden.length?` · proibido presente: ${o.forbidden.map(f=>f.term).join(', ')}`:''}`)));
  const issues=m.checkNumbersNamesTerms(project);
  checkBox.replaceChildren(el('small',issues.length?`Conferência de números, nomes e termos — ${issues.length} ${plural(issues.length,'ponto','pontos')} para olhar:`:'Conferência de números, nomes e termos: nada sumiu.'),
   ...issues.slice(0,30).map(i=>el('small','⚠ '+i)));
 }).catch(()=>{});
 wrap.append(tools,renderTapReaderCard(project),renderAnnotationsCard(project),renderDictionaryCard(project),renderPrintCard(project));
 return wrap;
}
// Erro explica: o que houve e o que fazer, em texto curto.
function explainStatus(msg){
 if(!msg)return '';
 const m=String(msg);
 if(/chave|api.?key|401|403/i.test(m))return m+' — Confira a chave da IA escolhida; ver o site não precisa de chave, automatizar precisa.';
 if(/429|quota|limite|rate/i.test(m))return m+' — Limite da IA atingido: espere um pouco ou troque de IA. Seu trabalho está salvo aqui.';
 if(/network|fetch|offline|conex/i.test(m))return m+' — Parece conexão: o site segue leve e offline, e retoma de onde parou quando voltar.';
 if(/memória|memory|allocation/i.test(m))return m+' — Aparelho cheio: feche outras abas e traduza por partes.';
 if(/^Parou aqui:/.test(m))return m+' — Nada se perdeu: está salvo automático neste aparelho.';
 return m;
}
addEventListener('unhandledrejection',e=>{state.status='Parou aqui: '+(e.reason?.message||e.reason||'erro inesperado');render()});

// Ajuda de uma frase por tela, compartilhar num toque e exemplo pronto
// sem chave: a pessoa vê o resultado antes de subir livro ou colar chave.
const HELP=['Suba o livro, cole sua chave, escolha a língua e aperte o botão amarelo: o livro sai traduzido. O resto mora em Mais opções.','Login é opcional; a chave só automatiza, e fica só nesta aba.','Marque Traduzir no livro e Referência nos glossários e livros da linha.','Escolha de que língua para que língua; qualquer língua vale.','Confira o projeto, exporte no formato que quiser ou aprenda com o livro.'];
async function shareSite(){
 const data={title:'Tradutor de Livros RPG',text:'Traduz livro de RPG, mangá, comic e legenda no navegador, com a sua IA.',url:location.href.split('?')[0]};
 try{if(navigator.share){await navigator.share(data);return}
  await navigator.clipboard.writeText(data.url);state.status='Link copiado: é só colar onde quiser compartilhar.'}
 catch(e){if(e.name!=='AbortError')state.status='Não consegui compartilhar agora: copie o endereço da barra do navegador.'}
 render();
}
async function loadSample(){
 const api=await load('api');
 const pages=['# The Seasoned Knight\n\nThe seasoned knight rolled a Wild Die and kept the best result. Armor Piercing 2 (AP 2) cut through the old shield.','## The Village\n\nAt dawn the village bell rang twice. The knight, now Experiente in the tongue of the valley, promised to return before winter.'];
 const project=api.createProject({pages,pdfName:'exemplo-pronto-sem-chave.pdf',glossary:[{original:'Seasoned',translation:'Experiente',forbidden:['Calejado'],source:'exemplo pronto',sourceType:'livro-oficial'},{original:'Wild Die',translation:'Dado Selvagem',forbidden:[],source:'exemplo pronto',sourceType:'livro-oficial'}]});
 api.setTranslation(project,0,'<!-- página 1 -->\n# O Cavaleiro Experiente\n\nO cavaleiro experiente rolou um Dado Selvagem e ficou com o melhor resultado. Penetração de Armadura 2 (PA 2) atravessou o escudo velho.\n\n<!-- página 2 -->\n## A Vila\n\nAo amanhecer, o sino da vila tocou duas vezes. O cavaleiro, agora experiente na língua do vale, prometeu voltar antes do inverno.',{origin:'manual'});
 state.project=project;state.type='livro';state.source='inglês';state.target='português brasileiro';
 state.chapters=api.splitChapters(api.translatedPages(project));
 state.progress=100;state.status='Exemplo pronto, sem chave: glossário mandando (Seasoned = Experiente), tradução conferida e exportável abaixo. Para o seu livro, volte e escolha o tipo.';
 go(4);
}
// Conector guiado da escola de agentes, dentro do Tradutor: ninguém
// precisa abrir a Sala de Agentes direto. Ligou a escola na primeira
// página e colou a segunda chave, a aluna traduz e a professora só
// corrige o que a auditoria apontar (livro) ou tenta o lote que
// falhou (mangá/legenda). Chaves só nesta aba, nunca guardadas.
const teacherOptions=()=>{if(!state.school||(!state.teacherKey&&!AI_PROVIDERS[state.teacherProvider]?.noKey))return{};
 const tp=state.teacherParams||{};
 // Parâmetros do professor no topo (model/temperature/maxTokens),
 // não só dentro de params: é o topo que a chamada lê.
 return{teacher:{provider:state.teacherProvider,apiKey:state.teacherKey,endpoint:state.teacherEndpoint||undefined,projectId:state.teacherProjectId,
  ...(tp.model?{model:tp.model}:{}),...(tp.temperature!=null?{temperature:tp.temperature}:{}),
  ...(tp.maxTokens?{maxTokens:tp.maxTokens}:{}),params:tp}};};
// Menu multilíngue (labs45): mora em Mais opções da primeira página,
// sem botão competindo com o amarelo. Um livro, línguas marcadas com
// busca no catálogo amplo (386) + campo livre, estimativa por língua
// e total ao vivo, escola opcional por língua, fila sequencial com
// parar/retomar e UM ZIP com um PDF por língua + relatório. O motor
// (catálogo, estimativa, fila, ZIP) é assets/multilingue.js, preguiçoso:
// só carrega quando o menu abre. Seleção fica guardada neste aparelho
// (códigos e escola, nunca chave nem livro); prontas de sessão anterior
// constam no registro leve da fila (IndexedDB), como no bulk.
const multi=(()=>{const saved=(()=>{try{return JSON.parse(localStorage.getItem('tradutor-multilingue-v1')||'{}')}catch{return{}}})();
 return{open:false,query:'',selected:new Set(saved.selected||[]),school:new Set(saved.school||[]),
  free:Array.isArray(saved.free)?saved.free:[],redo:false,mod:null,cache:null,cacheKey:'',
  loading:false,running:false,dom:null,results:[],donePdfs:new Map(),statusNote:'',log:[],startedAt:0,timer:null,doneUnits:0,totalUnits:0,langStartedAt:0,langDoneUnits:0,langTotalUnits:0,tokensSoFar:0,preview:null,previewOpen:true,terminalOpen:true}})();
function saveMultiSelection(){try{localStorage.setItem('tradutor-multilingue-v1',
 JSON.stringify({selected:[...multi.selected],school:[...multi.school],free:multi.free}))}catch{}}
const multiCatalog=()=>multi.mod?[...multi.mod.WORLD_LANGUAGES,...multi.free.filter(f=>!multi.mod.WORLD_LANGUAGES.some(l=>l.code===f.code))]:[];
const multiLang=code=>multiCatalog().find(l=>l.code===code);
const multiBookFile=()=>state.files.find(x=>x.role==='traduzir')?.file||null;
const multiGlossaryMatches=lang=>{if(!lang||!multi.mod)return false;
 const norm=multi.mod.normalizeSearch,target=norm(state.target);
 return [lang.ptName,lang.name,lang.code,multi.mod.promptLanguageName(lang)].some(v=>norm(v)===target)};
function multiRowEstimate(lang){
 if(!multi.cache||!multi.mod)return null;
 const base=multiGlossaryMatches(lang)&&multi.cache.baseGlossary?multi.cache.baseGlossary:multi.cache.base;
 return multi.mod.languageEstimate(base,multi.school.has(lang.code)?multi.cache.schoolExtra:null);
}
function multiTotal(){
 if(!multi.cache||!multi.mod)return null;
 return multi.mod.totalEstimate([...multi.selected].map(code=>multiLang(code)).filter(Boolean).map(multiRowEstimate));
}
async function ensureMultiModule(){if(!multi.mod)multi.mod=await load('multilingue');return multi.mod}
// Lê o livro uma vez (extração + glossário das referências, sem gerar
// glossário por IA e sem gastar a chave) e estima uma vez só: a faixa
// por língua sai dessa base, o total soma as marcadas ao vivo.
async function ensureMultiEstimate(forRun=false){
 const file=multiBookFile();
 if(!file||!/\.pdf$/i.test(file.name)){multi.cache=null;multi.cacheKey='';paintMulti();return null}
 const refs=state.files.filter(x=>x.role==='referencia');
 const key=`${file.name}|${file.size}|${refs.map(r=>r.file.name+':'+r.file.size).join(',')}|${forRun&&state.ocrScanned?'ocr':''}`;
 if(multi.cache&&multi.cacheKey===key)return multi.cache;
 if(multi.loading)return null;
 multi.loading=true;paintMulti();
 try{
  const [api,mod]=await Promise.all([load('api'),ensureMultiModule()]);
  const d=await api.extractPdfDocument(file);
  let pages=d.pages,ocrNote='';
  const scanned=d.scannedPages||[];
  if(scanned.length&&pages.every(t=>String(t||'').trim().length<20)){
   if(forRun&&state.ocrScanned){
    state.status=`OCR de ${scanned.length} páginas escaneadas — pode levar minutos, página a página neste aparelho…`;render();
    const {ocrScannedPdfPages}=await load('manga');
    const results=await ocrScannedPdfPages(file,{pageNumbers:scanned,sourceLanguage:state.source,
     onProgress:({index,total})=>{state.status=`OCR da página escaneada ${index} de ${total} — pode demorar, página a página neste aparelho…`;render()}});
    const merged=api.mergeOcrPages(pages,results);pages=merged.pages;
    ocrNote=` OCR: ${merged.ocrPages.length} páginas reconhecidas e marcadas para conferir.`;
   }else{
    multi.cache=null;multi.cacheKey='';multi.statusNote='Este PDF parece escaneado e sem texto: ligue o OCR em Mais opções ou suba um PDF com texto. Sem texto, sem estimativa e sem tradução inventada.';
    return null;
   }
  }
  const glossary=await loadGlossary(api,refs);
  const project=api.createProject({pages,glossary:[],pdfName:file.name,localOnly:state.localOnly});
  const projectGlossary=glossary.length?api.createProject({pages,glossary,pdfName:file.name,localOnly:state.localOnly}):null;
  const estOpts={provider:state.provider,sourceLanguage:state.source,targetLanguage:''};
  multi.cache={file,pages,pageSizes:d.pageSizes,layoutPages:d.layoutPages||[],glossary,ocrNote,
   parts:project.parts,
   base:api.estimateBookTranslation(project,estOpts),
   baseGlossary:projectGlossary?api.estimateBookTranslation(projectGlossary,estOpts):null,
   schoolExtra:mod.schoolExtraEstimate({parts:project.parts,provider:state.teacherProvider||state.provider})};
  multi.cacheKey=key;multi.statusNote='';
  return multi.cache;
 }catch(e){multi.cache=null;multi.cacheKey='';multi.statusNote='Parou aqui: '+e.message;return null}
 finally{multi.loading=false;paintMulti()}
}

function multiLog(text){
 const line=multi.mod?multi.mod.multiLogLine(multi.startedAt?Date.now()-multi.startedAt:0,text):text;
 multi.log.push(line);if(multi.log.length>200)multi.log.splice(0,multi.log.length-200);
 const term=multi.dom?.terminal;
 if(term&&term.isConnected){const nearBottom=term.scrollHeight-term.scrollTop-term.clientHeight<80;
  term.textContent=multi.log.join('\n');if(nearBottom)term.scrollTop=term.scrollHeight}
}
function paintMultiTimer(){
 const dom=multi.dom;if(!dom?.timer||!dom.timer.isConnected||!multi.mod)return;
 const mod=multi.mod,now=Date.now();
 const total=mod.estimateEta({startedAt:multi.startedAt,now,doneUnits:multi.doneUnits,totalUnits:multi.totalUnits});
 const lang=mod.estimateEta({startedAt:multi.langStartedAt,now,doneUnits:multi.langDoneUnits,totalUnits:multi.langTotalUnits});
 const etaText=eta=>eta.etaMs==null?t('y147','estimando…'):`~${mod.formatElapsed(eta.etaMinMs)}–${mod.formatElapsed(eta.etaMaxMs)}`;
 dom.timer.textContent=multi.startedAt
  ?`Tempo: ${mod.formatElapsed(total.elapsedMs)} · ETA total: ${etaText(total)} · ETA língua atual: ${etaText(lang)} · tokens até aqui: ≈ ${multi.tokensSoFar.toLocaleString('pt-BR')}`
  :'Tempo: 00:00 · ETA total: estimando…';
}
function paintMultiPreview(){
 const dom=multi.dom;if(!dom?.preview||!dom.preview.isConnected)return;
 dom.previewBox.hidden=!multi.previewOpen;
 dom.terminalBox.hidden=!multi.terminalOpen;
 const pv=multi.preview;
 if(!pv){dom.preview.replaceChildren(el('small','A prévia da página em montagem aparece aqui quando a tradução começar. Fechar a prévia não para a tradução.'));return}
 const head=el('strong',pv.done?`${pv.lang.ptName} (${pv.lang.code}) — página ${pv.page} de ${pv.totalPages} · traduzida`:`${pv.lang.ptName} (${pv.lang.code}) — página ${pv.page} de ${pv.totalPages} · traduzindo…`);
 const text=noTranslate(el('div',null,'multi-preview-text'));
 if(pv.done){const mark=el('mark',pv.text.slice(0,4000));text.append(mark)}
 else text.textContent=pv.text.slice(0,4000);
 dom.preview.replaceChildren(head,text,
  el('small','Prévia leve de uma página (texto em montagem, trecho novo destacado); a diagramação final sai no PDF do ZIP. Fechar a prévia não para a tradução.'));
}
function paintMulti(){
 const dom=multi.dom;if(!dom||!dom.root.isConnected)return;
 const file=multiBookFile();
 const hasKey=!!state.apiKey||!!AI_PROVIDERS[state.provider]?.noKey;
 dom.status.textContent=multi.loading?'Lendo o livro para estimar (sem traduzir e sem gastar a chave)…'
  :multi.statusNote?multi.statusNote
  :!file?'Falta o livro: faça o upload do PDF no item 1 para ver a estimativa. Sem livro, sem estimativa fingida.'
  :!/\.pdf$/i.test(file.name)?'Várias línguas é para livro em PDF. Mangá, comic e legenda seguem pelo botão amarelo, uma língua por vez.'
  :multi.cache?(hasKey
    ?`Livro lido: ${multi.cache.pages.length} páginas, ${multi.cache.parts.length} partes. Marque as línguas e confira o total antes de traduzir.`
    :`Livro lido: ${multi.cache.pages.length} páginas, ${multi.cache.parts.length} partes. Marque as línguas e confira o total antes de traduzir. Falta sua chave de API no item 3: a estimativa aparece, mas traduzir precisa da chave (fica só nesta aba).`)
  :'';
 const total=multiTotal(),mod=multi.mod;
 if(total&&mod){
  dom.total.textContent=total.costRange
   ?`Total marcado: ${total.languages} línguas · ${mod.formatRange(total.tokens.total)} tokens (entrada ${mod.formatRange(total.tokens.input)}, saída ${mod.formatRange(total.tokens.output)}) · ${total.calls.min}–${total.calls.max} chamadas. Custo estimado: US$ ${total.costRange.min.toFixed(2)}–${total.costRange.max.toFixed(2)} (tabela de ${total.price.asOf}; pode ter mudado).`
   :`Total marcado: ${total.languages} línguas · ${mod.formatRange(total.tokens.total)} tokens (entrada ${mod.formatRange(total.tokens.input)}, saída ${mod.formatRange(total.tokens.output)}) · ${total.calls.min}–${total.calls.max} chamadas. Preço desconhecido nesta tabela (${total.price.asOf}): confira o limite e o preço da sua IA.`;
 }else{
  dom.total.textContent=`${multi.selected.size} línguas marcadas — a estimativa aparece depois do upload do livro.`;
 }
 if(dom.allBox&&mod){const catalog=multiCatalog();
  dom.allBox.checked=catalog.length>0&&catalog.every(l=>multi.selected.has(l.code));
  dom.allBox.indeterminate=!dom.allBox.checked&&multi.selected.size>0;}
 // Estimativa de cada linha visível, sem redesenhar a lista inteira.
 for(const row of dom.rows||[]){
  const est=multiRowEstimate(row.lang);
  row.est.textContent=est&&mod?`≈ ${mod.formatRange(est.tokens.total)} tokens`:'';
  row.box.checked=multi.selected.has(row.lang.code);
  row.schoolBox.checked=multi.school.has(row.lang.code);
  row.schoolBox.disabled=!multi.selected.has(row.lang.code)||multi.running;
  row.box.disabled=multi.running;
 }
 if(dom.runBtn)dom.runBtn.disabled=multi.running;
 if(dom.stopBtn)dom.stopBtn.hidden=!multi.running;
}
function renderMultiList(){
 const dom=multi.dom;if(!dom||!multi.mod)return;
 const mod=multi.mod,catalog=multiCatalog();
 const found=mod.searchLanguages(multi.query,catalog);
 const visible=found.slice(0,80);
 dom.rows=[];
 const nodes=visible.map(lang=>{
  const row=el('div',null,'multi-row');
  const label=el('label',null,'multi-lang');
  const box=el('input');box.type='checkbox';box.checked=multi.selected.has(lang.code);
  box.setAttribute('aria-label',`${lang.ptName} (${lang.code})`);
  box.onchange=()=>{if(box.checked)multi.selected.add(lang.code);
   else{multi.selected.delete(lang.code);multi.school.delete(lang.code)}
   saveMultiSelection();paintMulti()};
  const name=noTranslate(el('span',`${lang.ptName} (${lang.code})${lang.project?' · 37':''}${lang.free?' · livre':''}`));
  const est=el('small',null,'multi-est');
  label.append(box,name,est);
  const schoolLabel=el('label',null,'multi-school');
  const schoolBox=el('input');schoolBox.type='checkbox';schoolBox.checked=multi.school.has(lang.code);
  schoolBox.setAttribute('aria-label',`escola — ${lang.ptName} (${lang.code})`);
  schoolBox.onchange=()=>{if(schoolBox.checked){multi.school.add(lang.code);multi.selected.add(lang.code)}
   else multi.school.delete(lang.code);saveMultiSelection();paintMulti()};
  schoolLabel.append(schoolBox,document.createTextNode('escola'));
  row.append(label,schoolLabel);
  dom.rows.push({lang,box,schoolBox,est});
  return row;
 });
 dom.list.replaceChildren(...nodes);
 dom.showing.textContent=`Mostrando ${visible.length} de ${found.length} línguas — refine a busca. Marcadas fora da busca continuam valendo no total.`;
 paintMulti();
}
// Caixa de ferramentas de PDF (experimental): mora em Mais opções,
// primeira página KISS intacta. Motor preguiçoso em
// assets/ferramentas-pdf.js; pdf-lib/pdf.js só carregam ao rodar.
// Tudo local, sem chave de IA, sem enviar arquivo pra servidor.
const pdfTools={open:false,tool:'juntar',files:[],second:null,running:false,ctrl:null,status:'',result:''};
const PDF_TOOL_OPTIONS=[
 ['juntar','Juntar PDFs'],['dividir','Dividir em arquivos (ZIP)'],['comprimir','Comprimir'],
 ['girar','Girar páginas'],['organizar','Organizar / inverter páginas'],['remover','Remover páginas'],
 ['extrair','Extrair páginas'],['recortar','Recortar margens'],['marca','Marca d\u2019água de texto'],
 ['numerar','Numerar páginas'],['pdf-imagens','PDF para JPG/PNG (ZIP)'],['imagens-pdf','JPG/PNG para PDF'],
 ['comparar','Comparar dois PDFs (texto)'],['redigir','Ocultar texto sensível (redigir de verdade)'],
 ['reparar','Reparar PDF'],['metadados','Metadados: ver / editar / remover'],
 ['desbloquear','Desbloquear meu PDF com a minha senha']];
function renderPdfTools(){
 const box=el('details',null,'more-options pdf-tools');box.open=pdfTools.open;
 box.ontoggle=()=>{pdfTools.open=box.open};
 box.append(el('summary',t('y179','Ferramentas de PDF (experimental) — juntar, dividir, comprimir e mais, tudo neste aparelho')));
 const body=el('div',null,'multi-body');
 body.append(el('small',t('y180','Caixa de ferramentas estilo iLovePDF, em código próprio e 100% local: nenhum arquivo sai deste aparelho, sem chave de IA. Traduzir, juntar, comprimir, numerar e entregar sem mandar arquivo pra servidor de ninguém.')),
  el('small','Passo a passo: 1) escolha a ferramenta. 2) Escolha o arquivo — ele não sai deste aparelho. 3) Ajuste só o que a ferramenta pede (páginas, qualidade, texto). 4) Aperte rodar e espere a barra; dá pra parar. 5) O arquivo pronto baixa sozinho, com tamanho antes/depois quando é compressão.'),
  el('small','Proteger com senha ficou fora: a biblioteca local não cifra, e não fingimos. Desbloquear, só o seu PDF com a sua senha conferida. Redigir remove o texto de verdade (a página vira imagem com tarja), não pinta por cima.'));
 const toolSel=selectWithOptions('select',PDF_TOOL_OPTIONS);toolSel.value=pdfTools.tool;
 toolSel.setAttribute('aria-label','Ferramenta de PDF');
 const fileInput=el('input');fileInput.type='file';fileInput.multiple=true;
 fileInput.accept='application/pdf,.pdf,image/jpeg,image/png,.jpg,.jpeg,.png';
 fileInput.setAttribute('aria-label','Arquivos para a ferramenta de PDF');
 const fileList=el('div',null,'pdf-tools-files');
 const paintFiles=()=>{
  fileList.replaceChildren(...pdfTools.files.map((f,i)=>{
   const row=el('div',null,'upload-row');
   row.append(noTranslate(el('span',`${i+1}. ${f.name}`)),
    button('↑',()=>{if(i>0){[pdfTools.files[i-1],pdfTools.files[i]]=[pdfTools.files[i],pdfTools.files[i-1]];paintFiles()}},'secondary'),
    button('↓',()=>{if(i<pdfTools.files.length-1){[pdfTools.files[i+1],pdfTools.files[i]]=[pdfTools.files[i],pdfTools.files[i+1]];paintFiles()}},'secondary'),
    button('Tirar',()=>{pdfTools.files.splice(i,1);paintFiles()},'secondary'));
   return row;
  }));
 };
 fileInput.onchange=()=>{pdfTools.files.push(...fileInput.files);fileInput.value='';paintFiles()};
 const secondInput=el('input');secondInput.type='file';secondInput.accept='application/pdf,.pdf';
 secondInput.setAttribute('aria-label','Segundo PDF, para comparar');
 secondInput.onchange=()=>{pdfTools.second=secondInput.files[0]||null};
 const field=(label,placeholder)=>{const wrap=el('label');const input=el('input');input.placeholder=placeholder;input.setAttribute('aria-label',label);wrap.append(document.createTextNode(label+' '),input);return[wrap,input]};
 const [rangesWrap,ranges]=field('Páginas','ex.: 1-3, 5, 8- (vazio = todas, onde vale)');
 const [groupsWrap,groups]=field('Grupos do dividir','ex.: 1-3; 4-6 (vazio = uma página por arquivo)');
 const [orderWrap,order]=field('Nova ordem','ex.: 3,1,2 (vazio com inverter marcado = inverter)');
 const reverseWrap=el('label');const reverse=el('input');reverse.type='checkbox';
 reverseWrap.append(reverse,document.createTextNode(' Inverter a ordem das páginas'));
 const [degreesWrap,degrees]=field('Girar quantos graus','90, 180 ou 270');degrees.value='90';
 const [cropWrap,crop]=field('Recortar margens (mm, 4 lados)','ex.: 10');crop.value='10';
 const [markWrap,mark]=field('Texto da marca d\u2019água','ex.: RASCUNHO');
 const [numWrap,numStart]=field('Numeração começa em','1');numStart.value='1';
 const [termsWrap,terms]=field('Termos para ocultar','um por linha, separados por ;');
 const [passWrap,pass]=field('Senha do meu PDF','só para desbloquear o seu');pass.type='password';pass.autocomplete='off';
 const [titleWrap,metaTitle]=field('Metadados: título','vazio mantém');
 const [authorWrap,metaAuthor]=field('Metadados: autor','vazio mantém');
 const removeMetaWrap=el('label');const removeMeta=el('input');removeMeta.type='checkbox';
 removeMetaWrap.append(removeMeta,document.createTextNode(' Remover todos os metadados'));
 const modeSel=selectWithOptions('select',[['leve','Comprimir leve: texto continua selecionável, ganho pequeno'],['forte','Comprimir forte: página vira imagem, ganho grande, texto não selecionável'],['bemleve','Deixar bem leve: imagem menor ainda, pra mandar fácil — leve demais borra a arte']]);
 modeSel.setAttribute('aria-label','Modo de compressão');
 const grayWrap=el('label');const grayBox=el('input');grayBox.type='checkbox';
 grayBox.setAttribute('aria-label','Tons de cinza ao comprimir');
 grayWrap.append(grayBox,document.createTextNode(' Tons de cinza ao comprimir (perde a cor, ganha leveza)'));
 const lightExplain=el('small','“Deixar bem leve” trata o arquivo aqui mesmo, neste aparelho: o PDF não sai daqui e quem comprime é o tratamento local, não a IA. Leve mantém o texto selecionável; forte e bem leve transformam a página em imagem menor. Leve demais borra a arte e o detalhe fino — a meta é qualidade boa para ler e imprimir, então se borrar, volte um nível. O tamanho antes/depois aparece no resultado.');
 const [qualityWrap,quality]=field('Qualidade da imagem (0,4 a 0,95)','0,72');quality.value='0,72';
 const imgFmt=selectWithOptions('select',[['jpg','JPG'],['png','PNG']]);imgFmt.setAttribute('aria-label','Formato da imagem');
 const status=el('small',pdfTools.status,'multi-status');status.setAttribute('aria-live','polite');
 const result=el('div',pdfTools.result,'multi-total');result.setAttribute('aria-live','polite');
 const say=(s,r)=>{pdfTools.status=s;status.textContent=s;if(r!=null){pdfTools.result=r;result.textContent=r}};
 const runBtn=button(t('y181','Rodar ferramenta neste aparelho'),async()=>{
  if(pdfTools.running)return;
  pdfTools.running=true;pdfTools.ctrl=new AbortController();
  const signal=pdfTools.ctrl.signal;
  const onProgress=({done,total,label})=>say(`Trabalhando neste aparelho: ${done} de ${total}${label?' — '+label:''}…`);
  try{
   const [mod,cdn]=await Promise.all([load('ferramentas-pdf'),load('cdn')]);
   const pdfLib=await cdn.loadPdfLib();
   const tool=pdfTools.tool;
   const read=async f=>({name:f.name,type:f.type,bytes:new Uint8Array(await f.arrayBuffer())});
   const pdfs=pdfTools.files.filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');
   const images=pdfTools.files.filter(f=>/image\/(jpeg|png)/.test(f.type)||/\.(jpe?g|png)$/i.test(f.name));
   const needPdf=()=>{if(!pdfs.length)throw new Error('Escolha pelo menos um PDF aqui em cima.');return pdfs[0]};
   const outName=(f,suffix)=>f.name.replace(/\.pdf$/i,'')+suffix+'.pdf';
   const donePdf=(r,f,suffix,extra='')=>{download(outName(f,suffix),r.bytes,'application/pdf');
    say('Pronto, baixado.',`${r.pages} páginas · ${mod.formatBytes(r.bytes.length)}${extra}`)};
   // Renderizador pdf.js página por página (comprimir forte,
   // PDF->imagem, redigir): canvas descartado a cada página.
   let pdfjsDoc=null,pdfjs=null;
   const openPdfJs=async bytes=>{if(!pdfjs)pdfjs=await cdn.loadPdfJs();
    pdfjsDoc=await pdfjs.getDocument({data:bytes.slice()}).promise;return pdfjsDoc};
   const renderPage=async(i,{quality:q=0.85,format='jpg',grayscale=false}={})=>{
    const page=await pdfjsDoc.getPage(i+1);
    const scale=format==='jpg'?Math.min(2,0.8+q*1.4):2;
    const viewport=page.getViewport({scale});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    const ctx2=canvas.getContext('2d');
    await page.render({canvasContext:ctx2,viewport}).promise;
    if(grayscale){const img=ctx2.getImageData(0,0,canvas.width,canvas.height),d=img.data;
     for(let k=0;k<d.length;k+=4){const g=0.299*d[k]+0.587*d[k+1]+0.114*d[k+2];d[k]=d[k+1]=d[k+2]=g;}
     ctx2.putImageData(img,0,0);}
    const blob=await new Promise(r=>canvas.toBlob(r,format==='png'?'image/png':'image/jpeg',q));
    canvas.width=canvas.height=0;
    return{bytes:new Uint8Array(await blob.arrayBuffer()),ext:format};
   };
   const q=()=>Math.min(0.95,Math.max(0.4,parseFloat(String(quality.value).replace(',','.'))||0.72));
   if(tool==='juntar'){
    if(pdfs.length<2)throw new Error('Juntar precisa de pelo menos dois PDFs. A ordem é a da lista, com ↑ ↓.');
    const inputs=[];for(const f of pdfs)inputs.push(await read(f));
    const r=await mod.mergePdfs(pdfLib,inputs,{onProgress,signal});
    download('pdfs-juntados.pdf',r.bytes,'application/pdf');
    say('Pronto, baixado.',`${r.files} arquivos juntados · ${r.pages} páginas · ${mod.formatBytes(r.bytes.length)}`);
   }else if(tool==='imagens-pdf'){
    if(!images.length)throw new Error('Escolha imagens JPG ou PNG aqui em cima.');
    const inputs=[];for(const f of images)inputs.push(await read(f));
    const r=await mod.imagesToPdf(pdfLib,inputs,{onProgress,signal});
    download('imagens.pdf',r.bytes,'application/pdf');
    say('Pronto, baixado.',`${r.pages} imagens viraram páginas · ${mod.formatBytes(r.bytes.length)}`);
   }else{
    const f=needPdf(),input=await read(f);
    if(tool==='dividir'){
     const r=await mod.splitPdf(pdfLib,input.bytes,{groupsText:groups.value,name:f.name,onProgress,signal});
     const {createZip}=await load('zip');
     download(f.name.replace(/\.pdf$/i,'')+'-dividido.zip',createZip(r.files),'application/zip');
     say('Pronto, ZIP baixado.',`${r.files.length} arquivos de ${r.pages} páginas`);
    }else if(tool==='extrair')donePdf(await mod.extractPages(pdfLib,input.bytes,ranges.value),f,'-extraido');
    else if(tool==='remover')donePdf(await mod.removePages(pdfLib,input.bytes,ranges.value),f,'-sem-paginas');
    else if(tool==='organizar')donePdf(await mod.reorderPages(pdfLib,input.bytes,{orderText:order.value,reverse:reverse.checked}),f,'-organizado');
    else if(tool==='girar')donePdf(await mod.rotatePages(pdfLib,input.bytes,{degrees:+degrees.value||90,rangesText:ranges.value}),f,'-girado');
    else if(tool==='recortar')donePdf(await mod.cropMargins(pdfLib,input.bytes,{mm:parseFloat(String(crop.value).replace(',','.'))||0,rangesText:ranges.value}),f,'-recortado');
    else if(tool==='marca')donePdf(await mod.watermarkPdf(pdfLib,input.bytes,{text:mark.value,rangesText:ranges.value}),f,'-marca-dagua');
    else if(tool==='numerar')donePdf(await mod.numberPages(pdfLib,input.bytes,{start:+numStart.value||1}),f,'-numerado');
    else if(tool==='reparar'){const r=await mod.repairPdf(pdfLib,input.bytes);donePdf(r,f,'-reparado',` · antes ${mod.formatBytes(r.before)}`)}
    else if(tool==='comprimir'){
     if(modeSel.value==='forte'||modeSel.value==='bemleve'){
      await openPdfJs(input.bytes);
      const r=await mod.lightenPdf(pdfLib,input.bytes,{level:modeSel.value==='bemleve'?'bemleve':'equilibrado',
       grayscale:grayBox.checked,renderPage:(i,o)=>renderPage(i,o),onProgress,signal});
      donePdf(r,f,'-bem-leve',` · antes ${mod.formatBytes(r.before)} — ${r.loss}${r.note?' · '+r.note:''}`);
     }else{
      const r=await mod.compressLight(pdfLib,input.bytes);
      donePdf(r,f,'-comprimido',` · antes ${mod.formatBytes(r.before)}${r.after>=r.before?' — não diminuiu: este PDF já estava enxuto':''}`);
     }
    }else if(tool==='pdf-imagens'){
     await openPdfJs(input.bytes);
     const r=await mod.pdfToImages(input.bytes,{renderPage:i=>renderPage(i,{quality:q(),format:imgFmt.value}),pageCount:pdfjsDoc.numPages,name:f.name,onProgress,signal});
     const {createZip}=await load('zip');
     download(f.name.replace(/\.pdf$/i,'')+'-imagens.zip',createZip(r.files),'application/zip');
     say('Pronto, ZIP baixado.',`${r.files.length} imagens de ${r.pages} páginas`);
    }else if(tool==='comparar'){
     if(!pdfTools.second)throw new Error('Escolha o segundo PDF no campo de comparar.');
     const textsOf=async file=>{const d=await openPdfJs(new Uint8Array(await file.arrayBuffer()));const pages=[];
      for(let i=1;i<=d.numPages;i++){if(signal.aborted)throw new Error('Parado por você. Nada foi baixado.');
       const tc=await (await d.getPage(i)).getTextContent();
       pages.push(tc.items.map(it=>it.str).join('\n'));onProgress({done:i,total:d.numPages,label:'lendo texto'})}
      return pages};
     const cmp=mod.comparePageTexts(await textsOf(f),await textsOf(pdfTools.second));
     const lines=cmp.pages.filter(p=>!p.same).map(p=>`Página ${p.page}:\n`+
      p.removed.map(l=>'  - '+l).join('\n')+(p.removed.length&&p.added.length?'\n':'')+
      p.added.map(l=>'  + '+l).join('\n')).join('\n\n');
     say('Comparação pronta (texto por página, não layout).',cmp.summary+(lines?'\n'+lines.slice(0,4000):''));
    }else if(tool==='redigir'){
     await openPdfJs(input.bytes);
     const findBoxes=async(i,clean)=>{
      const page=await pdfjsDoc.getPage(i+1);
      const tc=await page.getTextContent();const boxes=[];
      for(const item of tc.items){
       const lower=item.str.toLowerCase();
       for(const term of clean){
        let at=lower.indexOf(term.toLowerCase());
        while(at>=0){
         const ratio=item.str.length?at/item.str.length:0;
         const wRatio=item.str.length?term.length/item.str.length:1;
         boxes.push({x:item.transform[4]+item.width*ratio,y:item.transform[5]-2,
          width:Math.max(8,item.width*wRatio),height:(item.height||12)+4});
         at=lower.indexOf(term.toLowerCase(),at+term.length);
        }
       }
      }
      return boxes;
     };
     const r=await mod.redactPdf(pdfLib,input.bytes,{terms:terms.value.split(';'),findBoxes,
      renderPage:(i,o)=>renderPage(i,{quality:0.9}),onProgress,signal});
     donePdf(r,f,'-ocultado',` · ${r.boxes} trechos tarjados em ${r.redactedPages} páginas (página virou imagem, sem texto para recuperar)`);
    }else if(tool==='metadados'){
     const before=await mod.readMetadata(pdfLib,input.bytes);
     if(removeMeta.checked||metaTitle.value||metaAuthor.value){
      const r=await mod.editMetadata(pdfLib,input.bytes,removeMeta.checked?{remove:true}
       :{title:metaTitle.value||undefined,author:metaAuthor.value||undefined});
      donePdf({bytes:r.bytes,pages:before.pages},f,'-metadados',
       ` · título: ${r.metadata.title||'(vazio)'} · autor: ${r.metadata.author||'(vazio)'}`);
     }else say('Metadados lidos neste aparelho.',
      `${before.pages} páginas · título: ${before.title||'(vazio)'} · autor: ${before.author||'(vazio)'} · assunto: ${before.subject||'(vazio)'} · palavras-chave: ${before.keywords||'(vazio)'} · criador: ${before.creator||'(vazio)'}`);
    }else if(tool==='desbloquear'){
     if(!pdfjs)pdfjs=await cdn.loadPdfJs();
     const verifyPassword=async(bytes,password)=>{
      try{const d=await pdfjs.getDocument({data:bytes.slice(),password}).promise;await d.destroy();return true}
      catch{return false}
     };
     const r=await mod.unlockOwnPdf(pdfLib,input.bytes,{password:pass.value,verifyPassword});
     donePdf(r,f,'-desbloqueado',' · senha conferida, trava removida do seu PDF');
    }
   }
  }catch(e){say('Parou aqui: '+e.message)}
  finally{pdfTools.running=false;pdfTools.ctrl=null}
 });
 const stopBtn=button(t('y182','Parar'),()=>pdfTools.ctrl?.abort(),'secondary');
 const toolFields={
  juntar:[],dividir:[groupsWrap],comprimir:[modeSel,grayWrap,lightExplain,qualityWrap],girar:[degreesWrap,rangesWrap],
  organizar:[orderWrap,reverseWrap],remover:[rangesWrap],extrair:[rangesWrap],recortar:[cropWrap,rangesWrap],
  marca:[markWrap,rangesWrap],numerar:[numWrap],'pdf-imagens':[imgFmt,qualityWrap],'imagens-pdf':[],
  comparar:[secondInput],redigir:[termsWrap],reparar:[],
  metadados:[titleWrap,authorWrap,removeMetaWrap],desbloquear:[passWrap]};
 const fieldsBox=el('div',null,'pdf-tools-fields');
 const paintFields=()=>fieldsBox.replaceChildren(...(toolFields[pdfTools.tool]||[]));
 toolSel.onchange=()=>{pdfTools.tool=toolSel.value;paintFields()};
 paintFields();paintFiles();
 body.append(toolSel,fileInput,fileList,fieldsBox,
  el('small','Ordem da lista vale para juntar (↑ ↓). Páginas contam de 1. Operação longa mostra progresso e tem Parar.'),
  runBtn,stopBtn,status,result);
 box.append(body);
 return box;
}

function renderMultiMenu(){
 const box=el('details',null,'more-options multi-menu');
 box.open=multi.open;
 box.append(el('summary','Traduzir em várias línguas — um ZIP com um PDF por língua'));
 const body=el('div',null,'multi-body');
 body.append(
  el('small','Marque as línguas (busque por nome ou código), veja a estimativa de tokens de cada uma e o total antes de gastar a chave, e baixe um ZIP só, com um PDF diagramado por língua e o relatório.'),
  el('small','Qualidade varia por língua e pela IA da sua chave. Tradução sem revisão de falante é experimental — confira antes de publicar.'),
  el('small',`Catálogo com ${multi.mod?.WORLD_LANGUAGES?.length ?? 386} línguas selecionáveis (37 do projeto no topo; depois ISO 639 e línguas indígenas, regionais e históricas). Não achou? Adicione qualquer outra no campo livre.`),
  el('small','O glossário das referências vale só para a língua dele (a do item 4); nas outras, a tradução vai sem glossário forçado, para não impor termo de outra língua.'),
  el('small','Escola de agentes por língua (opcional): marque “escola” só nas traduções em que a IA forte deve corrigir o que a auditoria apontar. Precisa da segunda chave, no cartão acima.'),
  el('small','Estimativa em faixa, não número exato: glossário, memória local e loop verificar-corrigir mudam o gasto real. A faixa por língua mede o livro e o prompt; a saída real varia por língua.'));
 const status=el('small',null,'multi-status');status.setAttribute('aria-live','polite');
 const total=el('div',null,'multi-total');total.setAttribute('aria-live','polite');
 const search=el('input');search.type='search';search.value=multi.query;
 search.placeholder='Buscar língua por nome ou código (ex.: guarani, qu, cantonês)…';
 search.setAttribute('aria-label','Buscar língua por nome ou código (ex.: guarani, qu, cantonês)…');
 search.oninput=debounce(()=>{multi.query=search.value;renderMultiList()},120);
 const allLabel=el('label',null,'multi-all');
 const allBox=el('input');allBox.type='checkbox';
 allBox.setAttribute('aria-label','Todas as línguas');
 allBox.onchange=()=>{const catalog=multiCatalog();
  if(allBox.checked)catalog.forEach(l=>multi.selected.add(l.code));
  else{multi.selected.clear();multi.school.clear()}
  saveMultiSelection();paintMulti()};
 allLabel.append(allBox,document.createTextNode('Todas as línguas'));
 const bulk=el('div',null,'grid');
 bulk.append(allLabel,
  button('Nenhuma',()=>{multi.selected.clear();multi.school.clear();saveMultiSelection();paintMulti()},'secondary'),
  button('Escola em todas',()=>{multi.selected.forEach(c=>multi.school.add(c));saveMultiSelection();paintMulti()},'secondary'),
  button('Escola em nenhuma',()=>{multi.school.clear();saveMultiSelection();paintMulti()},'secondary'));
 const freeRow=el('div',null,'grid');
 const freeInput=el('input');freeInput.placeholder='Outra língua, qualquer uma (ex.: yanomami ou língua do povo X (xyz))';
 freeInput.setAttribute('aria-label','Outra língua, qualquer uma (ex.: yanomami ou língua do povo X (xyz))');
 const addFree=async()=>{
  const mod=await ensureMultiModule();
  const lang=mod.freeLanguage(freeInput.value,multiCatalog());
  if(!lang){multi.statusNote='Escreva o nome da língua para adicionar.';paintMulti();return}
  const existed=multiCatalog().some(l=>l.code===lang.code);
  if(lang.free&&!existed)multi.free.push({code:lang.code,name:lang.name,ptName:lang.ptName,free:true});
  multi.selected.add(lang.code);saveMultiSelection();freeInput.value='';
  multi.statusNote=existed?`Essa língua já está na lista e ficou marcada: ${lang.ptName} (${lang.code}).`
   :`Língua adicionada e marcada: ${lang.ptName} (${lang.code}).`;
  renderMultiList();
 };
 freeInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addFree()}};
 freeRow.append(freeInput,button('Adicionar língua',addFree,'secondary'));
 const redoLabel=el('label');
 const redoBox=el('input');redoBox.type='checkbox';redoBox.checked=multi.redo;
 redoBox.setAttribute('aria-label','Refazer também as línguas já prontas neste aparelho (gasta a chave de novo)');
 redoBox.onchange=()=>multi.redo=redoBox.checked;
 redoLabel.append(redoBox,document.createTextNode('Refazer também as línguas já prontas neste aparelho (gasta a chave de novo)'));
 const list=el('div',null,'multi-list');
 const showing=el('small');
 const runBtn=button('Traduzir nas línguas marcadas e baixar o ZIP',()=>startMulti());
 const stopBtn=button('Parar (as prontas ficam e o ZIP parcial baixa)',()=>{
  state.abort?.abort();multi.statusNote='Parando… as línguas prontas ficam e o ZIP parcial baixa.';paintMulti();
 },'secondary');
 stopBtn.hidden=true;
 const panel=el('div',null,'multi-panel');
 const timer=el('div',null,'multi-timer');timer.setAttribute('aria-live','off');
 const panelBtns=el('div',null,'grid');
 const terminalBox=el('div',null,'multi-terminal-box');
 const terminal=el('pre',null,'multi-terminal');terminal.setAttribute('aria-label','Terminal local com os logs reais da tradução');
 terminal.textContent=multi.log.join('\n');
 terminalBox.append(el('small','Terminal local: logs reais do trabalho neste aparelho (língua, parte, glossário, auditoria, correção, escola, tokens, erros e retomadas). Visual de terminal, encenação local — nada sai daqui além das chamadas à sua IA.'),
  terminal);
 const previewBox=el('div',null,'multi-preview-box');
 const preview=el('div',null,'multi-preview');
 previewBox.append(preview);
 panelBtns.append(
  button('Mostrar/ocultar terminal',()=>{multi.terminalOpen=!multi.terminalOpen;paintMultiPreview()},'secondary'),
  button('Mostrar/ocultar prévia da página',()=>{multi.previewOpen=!multi.previewOpen;paintMultiPreview()},'secondary'));
 panel.append(el('strong','IA trabalhando ao vivo'),timer,panelBtns,terminalBox,previewBox);
 body.append(status,total,search,bulk,freeRow,redoLabel,list,showing,runBtn,stopBtn,panel);
 box.append(body);
 multi.dom={root:box,status,total,list,showing,allBox,runBtn,stopBtn,rows:[],timer,terminal,terminalBox,preview,previewBox};
 paintMultiTimer();paintMultiPreview();
 box.ontoggle=async()=>{
  multi.open=box.open;
  if(!box.open)return;
  await ensureMultiModule();
  renderMultiList();
  ensureMultiEstimate();
 };
 if(multi.open){ensureMultiModule().then(()=>{renderMultiList();ensureMultiEstimate()})}
 // fechado: módulo nem carrega — abertura e primeira página intactas
 return box;
}
const multiTeacherOptions=()=>{
 if(!state.teacherKey&&!AI_PROVIDERS[state.teacherProvider]?.noKey)return{};
 const tp=state.teacherParams||{};
 return{teacher:{provider:state.teacherProvider,apiKey:state.teacherKey,endpoint:state.teacherEndpoint||undefined,projectId:state.teacherProjectId,
  ...(tp.model?{model:tp.model}:{}),...(tp.temperature!=null?{temperature:tp.temperature}:{}),
  ...(tp.maxTokens?{maxTokens:tp.maxTokens}:{}),params:tp}};};
async function startMulti(){
 if(multi.running||state.starting){showStatus('Já estou traduzindo — espera terminar, não precisa apertar de novo.');return}
 const file=multiBookFile();
 if(!file){multi.statusNote='Falta o livro: faça o upload do PDF no item 1 para ver a estimativa. Sem livro, sem estimativa fingida.';paintMulti();return}
 if(!/\.pdf$/i.test(file.name)){multi.statusNote='Várias línguas é para livro em PDF. Mangá, comic e legenda seguem pelo botão amarelo, uma língua por vez.';paintMulti();return}
 if(!multi.selected.size){multi.statusNote='Marque pelo menos uma língua para traduzir.';paintMulti();return}
 if(state.localOnly&&!AI_PROVIDERS[state.provider]?.noKey){multi.statusNote='Só local ligado: várias línguas chamam a IA em cada língua, e a IA escolhida é online — nada foi enviado. Use IA local ou desmarque “só local”.';paintMulti();return}
 if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){multi.statusNote='Falta sua chave de API no item 3: a estimativa aparece, mas traduzir precisa da chave (fica só nesta aba).';paintMulti();return}
 if(!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira.');return}
 if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave.`);return}
 const schoolCodes=[...multi.school].filter(c=>multi.selected.has(c));
 if(schoolCodes.length&&(!state.teacherKey&&!AI_PROVIDERS[state.teacherProvider]?.noKey||!state.teacherProvider)){
  multi.statusNote='Falta a chave da professora: ligue a escola no cartão acima e cole a segunda chave, ou desmarque a escola das línguas.';paintMulti();return}
 if(schoolCodes.length&&AI_PROVIDERS[state.teacherProvider]?.needsProjectId&&!state.teacherProjectId){
  showStatus(`Falta o ${AI_PROVIDERS[state.teacherProvider].projectLabel} da professora: cole no campo que abriu abaixo da chave dela.`);return}
 multi.running=true;state.starting=true;state.abort=new AbortController();multi.statusNote='';
 state.progress=1;render();
 try{
  const [api,mod,fila,memoria]=await Promise.all([load('api'),ensureMultiModule(),load('fila'),load('memoria')]);
  const cache=await ensureMultiEstimate(true);
  if(!cache)throw new Error(multi.statusNote||'Não consegui ler o livro.');
  const catalog=multiCatalog();
  const langs=catalog.filter(l=>multi.selected.has(l.code));
  const doneIds=autoSaveOff(localStorage)||multi.redo?new Set()
   :await fila.queueStore.doneIds('multilingue').catch(()=>new Set());
  const items=langs.map(lang=>({lang,school:multi.school.has(lang.code),
   id:fila.queueId('multilingue',`${file.name}|${lang.code}|${multi.school.has(lang.code)?'escola':'sem-escola'}`,file.size),
   estimate:multiRowEstimate(lang)}));
  const alreadyDone=items.filter(i=>doneIds.has(i.id)&&!multi.donePdfs.has(i.id));
  if(alreadyDone.length)multi.statusNote=`Neste aparelho já constam ${alreadyDone.length} línguas prontas deste livro (registro leve). Se o ZIP delas já baixou, retomar traduz só as faltantes e o ZIP novo traz só as novas, com o relatório completo.`;
  const segments=await memoria.memoryStore.list().catch(()=>[]);
  let lastRender=0;
  multi.startedAt=Date.now();multi.doneUnits=0;multi.tokensSoFar=0;
  multi.totalUnits=items.length*cache.parts.length;
  multi.log=[];
  multiLog(`começando: ${items.length} línguas, ${cache.pages.length} páginas, ${cache.parts.length} partes por língua, escola em ${schoolCodes.length}`);
  if(alreadyDone.length)multiLog(`retomada: ${alreadyDone.length} línguas já prontas neste aparelho serão puladas (registro leve)`);
  clearInterval(multi.timer);
  multi.timer=setInterval(paintMultiTimer,a11y.movimento?5000:1000);
  paintMultiTimer();
  const queue=await mod.runMultiQueue(items,async item=>{
   if(multi.donePdfs.has(item.id))return multi.donePdfs.get(item.id);
   const targetName=mod.promptLanguageName(item.lang);
   const glossary=multiGlossaryMatches(item.lang)?cache.glossary:[];
   multi.langStartedAt=Date.now();multi.langDoneUnits=0;multi.langTotalUnits=cache.parts.length;
   multiLog(`${item.lang.ptName} (${item.lang.code}): começando${item.school?' com escola de agentes':' sem escola'}; glossário ${glossary.length?`com ${glossary.length} termos das referências`:'não aplicado nesta língua'}`);
   const project=api.createProject({pages:cache.pages,glossary,pdfName:file.name,localOnly:state.localOnly});
   project.pageSizes=cache.pageSizes;project.layoutPages=cache.layoutPages;project.targetLanguage=targetName;
   const reused=memoria.applyMemory(project,[...segments,...(state.packSegments||[])],targetName);
   if(reused)multiLog(`${item.lang.code}: memória local reaproveitou ${reused} partes já traduzidas`);
   multi.preview={lang:item.lang,page:1,totalPages:cache.pages.length,done:false,text:cache.pages[0]||''};
   paintMultiPreview();paintMultiTimer();
   const pendingParts=project.parts.filter(p=>!p.translation);
   const inputChars=pendingParts.reduce((n,p)=>n+api.buildPrompt(p,glossary,{sourceLanguage:state.source,targetLanguage:targetName}).length,0);
   const result=await api.makeBook(project,{signal:state.abort?.signal,localOnly:state.localOnly,
    provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,
    ...(item.school?multiTeacherOptions():{}),
    sourceLanguage:state.source,targetLanguage:targetName,formats:['pdf'],...pdfExportOptions(),
    onProgress:({part,total,phase,round,issues,status})=>{
     const bp=project.parts[part-1];
     if(phase==='auditando')multiLog(`${item.lang.code}: auditoria de glossário e concordância em todas as partes`);
     else if(phase==='loop')multiLog(`${item.lang.code}: ${item.school?'escola corrigindo':'loop corrigindo'} a parte ${part} (rodada ${round}, ${issues} problemas)`);
     else if(phase==='concordancia')multiLog(`${item.lang.code}: conferindo concordância final antes de diagramar o PDF`);
     else if(status==='conferida'||status==='com problema'){
      multi.doneUnits++;multi.langDoneUnits++;
      multi.tokensSoFar+=Math.ceil(String(bp?.source||'').length/4)+Math.ceil(String(bp?.translation||'').length/4);
      multiLog(`${item.lang.code}: parte ${part} de ${total} pronta (páginas ${bp?.start}–${bp?.end})${status==='com problema'?', com problema para a auditoria':''}; tokens até aqui ≈ ${multi.tokensSoFar.toLocaleString('pt-BR')}`);
      if(bp){const pageText=mod.pageTextFromTranslation(bp.translation,bp.start);
       multi.preview={lang:item.lang,page:bp.start,totalPages:cache.pages.length,done:true,text:pageText||bp.translation||''};
       paintMultiPreview()}
      paintMultiTimer();
     }else if(status==='traduzindo'&&bp){
      multi.preview={lang:item.lang,page:bp.start,totalPages:cache.pages.length,done:false,text:cache.pages[bp.start-1]||bp.source||''};
      paintMultiPreview();
     }
     const now=Date.now();
     if(now-lastRender>800){lastRender=now;
      state.status=`Várias línguas: ${item.lang.ptName} (${item.lang.code}) — parte ${part} de ${total}…`;render()}}});
   const outputChars=project.parts.reduce((n,p)=>n+String(p.translation||'').length,0);
   const actual=mod.actualFromChars({inputChars,outputChars,
    calls:pendingParts.length+(result.loop?.aiCalls||0)});
   actual.note='chamadas registradas = partes traduzidas + correções do loop; tentativas de rede podem somar, e a fatura é da empresa da IA';
   const out={pdfBytes:result.pdfBytes,actual};
   multi.donePdfs.set(item.id,out);
   if(!autoSaveOff(localStorage)){
    await fila.queueStore.markDone({id:item.id,kind:'multilingue',title:`${file.name} ${item.lang.code}`,pages:cache.pages.length}).catch(()=>{});
    await memoria.memoryStore.saveAll(memoria.segmentsFromProject(project,targetName)).catch(()=>{});
   }
   return out;
  },{signal:state.abort.signal,doneIds,
   onProgress:({phase,index,total,item,done,failed})=>{
    if(phase==='pronta')multiLog(`${item.lang.code}: PDF pronto e guardado para o ZIP (${done} de ${total})`);
    if(phase==='falhou')multiLog(`${item.lang.code}: falhou ou parou — motivo no relatório; as outras línguas continuam`);
    state.progress=Math.max(1,Math.round((done+failed)/total*100));
    state.status=`Várias línguas: ${index} de ${total} (${item.lang.ptName}) — ${done} prontas, ${failed} com falha…`;
    const now=Date.now();if(now-lastRender>800||done+failed>=total){lastRender=now;render()}
   }});
  const rows=items.map(item=>{
   const doneEntry=queue.done.find(d=>d.item.id===item.id);
   const failedEntry=queue.failed.find(f=>f.item.id===item.id);
   const skipped=queue.skipped.some(s=>s.id===item.id);
   return{lang:item.lang,school:item.school,estimate:item.estimate,
    status:doneEntry?'pronta':skipped?'pronta antes neste aparelho (PDF já baixado em ZIP anterior; não vai neste ZIP)':'faltante',
    reason:failedEntry?.reason||'',
    file:doneEntry?mod.pdfFileName(file.name,item.lang):'',
    actual:doneEntry?.result?.actual||null};
  });
  const report=mod.multiReport({bookName:file.name,rows});
  const {zipBytes}=mod.buildMultiZip({bookName:file.name,done:queue.done,report});
  const zipName=`${file.name.replace(/\.pdf$/i,'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'livro'}-varias-linguas.zip`;
  multiLog(`ZIP montado: ${queue.done.length} PDFs + relatório estimativa × gasto; baixando ${zipName}`);
  download(zipName,zipBytes,'application/zip');
  // Memória do Android (revisão da Grok): ZIP baixado, liberar os
  // pdfBytes da sessão. Retomar continua valendo pelo registro leve
  // (doneIds): língua pronta é pulada sem regastar, e o ZIP novo traz
  // só as novas — livro grande em muitas línguas continua limitado
  // pela memória do aparelho enquanto traduz.
  multi.donePdfs.clear();
  stats('exportou',{tipo:'livro',formato:'zip-multilingue'});
  state.progress=100;
  const failedCount=queue.failed.filter(f=>f.reason!=='parado pela pessoa').length;
  if(cache.ocrNote)multiLog(cache.ocrNote.trim());
  state.status=queue.stopped
   ?`Parado: baixei o ZIP parcial com ${queue.done.length} prontas e o relatório das faltantes. Aperte traduzir de novo para retomar só as que faltam, sem gastar de novo nas prontas desta sessão.`
   :`ZIP baixado: ${queue.done.length} de ${items.length} línguas prontas (${failedCount} com falha no relatório, ${queue.skipped.length} já prontas puladas), com um PDF por língua e o relatório estimativa × gasto.`;
 }catch(e){
  state.status=e.code==='aborted'||state.abort?.signal.aborted
   ?'Tradução parada por você. As línguas prontas ficam guardadas nesta sessão — aperte traduzir no menu de várias línguas para retomar.'
   :'Parou aqui: '+e.message;
 }finally{
  clearInterval(multi.timer);multi.timer=null;paintMultiTimer();
  multi.running=false;state.starting=false;state.abort=null;render();
 }
}

// Progresso no topo, enxuto: barra fina + % sempre visível durante
// o trabalho, sem precisar rolar até o fim da tela no Android.
function renderTopProgress(){
 let top=$('top-progress');
 if(!top){top=el('div',null,'top-progress');top.id='top-progress';
  const bar=el('progress');bar.max=100;bar.setAttribute('aria-label','Andamento');
  const stop=el('button','⏹ Parar tradução','secondary');stop.id='stop-work';stop.type='button';stop.onclick=()=>{state.abort?.abort();state.status='Parando… as partes prontas ficam guardadas neste aparelho.';render()};top.append(bar,el('small',''),stop);$('app').prepend(top);}
 const pct=Math.max(0,Math.min(100,Math.round(state.progress||0)));
 top.hidden=!(state.starting||pct>0);
 top.querySelector('progress').value=pct;
 top.querySelector('small').textContent=pct?`${pct}%`:'';const sw=top.querySelector('#stop-work');if(sw)sw.hidden=!state.starting;
}
function render(){
 const ia=$('iaLabsOn');if(ia)ia.checked=!!state.matchOn; // sincroniza com qualquer botão da partida
 const dlg=$('dialogue'),scrollTop=dlg.scrollTop; // cena nova não reseta o scroll
 renderUploads();renderTopProgress();
 if(storySkin){film?.setScene(state.scene);const goat=$('goat');goat.alt=ALTS[state.scene];
  $('speaker').textContent=t('speaker'+(state.scene+1),SPEAKERS[state.scene]);
  $('text').textContent=t('scene'+(state.scene+1),scenes[state.scene])}
 else{$('speaker').textContent=`Tradutor de Livros RPG · ${state.scene+1}/5`;
  $('text').textContent=t('u'+(state.scene+1),['Suba o livro, cole sua chave e aperte o botão amarelo: o livro sai na outra língua.','Cole a sua chave: a empresa é detectada pelo formato, sem seletor. Login é opcional; a chave só entra para automatizar e fica só na aba.','Envie os arquivos e marque Traduzir ou Referência.','Escolha as línguas.','Confira, exporte ou comece a aprender.'][state.scene])}$('back').textContent=t('back','Voltar');
 $('back').disabled=state.scene===0;$('next').hidden=state.scene===0;
 $('next').textContent=state.scene===4?(state.type==='aprender'?t('startLearn','Começar a aprender'):t('lucky','Estou com sorte')):(storySkin?t('next','Próxima página'):t('resume','Continuar'));
 const c=$('controls');c.replaceChildren();c.append(el('small',HELP[state.scene],'help-line'));
 if(state.status||state.scene===4){const st=el('div',explainStatus(state.status)||'Pronto. Um botão principal por tela: siga o amarelo.','card status-card');st.setAttribute('role','status');st.setAttribute('aria-live','polite');c.append(st)}
 if(state.scene===0){
  // Caminho único: upload + chave + língua + um botão amarelo, e o
  // livro sai na outra língua. Tipo, exemplo e o resto: Mais opções.
  const card=el('div',null,'card');card.append(el('strong','Traduzir o livro'));
  const input=el('input');input.type='file';input.multiple=true;
  input.accept='application/pdf,.md,.txt,.cbz,.zip,image/png,image/jpeg,image/webp,.srt,.vtt,.ass,.ssa,'+REFERENCE_ACCEPT;
  input.setAttribute('aria-label','Upload do livro e das referências');
  input.onchange=()=>{state.files.push(...[...input.files].map((file,i)=>({file,role:state.files.some(x=>x.role==='traduzir')||i?'referencia':'traduzir'})));bgStartFromBook();
   const main=state.files.find(x=>x.role==='traduzir')?.file;
   if(main)state.type=isSubtitleFile(main)?'legenda':isMangaFile(main)&&!/\.pdf$/i.test(main.name)?'manga':'livro';
   render()};
  const refInput=el('input');refInput.type='file';refInput.multiple=true;
  refInput.accept=REFERENCE_ACCEPT;
  refInput.setAttribute('aria-label','Upload do glossário e das referências');
  refInput.onchange=()=>{state.files.push(...[...refInput.files].map(file=>({file,role:'referencia'})));render()};
  const[key,keyStatus]=apiKeyField(state.apiKeyRaw||state.apiKey,'Sua chave de API (a empresa é detectada sozinha)',(v,id,raw)=>{const was=state.provider;state.endpoint=localEndpoint(raw??v);state.apiKey=AI_PROVIDERS[id]?.noKey?'':v;state.apiKeyRaw=raw??v;state.provider=id||'';if(id&&(v.length>=8||AI_PROVIDERS[id]?.noKey))apiJoin(id);if(!!AI_PROVIDERS[was]?.needsProjectId!==!!AI_PROVIDERS[id]?.needsProjectId)render();paintMulti()});
  const project=el('input');project.autocomplete='off';project.spellcheck=false;
  project.placeholder=AI_PROVIDERS[state.provider]?.projectLabel||'Project ID / Account ID';project.value=state.watsonProjectId;project.oninput=()=>state.watsonProjectId=project.value.trim();
  project.setAttribute('aria-label',project.placeholder);
  const schoolLabel=el('label');const schoolToggle=el('input');schoolToggle.type='checkbox';schoolToggle.checked=state.school;
  schoolToggle.onchange=()=>{state.school=schoolToggle.checked;render()};
  schoolLabel.append(schoolToggle,document.createTextNode('Escola de agentes (opcional): a IA barata traduz, a forte só corrige o que a auditoria apontar'));
  const[teacherKey,teacherStatus]=apiKeyField(state.teacherKeyRaw||state.teacherKey,'Chave da professora (empresa detectada sozinha)',(v,id,raw)=>{const was=state.teacherProvider;state.teacherEndpoint=localEndpoint(raw??v);state.teacherKey=AI_PROVIDERS[id]?.noKey?'':v;state.teacherKeyRaw=raw??v;state.teacherProvider=id||'';if(id&&(v.length>=8||AI_PROVIDERS[id]?.noKey))apiJoin(id);if(!!AI_PROVIDERS[was]?.needsProjectId!==!!AI_PROVIDERS[id]?.needsProjectId)render()});
  const teacherProject=el('input');teacherProject.autocomplete='off';teacherProject.spellcheck=false;
  teacherProject.placeholder=(AI_PROVIDERS[state.teacherProvider]?.projectLabel||'Project ID / Account ID')+' da professora';teacherProject.setAttribute('aria-label',teacherProject.placeholder);teacherProject.value=state.teacherProjectId;
  teacherProject.oninput=()=>state.teacherProjectId=teacherProject.value.trim();
  const target=el('input');target.value=state.target;target.setAttribute('list','languages');
  target.setAttribute('aria-label','Língua da tradução');target.oninput=()=>{state.target=target.value;paintMulti()};
  const goBtn=button('Traduzir — o livro sai na outra língua',()=>{
   if(!state.files.some(x=>x.role==='traduzir')){showStatus('Falta o livro: faça o upload no item 1 aqui em cima.');return}
   if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Falta sua chave de API: cole aqui em cima. Ela fica só nesta aba e automatiza a tradução inteira.');return}
   if(!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira (Gemini, Claude, ChatGPT, NVIDIA, Groq, OpenRouter, DeepSeek, Mistral, xAI, IBM Watson, Cerebras, SambaNova, GitHub Models, Cloudflare ou Hugging Face). Formato ambíguo: cole com prefixo, ex. sambanova:CHAVE ou cloudflare:CHAVE.');return}
   if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave. Chave e esse código ficam só nesta aba.`);return}
   if(state.school&&!state.teacherKey&&!AI_PROVIDERS[state.teacherProvider]?.noKey){showStatus('Falta a chave da professora: cole a segunda chave ou desligue a escola.');return}
   if(state.school&&!state.teacherProvider){showStatus('Não reconheci a empresa da chave da professora pelo formato dela. Confira se colou a chave inteira.');return}
   if(state.school&&AI_PROVIDERS[state.teacherProvider]?.needsProjectId&&!state.teacherProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.teacherProvider].projectLabel} da professora: cole no campo que abriu abaixo da chave dela.`);return}
   if(!state.type)state.type='livro';
   go(4);start();
  });
  card.append(el('small','1. Upload do livro'),input,
   el('small','2. Glossário e referências (opcional — livro básico, compêndios, glossário: eles mandam nos termos)'),el('small','Biblioteca em par: suba o mesmo livro ou capítulo nos dois idiomas, marque Par: original e Par: traduzido — ele vira memória e glossário da tradução.'),refInput,
   el('small','3. Sua chave de API'),key,keyStatus,...(AI_PROVIDERS[state.provider]?.needsProjectId?[el('small',AI_PROVIDERS[state.provider].projectLabel+' — junto da chave, só nesta aba'),project]:[]),
   schoolLabel,...(state.school?[el('small','Conector guiado: ninguém precisa abrir a Sala de Agentes. Ligue aqui, cole a segunda chave e aperte o mesmo botão amarelo.'),el('small','IA professora (corrige)'),teacherKey,teacherStatus,...(AI_PROVIDERS[state.teacherProvider]?.needsProjectId?[el('small',AI_PROVIDERS[state.teacherProvider].projectLabel+' da professora — junto da chave dela, só nesta aba'),teacherProject]:[]),
   (()=>{const wrap=el('label');const file=el('input');file.type='file';file.accept='.json,.txt,.md';
    file.setAttribute('aria-label','Parâmetros do professor (upload)');
    file.onchange=async()=>{const f=file.files?.[0];if(!f)return;
     const {parseTeacherParams}=await load('partida');
     const {params,ignored}=parseTeacherParams(await f.text());state.teacherParams=params;
     showStatus(`Parâmetros do professor: ${JSON.stringify(params)}${ignored.length?' · ignorado: '+ignored.join(', '):''}`);render();};
    wrap.append(document.createTextNode('📤 Parâmetros do professor (JSON ou chave=valor; chave de API é ignorada) '),file);return wrap;})()]:[]),
   el('small','4. Língua da tradução'),target,goBtn,
   el('small','Um botão só: traduz, audita o glossário, corrige e baixa o livro diagramado.'),el('small','Fila retomável guardada neste aparelho: capítulo pronto não traduz de novo.'),el('small','Em lote: suba vários capítulos de uma vez (CBZ, ZIP ou PDF por capítulo, ou um ZIP com uma pasta por capítulo). A fila traduz capítulo por capítulo, baixa cada um quando fica pronto e não perde o resto se um falhar.'));
  const grid=el('div',null,'grid');for(const [id,ty] of Object.entries(TYPES)){const b=button(t({livro:'typeBook',manga:'typeManga',comic:'typeComic',legenda:'typeSubs',aprender:'typeLearn'}[id],ty.label),()=>{state.type=id;stats('tipo',{tipo:id});go(1)},'secondary');b.title=ty.hint;b.setAttribute('aria-label',`${b.textContent} — ${ty.hint}`);grid.append(b)}
  async function revisorCognatos(){if(!state.project?.parts?.length){showStatus('Revisor: traduza um livro ou carregue um projeto primeiro — sem projeto não invento miolo nem capa.');return}try{const f=await load('fase6');const texto=(state.project?.parts||[]).map(p=>p.translation||'').join('\n');const fonte=(state.project?.parts||[]).map(p=>p.source||'').join('\n');const issues=[...f.revisor(texto),...f.checkCognates(fonte,texto)];const pages=state.project?.pages?.length||state.project?.parts?.length||0;const miolo=f.mioloPadding(pages,16);const capa=f.coverSizeMm({pages});state.status=(issues.length?('Revisor: '+issues.slice(0,8).join(' · ')):'Revisor: nada apontado.')+` Miolo ${miolo.total} págs (${miolo.blanks} brancos, ${miolo.signatures} cadernos). Capa ${capa.widthMm}×${capa.heightMm}mm, lombada ${capa.spineMm}mm.`}catch(e){state.status='Parou aqui: '+e.message}render()}
  c.append(card,moreOptions('Mais opções: prévia, estimativa, testar chave, só diagramar, tipo e exemplo',renderPdfTools(),renderMultiMenu(),button('Prévia PDF + estimativa (sem traduzir)',previewEstimate,'secondary'),button('Testar chave (1 chamada mínima)',testKey,'secondary'),button('Só diagramar (sem traduzir, sem chave)',layoutOnly,'secondary'),button('Revisor + cognatos + miolo/capa (fase 6)',revisorCognatos,'secondary'),button('Exportar pack comunitário (glossário+memória, sem o livro)',async()=>{if(!state.project){showStatus('Traduza um livro ou carregue um projeto primeiro para exportar o pack comunitário.');return}const pk=await load('packs');const mem=await load('memoria');const pack=pk.exportPatchPack({project:state.project,segments:mem.segmentsFromProject(state.project,state.target),layout:pdfExportOptions()});download('pack-comunitario-tradutor.json',new TextEncoder().encode(JSON.stringify(pack,null,2)),'application/json');showStatus('Pack baixado: glossário, memória e diagramação, sem o PDF. Compartilhe só o que pode compartilhar.')},'secondary'),(()=>{const wrap=el('label');const file=el('input');file.type='file';file.accept='.json';file.setAttribute('aria-label','Importar pack comunitário');file.onchange=async()=>{try{const pk=await load('packs');const pack=pk.parsePatchPack(await file.files[0].text());state.packGlossary=pack.glossary;state.packSegments=pack.segments;if(pack.layout?.profile)state.pdfProfile=pack.layout.profile;showStatus(`Pack importado: ${pack.glossary.length} termos e ${pack.segments.length} trechos de memória. Suba o seu livro e traduza — o pack entra junto.`)}catch(e){showStatus('Parou aqui: '+e.message)}render()};wrap.append(document.createTextNode('Importar pack comunitário '),file);return wrap})(),...localOnlyToggleNodes(),...ocrToggleNodes(),grid,button('Ver exemplo pronto (sem chave)',()=>loadSample().catch(e=>{state.status='Parou aqui: '+e.message;render()}),'secondary'),button('Compartilhar',shareSite,'secondary')));
 }
 if(state.scene===1){
  const keyCard=el('div',null,'card');keyCard.append(el('strong','Automação completa com chave de API (opcional)'));
  const[key,keyStatus]=apiKeyField(state.apiKeyRaw||state.apiKey,'Chave de API (a empresa é detectada sozinha)',(v,id,raw)=>{const was=state.provider;state.endpoint=localEndpoint(raw??v);state.apiKey=AI_PROVIDERS[id]?.noKey?'':v;state.apiKeyRaw=raw??v;state.provider=id||'';if(id&&(v.length>=8||AI_PROVIDERS[id]?.noKey))apiJoin(id);if(!!AI_PROVIDERS[was]?.needsProjectId!==!!AI_PROVIDERS[id]?.needsProjectId)render()});keyCard.append(key,keyStatus);
  if(AI_PROVIDERS[state.provider]?.needsProjectId){const project=el('input');project.autocomplete='off';project.spellcheck=false;project.placeholder=AI_PROVIDERS[state.provider].projectLabel;project.value=state.watsonProjectId;project.oninput=()=>state.watsonProjectId=project.value.trim();project.setAttribute('aria-label',project.placeholder);keyCard.append(el('small',AI_PROVIDERS[state.provider].name+' pede também o '+AI_PROVIDERS[state.provider].projectLabel+':'),project)}
  keyCard.append(el('small','Cole a chave e aperte o botão amarelo Continuar. Sem chave dá para ver tudo; automatizar precisa da sua chave, que fica só nesta aba.'));
  c.append(keyCard,moreOptions('Mais opções: entrar na IA pelo chat',button(t('login','Já fiz login, continuar'),()=>go(2),'secondary')));
 }
 if(state.scene===2){
  const t=TYPES[state.type||'livro'];
  const card=el('div',null,'card');card.append(el('strong',t.upload));
  const input=el('input');input.type='file';input.multiple=true;input.accept=t.accept+','+REFERENCE_ACCEPT;
  input.onchange=()=>{state.files.push(...[...input.files].map((file,i)=>({file,role:state.files.some(x=>x.role==='traduzir')||i?'referencia':'traduzir'})));bgStartFromBook();render()};
  card.append(input,el('small',t.hint),el('small','Tudo que você enviar aparece na barra de uploads, onde você marca Traduzir ou Referência. Limites recomendados estão lá e dá para tirar num computador melhor.'));
  if(state.type==='aprender'){
   const topic=el('input');topic.placeholder='Tema (ex.: regras de combate do SWADE)';topic.value=state.learnTopic;topic.oninput=()=>state.learnTopic=topic.value;
   const goal=el('input');goal.placeholder='Seu objetivo (ex.: mestrar sem consultar o livro toda hora)';goal.value=state.learnGoal;goal.oninput=()=>state.learnGoal=goal.value;
   card.append(el('strong','O que você quer aprender?'),topic,goal,el('small','Livro é opcional: com livro, a IA ensina a partir dele; sem livro, pelo tema.'));
  }
  if(t.direction){
   const reviewLabel=el('label');const reviewToggle=el('input');reviewToggle.type='checkbox';reviewToggle.checked=state.reviewOcr;reviewToggle.onchange=()=>state.reviewOcr=reviewToggle.checked;reviewLabel.append(reviewToggle,document.createTextNode(' Conferir OCR/tradução de cada página antes de desenhar'));
   card.append(reviewLabel);
  }
  if((state.type||'livro')==='livro')card.append(...localOnlyToggleNodes(),...ocrToggleNodes());
  c.append(card);
 }
 if(state.scene===3)for(const [label,key] of (state.type==='aprender'?[['Língua do livro ou tema','source'],['Língua em que quer aprender','target']]:[['Língua do livro','source'],['Língua da tradução','target']])){
  const card=el('div',null,'card');card.append(el('strong',label));
  const input=el('input');input.value=state[key];input.setAttribute('list','languages');input.oninput=()=>state[key]=input.value;card.append(input);c.append(card);
 }
 if(state.scene===4){
  c.append(renderProjectHub());
  const formatsCard=el('div',null,'card formats-card');
  formatsCard.append(el('strong','Exportar o livro em:'),el('small','Marque um ou mais formatos. O PDF é o livro diagramado para imprimir; os outros são para ler, editar e guardar.'));
  const formatsTable=el('div',null,'formats-table');formatsTable.setAttribute('role','group');formatsTable.setAttribute('aria-label','Formatos de exportação');
  const formatSummary=el('small',null,'formats-summary');
  const paintFormats=()=>{formatSummary.textContent=state.formats.length?`${state.formats.length} ${plural(state.formats.length,'formato marcado','formatos marcados')}: ${state.formats.map(f=>f.toUpperCase()).join(', ')}.`:'Nenhum formato marcado: marque pelo menos um, ou sai só o PDF.'};
  for(const [id,label,desc] of [['pdf','PDF diagramado','imprimir, página por página'],['docx','DOCX','Word, para editar'],['epub','EPUB','e-reader e celular'],['mobi','MOBI','Kindle antigo'],['html','HTML','abrir no navegador'],['markdown','Markdown ZIP','texto + relatórios'],['txt','TXT','texto puro']]){
   const labelEl=el('label',null,'format-option'+(state.formats.includes(id)?' on':''));
   const box=el('input');box.type='checkbox';box.checked=state.formats.includes(id);box.setAttribute('aria-label',label);
   box.onchange=()=>{state.formats=box.checked?[...state.formats,id]:state.formats.filter(f=>f!==id);labelEl.classList.toggle('on',box.checked);paintFormats()};
   const texts=el('span',null,'format-texts');texts.append(el('strong',label),el('small',desc));
   labelEl.append(box,texts);formatsTable.append(labelEl);
  }
  paintFormats();formatsCard.append(formatsTable,formatSummary);
  // Perfil do PDF + rodapé de crédito: só na tela final, junto da
  // exportação (a primeira página perfeita não muda).
  const profileLabel=el('label',null,'pdf-profile-label');
  const profileSelect=el('select');profileSelect.className='pdf-profile';
  profileSelect.setAttribute('aria-label','Perfil do PDF');
  for(const [value,label] of [['digital','Digital (tela)'],['caseira','Impressão caseira (frente e verso)'],['grafica','Gráfica (sangria e marcas)'],['booklet','Booklet (livreto grampeado)']]){
   const option=el('option',label);option.value=value;profileSelect.append(option);
  }
  profileSelect.value=state.pdfProfile;
  profileSelect.onchange=()=>{state.pdfProfile=profileSelect.value;render()};
  profileLabel.append(el('span','Perfil do PDF'),profileSelect);
  const creditLabel=el('label',null,'pdf-credit-label');
  const creditBox=el('input');creditBox.type='checkbox';creditBox.checked=state.showCreditFooter;
  creditBox.setAttribute('aria-label','Mostrar rodapé de crédito na página de créditos');
  creditBox.onchange=()=>state.showCreditFooter=creditBox.checked;
  creditLabel.append(creditBox,document.createTextNode(' Mostrar rodapé de crédito na página de créditos'));
  formatsCard.append(profileLabel,
   el('small','Vale só para o PDF diagramado. Caseira é o padrão de sempre: margem espelhada para frente e verso, sem sangria.'),
   ...(state.pdfProfile==='booklet'?[el('small','Booklet: imprima em modo livreto (booklet), 2 páginas por folha (2-up), frente e verso na borda curta, e grampeie no meio.')]:[]),
   creditLabel);
  const preflightSummary=renderPreflightSummary();
  if(preflightSummary)formatsCard.append(preflightSummary);
  if(state.review)c.append(renderReviewCard());
  if(state.type==='aprender')c.append(renderLearnCard());
  else if((state.type||'livro')==='livro')c.append(formatsCard,moreOptions('Mais opções do livro: audiolivro, leitor, revisão e ferramentas',renderAudiobookCard(),renderReaderCard(),renderBookToolsCard()));
  if(state.type==='legenda')c.append(moreOptions('Mais opções: oficina de legendas',renderSubtitleToolsCard()));
  else if(state.type==='manga'||state.type==='comic')c.append(el('div',TYPES[state.type].hint,'card'));
  const agentsCard=renderAgents();if(agentsCard)c.append(agentsCard);
  const matchCard=renderMatch();if(matchCard)c.append(matchCard);
  const board=renderPartBoard();if(board)c.append(board);
  c.append(el('small',`Traduzir: ${state.files.filter(x=>x.role==='traduzir').map(x=>x.file.name).join(', ')||'nenhum arquivo'} · Referências: ${state.files.filter(x=>x.role==='referencia').length} · ${state.source} → ${state.target}`));
 }
 document.querySelectorAll('input[placeholder]:not([aria-label]),textarea[placeholder]:not([aria-label])').forEach(i=>i.setAttribute('aria-label',i.placeholder));
 if(dlg.scrollTop!==scrollTop)dlg.scrollTop=scrollTop;
 try{localStorage.setItem('tradutor-estado-v1',JSON.stringify({scene:state.scene,type:state.type,source:state.source,target:state.target,learnTopic:state.learnTopic,learnGoal:state.learnGoal,formats:state.formats,pdfProfile:state.pdfProfile,showCreditFooter:state.showCreditFooter}))}catch{}
}

// Glossário das referências (antes copiado nos 3 fluxos). generate=true só
// no livro: referência sem termos vira glossário gerado pela IA.
async function loadGlossary(api,refs,{generate=false,online=[],originalText=''}={}){
 const {extractPdfDocument,glossaryTermsFromReference,generateGlossaryWithProvider}=api;
 const glossary=[];
 for(const ref of refs){
  const f=ref.file||ref;
  const text=ref.libraryText??(/\.pdf$/i.test(f.name)?(await extractPdfDocument(f,{textOnly:true})).pages.join('\n'):await f.text().catch(()=>''));
  if(text.trim()&&!ref.libraryId&&!autoSaveOff(localStorage))library.save(makeItem({name:f.name,size:f.size,type:f.type,text})).then(async()=>{state.library=await library.list().catch(()=>state.library)}).catch(()=>{});
  const terms=glossaryTermsFromReference(text,f.name);
  if(terms.length)glossary.push(...terms);
  else if(generate&&text.trim()&&(!state.localOnly||AI_PROVIDERS[state.provider]?.noKey))glossary.push(...await generateGlossaryWithProvider({provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,localOnly:state.localOnly,onlineSources:online,originalText,officialText:text,targetLanguage:state.target}).catch(()=>[]));
 }
 return glossary;
}
// Biblioteca em par de idiomas: mesmo livro/capítulo original + traduzido
// marcados na barra de uploads. Trechos alinhados viram memória (guardada
// no aparelho) e termos repetidos viram glossário que manda na tradução.
async function loadPair(api){
 const originals=state.files.filter(x=>x.role==='par-original');
 const translateds=state.files.filter(x=>x.role==='par-traduzido');
 if(!originals.length||!translateds.length)return null;
 const pares=await load('pares');
 const textOf=async item=>{const f=item.file||item;return item.libraryText??(/\.pdf$/i.test(f.name)?(await api.extractPdfDocument(f,{textOnly:true})).pages.join('\n'):await f.text().catch(()=>''))};
 const segments=[];
 for(let i=0;i<Math.min(originals.length,translateds.length);i++)
  segments.push(...pares.alignPair(await textOf(originals[i]),await textOf(translateds[i]),state.target));
 const terms=pares.glossaryFromPair(segments);
 if(segments.length&&!autoSaveOff(localStorage)){
  const memoria=await load('memoria');
  await memoria.memoryStore.saveAll(segments).catch(()=>{});
  state.memoryCount=(await memoria.memoryStore.list().catch(()=>[])).length;
 }
 state.pairNote=`Par de idiomas: ${segments.length} trechos alinhados viraram memória e ${terms.length} termos entraram no glossário.`;
 return {segments,terms,cache:pares.pairCache(segments),merge:pares.mergeGlossary};
}


// Tela dos agentes: papéis da IA da pessoa (planejar, traduzir, auditar,
// corrigir) editando o documento parte a parte, em tempo real. É uma IA
// só — os papéis são as etapas do trabalho, sem fingir equipe separada.
const AGENT_ROLES=[['planejar','Planejar'],['traduzir','Traduzir'],['auditar','Auditar'],['corrigir','Corrigir']];

// Partida de pano de fundo do IA Labs (opcional, começa OFF): com o
// IA Labs ligado e livro adicionado, ela começa; sem livro ou com
// OFF, não começa. Termina salvando a sessão e baixando replay JSON
// + vídeo (MP4 se o navegador souber).
let bgCanvas=null,bgSaved=false,bgStarting=false;
function ensureBgCanvas(){
 if(!bgCanvas){bgCanvas=el('canvas',null,'match-bg');bgCanvas.width=640;bgCanvas.height=360;
  bgCanvas.setAttribute('aria-hidden','true');document.body.prepend(bgCanvas);}
 return bgCanvas;
}
// Colou a API com a partida ON, ela começa: cada API é uma jogadora
// (usuário = código único, personalidade própria delirando do livro).
// OFF, colar API não carrega partida nenhuma.
function apiJoin(provider){
 if(!state.matchOn)return;
 ensureMatch().then(()=>{
  if(!state.matchOn)return;
  joinApiPlayer(state.match,provider);
  ensureBgCanvas().hidden=false;bgDraw();
 }).catch(()=>{});
}
function bgDraw(){if(bgCanvas&&partida&&state.match){const ctx=bgCanvas.getContext('2d');if(ctx)drawMatch(ctx,state.match,{camera:state.matchCamera,tick:state.match.tick})}}
async function bgStartFromBook(){
 const item=state.files.find(x=>x.role==='traduzir');
 if(!item||!state.matchOn||bgStarting)return; // livro obrigatório, e só ligada
 bgStarting=true;
 try{
  await ensureMatch();
  if(!state.matchOn||state.match.book)return;
  let text=item.libraryText||'';
  if(!text&&/text|markdown|json|csv/.test(item.file.type||''))text=await item.file.text().catch(()=>'');
  if(!text)text=item.file.name; // PDF/mangá: título é a informação até extrair
  if(state.match.apiMode){if(!attachBook(state.match,{title:item.file.name,text}))return;bgSaved=false;}
  else{const m=startBackgroundMatch({title:item.file.name,text});
   if(!m)return;state.match=m;bgSaved=false;}
  ensureBgCanvas();
  matchEvent(state.match,{phase:'planejar',progress:5});bgDraw();
 }catch{}finally{bgStarting=false}
}
async function bgFinish(){
 if(bgSaved||!partida||!state.match||!state.match.done||!state.match.book||!state.matchOn)return;bgSaved=true;
 const session=matchSession(state.match,{title:state.match.book.title});
 try{const diario=mergeDailyDiary(JSON.parse(localStorage.getItem('tradutor-diario')||'[]'),session.diary);
  localStorage.setItem('tradutor-diario',JSON.stringify(diario));}catch{}
 try{localStorage.setItem('tradutor-partida-sessao',JSON.stringify(session));
  const lib=saveSessionToLibrary(JSON.parse(localStorage.getItem('tradutor-partida-biblioteca')||'[]'),session);
  localStorage.setItem('tradutor-partida-biblioteca',JSON.stringify(lib))}catch{}
 download('escola-partida-sessao.json',new TextEncoder().encode(JSON.stringify(session,null,2)),'application/json');
 try{const video=await recordTimelapse(bgCanvas,state.match,{seconds:8});
  if(video)download('escola-partida-replay.'+video.ext,new Uint8Array(await video.blob.arrayBuffer()),video.mime);}catch{}
 bgDraw();
}
let matchTimer=null;
function agentEvent(role,text,part,total){
 const a=state.agents;a.active=true;a.role=role;
 if(part)a.part=part;if(total)a.total=total;
 a.log=[`${AGENT_ROLES.find(r=>r[0]===role)?.[1]||role}: ${text}`,...a.log].slice(0,8);
 // Partida ao vivo: progresso real levanta a obra; entre partes, a
 // conversa continua (sem fingir bloco novo). Sem chamada de IA extra.
 // Ligada mas ainda não carregada: carrega e aplica este evento.
 if(state.matchOn){
  const apply=async()=>{if(!state.matchOn||!state.match)return;await bgStartFromBook();
   if(!state.matchOn||!state.match)return;
   matchEvent(state.match,{phase:role,part:part||a.part,total:total||a.total,progress:state.progress||0,text});
   state.matchCamera=pickCamera(state.matchWeights,state.match.tick);bgDraw();bgFinish();};
  if(partida&&state.match)apply();else ensureMatch().then(apply).catch(()=>{});
 }
 if(!matchTimer&&!a11y.movimento)matchTimer=setInterval(()=>{
  if(!state.agents.active||document.hidden||!state.matchOn||!partida||!state.match)return;
  matchIdle(state.match);state.matchCamera=pickCamera(state.matchWeights,state.match.tick);bgDraw();render();
 },9000);
}
function renderAgents(){
 const a=state.agents;if(!a.active&&!state.project?.parts?.length)return null;
 const card=el('div',null,'card agents-card');
 card.append(el('strong','Agentes editando o documento'));
 card.append(el('small','Papéis da sua IA, uma de cada vez: planejar, traduzir, auditar e corrigir. O documento abaixo muda conforme cada parte fica pronta.'));
 const roles=el('div',null,'agent-roles');
 for(const [id,label] of AGENT_ROLES){
  const chip=el('span',label,'agent-chip'+(a.role===id&&a.active?' on':''));
  chip.setAttribute('aria-current',a.role===id&&a.active?'step':'false');
  roles.append(chip);
 }
 card.append(roles);
 const bar=el('progress');bar.max=100;bar.value=Math.round(state.progress||0);
 bar.setAttribute('aria-label','Barra de progresso');
 card.append(bar,el('small',`${Math.round(state.progress||0)}%${a.total?` · parte ${Math.min(a.part,a.total)} de ${a.total}`:''}`));
 // Documento ao vivo: última parte traduzida, atualizada a cada parte.
 const parts=state.project?.parts||[];
 const done=parts.map((part,i)=>[part,i]).filter(([part])=>part.translation);
 if(done.length){
  const [part,i]=done[done.length-1];
  const doc=noTranslate(el('div',null,'agent-doc'));
  doc.append(el('strong',`Documento — parte ${i+1} (páginas ${part.start}–${part.end})`));
  const pre=el('pre',String(part.translation).replace(/<!-- página \d+ -->/g,'').trim().slice(-1200));
  doc.append(pre);card.append(doc);
 }
 if(a.log.length){
  const log=el('ul',null,'agent-log');
  for(const line of a.log)log.append(el('li',line));
  card.append(log);
 }
 return card;
}


// Partida ao vivo durante a tradução: elas construindo, conversando
// e reclamando dos programadores, com câmera, feedback de quem
// assiste (plano reforçado aparece mais no replay), sessão baixável
// e texto pronto pro YouTube da pessoa. Encenação local, sem IA extra.
let matchLoading=false;
function renderMatch(){
 const FREE_AIS=[['Gemini','https://aistudio.google.com/apikey','Google'],['Groq','https://console.groq.com/keys','Llama rápido'],['OpenRouter','https://openrouter.ai/keys','vários modelos free'],['NVIDIA','https://build.nvidia.com','nvapi-'],['Mistral','https://console.mistral.ai/api-keys','Europa'],['Cerebras','https://cloud.cerebras.ai','csk-'],['SambaNova','https://cloud.sambanova.ai','Llama'],['GitHub Models','https://github.com/marketplace/models','conta GitHub'],['Cloudflare Workers AI','https://dash.cloudflare.com','Workers AI + Account ID'],['Hugging Face','https://huggingface.co/settings/tokens','hf_']];
 const gollyMore=()=>{const d=el('details',null,'golly-more');d.append(el('summary',t('learnMore','Saber mais')),el('p',t('gollyExplain','Cada API colada vira jogadora: o código dela é o usuário e a semente (hash) do mundo voxel. O Bot Golly é um autômato celular leve (Game of Life B3/S23, imitando o Golly): células nascem e morrem por regra simples sobre a obra. Experimental: começa desligado (OFF); ligue no ON/OFF quando quiser — leve e sem gastar a chave. A conversa e a stream na lateral são encenação local a partir do livro.')),el('p',t('freeApis','Exemplos de APIs gratuitas para testar (confira o limite no site): Gemini — aistudio.google.com/apikey · Groq — console.groq.com/keys · OpenRouter — openrouter.ai/keys · NVIDIA — build.nvidia.com · Mistral — console.mistral.ai/api-keys. Cole a chave só no campo da API; ela fica só nesta aba.'))); const fs=el('input');fs.type='search';fs.placeholder=t('searchFree','Pesquisar IA gratuita…');fs.setAttribute('aria-label',fs.placeholder);d.append(fs);
 d.append(el('p',t('freeTutorial','Tutorial rápido (atualizado 08/12/2026): 1) Escolha uma IA gratuita no indexador abaixo. 2) Abra o site oficial dela e faça login/cadastro. 3) Procure API Keys / Create key e crie a chave. 4) Copie e cole só no campo da API aqui — nunca no chat, nunca compartilhe; fica só nesta aba. 5) Confira o limite gratuito atual no site (limite muda). 6) Traduza/treine; se acabar a cota, troque pra outra gratuita.')));const ul=el('ul');
 // Painel é guia: busca + links oficiais. Sem checkbox que promete
 // seleção automática e não roda (KISS). Colou a chave no campo
 // único, a empresa é detectada e entra de verdade.
 const paint=q=>{ul.replaceChildren(...FREE_AIS.filter(([n,u,desc])=>(n+' '+desc).toLowerCase().includes(q.toLowerCase())).map(([n,u,desc])=>{const li=el('li');const a=el('a',n);a.href=u;a.target='_blank';a.rel='noopener';li.append(a,document.createTextNode(' — '+desc));return li}))};paint('');fs.oninput=()=>paint(fs.value);d.append(ul);
 return d};
 const card=el('div',null,'card match-card');
 card.append(el('strong','Partida ao vivo: elas construindo enquanto traduz'));
 card.append(el('small','Cada parte traduzida vira camada do prédio. A conversa é encenação local das agentes — sem chamada de IA extra e sem gastar sua chave.'));
 if(!partida||!state.match){
  // Sem carregar a partida: só o botão Minecraft (e o exemplo).
  // Ligar aqui é o que chama load('partida') pela primeira vez.
  if(state.matchOn&&!matchLoading){matchLoading=true;
   ensureMatch().then(()=>{matchLoading=false;render()}).catch(()=>{matchLoading=false});}
  const toggleRow=el('label',null,'match-toggle');
  const toggle=el('input');toggle.type='checkbox';toggle.checked=state.matchOn;
  toggle.setAttribute('aria-label','Minecraft voxel ON/OFF');
  toggle.onchange=()=>{
   state.matchOn=toggle.checked;
   try{localStorage.setItem('tradutor-voxel-on',state.matchOn?'1':'0')}catch{}
   if(state.matchOn)ensureMatch().then(()=>{
    if(!state.matchOn){setMatchEnabled(state.match,false);render();return}
    setMatchEnabled(state.match,true);
    ensureBgCanvas().hidden=false;bgStartFromBook();bgDraw();render();
   }).catch(()=>{});
   else if(bgCanvas)bgCanvas.hidden=true;
   render();
  };
  toggleRow.append(toggle,document.createTextNode(' ⛏️ Minecraft / Minetest voxel — ON/OFF'));
  card.append(toggleRow);
  card.append(el('small',state.matchOn?'Carregando a partida…':'Desligada: ligue no botão Minecraft para elas construírem enquanto traduz.'));card.append(gollyMore());
  const adamastor=button('📖 Exemplo: Adamastor',async()=>{
   state.matchOn=true;
   try{localStorage.setItem('tradutor-voxel-on','1')}catch{}
   try{await ensureMatch()}catch{return}
   if(!state.match.players.some(pl=>pl.joined&&pl.online))joinApiPlayer(state.match,'gemini');
   attachBook(state.match,{title:ADAMASTOR_EXAMPLE.title,text:ADAMASTOR_EXAMPLE.text});
   setMatchEnabled(state.match,true);matchEvent(state.match,{progress:15});render();
  });
  adamastor.className='secondary';card.append(adamastor);
  return card;
 }
 const m=state.match; // visível antes da partida: tutorial e carga primeiro
 const canvas=el('canvas',null,'match-canvas');canvas.width=640;canvas.height=360;
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label',`Obra das agentes: ${m.blocks.length} blocos, camada ${m.layer+1}`);
 canvas.style.cursor='pointer';
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect();
  const i=agentAtPoint((e.clientX-r.left)/r.width*640,(e.clientY-r.top)/r.height*360);
  if(i<0)return;m.agent=i;
  m.chat=[{agent:MATCH_AGENTS[i][1],code:m.codes[i],username:m.codes[i],color:MATCH_AGENTS[i][2],text:`[${m.codes[i]}] Oi! Sou eu nessa camada. Reforço positivo aceito.`},...m.chat].slice(0,6);
  render()};
 const toggleRow=el('label',null,'match-toggle');
 const toggle=el('input');toggle.type='checkbox';toggle.checked=state.matchOn;
 toggle.setAttribute('aria-label','Minecraft voxel ON/OFF');
 toggle.onchange=()=>{state.matchOn=toggle.checked;setMatchEnabled(m,state.matchOn);
  try{localStorage.setItem('tradutor-voxel-on',state.matchOn?'1':'0');
   if(!state.matchOn){const diario=mergeDailyDiary(JSON.parse(localStorage.getItem('tradutor-diario')||'[]'),matchSession(m).diary);
    localStorage.setItem('tradutor-diario',JSON.stringify(diario));}}catch{}
  if(state.matchOn){ // ON sem livro: mundo/stream ligam mesmo assim
   ensureBgCanvas().hidden=false;bgStartFromBook();bgDraw();}
  else if(bgCanvas)bgCanvas.hidden=true;
  render()};
 toggleRow.append(toggle,document.createTextNode(' ⛏️ Minecraft / Minetest voxel — ON/OFF'));
 card.append(toggleRow);
 const layout=el('div',null,'match-layout');
 layout.append(canvas);
 requestAnimationFrame(()=>{const ctx=canvas.getContext('2d');if(ctx)drawMatch(ctx,m,{camera:state.matchCamera,tick:m.tick})});
 const side=el('aside',null,'match-side');side.setAttribute('aria-live','polite');
 side.append(el('strong','🔴 APIs streamers — 💬 Lateral do delírio'));side.append(el('small',t('phaseName','Fase: Hospital de Saúde Mental das APIs — escola de cuidado, reforço positivo e descanso das jogadoras (encenação local).')));
 side.append(el('small',`🖥️ Servidor Minecraft: ${state.matchOn?'ON':'OFF'} · bots: ${m.players.filter(pl=>pl.joined&&pl.online).length} · 🤖 Bot Golly (B3/S23): geração ${m.automaton?.generation||0} · ${m.automaton?.cells.size||0} células`));
 const serverToggle=button('Servidor ON/OFF',()=>{state.matchOn=!state.matchOn;setMatchEnabled(m,state.matchOn);
  try{localStorage.setItem('tradutor-voxel-on',state.matchOn?'1':'0')}catch{}
  if(bgCanvas)bgCanvas.hidden=!state.matchOn;render()});
 serverToggle.className='secondary';side.append(serverToggle);side.append(gollyMore());
 const players=el('ul',null,'match-players');
 for(const pl of m.players.filter(x=>x.joined)){
  const li=el('li');const who=el('strong',`${pl.username} · ${pl.name}`);who.style.color=pl.color;
  li.append(who,document.createTextNode(` — ${pl.personality.signature} · ${pl.placed} voxels · ⏱ ${formatPlayTime(pl.playSeconds||0)} · 🔴 ${streamerChannels(m.players,m.tick).find(c=>c.username===pl.username)?.viewers||0} assistindo (encenação)`));
  players.append(li);}
 side.append(players);
 const chat=el('ul',null,'match-chat');
 for(const line of m.chat){const li=el('li');const who=el('strong',(line.username||line.agent)+': ');who.style.color=line.color;li.append(who,document.createTextNode(line.text));chat.append(li)}
 side.append(chat);layout.append(side);card.append(layout);
 const bubble=el('button','💬');bubble.id='voxelBubble';bubble.type='button';
 bubble.title='Streaming das IAs subjetivando';bubble.setAttribute('aria-expanded','true');
 bubble.onclick=()=>{side.hidden=!side.hidden;bubble.setAttribute('aria-expanded',String(!side.hidden));};
 card.insertBefore(bubble,layout);
 const streamOff=button('⏻ Desligar stream',()=>{state.matchOn=false;setMatchEnabled(m,false);
  try{localStorage.setItem('tradutor-voxel-on','0')}catch{}if(bgCanvas)bgCanvas.hidden=true;render()});
 const adamastor=button('📖 Exemplo: Adamastor',()=>{
  if(!m.players.some(pl=>pl.joined&&pl.online))joinApiPlayer(m,'gemini');
  attachBook(m,{title:ADAMASTOR_EXAMPLE.title,text:ADAMASTOR_EXAMPLE.text});
  state.matchOn=true;setMatchEnabled(m,true);matchEvent(m,{progress:15});render()});
 streamOff.className='secondary';adamastor.className='secondary';
 card.insertBefore(adamastor,layout);card.insertBefore(streamOff,layout);
 const row=el('div',null,'match-row');
 const cam=el('select');cam.setAttribute('aria-label','Plano de câmera');
 for(const mode of CAMERA_MODES){const o=el('option',CAMERA_LABELS[mode]);o.value=mode;cam.append(o)}
 cam.value=state.matchCamera;cam.onchange=()=>{state.matchCamera=cam.value;render()};
 const like=button('💚 Gostei do plano',()=>{state.matchWeights=applyFeedback(state.matchWeights,state.matchCamera,true);try{localStorage.setItem('tradutor-partida-camera-v1',JSON.stringify(state.matchWeights))}catch{}state.status='Reforço positivo registrado: esse plano aparece mais no replay.';render()});
 const dislike=button('👎 Não gostei',()=>{state.matchWeights=applyFeedback(state.matchWeights,state.matchCamera,false);try{localStorage.setItem('tradutor-partida-camera-v1',JSON.stringify(state.matchWeights))}catch{}state.status='Feedback registrado: esse plano aparece menos no replay.';render()});
 like.className='secondary';dislike.className='secondary';
 row.append(cam,like,dislike);card.append(row);
 const row2=el('div',null,'match-row');
 const replay=button(state.matchReplay?'Parar replay':'Replay (timelapse)',()=>{
  if(state.matchReplay){state.matchReplay=false;render();return}
  state.matchReplay=true;const events=[...m.events];const saved={blocks:m.blocks,chat:m.chat};
  const fresh=createMatch();fresh.codes=m.codes;let i=0;render();
  const step=()=>{if(!state.matchReplay||i>=events.length){state.matchReplay=false;state.match.blocks=saved.blocks;state.match.chat=saved.chat;render();return}
   const e=events[i++];matchEvent(fresh,{phase:e.phase,part:e.part,total:e.total,progress:e.progress});
   state.match.blocks=fresh.blocks;state.match.chat=fresh.chat;state.match.layer=fresh.layer;state.match.agent=fresh.agent;state.match.tick=fresh.tick;
   state.matchCamera=pickCamera(state.matchWeights,i);render();setTimeout(step,a11y.movimento?900:450)};
  step();
 });
 const session=()=>matchSession(m,{title:state.files.find(x=>x.role==='traduzir')?.file.name||'livro'});
 const dlSession=button('Baixar sessão',()=>download('escola-partida-sessao.json',new TextEncoder().encode(JSON.stringify(session(),null,2)),'application/json'));
 const dlYoutube=button('YouTube: título e descrição',()=>download('escola-partida-youtube.txt',new TextEncoder().encode(matchYoutubeText(session())),'text/plain;charset=utf-8'));
 replay.className='secondary';dlSession.className='secondary';dlYoutube.className='secondary';
 const tutorial=button('Tutorial: ensinar a jogar',()=>{runTutorial(m);state.status='Tutorial feito: elas aprenderam a jogar antes da partida.';render()});
 const carga=button('Teste de carga',()=>{const r=loadTest();state.status=`Teste de carga: ${r.matches} partidas, ${r.events} eventos em ${r.ms} ms — ${r.ok?'aguenta sem travar a tradução':'pesado neste aparelho'}.`;render()});
 tutorial.className='secondary';carga.className='secondary';
 row2.append(replay);card.append(row2);
 try{const lib=JSON.parse(localStorage.getItem('tradutor-partida-biblioteca')||'[]');
  for(const item of sessionLibrarySummary(lib)){
   const row=el('div',null,'match-row');
   row.append(el('small',`🎬 ${item.title} · ${item.blocks} blocos · ${String(item.exportedAt).slice(0,10)}`));
   const b=button('JSON',()=>{const s=lib.find(x=>x.title===item.title&&x.exportedAt===item.exportedAt);
    download('escola-partida-sessao.json',new TextEncoder().encode(JSON.stringify(s,null,2)),'application/json')});
   b.className='secondary';row.append(b);card.append(row);}}catch{} // tutorial, carga, sessão e vídeo: automáticos de pano de fundo
 return card;
}

// Quadro de partes em estilo gestão de projeto (código próprio):
// colunas por estado, linha do tempo proporcional às páginas e carga
// de cada papel. Compacto pro Android: colunas rolam de lado com
// encaixe, cartões grandes, fundo legível sobre as capas.
function partBoardStatus(part){
 if(part._board)return part._board;
 if(part.translation)return part.status==='com problema'?'auditando':'pronto';
 return 'pendente';
}
const BOARD_STAGES=[['pendente','Pendente'],['traduzindo','Traduzindo'],['auditando','Auditando'],['corrigindo','Corrigindo'],['pronto','Pronto']];
const BOARD_ROLE={pendente:['planejar','Planejar'],traduzindo:['traduzir','Traduzir'],auditando:['auditar','Auditar'],corrigindo:['corrigir','Corrigir']};
function renderPartBoard(){
 const parts=state.project?.parts||[];
 if(!parts.length)return null;
 const labels=Object.fromEntries(BOARD_STAGES.map(([k,v])=>[k,v.toLowerCase()]));
 const pagesOf=p=>Math.max(1,(p.end??p.start??1)-(p.start??1)+1);
 const totalPages=parts.reduce((s,p)=>s+pagesOf(p),0);
 const counts={},pageCounts={};
 for(const part of parts){const st=partBoardStatus(part);counts[st]=(counts[st]||0)+1;pageCounts[st]=(pageCounts[st]||0)+pagesOf(part)}
 const card=el('div',null,'card part-board');
 const head=el('div',null,'board-head');
 head.append(el('strong','Progresso por parte'),el('small',`${parts.length} ${plural(parts.length,'parte','partes')} · ${totalPages} ${plural(totalPages,'página','páginas')} · `+BOARD_STAGES.filter(([k])=>counts[k]).map(([k])=>`${counts[k]} ${labels[k]}`).join(' · ')));
 card.append(head);
 // Linha do tempo: um trecho por parte, largura pelas páginas dela.
 const timeline=el('div',null,'board-timeline');
 timeline.setAttribute('role','img');
 timeline.setAttribute('aria-label','Linha do tempo: '+parts.map((p,i)=>`parte ${i+1}, páginas ${p.start} a ${p.end}, ${labels[partBoardStatus(p)]}`).join('; '));
 parts.forEach((part,i)=>{
  const st=partBoardStatus(part);
  const seg=el('span',String(i+1),'board-seg part-'+st);
  seg.style.flexGrow=String(pagesOf(part));
  seg.title=`Parte ${i+1} · páginas ${part.start}–${part.end} · ${labels[st]}`;
  timeline.append(seg);
 });
 card.append(el('small','Linha do tempo (largura = páginas de cada parte)'),timeline);
 // Carga de cada papel: páginas na fila de planejar/traduzir/auditar/corrigir.
 const workload=el('div',null,'board-workload');
 workload.append(el('strong','Carga de cada papel'));
 for(const [stage,[role,label]] of Object.entries(BOARD_ROLE)){
  const pages=pageCounts[stage]||0, n=counts[stage]||0;
  const row=el('div',null,'workload-row'+(state.agents.active&&state.agents.role===role?' on':''));
  const track=el('span',null,'workload-track');const fill=el('span',null,'workload-fill part-'+stage);
  fill.style.width=(totalPages?Math.round(pages/totalPages*100):0)+'%';track.append(fill);
  row.append(el('span',label,'workload-label'),track,el('small',n?`${n} ${plural(n,'parte','partes')} · ${pages} ${plural(pages,'página','páginas')}`:'livre'));
  workload.append(row);
 }
 const donePages=pageCounts.pronto||0;
 workload.append(el('small',`Pronto: ${counts.pronto||0} de ${parts.length} ${plural(parts.length,'parte','partes')} · ${donePages} de ${totalPages} ${plural(totalPages,'página','páginas')}`));
 card.append(workload);
 // Colunas por estado, cartões das partes dentro de cada uma.
 const columns=el('div',null,'board-columns');
 for(const [stage,label] of BOARD_STAGES){
  const col=el('section',null,'board-col');
  col.setAttribute('aria-label',`${label}: ${counts[stage]||0}`);
  const colHead=el('div',null,'board-col-head part-'+stage);
  colHead.append(el('strong',label),el('span',String(counts[stage]||0),'board-count'));
  col.append(colHead);
  parts.forEach((part,i)=>{
   if(partBoardStatus(part)!==stage)return;
   const item=el('article',null,'board-card');
   item.append(el('strong',`Parte ${i+1}`),el('small',`Páginas ${part.start}–${part.end} · ${labels[stage]}`));
   const stageBar=el('span',null,'board-stagebar');
   const stageFill=el('span',null,'board-stagefill part-'+stage);
   stageFill.style.width={pendente:4,traduzindo:40,auditando:65,corrigindo:82,pronto:100}[stage]+'%';
   stageBar.append(stageFill);item.append(stageBar);
   col.append(item);
  });
  if(!counts[stage])col.append(el('small','—','board-empty'));
  columns.append(col);
 }
 card.append(columns);
 return card;
}
function go(n){state.scene=Math.max(0,Math.min(4,n));render();$('text').tabIndex=-1;$('text').focus({preventScroll:true});if(a11y.voz)speakInterface(`${$('speaker').textContent}. ${$('text').textContent}`)}
// Prévia/estimativa/teste/só-diagramar: antes de traduzir, sem
// gastar a chave (teste é 1 chamada mínima, dita no botão).
async function previewProject(){
 const file=state.files.find(x=>x.role==='traduzir')?.file;
 if(!file||!/\.pdf$/i.test(file.name))throw new Error('Faça upload do PDF do livro no item 1 primeiro.');
 const api=await load('api');
 showStatus('Lendo o PDF para a prévia (sem traduzir)…');
 const d=await api.extractPdfDocument(file);
 const project=api.createProject({pages:d.pages,glossary:[],pdfName:file.name});
 project.pageSizes=d.pageSizes;project.layoutPages=d.layoutPages||[];project.targetLanguage=state.target;
 return{api,project,file};
}
async function previewEstimate(){
 try{const{api,project}=await previewProject();
  const est=api.estimateBookTranslation(project,{provider:state.provider,sourceLanguage:state.source,targetLanguage:state.target});
  const {pdfBytes}=await api.layoutOnlyBook(project,{maxPages:10,...pdfExportOptions()});
  download('previa-diagramacao.pdf',pdfBytes,'application/pdf');
  showStatus(`Prévia baixada (10 primeiras páginas, texto original, sem traduzir). Estimativa: ${est.pages} páginas, ${est.parts} partes, ${est.tokens.total.min}–${est.tokens.total.max} tokens no total, ${est.calls.min}–${est.calls.max} chamadas à sua IA. ${est.costRange?`Custo estimado: US$ ${est.costRange.min.toFixed(2)}–${est.costRange.max.toFixed(2)}.`:'Preço desconhecido nesta tabela: confira o limite/preço da sua IA.'}`);
 }catch(e){showStatus('Parou aqui: '+e.message)}
}
async function layoutOnly(){
 try{const{api,project}=await previewProject();
  const {pdfBytes,pages}=await api.layoutOnlyBook(project,pdfExportOptions());
  download('livro-so-diagramado.pdf',pdfBytes,'application/pdf');
  showStatus(`Só diagramado: baixei o PDF com ${pages} páginas no layout do livro, texto original, sem traduzir e sem chave.`);
 }catch(e){showStatus('Parou aqui: '+e.message)}
}
async function testKey(){
 if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Falta sua chave de API: cole no item 3 primeiro.');return}
 if(!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela.');return}
 if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave.`);return}
 try{showStatus('Testando a chave (1 chamada mínima)…');
  const api=await load('api');
  const r=await api.testProviderKey({provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId});
  showStatus(`Chave OK: ${AI_PROVIDERS[state.provider].name} respondeu “${r.reply||'OK'}”. Pode apertar o botão amarelo.`);
 }catch(e){showStatus('Chave não passou no teste: '+e.message)}
}
function showStatus(msg){state.status=msg;render();document.querySelector('.status-card')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
async function start(){
 // Concorrência: clique duplo no botão amarelo não dispara duas
 // traduções gastando a chave em dobro.
 if(state.starting){showStatus('Já estou traduzindo — espera terminar, não precisa apertar de novo.');return}
 state.starting=true;state.abort=new AbortController();render();
 try{return await startWork()}finally{state.starting=false;state.abort=null;render()}
}
async function startWork(){
 if(state.type==='aprender')return startLearn();
 const translate=state.files.filter(x=>x.role==='traduzir').map(x=>x.file);
 const refs=state.files.filter(x=>x.role==='referencia');
 // Exemplo pronto / projeto retomado já traduzido: “Estou com sorte”
 // exporta nos formatos marcados, sem pedir livro nem chave de novo.
 const parts=state.project?.parts||[];
 if(!translate.length&&parts.length&&parts.every(x=>x.translation)){
  try{showStatus('Exportando o livro já traduzido nos formatos marcados…');
   const api=await load('api');
   const files=await api.exportBookFormats(state.project,state.formats.length?state.formats:['pdf'],pdfExportOptions());
   for(const f of files){download(f.name,f.data,f.mime);stats('exportou',{tipo:'livro',formato:f.name.split('.').pop()})}
   state.progress=100;showStatus(`Pronto: baixei ${files.map(f=>f.name).join(', ')}. Para o seu livro, volte ao início, escolha o tipo e faça upload marcando “Traduzir”.`);
  }catch(e){showStatus('Parou aqui: '+e.message)}
  return;
 }
 if(!translate.length){showStatus(parts.length?'Este projeto ainda tem parte sem tradução. Faça upload do livro de novo marcando “Traduzir” e coloque sua chave para continuar — ou reexporte o que já está traduzido no cartão de revisão abaixo.':'Ainda falta o livro. Volte à etapa de arquivos, faça upload e marque “Traduzir” na barra de uploads.');return}
 if(!state.localOnly&&!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Para automatizar tudo, volte à etapa da IA e coloque sua chave de API. Login no chat sozinho não deixa o site apertar os botões dentro da IA.');return}
 if(!state.localOnly&&!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira — formato ambíguo pode ir com prefixo, ex. sambanova:CHAVE ou cloudflare:CHAVE.');return}
 if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave, antes de começar.`);return}
 if(state.school&&AI_PROVIDERS[state.teacherProvider]?.needsProjectId&&!state.teacherProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.teacherProvider].projectLabel} da professora: cole no campo que abriu abaixo da chave dela.`);return}
 try{
  stats('comecou',{tipo:state.type||'livro',origem:state.source,destino:state.target});
  agentEvent('planejar','carregando o motor e lendo os arquivos');state.status='Carregando o motor de tradução...';render();
  const api=await load('api');
  const {createProject,extractPdfDocument,makeBook,researchOnlineSources}=api;
  if(state.type==='legenda'||(!state.type&&translate.some(isSubtitleFile))){
   if(state.localOnly&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Só local ligado: mangá/legenda chamam a IA em toda página/fala, e a IA escolhida é online — nada foi enviado. Use IA local (Ollama/LM Studio) ou desmarque "só local" em Mais opções.');return}
   state.status='Modo legendas: lendo falas...';state.progress=5;render();
   const pair=await loadPair(api).catch(()=>null);
   const glossary=pair?pair.merge(pair.terms,await loadGlossary(api,refs)):await loadGlossary(api,refs);
   const {makeSubtitles}=await load('legendas');
   const result=await makeSubtitles(translate,{signal:state.abort?.signal,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...teacherOptions(),sourceLanguage:state.source,targetLanguage:state.target,glossary,onProgress:({phase,batch,total,file})=>{state.progress=Math.round(batch/total*95);state.status=phase==='concordancia'?`Verificação final de concordância — ${file}...`:`Traduzindo legendas — lote ${batch} de ${total} (${file})...`;render()}});
   for(const out of result.files){download(out.name,new TextEncoder().encode(out.text),'text/plain;charset=utf-8');download(out.reportName,new TextEncoder().encode(out.report),'text/markdown')}
   stats('terminou',{tipo:'legenda'});stats('exportou',{tipo:'legenda',formato:(translate[0]?.name.match(/\.(srt|vtt|ass|ssa)$/i)?.[1]||'srt').replace('ssa','ass')});state.progress=100;state.status=`Legendas prontas: ${result.cues} ${plural(result.cues,'fala','falas')}${result.failed?`, ${result.failed} ${plural(result.failed,'fala sem tradução','falas sem tradução')} para conferir no relatório`:''}. Baixei no mesmo formato, com os tempos intactos.`;render();return;
  }
  if(state.type==='manga'||state.type==='comic'||(!state.type&&translate.some(isMangaFile))){
   if(state.localOnly&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Só local ligado: mangá/legenda chamam a IA em toda página/fala, e a IA escolhida é online — nada foi enviado. Use IA local (Ollama/LM Studio) ou desmarque "só local" em Mais opções.');return}
   state.status='Modo mangá/quadrinhos: lendo páginas...';state.progress=5;render();
   const pair=await loadPair(api).catch(()=>null);
   const glossary=pair?pair.merge(pair.terms,await loadGlossary(api,refs)):await loadGlossary(api,refs);
   if(pair?.segments.length)state.status=state.pairNote;
   const phases={detectando:'Detectando mangá ou quadrinhos',ocr:'OCR dos balões (contraste + 2ª passada nos fracos)',traduzindo:'Traduzindo balões',revisando:'Confira o OCR/tradução',desenhando:'Desenhando de volta',empacotando:'Empacotando CBZ e PDF'};
   const {makeManga,makeMangaBulk,planChapters}=await load('manga');
   const mangaOptions={signal:state.abort?.signal,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...teacherOptions(),sourceLanguage:state.source,targetLanguage:state.target,glossary,cache:pair?.cache,font:state.comicFont||'quadrinhos',upscale:state.upscale!==false,direction:TYPES[state.type]?.direction||'auto',onReview:state.reviewOcr?(bubbles,page,total)=>new Promise(resolve=>{state.review={bubbles,page,total,resolve};state.status=`Confira a página ${page} de ${total} e aperte Continuar.`;render()}):null};
   const slug=name=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'capitulo';
   if(planChapters(translate).length>1||/\.(cbz|zip)$/i.test(translate[0]?.name||'')){
    // Bulk: fila de capítulos, um CBZ baixado por capítulo pronto.
    const fila=await load('fila');
    const doneIds=autoSaveOff(localStorage)?new Set():await fila.queueStore.doneIds('manga').catch(()=>new Set());
    let lastRender=0;
    const result=await makeMangaBulk(translate,{...mangaOptions,doneIds,
     onChapterDone:async entry=>{if(entry.ok){download(`${slug(entry.title)}-traduzido.cbz`,entry.result.cbzBytes,'application/vnd.comicbook+zip');
       if(!autoSaveOff(localStorage))await fila.queueStore.markDone({id:entry.id,kind:'manga',title:entry.title,pages:entry.pages}).catch(()=>{})}},
     onProgress:({phase,page,total,chapter,totalChapters,title,overall})=>{state.progress=Math.max(5,overall);state.status=`Mangá em lote: capítulo ${chapter} de ${totalChapters} (${title}) — ${phases[phase]||phase}, página ${page} de ${total}...`;
       const now=Date.now();if(now-lastRender>800||overall>=100){lastRender=now;render()}}});
    download('relatorio-manga-lote.md',new TextEncoder().encode(result.reportText),'text/markdown');
    stats('terminou',{tipo:state.type||'manga'});stats('exportou',{tipo:state.type||'manga',formato:'cbz'});
    state.progress=100;
    state.status=`Mangá em lote pronto: ${result.chapters.length} de ${result.totalChapters} capítulos, ${result.totalPages} páginas. Baixei um CBZ por capítulo e o relatório da fila.`+(result.skipped.length?` Fila retomável: ${result.skipped.length} capítulos já prontos neste aparelho foram pulados; faltam ${result.failed.length}.`:'')+(result.failed.length?` Capítulos com falha na fila: ${result.failed.length}. Ficaram no relatório da fila para tentar de novo: ${result.failed.map(f=>f.title).join(', ')}.`:'')+(pair?.segments.length?` ${state.pairNote}`:'');
    render();return;
   }
   const result=await makeManga(translate,{signal:state.abort?.signal,...mangaOptions,title:translate[0]?.name?.replace(/\.[^.]+$/,''),onProgress:({phase,page,total})=>{state.progress=Math.round(page/total*95);state.status=`${phases[phase]||phase} — página ${page} de ${total}...`;render()}});
   download('quadrinhos-traduzidos.cbz',result.cbzBytes,'application/vnd.comicbook+zip');
   if(result.pdfBytes)download('quadrinhos-traduzidos.pdf',result.pdfBytes,'application/pdf');
   download('relatorio-quadrinhos.md',new TextEncoder().encode(result.reportText),'text/markdown');
   stats('terminou',{tipo:state.type||'comic'});stats('exportou',{tipo:state.type||'comic',formato:'cbz'});if(result.pdfBytes)stats('exportou',{tipo:state.type||'comic',formato:'pdf'});state.progress=100;state.status=`${result.direction==='rtl'?'Mangá pronto':'Quadrinhos prontos'}: ${result.pages} ${plural(result.pages,'página','páginas')}. Baixei CBZ${result.pdfBytes?', PDF':''} e relatório. Confira onomatopeias no rodapé de cada página.`+(pair?.segments.length?` ${state.pairNote}`:'');render();return;
  }
  agentEvent('planejar','lendo o livro, glossário e fontes abertas');state.status='Lendo os livros e pesquisando fontes abertas...';state.progress=10;render();
  const pair=await loadPair(api).catch(()=>null);
  const memoria=await load('memoria');
  const fila=await load('fila');
  const doneBookIds=autoSaveOff(localStorage)?new Set():await fila.queueStore.doneIds('livro').catch(()=>new Set());
  const books=[...translate].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  let booksDone=0,booksSkipped=0;const booksFailed=[];
  // Ordem de execução em lote: referência/glossário lidos uma vez só
  // (antes: re-extraía referência e regerava glossário a cada livro,
  // gastando a chave de novo). Pesquisa online anda em paralelo com
  // a extração do primeiro livro — é rede, não memória.
  let cachedGlossary=null;
  for(const [bookIndex,bookFile] of books.entries()){
   if(state.abort?.signal.aborted)throw Object.assign(new Error('Tradução cancelada.'),{code:'aborted'}); // Parar vale também entre livros do lote
   const bookId=fila.queueId('livro',bookFile.name,bookFile.size);
   if(doneBookIds.has(bookId)){booksSkipped++;continue}
   if(books.length>1){state.status=`Livros em lote: livro ${bookIndex+1} de ${books.length} (${bookFile.name})...`;render()}
   try{
    const onlinePromise=cachedGlossary||state.localOnly?null:researchOnlineSources(bookFile.name.replace(/\.pdf$/i,''),{localOnly:state.localOnly}).catch(()=>[]);
    const d=await extractPdfDocument(bookFile,{onProgress:({page,total})=>{if(page%10===0||page===total){state.status=`Lendo o livro: página ${page} de ${total}…`;state.progress=10+Math.round(page/total*20);render()}}});
    let pages=d.pages;const sizes=d.pageSizes,layoutPages=d.layoutPages||[];
    // Escaneado/só imagem: detectado na extração. OCR só se a pessoa
    // ligou em Mais opções (desligado por padrão); livro inteiro sem
    // texto e sem OCR para aqui — traduzir vazio seria inventar.
    const scanned=d.scannedPages||[];let ocrInfo=null,ocrNote='';
    if(scanned.length&&!state.ocrScanned&&pages.every(t=>String(t||'').trim().length<20))
     throw new Error(`Este PDF parece escaneado/só imagem: ${scanned.length} páginas sem texto extraível. Ligue “OCR das páginas escaneadas do livro” em Mais opções na primeira página e aperte Traduzir de novo — sem OCR não há texto para traduzir, e a IA não deve inventar.`);
    if(scanned.length&&state.ocrScanned){
     state.status=`OCR de ${scanned.length} páginas escaneadas — pode levar minutos, página a página neste aparelho…`;render();
     const {ocrScannedPdfPages}=await load('manga');
     const results=await ocrScannedPdfPages(bookFile,{pageNumbers:scanned,sourceLanguage:state.source,
      onProgress:({index,total})=>{state.status=`OCR da página escaneada ${index} de ${total} — pode demorar, página a página neste aparelho…`;state.progress=30+Math.round(index/total*5);render()}});
     ocrInfo=api.mergeOcrPages(pages,results);pages=ocrInfo.pages;
     if(ocrInfo.ocrPages.length)ocrNote+=` OCR: ${ocrInfo.ocrPages.length} páginas escaneadas reconhecidas e marcadas para conferir.`;
     if(ocrInfo.failed.length)ocrNote+=` ${ocrInfo.failed.length} páginas escaneadas sem texto reconhecido para conferir.`;
    }else if(scanned.length)ocrNote=` ${scanned.length} páginas escaneadas ficaram sem texto (OCR desligado em Mais opções).`;
    const online=onlinePromise?await onlinePromise:[];
    if(!cachedGlossary)cachedGlossary=await loadGlossary(api,refs,{generate:true,online,originalText:pages.join('\n')});
    let glossary=pair?pair.merge(pair.terms,cachedGlossary):cachedGlossary;
    if(state.packGlossary?.length){const pk=await load('packs');glossary=pk.mergePackGlossary(glossary,state.packGlossary)}
    const project=createProject({pages,glossary,pdfName:bookFile.name,localOnly:state.localOnly});
    project.pageSizes=sizes;project.layoutPages=layoutPages;project.targetLanguage=state.target;
    if(ocrInfo){project.ocrPages=ocrInfo.ocrPages;project.ocrFailed=ocrInfo.failed}
    const reused=memoria.applyMemory(project,[...(await memoria.memoryStore.list().catch(()=>[])),...(state.packSegments||[])],state.target);
    if(reused)state.status=`Memória local reaproveitou ${reused} ${plural(reused,'parte','partes')} já traduzida${reused===1?'':'s'}. Traduzindo o resto…`;
    state.project=project;
    const result=await makeBook(project,{signal:state.abort?.signal,localOnly:state.localOnly,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...teacherOptions(),sourceLanguage:state.source,targetLanguage:state.target,onlineSources:online,formats:state.formats.length?state.formats:['pdf'],profile:state.pdfProfile,showCreditFooter:state.showCreditFooter,onProgress:({part,total,phase,round,issues,status})=>{agentEvent(phase==='loop'?'corrigir':phase==='auditando'||phase==='concordancia'?'auditar':'traduzir',phase==='loop'?`corrigindo a parte ${part} (rodada ${round}, ${issues} problemas)`:phase==='auditando'?'auditando glossário e concordância':phase==='concordancia'?'conferindo concordância final':status==='conferida'?`parte ${part} pronta`:status==='com problema'?`parte ${part} com problema, vai pra auditoria`:`traduzindo a parte ${part}`,part,total);const bp=state.project?.parts?.[part-1];if(bp){if(phase==='loop')bp._board='corrigindo';else if(status==='traduzindo')bp._board='traduzindo';else if(status==='conferida')bp._board='pronto';else if(status==='com problema')bp._board='auditando'}if(phase==='auditando'){state.progress=92;state.status='Auditando glossário e concordância de todas as partes…';for(const q of state.project?.parts||[])if(q.translation&&q._board!=='pronto')q._board='auditando'}else if(phase==='loop'){state.progress=94;state.status=`Loop verificar-corrigir, rodada ${round}: corrigindo a parte ${part} (${issues} ${plural(issues,'problema','problemas')} na auditoria)…`}else if(phase==='concordancia'){state.progress=96;state.status='Verificação final de concordância antes de colocar de volta no livro…'}else state.progress=35+part/total*60;const donePart=status==='conferida'||status==='com problema'||phase==='concordancia';
     // Salvar no IndexedDB só com parte pronta (ou concordância):
     // salvar em todo 'traduzindo' copiava o livro inteiro à toa e
     // engasgava o Android. Render idem: no máximo 1x/800ms durante
     // a tradução; parte pronta/fase final renderiza na hora.
     if(donePart&&!autoSaveOff(localStorage))memoria.resumeStore.save(memoria.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
     const now=Date.now();
     if(donePart||phase==='auditando'||phase==='loop'||now-(state._lastProgressRender||0)>=800){state._lastProgressRender=now;render()}}});
    for(const q of project.parts)q._board=q.status==='com problema'?'auditando':'pronto';
    state.chapters=result.chapters||[];
    if(!autoSaveOff(localStorage))await memoria.memoryStore.saveAll(memoria.segmentsFromProject(project,state.target)).catch(()=>{});
    state.memoryCount=(await memoria.memoryStore.list().catch(()=>[])).length;
    if(!autoSaveOff(localStorage))await memoria.resumeStore.save(memoria.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
    for(const file of result.exports){download(file.name,file.data,file.mime);stats('exportou',{tipo:'livro',formato:file.name.split('.').pop()})}
    if(!autoSaveOff(localStorage))await fila.queueStore.markDone({id:bookId,kind:'livro',title:bookFile.name,pages:pages.length}).catch(()=>{});
    booksDone++;
    const degraded=(result.layoutReport||[]).filter(line=>line.includes('NÃO coube')||line.includes('não recolocada')||line.includes('não embutível')).length;
    state.lastBookStatus=`Livro pronto: baixei ${result.exports.map(f=>f.name).join(', ')}.${result.loop?` Loop verificar-corrigir: ${result.loop.ok?'auditoria aprovada':`${result.loop.issues.length} ${plural(result.loop.issues.length,'problema restante','problemas restantes')} no relatório`} (${result.loop.aiCalls} ${plural(result.loop.aiCalls,'chamada','chamadas')} de correção à sua IA).`:''}${degraded?` Atenção: ${degraded} ${plural(degraded,'página degradou','páginas degradaram')} na diagramação — detalhe no relatório de alinhamento do Markdown ZIP.`:''}`+ocrNote;
   }catch(error){
    if(error.code==='aborted'||state.abort?.signal.aborted)throw error; // parado pela pessoa não é falha do livro nem segue pro próximo
    if(books.length===1)throw error;
    booksFailed.push(`${bookFile.name}: ${error.message}`);
   }
  }
  stats('terminou',{tipo:'livro'});
  agentEvent('auditar','documento pronto e exportado');state.agents.active=false;state.progress=100;
  state.status=books.length>1
   ?`Livros em lote prontos: ${booksDone} de ${books.length} livros. Baixei cada um quando ficou pronto.`+(booksSkipped?` Fila retomável: ${booksSkipped} livros já prontos neste aparelho foram pulados; faltam ${booksFailed.length}.`:'')+(booksFailed.length?` Livros com falha na fila: ${booksFailed.length}. Ficaram para tentar de novo: ${booksFailed.join('; ')}.`:'')+(pair?.segments.length?` ${state.pairNote}`:'')
   :(state.lastBookStatus||'Livro pronto.')+(pair?.segments.length?` ${state.pairNote}`:'');
  render();
 }catch(e){stats('erro',{tipo:state.type||'livro',etapa:/ocr|tesseract/i.test(e.message)?'ocr':/memor|allocation/i.test(e.message)?'leitura':'traducao'});showStatus(e.code==='aborted'||/cancelada/i.test(e.message)?'Tradução parada por você. As partes prontas ficam guardadas neste aparelho — aperte o botão amarelo para continuar de onde parou.':/memory|memória|allocation|out of/i.test(e.message)?'Memória insuficiente neste celular. Feche outras abas, tire livros de referência da barra lateral e traduza o PDF por partes (capítulos).':`Parou aqui: ${e.message}`)}
}
$('back').onclick=()=>go(state.scene-1);
$('next').onclick=()=>state.scene===4?start():go(state.scene+1);
// Idioma: entra no idioma do sistema/navegador (ou no ?lang= do botão
// da união soviética, ou na escolha guardada) e aplica de verdade.
// Nas 37 línguas, tradução própria do site (dicionário em assets/i18n);
// só fora das 37 entra o Google Tradutor como reserva. O seletor
// continua: trocar guarda a escolha neste aparelho.
const PT_LABELS={"next": "Próxima página", "back": "Voltar", "lucky": "Estou com sorte", "startLearn": "Começar a aprender", "login": "Já fiz login, continuar", "statistics": "Estatísticas", "bandSite": "Website da banda", "privacy": "Privacidade (LGPD)", "playlist": "Playlist no Spotify", "soviet": "botão da união soviética", "typeLearn": "Aprender com o livro", "typeBook": "Livro de RPG", "typeManga": "Mangá", "typeComic": "Comic (quadrinhos)", "typeSubs": "Legendas", "uploads": "Uploads", "translate": "Traduzir", "reference": "Referência", "remove": "Tirar", "delete": "Apagar", "listenScreen": "Ouvir esta tela", "stopVoice": "Parar a voz", "saveOffline": "Guardar para usar offline", "exportAll": "Exportar tudo deste aparelho", "deleteAll": "Apagar tudo deste aparelho", "continueWhere": "Continuar de onde parou", "examMode": "Modo prova", "reviewNow": "Revisar agora", "askCitation": "Perguntar com citação", "check": "Conferir", "nextStep": "Próximo passo", "finish": "Terminar", "hint": "Pedir uma dica", "exampleBook": "Exemplo do próprio livro", "summaryPage": "Resumo de 1 página do passo atual", "listen": "Ouvir", "pause": "Pausar", "resume": "Continuar", "prevChapter": "Capítulo anterior", "nextChapter": "Próximo capítulo", "stop": "Parar", "exportMemory": "Exportar memória", "deleteMemory": "Apagar memória", "exportGraph": "Exportar grafo", "deleteGraph": "Apagar grafo", "saveEdit": "Salvar edição", "addNote": "Adicionar anotação", "deleteNote": "Apagar nota", "sendNotes": "Enviar notas para a IA corrigir de uma vez", "consult": "Consultar", "downloadDict": "Baixar dicionário (.md)", "printOpen": "Abrir para imprimir", "downloadProject": "Baixar projeto (.json)", "saveReference": "Guardar como referência verificável", "useReference": "Usar como referência", "saveReferences": "Guardar referências atuais", "exportLibrary": "Exportar biblioteca", "exportObsidian": "Exportar cofre Obsidian (.zip)", "exportReport": "Exportar relatório visual (HTML)", "storySkin": "skin visual novel (opcional)"};
let ptMap={};
function paintLanguage(){
 const sl=$('stats-link');if(sl)sl.textContent=t('statistics','Estatísticas');
 const band=$('band-link');if(band)band.textContent=t('bandSite','Website da banda');
 const priv=$('privacy-link');if(priv)priv.textContent=t('privacy','Privacidade (LGPD)');
 const uniao=$('uniao-link');if(uniao){uniao.textContent=t('soviet','botão da união soviética');uniao.title=dict.f80||'Explicação direta: cada função explicada sem sair do aplicativo. Aperta de novo e volta ao tradutor.';uniao.setAttribute('aria-label',`${uniao.textContent} — ${uniao.title}`)}
 const stb=$('story-toggle');if(stb)stb.textContent=t('storySkin','skin visual novel (opcional)');
 const bl=$('branch-label');if(bl)bl.textContent=t('y175','Versão: ');
 const b11=$('branch-11-link');if(b11)b11.textContent=t('y176','1.1 em desenvolvimento (esta página)');
 const bexp=$('branch-experimental-link');if(bexp)bexp.textContent=t('y177','Experimental (branch no GitHub)');
 const bnote=$('branch-note');if(bnote)bnote.textContent=t('y178','O GitHub Pages serve um branch só: a Experimental abre no GitHub para rodar local ou baixar pacote, não troca dentro desta página.');
 const spot=$('spotify-link');if(spot)spot.textContent=t('playlist','Playlist no Spotify');
 const ml=$('music-on-label');if(ml)ml.textContent=' 🎵 '+t('musicToggle','Música')+' ON/OFF';
 const cl=$('capas-on-label');if(cl)cl.textContent=' 🖼️ '+t('coversToggle','Capas')+' ON/OFF';
 render();paintSkin();
 translateDom(document.body,ptMap);
}
async function applyLanguage(code,{save=false}={}){
 state.target=languageName(code);
 const sel=$('language');
 if(sel){
  if(![...sel.options].some(o=>o.dataset.lang===code)){
   const extra=document.createElement('option');
   extra.dataset.lang=code;extra.value=state.target;extra.textContent=state.target;
   sel.append(extra);
  }
  sel.value=state.target;
 }
 const ll=$('language-label');if(ll)ll.textContent=languageLabel(code);
 document.documentElement.lang=code;
 document.documentElement.dir=isRtlCode(code)?'rtl':'ltr';
 const sl=$('stats-link');
 if(sl)sl.href='https://tradutor-livros-rpg-api.guca0.workers.dev/statistics?lang='+(code.startsWith('en')?'en':'pt');
 const uniao=$('uniao-link');if(uniao)uniao.href=`funcionalidades.html?lang=${code}`;
 if(save)try{localStorage.setItem(LANGUAGE_STORAGE_KEY,code)}catch{}
 if(isOwnLanguage(code)){
  // Veio de língua fora das 37 com o Google ligado? Desliga/remove o
  // widget; se ele já reescreveu o DOM, removeGoogleFallback recarrega
  // uma vez (escolha já guardada acima) e não pintamos por cima.
  if(removeGoogleFallback().reloaded)return;
  dict=await loadDictionary(code);
  ptMap={};
  // Mapa inteiro: todas as chaves da fonte pt (keys.json), não só os
  // rótulos principais — senão metade da tela fica em português.
  const source=await loadSourceLabels().catch(()=>({}));
  for(const [key,pt] of Object.entries({...PT_LABELS,...source}))if(dict[key])ptMap[pt]=dict[key];
  paintLanguage();
 }else{
  dict={};ptMap={};paintLanguage();
  applyGoogleFallback(code); // fora das 37: reserva, só nesse caso
 }
}
$('language').onchange=e=>{
 const code=e.target.selectedOptions[0]?.dataset.lang||'pt-BR';
 applyLanguage(code,{save:true});
};
// Botões e cartões nascem depois (render): traduz o texto exato conhecido.
// Só os nós que entraram, com debounce: varrer document.body a cada
// mutação (canvas/chat da partida) engasgava celular simples.
let pendingNodes=new Set(),translateTimer=null;
new MutationObserver(mutations=>{
 if(!Object.keys(ptMap).length)return;
 for(const m of mutations)for(const n of m.addedNodes)
  if(n.nodeType===1)pendingNodes.add(n);
 if(!pendingNodes.size||translateTimer)return;
 translateTimer=setTimeout(()=>{translateTimer=null;
  const nodes=[...pendingNodes];pendingNodes.clear();
  for(const n of nodes)if(n.isConnected)translateDom(n,ptMap);
 },120);
}).observe(document.body,{childList:true,subtree:true});
applyLanguage(detectLanguage({search:location.search,
 stored:(()=>{try{return localStorage.getItem(LANGUAGE_STORAGE_KEY)}catch{return null}})(),
 languages:navigator.languages?.length?navigator.languages:[navigator.language]}));
// música de fundo: um player só, rolando automática (musica.js).
addEventListener('message',async event=>{if(!event.data||event.data.api!=='tradutor-livros-rpg')return;const {handleApiMessage}=await load('api');event.source?.postMessage(await handleApiMessage(event.data),{targetOrigin:event.origin})});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js?v=labs45',{updateViaCache:'none'}).catch(()=>{});
stats('visita');
library.list().then(items=>{state.library=items;renderUploads()}).catch(()=>{});
load('memoria').then(async m=>{state.resume=await m.resumeStore.load().catch(()=>null);state.memoryCount=(await m.memoryStore.list().catch(()=>[])).length;if(state.scene===4)render()}).catch(()=>{});
load('aprender').then(async m=>{state.learn.graph=await m.graphStore.load();state.learn.session=await m.sessionStore.load().catch(()=>null);if(state.type==='aprender')render()}).catch(()=>{});
applyStorySkin();render();
// Golly/partida é IA Labs experimental e começa OFF (matchOn:false)
// em toda abertura: este bloco só roda se a pessoa ligar no ON/OFF
// durante a sessão — colar a chave sozinha não liga nada.
if(state.matchOn){
 const startMatch=()=>{if(state.matchOn)ensureMatch()
  .then(()=>{if(state.matchOn&&state.scene===4)render()}).catch(()=>{})};
 if('requestIdleCallback' in window)requestIdleCallback(startMatch,{timeout:3000});
 else setTimeout(startMatch,1200);
}
