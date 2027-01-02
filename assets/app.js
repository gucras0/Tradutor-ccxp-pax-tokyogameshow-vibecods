// Abertura leve: motores e CDN só sob demanda, nunca na abertura.
import {AI_PROVIDERS,detectProvider,stripProviderHint,localEndpoint} from './providers.js?v=1.2.171';
import {isMangaFile,isSubtitleFile,measuredLimits,TYPES,REFERENCE_ACCEPT} from './tipos.js?v=1.2.171';
import {library,makeItem,searchLibrary,searchSemantic,archiveSearch,exportLibrary,parseLibraryImport} from './biblioteca.js?v=1.2.171';
import {shouldSendStats,statsOptedOut,setStatsOptOut,autoSaveOff,setAutoSaveOff} from './privacidade.js?v=1.2.171';
import {loadA11y,saveA11y,applyA11y,speakInterface,stopInterfaceVoice} from './acessibilidade.js?v=1.2.171';
import {classificarEsperaIa} from './sensores-ticket.js?v=1.2.171';
import {progressoMangaFase} from './terminal.js?v=1.2.171';
import * as saidasMod from './saidas.js?v=1.2.171';
// Campo 19/12: saidas velho não derruba o app. // fallback-406:renderStatusCardText:start
const normalizeStatusText=saidasMod.normalizeStatusText??(t=>String(t||'').normalize('NFC').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g,''));
const renderStatusCardText=saidasMod.renderStatusCardText??(({status='',ready=false,progress=null}={})=>{const t=normalizeStatusText(status);return ready?t:(/\bPronto\b/.test(t)||progress===99?'Parcial — entrega barrada; o guardado ficou para Retomar só o que falta.':t)});
// fallback-406:renderStatusCardText:end
const utilityDownloadName=saidasMod.utilityDownloadName??((name='',classe='utilidade')=>{const pre={entrega:'',utilidade:'utilidade-',diagnostico:'diagnostico-','dado-usuario':'','original-manual':'legenda-ajustada-manual-'}[classe]??'diagnostico-',base=String(name||'arquivo').split(/[\\/]/).pop()||'arquivo';return pre&&!base.startsWith(pre)?pre+base:base});
const stripSecretsDeep=saidasMod.stripSecretsDeep??((v,seen=new WeakMap())=>{const S=k=>{const n=String(k).toLowerCase().replace(/[^a-z0-9]/g,'');return['key','auth','bearer','authorization','credential','credentials'].includes(n)||n.includes('apikey')||n.includes('senha')||n.includes('password')||n.includes('secret')||/(accesstoken|refreshtoken|authtoken|token|passwd|privatekey|credentials?)$/.test(n)||/(gemini|openai|claude|nvidia|groq|qwen|deepseek|provider)key$/.test(n)},T=t=>t.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g,'[removido]').replace(/\bsk-[A-Za-z0-9_-]{16,}/g,'[removido]').replace(/\bAIza[A-Za-z0-9_-]{20,}/g,'[removido]').replace(/\bgh[pousr]_[A-Za-z0-9]{20,}/g,'[removido]').replace(/([?&](?:api[-_]?key|access[-_]?token|token|key|secret|password)=)[^&#\s]+/gi,'$1[removido]').replace(/((?:x-goog-api-key|x-api-key|authorization)\s*[:=]\s*)[^\s,;]+/gi,'$1[removido]'),w=x=>{if(typeof x==='string')return T(x);if(!x||typeof x!=='object')return x;if(seen.has(x))return seen.get(x);if(Array.isArray(x)){const o=[];seen.set(x,o);for(const i of x)o.push(w(i));return o}const o={};seen.set(x,o);for(const[k,y]of Object.entries(x))if(!S(k)&&y!==undefined)o[k]=w(y);return o};return w(v)});
const statsExportouSe=saidasMod.statsExportouSe??((ready,stats,payload)=>ready?(stats('exportou',payload),true):false);
import {LANGUAGES,LANGUAGE_STORAGE_KEY,basicUiLanguage,languageName,languageLabel,isRtlCode,isOwnLanguage,loadDictionary,loadSourceLabels,translateDom,applyGoogleFallback,removeGoogleFallback} from './idioma.js?v=1.2.171';
let a11y=applyA11y(loadA11y(localStorage));
const lazy={};
const load=name=>lazy[name]??=import(`./${name}.js?v=1.2.171`);
// Capas/música fora do caminho crítico: interação ou 8s parado.
const afterInteractionOrIdle=fn=>{let done=false;const go=()=>{if(done)return;done=true;fn()};
 ['pointerdown','keydown'].forEach(e=>addEventListener(e,go,{once:true,passive:true}));
 setTimeout(go,window.__interacted?2500:8000)};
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
   // SVG importado é nó vivo: tira script/foreignObject/on*/href perigoso
   svg.querySelectorAll('script,foreignObject,iframe,object,embed,animate,set').forEach(n=>n.remove());
   svg.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes]){
     if(/^on/i.test(a.name)||(/^(href|xlink:href)$/i.test(a.name)&&!/^#/.test(a.value.trim())))n.removeAttribute(a.name);}});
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
 const visitasEl=el0('span');visitasEl.id='visitas-contador';visitasEl.setAttribute('aria-live','polite');
 small.append(visitasEl,' · ',"Feito por guca0, Rubik's Cube Human Rights, Claude, Muse, Google AI, ChatGPT, OpenAI e DeepSeek. ",
  creditLink('https://www.patreon.com/c/rubikscubehumanrights','Patreon'),' · ');
 const footerMore=el0('details');footerMore.id='footer-more';
 const footerSummary=el0('summary');footerSummary.textContent='Mais';footerMore.append(footerSummary);
 const moreSmall=el0('small');
 moreSmall.append(
  creditLink('https://humanrights.bio.link/','Website da banda','band-link'),' · ',
  creditLink('https://tradutor-livros-rpg-api.guca0.workers.dev/statistics','Estatísticas','stats-link'),' · ',
  creditLink('funcionalidades.html?lang=pt-BR','botão da união soviética','uniao-link','uniao-btn'),' · ',
  creditLink('https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/blob/main/docs/privacidade-lgpd.md','Privacidade (LGPD)','privacy-link'),' · ',
  creditLink('https://open.spotify.com/playlist/4FcsvqnYYddP4p4T5T4K4C','Playlist no Spotify','spotify-link'),' · ',storyToggle,' · ');
 const mkOpt=(id,label,key)=>{const l=el0('label');const c=el0('input');c.type='checkbox';c.id=id;try{c.checked=localStorage.getItem(key)!=='0'}catch{c.checked=true}c.onchange=()=>{try{localStorage.setItem(key,c.checked?'1':'0')}catch{}};const sp=el0('span');sp.id=id+'-label';sp.textContent=' '+label+' ON/OFF';l.append(c,sp);return l};
 moreSmall.append(mkOpt('music-on','🎵 música','tradutor-musica-on'),' · ',mkOpt('capas-on','🖼️ capas','tradutor-capas-on'));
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
 footerMore.append(moreSmall,branchBox);
 credits.append(small,footerMore);
 end.append(credits);$('app').append(end);
 // Capas dos álbuns da banda rodiziando de pano de fundo (utilitário):
// WebP 500px embutido no próprio repositório (assets/capas.js, módulo
// preguiçoso pré-cacheado offline) — sem hotlink nem IP entregue a CDN
// de terceiro. Véu claro por cima no CSS, cartão opaco legível.
if(!$('capas-fundo')){const cf=el0('div');cf.hidden=(()=>{try{return localStorage.getItem('tradutor-capas-on')==='0'}catch{return false}})();cf.id='capas-fundo';cf.setAttribute('aria-hidden','true');
 $('app').prepend(cf);
 let capasLoaded=false;
 const loadCapas=()=>{if(capasLoaded||cf.hidden)return;capasLoaded=true;
 Promise.all([import('./capas.js?v=1.2.171'),import('./aleatorio-random-org.js?v=1.2.171')]).then(([{CAPAS},{randomFloatSync}])=>{ // capa crypto local
  for(const src of CAPAS){const im=el0('img');im.dataset.src=src;im.alt='';im.decoding='async';im.loading='lazy';cf.append(im)}
  let capa=Math.floor(randomFloatSync()*cf.children.length);
  const showCapa=i=>{for(let k=0;k<cf.children.length;k++){if(k!==i&&k!==(i+1)%cf.children.length&&cf.children[k].src)cf.children[k].removeAttribute('src')}const im=cf.children[i];if(!im.src)im.src=im.dataset.src;im.classList.add('on');const nx=cf.children[(i+1)%cf.children.length];if(!nx.src)setTimeout(()=>{if(!nx.src)nx.src=nx.dataset.src},4000)};
  showCapa(capa);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(document.hidden||cf.hidden||!document.body.classList.contains('skin-utilitaria'))return;cf.children[capa].classList.remove('on');capa=(capa+1)%cf.children.length;showCapa(capa)},8000);
 }).catch(()=>{capasLoaded=false})};
 const capasToggle=$('capas-on');
 if(capasToggle)capasToggle.addEventListener('change',()=>{cf.hidden=!capasToggle.checked;if(capasToggle.checked)loadCapas()});
 afterInteractionOrIdle(loadCapas);}
const uniaoBtn=$('uniao-link');if(uniaoBtn)uniaoBtn.onclick=e=>{e.preventDefault();toggleSkin()};}
// Um player só (musica.js); Spotify é só link. Sem barra no topo:
// cada coisa no seu menu; botão da união soviética alterna tradutor
// direto e explicação (funcionalidades.html), ida e volta com idioma.

// Botão da união soviética: skin do app inteiro, sem recarregar;
// conteúdo de funcionalidades.html no primeiro aperto.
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
   const res=await fetch('funcionalidades.html');
   if(!res.ok)throw new Error('HTTP '+res.status);
   const html=await res.text();
   const doc=new DOMParser().parseFromString(html,'text/html');
   const main=doc.querySelector('main');
   if(!main)throw new Error('missing main');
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
let music=null,musicLoading=false;
const startMusic=()=>{if(music||musicLoading)return;const mt=$('music-on');if(mt&&!mt.checked)return;
 musicLoading=true;load('musica').then(m=>{let consent=false;try{consent=localStorage.getItem('tradutor-musica-on')==='1'}catch{}music=m.createMusic({bgMount:$('credits-end'),enabled:!mt||mt.checked,consent})}).catch(()=>{}).finally(()=>{musicLoading=false})};
{const mt=$('music-on');if(mt)mt.addEventListener('change',()=>{if(mt.checked){startMusic();music?.setEnabled(true,true)}else music?.setEnabled(false)});
 if(matchMedia('(display-mode: standalone)').matches)startMusic();else afterInteractionOrIdle(startMusic);}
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
// Estatística em lote no aparelho: no máximo 1 POST/5min, 25 eventos
// ou ao sair; esconder a aba não manda. Desligar joga a fila fora.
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
function stats(event,extra={}){try{if(state?.localOnly)return; // livro restrito: nem estatística sai
 if(!shouldSendStats({storage:localStorage,nav:navigator}))return;
 extra=Object.fromEntries(Object.entries(extra).filter(([k,v])=>
  ['tipo','formato','etapa','origem','destino'].includes(k)&&
  /^[\p{L}0-9][\p{L}0-9 ._-]{0,39}$/u.test(String(v))));const aparelho=event==='visita'?(innerWidth<700?'celular':innerWidth<1100?'tablet':'computador'):undefined;statsQueue.push({event,site:'tradutor',dia:new Date().toISOString().slice(0,10),...(aparelho?{aparelho}:{}),...extra});if(statsQueue.length>500)statsQueue.splice(0,statsQueue.length-500);saveStatsQueue();flushStats()}catch{}}
setInterval(()=>flushStats(),60000); // sessão longa: um lote a cada 5 min, não a cada clique
addEventListener('pagehide',()=>{if(Date.now()-statsLastSent>=60000||statsQueue.length>=25)flushStats(true)});
const state={scene:window.__scene||0,provider:'',apiKey:'',apiKeyRaw:'',endpoint:'',watsonProjectId:'',reserveProvider:'',reserveKey:'',reserveKeyRaw:'',reserveEndpoint:'',files:[],source:'detectar automaticamente',target:'português brasileiro',status:'',progress:0,noLimits:false,type:null,reviewOcr:true,ocrScanned:false,review:null,formats:['pdf','markdown'],pdfProfile:'caseira',showCreditFooter:false,chapters:[],audioText:'',audioChapter:0,uploadsOpen:innerWidth>560,moreOpen:{},library:[],libraryQuery:'',libraryStatus:'',learnTopic:'',learnGoal:'',project:null,resume:null,memoryCount:0,learn:{phase:'inicio',perguntas:[],respostas:'',nivel:'',passos:[],passo:0,previsao:'',resposta:'',retorno:'',graph:{nodes:[],edges:[]},busy:false,exam:null,session:null,excerpt:null,sources:[],reviewTitle:'',hint:'',hintLevel:0,askQuestion:'',askAnswer:'',errorLessons:[]},learnLanguage:'',tapResult:null,tapWord:'',dictQuery:'',gutterMm:25,offlineStatus:'',annotations:(()=>{try{return JSON.parse(localStorage.getItem('tradutor-anotacoes-v1')||'[]')}catch{return[]}})(),noteExcerpt:'',noteComment:'',noteKind:'erro',legalQuery:'',legalLaw:'',legalUrl:'',legalText:'',srdQuery:'',srdId:'dnd',srdText:'',localOnly:false};
// Salvar automático: cena, tipo, línguas e tema voltam ao reabrir —
// conexão ruim ou fechar a aba não perde o lugar. Sem cadastro, sem
// chave para ver: chave só entra na hora de automatizar a tradução.
try{const saved=JSON.parse(localStorage.getItem('tradutor-estado-v1')||'null');
 if(saved)for(const k of ['scene','type','source','target','learnTopic','learnGoal','formats','pdfProfile','showCreditFooter'])
  if(saved[k]!==undefined)state[k]=saved[k];
 if(!['digital','caseira','grafica','booklet'].includes(state.pdfProfile))state.pdfProfile='caseira';
 state.showCreditFooter=false}catch{}
// Atalhos PWA: ?atalho=traduzir|aprender (hash igual); sem atalho,
// vale o estado guardado.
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
 'Fim do tour, porta de saída, placa de tour encerrado na parede: uma pessoa de terno e máscara chromakey verde entrega o livro traduzido, capa e tudo. É o corretor mais estranho de Moema. Cena ficcional gerada por IA, sem encontro histórico; ninguém aqui manda na sua língua. Aperte “Estou com sorte”: sai o livro para imprimir e enfrentar o colonialismo, o mangá, o comic ou a legenda, em PDF, DOCX, EPUB, MOBI, HTML, Markdown ou TXT, com audiolivro por capítulos e Estatísticas públicas agregadas. ⚠ Ouvir usa a voz do seu aparelho; MP3 só com TTS e chave sua.'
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
 // Montagem só pinta o status: apply só na edição da pessoa,
 // senão cada render() re-disparava. Colar já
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
// Aberto/fechado mora em state, por rótulo: re-render (busca na
// biblioteca, progresso, status) recria o <details> e ele fechava na
// cara de quem estava usando — inclusive o "Mais opções: biblioteca,
// privacidade e acessibilidade" dentro de renderUploads.
const moreOptions=(label,...nodes)=>{const d=el('details',null,'more-options');d.open=!!state.moreOpen?.[label];d.ontoggle=()=>{(state.moreOpen??={})[label]=d.open};d.append(el('summary',label),...nodes);return d};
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
function download(name,bytes,type){const a=el('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)} // 60s: revogar cedo cancela download grande em mobile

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
 download(utilityDownloadName('relatorio-visual-tradutor.html','diagnostico'),new TextEncoder().encode(html),'text/html;charset=utf-8');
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
  el('small','Arquivo buscável neste aparelho: OCR/texto extraído, etiquetas automáticas, tipo e busca no texto inteiro (filtros tag:x tipo:y de:z). Nada sai do seu celular. ⚠ Limpar os dados do site apaga a biblioteca junto, então exporte para guardar.'));
 const search=el('input');search.type='search';search.placeholder='Buscar no arquivo… (tag:x tipo:y de:z)';search.value=state.libraryQuery;
 search.oninput=debounce(()=>{state.libraryQuery=search.value;renderUploads();const n=document.querySelector('.library input[type=search]');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}});
 lib.append(search);
 for(const {item,snippet} of (state.libraryQuery.trim()?(archiveSearch(state.library,state.libraryQuery).length?archiveSearch(state.library,state.libraryQuery):searchSemantic(state.library,state.libraryQuery)):searchLibrary(state.library,state.libraryQuery))){
  const row=el('div',null,'upload-row');
  row.append(noTranslate(el('span',item.name)),noTranslate(el('small',[(item.tags||[]).map(t=>'#'+t).join(' '),item.docType||'',item.correspondent||'',item.archive?.estado||(item.text?.trim()?'buscavel':'sem-texto-ocr'),item.finance?.total!=null?('total '+(item.finance.moeda||'')+' '+item.finance.total):'',item.finance?.data||''].filter(Boolean).join(' · '))),noTranslate(el('small',snippet)));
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
 importInput.onchange=async()=>{const file=importInput.files?.[0];if(!file)return;try{const items=parseLibraryImport(await file.text());for(const i of items)await library.save(i);state.library=await library.list();state.libraryStatus=`${items.length} ${plural(items.length,'referência importada','referências importadas')}.`}catch(e){state.libraryStatus=e.message}render()};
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
    biblioteca:JSON.parse((await import('./biblioteca.js?v=1.2.171')).exportLibrary(state.library)),
    memoria:JSON.parse(m.exportMemory(await m.memoryStore.list().catch(()=>[]))),
    grafo:JSON.parse(learn.exportGraph(state.learn.graph)),sessaoAprender:await learn.sessionStore.load().catch(()=>null),
    retomada:await m.resumeStore.load().catch(()=>null)};
   download('meus-dados-tradutor.json',new TextEncoder().encode(JSON.stringify(stripSecretsDeep(pacote),null,2)),'application/json');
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
    const q=await import('./qualidade.js?v=1.2.171').then(m=>m.ensureStorage(navigator,30_000_000)).catch(()=>null);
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
   try{const m=await import('./qualidade.js?v=1.2.171');const r=await m.repairCache(window.caches,['tradutor-livros-rpg-','tradutor-runtime-']);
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
 const rate=el('input');rate.type='range';rate.min='0.5';rate.max='2';rate.step='0.1';rate.value=String(state.audioRate??1);rate.oninput=()=>{state.audioRate=Number(rate.value);withPlayer(p=>p.setRate(state.audioRate))};
 const pitch=el('input');pitch.type='range';pitch.min='0.5';pitch.max='1.5';pitch.step='0.1';pitch.value=String(state.audioPitch??1);pitch.oninput=()=>{state.audioPitch=Number(pitch.value);withPlayer(p=>p.setPitch(state.audioPitch))};
 const scriptRow=el('div',null,'grid');
 const audiolivroGate=async()=>{const api=await load('api');if(!state.project)throw new Error('Audiolivro barrado: sem projeto conferido nesta tela; traduza ou retome o livro antes de baixar.');api.assertProjectExportAllowed(state.project,{enforceExportGate:true})};
 const script=async format=>{try{await audiolivroGate()}catch(e){state.status=e.message;render();return};const {narrationScript}=await load('audiolivro');const roteiro=new TextEncoder().encode(narrationScript(state.chapters,{format}));const api2=await load('api');api2.assertAudiobookDelivery(state.project,{name:`roteiro-narracao.${format}`,data:roteiro,mime:format==='md'?'text/markdown':'text/plain'});download(`roteiro-narracao.${format}`,roteiro,format==='md'?'text/markdown':'text/plain')};
 scriptRow.append(button('Roteiro de narração (.md)',()=>script('md'),'secondary'),button('Roteiro (.txt)',()=>script('txt'),'secondary'),
  button('Voz local Kokoro sem chave (~80–330 MB)',async()=>{try{await audiolivroGate();const l=await load('local-ia');const out=await l.kokoroMp3(state.chapters,{onProgress:m=>{state.status=m;render()}});const api2=await load('api');api2.assertAudiobookDelivery(state.project,{name:'audiolivro-local.'+out.ext,data:out.bytes,mime:out.type});download('audiolivro-local.'+out.ext,out.bytes,out.type);state.status='Audiolivro local pronto, sem chave.'}catch(e){state.status='Parou aqui: '+e.message}render()},'secondary'),
  button('Baixar MP3 (TTS com sua chave)',async()=>{try{await audiolivroGate();const {synthesizeMp3}=await load('audiolivro');state.status='Gerando MP3 trecho a trecho...';render();const mp3=await synthesizeMp3(state.chapters,{provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,localOnly:state.localOnly,onProgress:({chunk,total})=>{state.status=`Gerando MP3 — trecho ${chunk} de ${total}...`;render()}});const api2=await load('api');api2.assertAudiobookDelivery(state.project,{name:'audiolivro.mp3',data:mp3,mime:'audio/mpeg'});download('audiolivro.mp3',mp3,'audio/mpeg');stats('mp3',{tipo:'livro',formato:'mp3'});state.status='MP3 pronto e baixado.'}catch(e){state.status=e.message}render()},'secondary'));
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
 const profLabel=el('label');const prof=el('input');prof.type='checkbox';prof.checked=true;prof.disabled=true;state.professionalLayout=true;
 profLabel.append(prof,document.createTextNode(' Diagramação profissional gráfica — upscale IA 4K obrigatório em baixa definição (retratamento clássico medido; modelo IA candidato auditado, sem baixar sem confirmar)'));card.append(profLabel);
 const ocrInput=el('input');ocrInput.type='file';ocrInput.accept='image/*';
 ocrInput.onchange=async()=>{const file=ocrInput.files?.[0];if(!file)return;try{const l=await load('leitor');state.status='manga-ocr opcional (~117 MB na primeira vez)…';render();const text=await l.mangaOcrLocal(file,{onProgress:m=>{state.status=m;render()}});state.status='manga-ocr: '+text.slice(0,400)}catch(e){state.status='Parou aqui: '+e.message}render()};
 card.append(el('small','OCR mangá especializado opcional (~117 MB, nunca padrão):'),ocrInput);
 review.bubbles.forEach((b,i)=>{
  const wrap=el('div',null,'upload-row');wrap.draggable=true;
  wrap.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i));
  wrap.ondragover=e=>e.preventDefault();
  wrap.ondrop=e=>{e.preventDefault();const from=Number(e.dataTransfer?.getData('text/plain'));if(!Number.isInteger(from)||from<0||from>=review.bubbles.length||from===i)return;const [item]=review.bubbles.splice(from,1);review.bubbles.splice(i,0,item);render()};
  const cols=el('div',null,'grid');
  const original=noTranslate(el('small',`${i+1}. Original${b.confidence!=null?` (OCR ${Math.round(b.confidence)}%)`:''}: ${b.text}`));
  const text=noTranslate(el('textarea'));text.value=b.translation||'';text.rows=2;text.oninput=()=>b.translation=text.value;
  cols.append(original,text);
  const typeOptions=[['fala','Fala (desenha no balão)'],['legenda','Legenda/placa (preserva a arte)'],['manuscrito','Manuscrito'],['titulo','Título/letreiro'],['onomatopeia','Onomatopeia (arte intacta + rodapé)']];
  if(b.type&&!typeOptions.some(([value])=>value===b.type))typeOptions.push([b.type,`Tipo original: ${b.type}`]);
  const type=selectWithOptions('select',typeOptions);type.value=b.type||'fala';type.onchange=()=>b.type=type.value;
  const row=el('div',null,'grid');
  const swap=j=>{if(j<0||j>=review.bubbles.length)return;[review.bubbles[i],review.bubbles[j]]=[review.bubbles[j],review.bubbles[i]];render()};
  const nudge=(dx,dy)=>{if(b.bbox)b.bbox={x0:b.bbox.x0+dx,y0:b.bbox.y0+dy,x1:b.bbox.x1+dx,y1:b.bbox.y1+dy};render()};
  row.append(button('↑ ordem',()=>swap(i-1),'secondary'),button('↓ ordem',()=>swap(i+1),'secondary'),
   button('← posição',()=>nudge(-12,0),'secondary'),button('→ posição',()=>nudge(12,0),'secondary'),
   button('↑ posição',()=>nudge(0,-12),'secondary'),button('↓ posição',()=>nudge(0,12),'secondary'));
  wrap.append(cols,type,row);card.append(wrap);
 });
 card.append(button('Continuar e desenhar',()=>{const out=review.bubbles.map(b=>({...b,text:b.text,originalText:b.text,translation:b.translation,type:b.type,bbox:b.bbox}));state.review=null;review.resolve(out)}));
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
 subInput.onchange=async()=>{const file=subInput.files?.[0];if(!file)return;try{const leg=await load('legendas');state.subtitleDoc=leg.parseSubtitles(await file.text(),file.name);state.subtitleName=file.name;await show()}catch(e){state.status=e.message}render()};
 const row=el('div',null,'grid');
 const shift=ms=>async()=>{const leg=await load('legendas');if(state.subtitleDoc){leg.shiftCues(state.subtitleDoc,ms);await show();render()}};
 row.append(button('−0,5s sincronia',shift(-500),'secondary'),button('+0,5s sincronia',shift(500),'secondary'),
  button('Consertar sobreposição/duração',async()=>{const leg=await load('legendas');if(state.subtitleDoc){const r=leg.fixOverlaps(state.subtitleDoc);state.status=`Sobreposição/duração: ${r.fixed} ajustes.`;await show()}render()},'secondary'),
  button('Baixar legenda ajustada',async()=>{const leg=await load('legendas');if(state.subtitleDoc)download(utilityDownloadName(state.subtitleName||'legenda.srt','original-manual'),new TextEncoder().encode(leg.exportSubtitles(state.subtitleDoc)),'text/plain')},'secondary'));
 const whisperInput=el('input');whisperInput.type='file';whisperInput.accept='audio/*,video/*';
 whisperInput.onchange=async()=>{const file=whisperInput.files?.[0];if(!file)return;try{const l=await load('local-ia');state.status='Transcrevendo no aparelho (Whisper local, ~40–150 MB na primeira vez)…';render();const text=await l.transcribeLocal(file,{onProgress:m=>{state.status=m;render()}});state.status='Transcrição local: '+text.slice(0,600)}catch(e){state.status='Parou aqui: '+e.message}render()};
 card.append(el('small','Legenda:'),subInput,row,out,
  el('small','Vídeo para revisar junto (fica no aparelho):'),videoInput,
  el('small','Transcrever áudio/vídeo local (Whisper opcional):'),whisperInput);
 let videoUrl=null,videoEl=null,nowEl=null;
 videoInput.onchange=()=>{
  const file=videoInput.files?.[0];if(!file)return; // cancelar o seletor não derruba o vídeo atual
  if(videoUrl)URL.revokeObjectURL(videoUrl); // trocar o vídeo não vaza a URL antiga
  videoEl?.remove();nowEl?.remove();
  const video=document.createElement('video');video.controls=true;video.style.width='100%';
  videoUrl=URL.createObjectURL(file);video.src=videoUrl;videoEl=video;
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
  audioInput.onchange=async()=>{const file=audioInput.files?.[0];if(!file)return;try{const l=await load('local-ia');state.status='Transcrevendo no aparelho (Whisper local, ~40–150 MB na primeira vez)…';render();const text=await l.transcribeLocal(file,{onProgress:m=>{state.status=m;render()}});state.learnTopic=(state.learnTopic+' '+text.slice(0,200)).trim();state.status='Transcrição local: '+text.slice(0,500)}catch(e){state.status='Parou aqui: '+e.message}render()};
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
 trow.append(button('Flashcards TSV (Anki)',async()=>{const learn=await load('aprender');download(utilityDownloadName('flashcards-aprender.tsv','utilidade'),new TextEncoder().encode(learn.exportFlashcardsTsv(learn.makeFlashcards(L.passos,L.graph))),'text/tab-separated-values')},'secondary'),
  button('Flashcards JSON',async()=>{const learn=await load('aprender');download(utilityDownloadName('flashcards-aprender.json','utilidade'),new TextEncoder().encode(learn.exportFlashcardsJson(learn.makeFlashcards(L.passos,L.graph))),'application/json')},'secondary'),
  button('Flashcards cloze TSV',async()=>{const learn=await load('aprender');download(utilityDownloadName('flashcards-cloze.tsv','utilidade'),new TextEncoder().encode(learn.exportFlashcardsTsv(learn.makeClozeCards(L.passos))),'text/tab-separated-values')},'secondary'));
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
    download(utilityDownloadName(`resumo-1-pagina-${chapter.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.md`,'utilidade'),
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
    download(utilityDownloadName('mapa-grafo-atual.svg','utilidade'),new TextEncoder().encode(new XMLSerializer().serializeToString(clone)),'image/svg+xml');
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
 row.append(button('Exportar grafo',async()=>{const learn=await load('aprender');download(utilityDownloadName('grafo-aprendizado.json','utilidade'),new TextEncoder().encode(learn.exportGraph(L.graph)),'application/json')},'secondary'),
   button('Exportar cofre Obsidian (.zip)',()=>exportObsidian(),'secondary'),
   button('Exportar relatório visual (HTML)',()=>exportVisualReport(),'secondary'),
  button('Apagar grafo',async()=>{const learn=await load('aprender');await learn.graphStore.clear().catch(()=>{});await learn.sessionStore.clear().catch(()=>{});L.graph=learn.createGraph();L.session=null;render()},'secondary'));
 const importInput=el('input');importInput.type='file';importInput.accept='.json,application/json';
 importInput.onchange=async()=>{const file=importInput.files?.[0];if(!file)return;try{const learn=await load('aprender');L.graph=learn.mergeGraph(L.graph,learn.parseGraphImport(await file.text()));await saveGraph(learn);state.status='Grafo importado e juntado ao seu.'}catch(e){state.status=e.message}render()};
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
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{const l=await load('leitor');await l.openReader(file,mount,{onProgress:m=>{state.status=m;render()}});state.status='Livro aberto no leitor local.'}catch(e){state.status='Parou aqui: '+e.message}render()};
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
  download(utilityDownloadName('dicionario-do-livro.md','utilidade'),new TextEncoder().encode(leitura.dictionaryMarkdown(leitura.buildDictionary(project),{title:`Dicionário — ${project.pdfName||'livro'}`})),'text/markdown');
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
  // Mapa de saídas: HTML de impressão é o livro traduzido baixável;
  // passa pelo mesmo gate das outras entregas, sem rota paralela.
  api.assertProjectExportAllowed(project,{enforceExportGate:true});
  const chapters=state.chapters.length?state.chapters:api.splitChapters(api.translatedPages(project));
  const html=leitura.printHtml({title:(project.pdfName||'Livro traduzido').replace(/\.pdf$/i,''),chapters,gutterMm:state.gutterMm,duplex:true,lang:project.targetLanguage||state.target});
  // HTML de impressão é entrega: carimbo + prova física do formato
  // antes de abrir/baixar, mesma última porta dos outros formatos.
  const artifact={name:'livro-a4-frente-verso.html',data:new TextEncoder().encode(html),mime:'text/html'};
  api.stampDeliveredArtifacts(project,[artifact]);
  api.assertDeliveredExportFiles([artifact],1);
  if(!api.deliveredArtifactStamped(project,artifact))throw new Error('HTML de impressão barrado: carimbo do artefato não conferiu; nada foi aberto nem baixado.');
  return html;
 };
 row.append(button('Abrir para imprimir',async()=>{
   try{const html=await build();const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
   const win=open(url,'_blank');setTimeout(()=>URL.revokeObjectURL(url),60000);if(!win)download('livro-a4-frente-verso.html',new TextEncoder().encode(html),'text/html');
   state.status='Caderno A4 aberto: imprimir frente e verso, borda longa.'}catch(e){state.status='Parou aqui: '+e.message}render();
  }),
  button('Baixar HTML de impressão',async()=>{try{download('livro-a4-frente-verso.html',new TextEncoder().encode(await build()),'text/html')}catch(e){state.status='Parou aqui: '+e.message;render()}},'secondary'));
 card.append(row);
 return card;
}
function renderShareProjectCard(){
 const card=el('div',null,'card');
 card.append(el('strong','Backup/transferência do projeto — não é entrega'),
  el('small','Um arquivo só com livro, glossário, memória e biblioteca, para outra pessoa continuar de onde você parou. Não é livro pronto nem entrega. ⚠ Contém o texto do livro: compartilhe só com quem pode ler. Chave de API nunca entra.'));
 const row=el('div',null,'grid');
 row.append(button('Backup/transferência (.json) — não é entrega',async()=>{
   const leitura=await load('leitura'),m=await load('memoria');
   download('backup-transferencia-projeto-tradutor.json',new TextEncoder().encode(leitura.exportProjectBundle({
    project:state.project,memory:await m.memoryStore.list().catch(()=>[]),library:state.library,
    type:state.type||'livro',source:state.source,target:state.target,formats:state.formats,annotations:state.annotations})),'application/json');
   state.status='Backup/transferência baixado, sem chave. Não é entrega.';render();
  },'secondary'));
 const input=el('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;
  try{
   const leitura=await load('leitura'),m=await load('memoria'),api=await load('api');
   const bundle=leitura.parseProjectBundle(await file.text());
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
   download(utilityDownloadName('anotacoes-revisao.md','utilidade'),new TextEncoder().encode(leitura.annotationsMarkdown(state.annotations)),'text/markdown')},'secondary'),
  button('Exportar anotações (.json)',async()=>{const leitura=await load('leitura');
   download(utilityDownloadName('anotacoes-revisao.json','utilidade'),new TextEncoder().encode(leitura.exportAnnotations(state.annotations)),'application/json')},'secondary'));
 const input=el('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{const leitura=await load('leitura');
   const imported=leitura.parseAnnotationsImport(await file.text());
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
 const prog=el('progress');prog.max=Math.max(1,total);prog.value=Number.isFinite(progressTotal)?Math.max(0,Math.min(prog.max,progressTotal)):0;prog.setAttribute('aria-label','Progresso do projeto');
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
 memImport.onchange=async()=>{const file=memImport.files?.[0];if(!file)return;try{const m=await load('memoria');const segs=m.parseMemoryImport(await file.text());await m.memoryStore.saveAll(segs);state.memoryCount=(await m.memoryStore.list()).length;state.status=`Memória importada: ${segs.length} ${plural(segs.length,'trecho','trechos')}.`}catch(e){state.status=e.message}render()};
 mem.append(memRow,el('small','Importar memória exportada:'),memImport);
 const interopRow=el('div',null,'grid');
 interopRow.append(
  button('Exportar XLIFF',async()=>{const m=await load('memoria'),x=await load('interop');download('memoria.xlf',new TextEncoder().encode(x.exportXliff(await m.memoryStore.list(),{targetLang:state.target})),'application/xliff+xml')},'secondary'),
  button('Exportar TMX',async()=>{const m=await load('memoria'),x=await load('interop');download('memoria.tmx',new TextEncoder().encode(x.exportTmx(await m.memoryStore.list(),{targetLang:state.target})),'application/xml')},'secondary'),
  button('Exportar glossário TBX',async()=>{const x=await load('interop');download('glossario.tbx',new TextEncoder().encode(x.exportTbx(state.project?.glossary||[],{targetLang:state.target})),'application/xml')},'secondary'));
 const interopImport=el('input');interopImport.type='file';interopImport.accept='.xlf,.xliff,.tmx,.tbx,application/xml,text/xml';
 interopImport.onchange=async()=>{const file=interopImport.files?.[0];if(!file)return;try{const x=await load('interop'),m=await load('memoria');const parsed=x.parseInterop(file.name,await file.text());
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
   const wanted=state.formats.length?state.formats:['pdf'];
   const files=api.assertDeliveredExportFiles(await api.exportBookFormats(project,wanted,{...pdfExportOptions(),enforceExportGate:true}),wanted.length);
   // Grok-08: reexportar também passa pela última porta; sem carimbo
   // conferindo ou gate incompleto, nada baixa como entrega.
   if(!api.deliveredExportReady(project, files, wanted))throw new Error('Reexportação barrada na última porta: artefato sem carimbo conferindo ou entrega incompleta; nada foi baixado e o guardado não se perde.');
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
// Chave reserva opcional: só entra se a principal bater no limite (429).
const alternateOptions=()=>state.reserveKey||AI_PROVIDERS[state.reserveProvider]?.noKey?{alternate:{provider:state.reserveProvider,apiKey:state.reserveKey,endpoint:state.reserveEndpoint||undefined}}:{};
// Menu multilíngue (labs48): mora em Mais opções da primeira página,
// sem botão competindo com o amarelo. Um livro, línguas marcadas com
// busca no catálogo amplo (604) + campo livre, estimativa por língua
// e total ao vivo, fila sequencial com
// parar/retomar e UM ZIP com um PDF por língua + relatório. O motor
// (catálogo, estimativa, fila, ZIP) é assets/multilingue.js, preguiçoso:
// só carrega quando o menu abre. Seleção fica guardada neste aparelho
// (códigos, nunca chave nem livro); prontas de sessão anterior
// constam no registro leve da fila (IndexedDB), como no bulk.
const multi=(()=>{const saved=(()=>{try{return JSON.parse(localStorage.getItem('tradutor-multilingue-v1')||'{}')}catch{return{}}})();
 return{open:false,query:'',selected:new Set(saved.selected||[]),
  free:Array.isArray(saved.free)?saved.free:[],redo:false,mod:null,cache:null,cacheKey:'',
  loading:false,running:false,dom:null,results:[],donePdfs:new Map(),statusNote:'',log:[],startedAt:0,timer:null,doneUnits:0,totalUnits:0,langStartedAt:0,langDoneUnits:0,langTotalUnits:0,tokensSoFar:0,preview:null,previewOpen:false,terminalOpen:true,output:'zip',lighten:'off',grayscale:false,use:''}})();
function saveMultiSelection(){try{localStorage.setItem('tradutor-multilingue-v1',
 JSON.stringify({selected:[...multi.selected],free:multi.free}))}catch{}}
const multiCatalog=()=>multi.mod?[...multi.mod.WORLD_LANGUAGES,...multi.free.filter(f=>!multi.mod.WORLD_LANGUAGES.some(l=>l.code===f.code))]:[];
const multiLang=code=>multiCatalog().find(l=>l.code===code);
const multiBookFile=()=>state.files.find(x=>x.role==='traduzir')?.file||null;
const multiGlossaryMatches=lang=>{if(!lang||!multi.mod)return false;
 const norm=multi.mod.normalizeSearch,target=norm(state.target);
 return [lang.ptName,lang.name,lang.code,multi.mod.promptLanguageName(lang)].some(v=>norm(v)===target)};
function multiRowEstimate(lang){
 if(!multi.cache||!multi.mod)return null;
 const base=multiGlossaryMatches(lang)&&multi.cache.baseGlossary?multi.cache.baseGlossary:multi.cache.base;
 return multi.mod.languageEstimate(base,null);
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
  const ocrCandidates=api.wholePageOcrPageNumbers?api.wholePageOcrPageNumbers(pages,d.layoutPages):scanned; // 1.1.124 página inteira
  if(ocrCandidates.length&&(pages.every(t=>String(t||'').trim().length<20)||ocrCandidates.length>scanned.length)){
   if(forRun&&state.ocrScanned){
    state.status=`OCR da página inteira de ${ocrCandidates.length} páginas — pode levar minutos, página a página neste aparelho…`;render();
    const {ocrScannedPdfPages}=await load('manga');
    const results=await ocrScannedPdfPages(file,{pageNumbers:ocrCandidates,sourceLanguage:state.source,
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
   baseGlossary:projectGlossary?api.estimateBookTranslation(projectGlossary,estOpts):null};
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
  :!file?'Falta o livro: faça o upload do PDF na tela principal para ver a estimativa. Sem livro, sem estimativa fingida.'
  :!/\.pdf$/i.test(file.name)?'Várias línguas é para livro em PDF. Mangá, comic e legenda seguem pelo botão amarelo, uma língua por vez.'
  :multi.cache?(hasKey
    ?`Livro lido: ${multi.cache.pages.length} páginas, ${multi.cache.parts.length} partes. Marque as línguas e confira o total antes de traduzir.`
    :`Livro lido: ${multi.cache.pages.length} páginas, ${multi.cache.parts.length} partes. Marque as línguas e confira o total antes de traduzir. Falta sua chave de API na tela principal: a estimativa aparece, mas traduzir precisa da chave (fica só nesta aba).`)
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
  row.box.disabled=multi.running;
 }
 if(dom.sizeNote&&mod&&multi.cache&&multi.selected.size){
  const est=mod.estimateSinglePdf({pages:multi.cache.pages.length,languages:multi.selected.size,
   fileBytes:file?.size||0,lighten:multi.lighten});
  dom.sizeNote.textContent=(multi.output==='single'
   ?`PDF único estimado: ≈ ${est.totalPages} páginas, ${(est.sizeRange.min/1048576).toFixed(1)}–${(est.sizeRange.max/1048576).toFixed(1)} MB. `
   :`ZIP estimado com ${multi.selected.size} PDFs. `)
   +(est.warning?est.warning+' ':'')
   +(multi.lighten!=='off'?'Tratamento local neste aparelho, sem mandar arquivo pra servidor; tamanho antes/depois vai no relatório.':'');
 }else if(dom.sizeNote)dom.sizeNote.textContent='';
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
   else multi.selected.delete(lang.code)
   saveMultiSelection();paintMulti()};
  const name=noTranslate(el('span',`${lang.ptName} (${lang.code})${lang.project?' · 37':''}${lang.free?' · livre':''}`));
  const est=el('small',null,'multi-est');
  label.append(box,name,est);
  row.append(label);
  dom.rows.push({lang,box,est});
  return row;
 });
 dom.list.replaceChildren(...nodes);
 dom.showing.textContent=`Mostrando ${visible.length} de ${found.length} línguas — refine a busca. Marcadas fora da busca continuam valendo no total.`;
 paintMulti();
}
function renderMultiMenu(){
 const box=el('details',null,'more-options multi-menu');
 box.open=multi.open;
 box.append(el('summary','Traduzir em várias línguas — ZIP com um PDF por língua, ou um PDF só com todas'));
 const body=el('div',null,'multi-body');
 body.append(
  el('small','604 línguas é o livro 604 vezes: o tempo e os tokens estimados aparecem antes, e nada é gasto até apertar traduzir. / 604 languages is the book 604 times: estimated time and tokens show first, nothing is spent until you press translate.'),
  el('small','Marque as línguas (busque por nome ou código), veja a estimativa de tokens de cada uma e o total antes de gastar a chave, e baixe um ZIP só, com um PDF diagramado por língua e o relatório.'),
  el('small','Qualidade varia por língua e pela IA da sua chave. Tradução sem revisão de falante é experimental — confira antes de publicar.'),
  el('small',`Catálogo com ${multi.mod?.WORLD_LANGUAGES?.length ?? 604} línguas selecionáveis (37 do projeto no topo; depois ISO 639 e línguas indígenas, regionais e históricas). Não achou? Adicione qualquer outra no campo livre.`),
  el('small','O glossário das referências vale só para a língua dele (a do item 4); nas outras, a tradução vai sem glossário forçado, para não impor termo de outra língua.'),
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
  else multi.selected.clear()
  saveMultiSelection();paintMulti()};
 allLabel.append(allBox,document.createTextNode('Todas as línguas'));
 const bulk=el('div',null,'grid');
 bulk.append(allLabel,
  button('Nenhuma',()=>{multi.selected.clear();saveMultiSelection();paintMulti()},'secondary'))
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
 const outLabel=el('label');const outBox=el('input');outBox.type='checkbox';
 outBox.checked=multi.output==='single';
 outBox.setAttribute('aria-label','Um PDF só com todas as línguas');
 outBox.onchange=()=>{multi.output=outBox.checked?'single':'zip';paintMulti()};
 outLabel.append(outBox,document.createTextNode(' Um PDF só com todas as línguas (divisória e marcador por língua; sem marcar, ZIP com um PDF por língua)'));
 const lightSel=selectWithOptions('select',[['off','Não tratar o arquivo'],['leve','Deixar leve: texto selecionável, ganho pequeno'],['equilibrado','Deixar equilibrado: página vira imagem'],['bemleve','Deixar bem leve: imagem menor, texto não selecionável']]);
 lightSel.value=multi.lighten;lightSel.setAttribute('aria-label','Deixar bem leve');
 lightSel.onchange=()=>{multi.lighten=lightSel.value;paintMulti()};
 const grayLabel=el('label');const grayBox=el('input');grayBox.type='checkbox';grayBox.checked=multi.grayscale;
 grayBox.setAttribute('aria-label','Tons de cinza');
 grayBox.onchange=()=>multi.grayscale=grayBox.checked;
 grayLabel.append(grayBox,document.createTextNode(' Tons de cinza (perde a cor, ganha leveza)'));
 const useInput=el('input');useInput.placeholder='Uso declarado (ex.: mandar no WhatsApp, imprimir) — recomendação local, sem gastar IA';
 useInput.setAttribute('aria-label','Uso declarado para recomendar o nível de leveza');
 useInput.oninput=debounce(async()=>{multi.use=useInput.value;const mod=await ensureMultiModule();
  if(multi.use.trim()){multi.lighten=mod.lightenLevelForUse(multi.use);lightSel.value=multi.lighten;
   multi.statusNote='Nível recomendado pela regra local a partir do uso: '+multi.lighten+'. Quem comprime é o tratamento neste aparelho, não a IA — nenhuma chamada foi gasta.';}
  paintMulti()},200);
 const sizeNote=el('small',null,'multi-size');sizeNote.setAttribute('aria-live','polite');
 const explain1=el('small','Um PDF só com todas as línguas é prático para mandar um arquivo só, mas pode ficar gigante: é o livro inteiro repetido em cada língua. A estimativa de páginas e tamanho aparece aqui em cima antes de traduzir. Se ficar grande demais para o aparelho, o programa baixa o ZIP com um PDF por língua — nenhuma tradução se perde. / One PDF with every language is handy, but it can get huge: it is the whole book repeated per language. The page/size estimate shows above before translating; if it is too big for the device, you get the ZIP instead and nothing is lost.');
 const explain2=el('small','“Deixar bem leve” trata o arquivo aqui mesmo, neste aparelho: o PDF não sai daqui e quem comprime é o tratamento local, não a IA. Leve mantém o texto selecionável; equilibrado e bem leve transformam a página em imagem menor. Leve demais borra a arte e o detalhe fino — a meta é qualidade boa para ler e imprimir, então se borrar, volte um nível. O tamanho antes/depois aparece no registro e no relatório. / “Make it light” treats the file right here on this device; nothing leaves it, and local treatment does the compressing, not the AI. Too light blurs the art — good reading/printing quality is the goal, so go back one level if it blurs. Before/after size shows in the log and report.');
 const runBtn=button('Traduzir nas línguas marcadas e baixar',()=>startMulti());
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
 terminalBox.append(el('small','Terminal local: logs reais do trabalho neste aparelho (língua, parte, glossário, auditoria, correção, tokens, erros e retomadas). Visual de terminal, encenação local — nada sai daqui além das chamadas à sua IA.'),
  terminal);
 const previewBox=el('div',null,'multi-preview-box');
 const preview=el('div',null,'multi-preview');
 previewBox.append(preview);
 panelBtns.append(
  button('Mostrar/ocultar terminal',()=>{multi.terminalOpen=!multi.terminalOpen;paintMultiPreview()},'secondary'),
  button('Mostrar/ocultar prévia da página',()=>{multi.previewOpen=!multi.previewOpen;paintMultiPreview()},'secondary'));
 panel.append(el('strong','IA trabalhando ao vivo'),timer,panelBtns,terminalBox,previewBox);
 body.append(status,total,outLabel,lightSel,grayLabel,useInput,sizeNote,search,bulk,freeRow,redoLabel,list,showing,runBtn,stopBtn,panel,moreOptions('Como funciona: PDF único, deixar bem leve e passo a passo',explain1,explain2,el('small','Passo a passo: suba o PDF e cole sua chave na tela principal, marque as línguas aqui, confira a estimativa, escolha ZIP ou PDF único e aperte traduzir. / Step by step: upload the PDF and paste your key on the main screen, tick languages here, check the estimate, choose ZIP or single PDF, press translate.')));
 box.append(body);
 multi.dom={root:box,status,total,list,showing,allBox,runBtn,stopBtn,rows:[],timer,terminal,terminalBox,preview,previewBox,sizeNote,outBox,lightSel};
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
async function startMulti(){
 if(multi.running||state.starting){showStatus('Já estou traduzindo — espera terminar, não precisa apertar de novo.');return}
 const file=multiBookFile();
 if(!file){multi.statusNote='Falta o livro: faça o upload do PDF na tela principal para ver a estimativa. Sem livro, sem estimativa fingida.';paintMulti();return}
 if(!/\.pdf$/i.test(file.name)){multi.statusNote='Várias línguas é para livro em PDF. Mangá, comic e legenda seguem pelo botão amarelo, uma língua por vez.';paintMulti();return}
 if(!multi.selected.size){multi.statusNote='Marque pelo menos uma língua para traduzir.';paintMulti();return}
 if(state.localOnly&&!AI_PROVIDERS[state.provider]?.noKey){multi.statusNote='Só local ligado: várias línguas chamam a IA em cada língua, e a IA escolhida é online — nada foi enviado. Use IA local ou desmarque “só local”.';paintMulti();return}
 if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){multi.statusNote='Falta sua chave de API na tela principal: a estimativa aparece, mas traduzir precisa da chave (fica só nesta aba).';paintMulti();return}
 if(!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira.');return}
 if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave.`);return}
 multi.running=true;state.starting=true;state.abort=new AbortController();multi.statusNote='';multi.previewOpen=true;
 state.progress=1;renderTopProgress();paintMulti();paintMultiPreview();
 try{
  const [api,mod,fila,memoria]=await Promise.all([load('api'),ensureMultiModule(),load('fila'),load('memoria')]);
  const cache=await ensureMultiEstimate(true);
  if(!cache)throw new Error(multi.statusNote||'Não consegui ler o livro.');
  const catalog=multiCatalog();
  const langs=catalog.filter(l=>multi.selected.has(l.code));
  const doneIds=autoSaveOff(localStorage)||multi.redo?new Set()
   :await fila.queueStore.doneIds('multilingue').catch(()=>new Set());
  const fp=await fila.queueFingerprint([file]);
  const items=langs.map(lang=>({lang,fingerprint:fp,
   id:fp?fila.queueId('multilingue',`${file.name}|${lang.code}`,file.size,fp)
    :`sessao-multilingue-${lang.code}`,
   estimate:multiRowEstimate(lang)}));
  const alreadyDone=items.filter(i=>doneIds.has(i.id)&&!multi.donePdfs.has(i.id));
  if(alreadyDone.length)multi.statusNote=`Neste aparelho já constam ${alreadyDone.length} línguas prontas deste livro (registro leve). Se o ZIP delas já baixou, retomar traduz só as faltantes e o ZIP novo traz só as novas, com o relatório completo.`;
  const segments=await memoria.memoryStore.list().catch(()=>[]);
  let lastRender=0;
  multi.startedAt=Date.now();multi.doneUnits=0;multi.tokensSoFar=0;
  multi.totalUnits=items.length*cache.parts.length;
  multi.log=[];
  multiLog(`começando: ${items.length} línguas = o livro ${items.length} vezes, ${cache.pages.length} páginas, ${cache.parts.length} partes por língua; o tempo é o da sua IA respondendo, 2 línguas por vez sem passar de 2 chamadas juntas`);
  if(alreadyDone.length)multiLog(`retomada: ${alreadyDone.length} línguas já prontas neste aparelho serão puladas (registro leve)`);
  clearInterval(multi.timer);
  multi.timer=setInterval(paintMultiTimer,a11y.movimento?5000:1000);
  paintMultiTimer();
  const queue=await mod.runMultiQueue(items,async item=>{
   if(multi.donePdfs.has(item.id))return multi.donePdfs.get(item.id);
   const targetName=mod.promptLanguageName(item.lang);
   const glossary=multiGlossaryMatches(item.lang)?cache.glossary:[];
   multi.langStartedAt=Date.now();multi.langDoneUnits=0;multi.langTotalUnits=cache.parts.length;
   multiLog(`${item.lang.ptName} (${item.lang.code}): começando; glossário ${glossary.length?`com ${glossary.length} termos das referências`:'não aplicado nesta língua'}`);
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
    ...alternateOptions(),
    sourceLanguage:state.source,targetLanguage:targetName,formats:['pdf'],concurrency:items.length>1?1:2,...pdfExportOptions(),
    onProgress:({part,total,phase,round,issues,status})=>{
     const bp=project.parts[part-1];
     if(phase==='auditando')multiLog(`${item.lang.code}: auditoria de glossário e concordância em todas as partes`);
     else if(phase==='loop')multiLog(`${item.lang.code}: loop corrigindo a parte ${part} (rodada ${round}, ${issues} problemas)`);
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
     if(phase==='sem-correcao')multiLog(`${item.lang.code}: auditoria aprovada — nenhuma correção foi necessária (sem gastar chamada)`);
     const now=Date.now();
     if(now-lastRender>800){lastRender=now;
      // Sem render() aqui: recriar a tela fechava o menu e desligava
      // a prévia do DOM (campo: "a prévia não funciona" no Android).
      state.status=`Várias línguas: ${item.lang.ptName} (${item.lang.code}) — parte ${part} de ${total}…`;renderTopProgress();paintMultiTimer()}}});
   const outputChars=project.parts.reduce((n,p)=>n+String(p.translation||'').length,0);
   const actual=mod.actualFromChars({inputChars,outputChars,
    calls:pendingParts.length+(result.loop?.aiCalls||0)});
   actual.note='chamadas registradas = partes traduzidas + correções do loop; tentativas de rede podem somar, e a fatura é da empresa da IA';
   const out={pdfBytes:result.pdfBytes,actual,delivery:result.delivery,pdfPages:project.pdfReal?.pages||0};
   multi.donePdfs.set(item.id,out);
   // 403: markDone/memória só depois do download real do ZIP/PDF
   // (baixarCarimbado); antes, falha de outra língua marcava pronta
   // língua nunca baixada e o Retomar pulava.
   (multi.pendingDone ||= []).push({item,project,targetName,pages:cache.pages.length});
   return out;
  },{signal:state.abort.signal,doneIds,concurrency:items.length>1?2:1,
   onProgress:({phase,index,total,item,done,failed})=>{
    if(phase==='pronta')multiLog(`${item.lang.code}: PDF gerado e guardado para o ZIP (${done} de ${total})`);
    if(phase==='falhou')multiLog(`${item.lang.code}: falhou ou parou — motivo no relatório; as outras línguas continuam`);
    state.progress=Math.max(1,Math.round((done+failed)/total*100));
    state.status=`Várias línguas: ${index} de ${total} (${item.lang.ptName}) — ${done} prontas, ${failed} com falha…`;
    const now=Date.now();if(now-lastRender>800||done+failed>=total){lastRender=now;renderTopProgress();paintMulti()}
   }});
  const rows=items.map(item=>{
   const doneEntry=queue.done.find(d=>d.item.id===item.id);
   const failedEntry=queue.failed.find(f=>f.item.id===item.id);
   const skipped=queue.skipped.some(s=>s.id===item.id);
   return{lang:item.lang,estimate:item.estimate,
    status:doneEntry?'pronta':skipped?'pronta antes neste aparelho (PDF já baixado em ZIP anterior; não vai neste ZIP)':'faltante',
    reason:failedEntry?.reason||'',
    file:doneEntry?mod.pdfFileName(file.name,item.lang):'',
    actual:doneEntry?.result?.actual||null};
  });
  let report=mod.multiReport({bookName:file.name,rows});
  const base=file.name.replace(/\.pdf$/i,'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'livro';
  // Deixar bem leve: tratamento local, página por página, antes de
  // montar a saída. Quem comprime é este aparelho, não a IA.
  if(multi.lighten!=='off'&&queue.done.length){
   const cdn=await load('cdn');const pdfLib=await cdn.loadPdfLib();
   let pdfjs=null,doc=null;
   const renderFor=async bytes=>{if(!pdfjs)pdfjs=await cdn.loadPdfJs();
    try{await doc?.destroy()}catch{}
    doc=await pdfjs.getDocument({data:bytes.slice()}).promise;
    return async(i,{quality,grayscale,maxWidth})=>{
     const page=await doc.getPage(i+1);
     const base=page.getViewport({scale:1});
     const scale=Math.min(2,0.6+quality*1.2,maxWidth?maxWidth/base.width:2);
     const viewport=page.getViewport({scale});
     const canvas=document.createElement('canvas');
     canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
     const ctx=canvas.getContext('2d');
     await page.render({canvasContext:ctx,viewport}).promise;
     if(grayscale){const img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data;
      for(let k=0;k<d.length;k+=4){const g=0.299*d[k]+0.587*d[k+1]+0.114*d[k+2];d[k]=d[k+1]=d[k+2]=g;}
      ctx.putImageData(img,0,0);}
     const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));
     canvas.width=canvas.height=0;
     return{bytes:new Uint8Array(await blob.arrayBuffer())};};};
   for(const entry of queue.done){
    const renderPage=multi.lighten==='leve'?null:await renderFor(entry.result.pdfBytes);
    const r=await mod.lightenPdf(pdfLib,entry.result.pdfBytes,{level:multi.lighten,
     grayscale:multi.grayscale,renderPage,signal:state.abort.signal,
     targetBytes:multi.lighten==='bemleve'?20*1024*1024:0,
     onBatch:b=>{if(b.state==='respiro-termico')multiLog(`${entry.item.lang.code}: respiro-termico (${b.reason}) — ${b.done} de ${b.total} páginas prontas, lote de ${b.elapsedMs} ms, próximo lote ${b.nextBatchSize} páginas, pausa ${b.pauseMs} ms para o aparelho descansar`);}});
    if(entry.result.pdfPages&&r.pages!==entry.result.pdfPages)throw new Error(`Clarear mudou as páginas (${entry.result.pdfPages} -> ${r.pages}); nada foi baixado como pronto.`);
    entry.result.pdfBytes=r.bytes;
    multiLog(`${entry.item.lang.code}: leve ${r.level} ${(r.before/1048576).toFixed(2)} MB -> ${(r.after/1048576).toFixed(2)} MB${r.budget?.kbPerPage?`; ${r.budget.kbPerPage}KB/pg meta${Math.round(r.budget.targetBytes/1048576)}MB ${r.widthUsed}px q${Number(r.qualityUsed).toFixed(2)}`:''}; ${r.loss}${r.note?' · '+r.note:''}`);
    report+=`\n- ${entry.item.lang.code}: tratamento ${r.level} ${(r.before/1048576).toFixed(2)} MB -> ${(r.after/1048576).toFixed(2)} MB; ${r.loss}${r.note?' · '+r.note:''}`;
   }
  }
  const estSingle=mod.estimateSinglePdf({pages:cache.pages.length,languages:queue.done.length,
   fileBytes:file.size,lighten:multi.lighten});
  if(multi.output==='single'&&queue.done.length&&estSingle.sizeBytes>500*1024*1024){
   multiLog(`PDF único estimado em ${(estSingle.sizeBytes/1048576).toFixed(0)} MB (${estSingle.totalPages} páginas): não cabe com segurança neste aparelho. Baixando o ZIP com um PDF por língua; as traduções prontas não se perdem.`);
   multi.output='zip';
  }
  let multiEntregaBarrada=false;
  const baixarCarimbado=async(name,bytes,type)=>{
   const api=await load('api');
   const out={name,data:bytes,failed:queue.failed.length};
   api.stampDeliveredArtifacts(out,[out]);
   api.assertDeliveredExportFiles([out],1);
   const decision=api.finalReadyDecision({outs:[out],failures:queue.failed});
   if(!decision.ready){multiEntregaBarrada=true;
    multiLog(`Entrega multilíngue barrada, não baixei: ${decision.reasons?.join('; ')||'incompleta'}. Guardado fica; diagnóstico separado, sem selo.`);
    return false;}
   download(name,bytes,type);
   if(!autoSaveOff(localStorage))for(const p of multi.pendingDone||[]){
    if(p.item.fingerprint)await fila.queueStore.markDone({id:p.item.id,kind:'multilingue',title:`${file.name} ${p.item.lang.code}`,pages:p.pages,fingerprint:p.item.fingerprint}).catch(()=>{});
    await memoria.memoryStore.saveAll(memoria.segmentsFromProject(p.project,p.targetName)).catch(()=>{});
   }
   multi.pendingDone=[];
   return true;
  };
  if(multi.output==='single'&&queue.done.length){
   try{
    const cdn=await load('cdn');const pdfLib=await cdn.loadPdfLib();
    // Nome de língua fora do WinAnsi: fonte Unicode embutida (Noto +
    // fontkit do projeto), só nesta hora; falhar aqui não derruba o
    // PDF único — a divisória ancora no código da língua.
    const needsUni=queue.done.some(({item})=>cdn.needsUnicodeFont(item.lang.ptName||item.lang.name))||cdn.needsUnicodeFont(file.name);
    const [fontkit,unicodeFonts]=needsUni
     ? await Promise.all([cdn.loadFontkit().catch(()=>null),cdn.loadUnicodeFonts(queue.done.map(({item})=>item.lang.ptName||item.lang.name).join(' ')+file.name).catch(()=>null)])
     : [null,null];
    const single=await mod.buildSinglePdf(pdfLib,{bookName:file.name,done:queue.done,report,fontkit,unicodeFonts,
     signal:state.abort.signal,
     onProgress:({lang,pages})=>multiLog(`${lang}: entrou no PDF único (${pages} páginas até aqui)`)});
    const pdfName=`${base}-todas-as-linguas.pdf`;
    multiLog(`PDF único montado: ${single.pages} páginas, ${single.bookmarks} marcadores, ${(single.bytes.length/1048576).toFixed(2)} MB; baixando ${pdfName}`);
    if(single.anchoredDividers?.length)multiLog(`Divisória sem fonte que cubra o nome (${single.anchoredDividers.join(', ')}): saiu o código da língua como âncora, sem ?????; nome original fica no relatório.`);
    if(await baixarCarimbado(pdfName,single.bytes,'application/pdf')){
     multi.donePdfs.clear(); // libera os pdfBytes da aba assim que sai
     stats('exportou',{tipo:'livro',formato:'pdf-unico-multilingue'});
    }
   }catch(e){
    // F02: só tamanho reconhecido vira ZIP. Gate, integridade,
    // abort e erro desconhecido bloqueiam: 0 download, guardado fica.
    if(e.code==='single-pdf-too-large'){
     multiLog(`PDF único não coube aqui (${e.message}). Baixando o ZIP com um PDF por língua; nada se perdeu.`);
     const {zipBytes}=mod.buildMultiZip({bookName:file.name,done:queue.done,report});
     if(await baixarCarimbado(`${base}-varias-linguas.zip`,zipBytes,'application/zip')){
      multi.donePdfs.clear();
      stats('exportou',{tipo:'livro',formato:'zip-multilingue'});
     }
    }else{multiEntregaBarrada=true;
     multiLog(`Entrega multilíngue barrada, não baixei: ${e.message}. Guardado fica; diagnóstico separado, sem selo.`);}
   }
  }else{
   const {zipBytes}=mod.buildMultiZip({bookName:file.name,done:queue.done,report});
   const zipName=`${base}-varias-linguas.zip`;
   multiLog(`ZIP montado: ${queue.done.length} PDFs + relatório estimativa × gasto; baixando ${zipName}`);
   if(await baixarCarimbado(zipName,zipBytes,'application/zip')){
    multi.donePdfs.clear(); // libera os pdfBytes da aba assim que o ZIP sai
    stats('exportou',{tipo:'livro',formato:'zip-multilingue'});
   }
  }
  state.progress=(multiEntregaBarrada||queue.stopped||queue.failed.length)?99:100;
  const failedCount=queue.failed.filter(f=>f.reason!=='parado pela pessoa').length;
  if(cache.ocrNote)multiLog(cache.ocrNote.trim());
  state.status=multiEntregaBarrada
   ?`Parcial — entrega multilíngue barrada, não baixei: ${queue.done.length} de ${items.length} línguas prontas ficam guardadas nesta sessão; diagnóstico separado, sem selo. Aperte traduzir de novo para retomar só as que faltam.`
   :queue.stopped
   ?`Parado: ${queue.done.length} prontas guardadas nesta sessão. Aperte traduzir de novo para retomar só as que faltam, sem gastar de novo nas prontas.`
   :`Baixado: ${queue.done.length} de ${items.length} línguas prontas (${failedCount} com falha no relatório, ${queue.skipped.length} já prontas puladas), com o relatório estimativa × gasto.`;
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
 const pct=Number.isFinite(Number(state.progress))?Math.max(0,Math.min(100,Math.round(Number(state.progress)))):0;
 top.hidden=!(state.starting||pct>0);
 top.querySelector('progress').value=pct;
 top.querySelector('small').textContent=pct?`${pct}%`:'';const sw=top.querySelector('#stop-work');if(sw)sw.hidden=!state.starting;
}
function render(){
 const dlg=$('dialogue'),scrollTop=dlg.scrollTop; // cena nova não reseta o scroll
 renderUploads();renderTopProgress();
 if(storySkin){film?.setScene(state.scene);const goat=$('goat');goat.alt=ALTS[state.scene];
  $('speaker').textContent=t('speaker'+(state.scene+1),SPEAKERS[state.scene]);
  $('text').textContent=t('scene'+(state.scene+1),scenes[state.scene])}
 else{$('speaker').textContent=state.scene===0?'Tradutor de Livros RPG':`Tradutor de Livros RPG · ${state.scene+1}/5`;
  $('text').textContent=t('u'+(state.scene+1),['Coloca o arquivo, cola a chave, escolhe a língua e aperta o botão: sai traduzido.','Cole a sua chave: a empresa é detectada pelo formato, sem seletor. Login é opcional; a chave só entra para automatizar e fica só na aba.','Envie os arquivos e marque Traduzir ou Referência.','Escolha as línguas.','Confira, exporte ou comece a aprender.'][state.scene])}$('back').textContent=t('back','Voltar');
 $('back').disabled=state.scene===0;$('next').hidden=state.scene===0;
 $('next').textContent=state.scene===4?(state.type==='aprender'?t('startLearn','Começar a aprender'):t('lucky','Estou com sorte')):(storySkin?t('next','Próxima página'):t('resume','Continuar'));
 const c=$('controls');c.replaceChildren();if(state.scene>0)c.append(el('small',HELP[state.scene],'help-line'));
 if(state.status){const st=el('div',explainStatus(renderStatusCardText({status:state.status,ready:state.statusReady===true,progress:state.progress})),'card status-card');st.setAttribute('role','status');st.setAttribute('aria-live','polite');c.append(st)}
 if(state.scene===0){
  // Caminho único: upload + chave + língua + um botão amarelo, e o
  // livro sai na outra língua. Tipo, exemplo e o resto: Mais opções.
  const card=el('div',null,'card main-card');
  const input=el('input');input.type='file';input.multiple=true;
  input.accept='application/pdf,.md,.txt,.cbz,.zip,.cbr,.rar,.cb7,.7z,.cbt,.tar,.tgz,.tar.gz,.tar.bz2,.tar.xz,.tar.zst,image/png,image/jpeg,image/webp,.srt,.vtt,.ass,.ssa,'+REFERENCE_ACCEPT;
  input.setAttribute('aria-label','Upload do livro e das referências');
  input.onchange=()=>{state.files.push(...[...input.files].map((file,i)=>({file,role:state.files.some(x=>x.role==='traduzir')||i?'referencia':'traduzir'})));
   const main=state.files.find(x=>x.role==='traduzir')?.file;
   if(main)state.type=isSubtitleFile(main)?'legenda':isMangaFile(main)&&!/\.pdf$/i.test(main.name)?'manga':'livro';
   render()};
  // Pasta inteira de uma vez (400–600 imagens): tudo entra como
  // Traduzir, em ordem natural, e anda em lotes de 60 páginas.
  const folderInput=el('input');folderInput.type='file';folderInput.multiple=true;
  folderInput.setAttribute('webkitdirectory','');folderInput.setAttribute('directory','');
  folderInput.setAttribute('aria-label','Selecionar tudo da pasta');
  folderInput.onchange=()=>{const files=[...folderInput.files]
    .sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,undefined,{numeric:true}));
   if(!files.length)return;
   state.files.push(...files.map(file=>({file,role:'traduzir'})));
   const [main]=files;
   state.type=isSubtitleFile(main)?'legenda':isMangaFile(main)&&!/\.pdf$/i.test(main.name)?'manga':'livro';
   state.status=`Pasta inteira: ${files.length} arquivos entraram para traduzir, em ordem. Anda em lotes, sem segurar tudo na memória.`;
   render()};
  const refInput=el('input');refInput.type='file';refInput.multiple=true;
  refInput.accept=REFERENCE_ACCEPT;
  refInput.setAttribute('aria-label','Upload do glossário e das referências');
  refInput.onchange=()=>{state.files.push(...[...refInput.files].map(file=>({file,role:'referencia'})));render()};
  const[key,keyStatus]=apiKeyField(state.apiKeyRaw||state.apiKey,'Sua chave de API (a empresa é detectada sozinha)',(v,id,raw)=>{const was=state.provider;state.endpoint=localEndpoint(raw??v);state.apiKey=AI_PROVIDERS[id]?.noKey?'':v;state.apiKeyRaw=raw??v;state.provider=id||'';if(id&&(v.length>=8||AI_PROVIDERS[id]?.noKey))if(!!AI_PROVIDERS[was]?.needsProjectId!==!!AI_PROVIDERS[id]?.needsProjectId)render();paintMulti()});
  const project=el('input');project.autocomplete='off';project.spellcheck=false;
  project.placeholder=AI_PROVIDERS[state.provider]?.projectLabel||'Project ID / Account ID';project.value=state.watsonProjectId;project.oninput=()=>state.watsonProjectId=project.value.trim();
  project.setAttribute('aria-label',project.placeholder);
  const[reserveKey,reserveStatus]=apiKeyField(state.reserveKeyRaw||state.reserveKey,'Chave reserva (opcional — só se a principal bater no limite)',(v,id,raw)=>{state.reserveEndpoint=localEndpoint(raw??v);state.reserveKey=AI_PROVIDERS[id]?.noKey?'':v;state.reserveKeyRaw=raw??v;state.reserveProvider=id||''});
  const target=el('input');target.value=state.target;target.setAttribute('list','languages');
  target.setAttribute('aria-label','Língua da tradução');target.oninput=()=>{state.target=target.value;paintMulti()};
  const goBtn=button('Traduzir — o livro sai na outra língua',()=>{
   if(!state.files.some(x=>x.role==='traduzir')){showStatus('Falta o livro: faça o upload aqui em cima.');return}
   if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Falta sua chave de API: cole aqui em cima. Ela fica só nesta aba e automatiza a tradução inteira.');return}
   if(!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira (Gemini, Claude, ChatGPT, NVIDIA, Groq, OpenRouter, DeepSeek, Mistral, xAI, IBM Watson, Cerebras, SambaNova, GitHub Models, Cloudflare ou Hugging Face). Formato ambíguo: cole com prefixo, ex. sambanova:CHAVE ou cloudflare:CHAVE.');return}
   if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave. Chave e esse código ficam só nesta aba.`);return}
   if(!state.type)state.type='livro';
   go(4);start();
  });
  const refBox=moreOptions('Carga de treinamento e chave reserva (opcional)',
   el('small','Carga de treinamento: referências, glossário e pares bilíngues — a qualidade vem daqui, o termo é copiado da referência e uniformizado (transliterado quando a língua pede). Sem carga sua, fontes abertas da comunidade (SRD, glossário público, Wikipédia) entram abaixo do livro oficial e da sua referência, com procedência dita.'),refInput,
   el('small','Biblioteca em par: mesmo livro nos dois idiomas, marcado Par: original / Par: traduzido na barra de uploads, vira memória e glossário.'),
   el('small','Sem chave? Crie uma grátis (Gemini, Groq ou OpenRouter — confira o limite), veja o exemplo sem chave em Mais opções, cole o prompt na IA que você já usa, ou use Ollama local. Sem chave pública aqui: em site estático ela ficaria visível e copiável.'),el('small','Chave reserva (opcional): outra chave, empresa detectada pelo formato, só nesta aba — entra só se a principal bater no limite.'),reserveKey,reserveStatus);
  refBox.open=state.files.some(x=>x.role==='referencia'||x.role.startsWith('par-'));
  goBtn.className='primary-action';
  card.append(el('small','1. Arquivo'),input,
   el('small','Ou a pasta inteira de uma vez (selecionar tudo):'),folderInput,
   el('small','2. Sua chave (empresa detectada pelo formato; fica só nesta aba)'),key,keyStatus,...(AI_PROVIDERS[state.provider]?.needsProjectId?[el('small',AI_PROVIDERS[state.provider].projectLabel+' — junto da chave, só nesta aba'),project]:[]),
   el('small','3. Língua da tradução'),target,goBtn,
   el('small','Ele traduz tudo sozinho — audita, corrige e baixa o livro diagramado. O tempo é o da sua IA respondendo.'),refBox);
  const grid=el('div',null,'grid');for(const [id,ty] of Object.entries(TYPES)){const b=button(t({livro:'typeBook',manga:'typeManga',comic:'typeComic',legenda:'typeSubs',aprender:'typeLearn'}[id],ty.label),()=>{state.type=id;stats('tipo',{tipo:id});go(1)},'secondary');b.title=ty.hint;b.setAttribute('aria-label',`${b.textContent} — ${ty.hint}`);grid.append(b)}
  async function revisorCognatos(){if(!state.project?.parts?.length){showStatus('Revisor: traduza um livro ou carregue um projeto primeiro — sem projeto não invento miolo nem capa.');return}try{const f=await load('fase6');const texto=(state.project?.parts||[]).map(p=>p.translation||'').join('\n');const fonte=(state.project?.parts||[]).map(p=>p.source||'').join('\n');const issues=[...f.revisor(texto),...f.checkCognates(fonte,texto)];const pages=state.project?.pages?.length||state.project?.parts?.length||0;const miolo=f.mioloPadding(pages,16);const capa=f.coverSizeMm({pages});state.status=(issues.length?('Revisor: '+issues.slice(0,8).join(' · ')):'Revisor: nada apontado.')+` Miolo ${miolo.total} págs (${miolo.blanks} brancos, ${miolo.signatures} cadernos). Capa ${capa.widthMm}×${capa.heightMm}mm, lombada ${capa.spineMm}mm.`}catch(e){state.status='Parou aqui: '+e.message}render()}
  c.append(card,moreOptions('Mais opções: prévia, estimativa, testar chave, só diagramar, tipo e exemplo',renderMultiMenu(),button('Prévia PDF + estimativa (sem traduzir)',previewEstimate,'secondary'),button('Testar chave (1 chamada mínima)',testKey,'secondary'),button('Só diagramar (sem traduzir, sem chave)',layoutOnly,'secondary'),button('Revisor + cognatos + miolo/capa (fase 6)',revisorCognatos,'secondary'),button('Exportar pack comunitário (glossário+memória, sem o livro)',async()=>{if(!state.project){showStatus('Traduza um livro ou carregue um projeto primeiro para exportar o pack comunitário.');return}const pk=await load('packs');const mem=await load('memoria');const pack=pk.exportPatchPack({project:state.project,segments:mem.segmentsFromProject(state.project,state.target),layout:pdfExportOptions()});download('pack-comunitario-tradutor.json',new TextEncoder().encode(JSON.stringify(pack,null,2)),'application/json');showStatus('Pack baixado: glossário, memória e diagramação, sem o PDF. Compartilhe só o que pode compartilhar.')},'secondary'),(()=>{const wrap=el('label');const file=el('input');file.type='file';file.accept='.json';file.setAttribute('aria-label','Importar pack comunitário');file.onchange=async()=>{const chosen=file.files?.[0];if(!chosen)return;try{const pk=await load('packs');const pack=pk.parsePatchPack(await chosen.text());state.packGlossary=pack.glossary;state.packSegments=pack.segments;if(pack.layout?.profile)state.pdfProfile=pack.layout.profile;showStatus(`Pack importado: ${pack.glossary.length} termos e ${pack.segments.length} trechos de memória. Suba o seu livro e traduza — o pack entra junto.`)}catch(e){showStatus('Parou aqui: '+e.message)}render()};wrap.append(document.createTextNode('Importar pack comunitário '),file);return wrap})(),...localOnlyToggleNodes(),...ocrToggleNodes(),grid,button('Ver exemplo pronto (sem chave)',()=>loadSample().catch(e=>{state.status='Parou aqui: '+e.message;render()}),'secondary'),button('Compartilhar',shareSite,'secondary')));
 }
 if(state.scene===1){
  const keyCard=el('div',null,'card');keyCard.append(el('strong','Automação completa com chave de API (opcional)'));
  const[key,keyStatus]=apiKeyField(state.apiKeyRaw||state.apiKey,'Chave de API (a empresa é detectada sozinha)',(v,id,raw)=>{const was=state.provider;state.endpoint=localEndpoint(raw??v);state.apiKey=AI_PROVIDERS[id]?.noKey?'':v;state.apiKeyRaw=raw??v;state.provider=id||'';if(id&&(v.length>=8||AI_PROVIDERS[id]?.noKey))if(!!AI_PROVIDERS[was]?.needsProjectId!==!!AI_PROVIDERS[id]?.needsProjectId)render()});keyCard.append(key,keyStatus);
  if(AI_PROVIDERS[state.provider]?.needsProjectId){const project=el('input');project.autocomplete='off';project.spellcheck=false;project.placeholder=AI_PROVIDERS[state.provider].projectLabel;project.value=state.watsonProjectId;project.oninput=()=>state.watsonProjectId=project.value.trim();project.setAttribute('aria-label',project.placeholder);keyCard.append(el('small',AI_PROVIDERS[state.provider].name+' pede também o '+AI_PROVIDERS[state.provider].projectLabel+':'),project)}
  keyCard.append(el('small','Cole a chave e aperte o botão amarelo Continuar. Sem chave dá para ver tudo; automatizar precisa da sua chave, que fica só nesta aba.'));
  c.append(keyCard,moreOptions('Mais opções: entrar na IA pelo chat',button(t('login','Já fiz login, continuar'),()=>go(2),'secondary')));
 }
 if(state.scene===2){
  const t=TYPES[state.type||'livro'];
  const card=el('div',null,'card');card.append(el('strong',t.upload));
  const input=el('input');input.type='file';input.multiple=true;input.accept=t.accept+','+REFERENCE_ACCEPT;
  input.onchange=()=>{state.files.push(...[...input.files].map((file,i)=>({file,role:state.files.some(x=>x.role==='traduzir')||i?'referencia':'traduzir'})));render()};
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
 if(state.scene===4&&state.starting){
  // Janela de progresso KISS: etapa, página X/Y e ETA no status,
  // barra e parar. Nada competindo enquanto traduz.
  const win=el('div',null,'card progress-window');
  const bar=el('progress');bar.max=100;bar.value=Number.isFinite(Number(state.progress))?Math.max(0,Math.min(100,Math.round(Number(state.progress)))):0;
  bar.setAttribute('aria-label','Andamento da tradução');
  win.append(el('strong','Traduzindo…'),bar,
   el('small',explainStatus(normalizeStatusText(state.status))||'Trabalhando…'),
   button('⏹ Parar',()=>{state.abort?.abort();state.status='Parando… as partes prontas ficam guardadas neste aparelho.';render()},'secondary'));
  c.append(win);
  const board=renderPartBoard();if(board)c.append(board);
 }else if(state.scene===4){
  c.append(renderProjectHub());
  const formatsCard=el('div',null,'card formats-card');
  formatsCard.append(el('strong','Exportar o livro em:'),el('small','Marque um ou mais formatos. O PDF é o livro diagramado para imprimir; os outros são para ler, editar e guardar.'));
  const formatsTable=el('div',null,'formats-table');formatsTable.setAttribute('role','group');formatsTable.setAttribute('aria-label','Formatos de exportação');
  const formatSummary=el('small',null,'formats-summary');
  const paintFormats=()=>{formatSummary.textContent=state.formats.length?`${state.formats.length} ${plural(state.formats.length,'formato marcado','formatos marcados')}: ${state.formats.map(f=>f.toUpperCase()).join(', ')}.`:'Nenhum formato marcado: marque pelo menos um, ou sai só o PDF.'};
  for(const [id,label,desc] of [['pdf','PDF diagramado','imprimir, página por página'],['docx','DOCX','Word, para editar'],['epub','EPUB','e-reader e celular'],['mobi','MOBI','Kindle antigo'],['html','HTML','abrir no navegador'],['markdown','Markdown ZIP','texto + relatórios'],['txt','TXT','texto puro'],['latex','LaTeX ZIP','.tex + imagens']]){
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
  formatsCard.append(profileLabel,
   el('small','Vale só para o PDF diagramado. Caseira é o padrão de sempre: margem espelhada para frente e verso, sem sangria.'),
   ...(state.pdfProfile==='booklet'?[el('small','Booklet: imprima em modo livreto (booklet), 2 páginas por folha (2-up), frente e verso na borda curta, e grampeie no meio.')]:[]),
   );
  const preflightSummary=renderPreflightSummary();
  if(preflightSummary)formatsCard.append(preflightSummary);
  if(state.review)c.append(renderReviewCard());
  if(state.type==='aprender')c.append(renderLearnCard());
  else if((state.type||'livro')==='livro')c.append(formatsCard,moreOptions('Mais opções do livro: audiolivro, leitor, revisão e ferramentas',renderAudiobookCard(),renderReaderCard(),renderBookToolsCard()));
  if(state.type==='legenda')c.append(moreOptions('Mais opções: oficina de legendas',renderSubtitleToolsCard()));
  else if(state.type==='manga'||state.type==='comic')c.append(el('div',TYPES[state.type].hint,'card'));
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


function agentEvent(){} // sem encenação: progresso é status, parte e ETA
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
 if(!file||!/\.pdf$/i.test(file.name))throw new Error('Faça upload do PDF do livro na tela principal primeiro.');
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
  download(utilityDownloadName('previa-diagramacao.pdf','diagnostico'),pdfBytes,'application/pdf');
  showStatus(`Prévia baixada (10 primeiras páginas, texto original, sem traduzir). Estimativa: ${est.pages} páginas, ${est.parts} partes, ${est.tokens.total.min}–${est.tokens.total.max} tokens no total, ${est.calls.min}–${est.calls.max} chamadas à sua IA. ${est.costRange?`Custo estimado: US$ ${est.costRange.min.toFixed(2)}–${est.costRange.max.toFixed(2)}.`:'Preço desconhecido nesta tabela: confira o limite/preço da sua IA.'}`);
 }catch(e){showStatus('Parou aqui: '+e.message)}
}
async function layoutOnly(){
 try{const{api,project}=await previewProject();
  const {pdfBytes,pages}=await api.layoutOnlyBook(project,pdfExportOptions());
  download(utilityDownloadName('livro-so-diagramado.pdf','diagnostico'),pdfBytes,'application/pdf');
  showStatus(`Só diagramado: baixei o PDF com ${pages} páginas no layout do livro, texto original, sem traduzir e sem chave.`);
 }catch(e){showStatus('Parou aqui: '+e.message)}
}
async function testKey(){
 if(!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Falta sua chave de API: cole na tela principal primeiro.');return}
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
   const wanted=state.formats.length?state.formats:['pdf'];
   const files=api.assertDeliveredExportFiles(await api.exportBookFormats(state.project,wanted,{...pdfExportOptions(),enforceExportGate:true}),wanted.length);
   const ready=api.deliveredExportReady(state.project, files, wanted);
   const entrega=api.deliverGatedFiles({ready,files,download,onDelivered:f=>stats('exportou',{tipo:'livro',formato:f.name.split('.').pop()})});
   state.progress=entrega.progress;showStatus(`${entrega.status}. Para o seu livro, volte ao início, escolha o tipo e faça upload marcando “Traduzir”.`);
  }catch(e){showStatus('Parou aqui: '+e.message)}
  return;
 }
 if(!translate.length){showStatus(parts.length?'Este projeto ainda tem parte sem tradução. Faça upload do livro de novo marcando “Traduzir” e coloque sua chave para continuar — ou reexporte o que já está traduzido no cartão de revisão abaixo.':'Ainda falta o livro. Volte à etapa de arquivos, faça upload e marque “Traduzir” na barra de uploads.');return}
 if(!state.localOnly&&!state.apiKey&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Para automatizar tudo, volte à etapa da IA e coloque sua chave de API. Login no chat sozinho não deixa o site apertar os botões dentro da IA.');return}
 if(!state.localOnly&&!state.provider){showStatus('Não reconheci a empresa dessa chave pelo formato dela. Confira se colou a chave inteira — formato ambíguo pode ir com prefixo, ex. sambanova:CHAVE ou cloudflare:CHAVE.');return}
 if(AI_PROVIDERS[state.provider]?.needsProjectId&&!state.watsonProjectId){showStatus(`Falta o ${AI_PROVIDERS[state.provider].projectLabel}: cole no campo que abriu abaixo da chave, antes de começar.`);return}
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
   const result=await makeSubtitles(translate,{signal:state.abort?.signal,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...alternateOptions(),concurrency:2,aimdStart:1,apiBatchSize:4,timeoutMs:30000,ttftTimeoutMs:30000,streamSilenceTimeoutMs:30000,qwenFallbackResident:true,sourceLanguage:state.source,targetLanguage:state.target,glossary,onProgress:({phase,batch,total,file})=>{state.progress=Math.round(batch/total*95);state.status=phase==='concordancia'?`Verificação final de concordância — ${file}...`:`Traduzindo legendas — lote ${batch} de ${total} (${file})...`;render()}});
   const subtitleOuts=result.files.map((out,i)=>{const o={name:out.name,data:new TextEncoder().encode(out.text),failed:i?0:result.failed};api.stampDeliveredArtifacts(o,[o]);return o});
   const subtitleReady=api.finalReadyDecision({outs:subtitleOuts,failures:[]}).ready;
   if(subtitleReady)result.files.forEach((out,i)=>{download(out.name,subtitleOuts[i].data,'text/plain;charset=utf-8')});
   result.files.forEach(out=>download((subtitleReady?'relatorio-':'diagnostico-parcial-')+out.reportName,new TextEncoder().encode(out.report),'text/markdown'));
   stats('terminou',{tipo:'legenda'});statsExportouSe(subtitleReady,stats,{tipo:'legenda',formato:(translate[0]?.name.match(/\.(srt|vtt|ass|ssa)$/i)?.[1]||'srt').replace('ssa','ass')});state.progress=subtitleReady?100:99;state.status=`${subtitleReady?'Legendas prontas':'Parcial — entrega barrada, guardado fica; só diagnóstico'}: ${result.cues} ${plural(result.cues,'fala','falas')}${result.failed?`, ${result.failed} ${plural(result.failed,'fala sem tradução','falas sem tradução')} para conferir no relatório`:''}. ${subtitleReady?'Baixei no mesmo formato, com os tempos intactos':'Não baixei a entrega; baixei só o diagnóstico nomeado'}.`;render();return;
  }
  if(state.type==='manga'||state.type==='comic'||(!state.type&&translate.some(isMangaFile))){
   if(state.localOnly&&!AI_PROVIDERS[state.provider]?.noKey){showStatus('Só local ligado: mangá/legenda chamam a IA em toda página/fala, e a IA escolhida é online — nada foi enviado. Use IA local (Ollama/LM Studio) ou desmarque "só local" em Mais opções.');return}
   state.status='Modo mangá/quadrinhos: lendo páginas...';state.progress=5;render();
   const pair=await loadPair(api).catch(()=>null);
   const glossary=pair?pair.merge(pair.terms,await loadGlossary(api,refs)):await loadGlossary(api,refs);
   if(pair?.segments.length)state.status=state.pairNote;
   const phases={detectando:'Detectando mangá ou quadrinhos',ocr:'OCR dos balões (contraste + 2ª passada nos fracos)',traduzindo:'Traduzindo balões',revisando:'Confira o OCR/tradução',desenhando:'Desenhando de volta',empacotando:'Empacotando CBZ e PDF','qc-grade':'QC grade seis páginas',visao:'Visão lendo os balões','upscale-chegada':'Upscale na chegada','modelo-local':'Traduzindo no aparelho','respiro-termico':'Respiro para o aparelho descansar'};
   const {makeManga,makeMangaBulk,planChapters}=await load('manga');
   const mangaOptions={signal:state.abort?.signal,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...alternateOptions(),sourceLanguage:state.source,targetLanguage:state.target,glossary,cache:pair?.cache,font:state.comicFont||'quadrinhos',upscale:state.upscale!==false,professionalLayout:true,pdfPerChapter:true,direction:TYPES[state.type]?.direction||'auto',onReview:state.reviewOcr?(bubbles,page,total)=>new Promise(resolve=>{state.review={bubbles,page,total,resolve};state.status=`Confira a página ${page} de ${total} e aperte Continuar.`;render()}):null};
   const slug=name=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'capitulo';
   if(planChapters(translate).length>1||/\.(cbz|zip|cbr|rar|cb7|7z|cbt|tar|tgz|tar\.gz|tar\.bz2|tar\.xz|tar\.zst)$/i.test(translate[0]?.name||'')){
    // v491: lote pronto baixa e marca guardado na hora (revista
    // 400-600 nao segura todos os CBZ/PDF na memoria; falha ou
    // skipped de outro lote nao apaga o pronto). Parcial do lote
    // nao pronto baixa so diagnostico, nunca Pronto.
    const fila=await load('fila');
    const doneIds=autoSaveOff(localStorage)?new Set():await fila.queueStore.doneIds('manga').catch(()=>new Set());
    let lastRender=0;let deliveredBulk=0;let deliveredPdfBulk=0;
    const result=await makeMangaBulk(translate,{...mangaOptions,doneIds,
     onChapterDone:async entry=>{if(entry.ok){
       // Última porta ANTES de baixar: carimbo nos bytes gerados e
       // conferência; parcial baixa só como conferir, nunca Pronto.
       const outs=[{name:`${slug(entry.title)}-traduzido.cbz`,data:entry.result.cbzBytes,mangaAudit:entry.result.audit}];
       if(entry.result.pdfBytes)outs.push({name:`${slug(entry.title)}-traduzido.pdf`,data:entry.result.pdfBytes,mangaAudit:entry.result.audit});
       const [cbzOut,pdfOut]=outs;
       api.stampDeliveredArtifacts(cbzOut,outs);
       api.assertDeliveredExportFiles(outs,outs.length);
       const capReady=api.finalReadyDecision({outs,failures:[]}).ready;
       if(capReady){const baixarLotePronto491=async()=>{for(const out of outs)download(out.name,out.data,out.name.endsWith('.pdf')?'application/pdf':'application/vnd.comicbook+zip');if(entry.id&&!autoSaveOff(localStorage))await fila.queueStore.markDone({id:entry.id,kind:'manga',title:entry.title,pages:entry.pages,fingerprint:entry.fingerprint}).catch(()=>{});deliveredBulk++;if(outs.some(o=>o.name.endsWith('.pdf')))deliveredPdfBulk++};await baixarLotePronto491();}}},
     onProgress:({phase,page,total,chapter,totalChapters,title,overall,pauseMs})=>{state.progress=Math.max(5,overall);
       state.status=phase==='respiro-termico'
        ?`Respiro para o aparelho descansar (${Math.max(1,Math.round((pauseMs||0)/1000))}s): capítulo ${chapter} de ${totalChapters} pronto, baixado e guardado por lote, ${page} páginas prontas. O próximo lote continua sozinho; o pronto não é refeito.`
        :`Mangá em lote: capítulo ${chapter} de ${totalChapters} (${title}) — ${phases[phase]||phase}, página ${page} de ${total}...`;
       const now=Date.now();if(phase==='respiro-termico'||now-lastRender>800||overall>=100){lastRender=now;render()}}});
    stats('terminou',{tipo:state.type||'manga'});
    const bulkReady=deliveredBulk===result.chapters.length&&!result.failed.length;
    download((bulkReady?'':'diagnostico-parcial-')+'relatorio-manga-lote.md',new TextEncoder().encode(result.reportText),'text/markdown');
    statsExportouSe(bulkReady,stats,{tipo:state.type||'manga',formato:'cbz'});state.progress=bulkReady?100:99;
    state.status=`${bulkReady?'Mangá em lote pronto':'Parcial — entrega barrada nos capítulos não prontos, guardado fica; só diagnóstico'}: ${result.chapters.length} de ${result.totalChapters} capítulos, ${result.totalPages} páginas. ${bulkReady?deliveredPdfBulk===deliveredBulk&&deliveredBulk>0?'Baixei CBZ e PDF final por capítulo-lote e o relatório da fila':'Baixei CBZ por capítulo-lote e o relatório da fila (PDF final não saiu)':`Baixei e guardei ${deliveredBulk} lotes prontos; os não prontos ficaram só no diagnóstico nomeado da fila`}.`+(result.skipped.length?` Fila retomável: ${result.skipped.length} capítulos já prontos neste aparelho foram pulados; faltam ${result.failed.length}.`:'')+(result.failed.length?` Capítulos com falha na fila: ${result.failed.length}. Ficaram no relatório da fila para tentar de novo: ${result.failed.map(f=>f.title).join(', ')}.`:'')+(pair?.segments.length?` ${state.pairNote}`:'');
    render();return;
   }
   const result=await makeManga(translate,{signal:state.abort?.signal,...mangaOptions,title:translate[0]?.name?.replace(/\.[^.]+$/,''),onProgress:({phase,page,total,detail})=>{const pctM=progressoMangaFase(phase,page,total,detail);if(pctM!=null)state.progress=Math.max(state.progress||0,pctM);state.status=`${phases[phase]||phase} — página ${page} de ${total}...`;render()}});
   // Última porta ANTES de baixar: carimbo + conferência dos bytes.
   const mangaOut={name:'quadrinhos-traduzidos.cbz',data:result.cbzBytes,mangaAudit:result.audit};
   const mangaOuts=[mangaOut];
   if(result.pdfBytes)mangaOuts.push({name:'quadrinhos-traduzidos.pdf',data:result.pdfBytes,mangaAudit:result.audit});
   api.stampDeliveredArtifacts(mangaOut,mangaOuts);
   api.assertDeliveredExportFiles(mangaOuts,mangaOuts.length);
   const mangaReady=api.finalReadyDecision({outs:mangaOuts,failures:[]}).ready;
   if(mangaReady){download('quadrinhos-traduzidos.cbz',result.cbzBytes,'application/vnd.comicbook+zip');if(result.pdfBytes)download('quadrinhos-traduzidos.pdf',result.pdfBytes,'application/pdf');}
   download((mangaReady?'relatorio-quadrinhos.md':'diagnostico-parcial-relatorio-quadrinhos.md'),new TextEncoder().encode(result.reportText),'text/markdown');
   download('posicoes-sem-texto.json',new TextEncoder().encode(JSON.stringify({versao:result.audit?.versao||'',regioes:result.audit?.regioes||result.regionLogTicket||[]},null,1)),'application/json');
   stats('terminou',{tipo:state.type||'comic'});statsExportouSe(mangaReady,stats,{tipo:state.type||'comic',formato:'cbz'});if(result.pdfBytes)statsExportouSe(mangaReady,stats,{tipo:state.type||'comic',formato:'pdf'});state.progress=mangaReady?100:99;state.status=`${mangaReady?(result.direction==='rtl'?'Mangá pronto':'Quadrinhos prontos'):'Parcial — entrega barrada, guardado fica; só diagnóstico'}: ${result.pages} ${plural(result.pages,'página','páginas')}. ${mangaReady?`Baixei CBZ${result.pdfBytes?', PDF':''} e relatório`:'Não baixei a entrega; baixei só o diagnóstico nomeado'}. Confira onomatopeias no rodapé de cada página.`+(pair?.segments.length?` ${state.pairNote}`:'');render();return;
  }
  agentEvent('planejar','lendo o livro, glossário e fontes abertas');state.status='Lendo os livros e pesquisando fontes abertas...';state.progress=10;render();
  const pair=await loadPair(api).catch(()=>null);
  const memoria=await load('memoria');
  const fila=await load('fila');
  const doneBookIds=autoSaveOff(localStorage)?new Set():await fila.queueStore.doneIds('livro').catch(()=>new Set());
  const books=[...translate].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  let booksDone=0,booksDelivered=0,booksSkipped=0;const booksFailed=[];
  // Ordem de execução em lote: referência/glossário lidos uma vez só
  // (antes: re-extraía referência e regerava glossário a cada livro,
  // gastando a chave de novo). Pesquisa online anda em paralelo com
  // a extração do primeiro livro — é rede, não memória.
  let cachedGlossary=null;
  for(const [bookIndex,bookFile] of books.entries()){
   if(state.abort?.signal.aborted)throw Object.assign(new Error('Tradução cancelada.'),{code:'aborted'}); // Parar vale também entre livros do lote
   const bfp=await fila.queueFingerprint([bookFile]);
   const bookId=bfp?fila.queueId('livro',bookFile.name,bookFile.size,bfp):'';
   if(bookId&&doneBookIds.has(bookId)){booksSkipped++;continue}
   if(books.length>1){state.status=`Livros em lote: livro ${bookIndex+1} de ${books.length} (${bookFile.name})...`;render()}
   try{
    const onlinePromise=cachedGlossary||state.localOnly?null:researchOnlineSources(bookFile.name.replace(/\.pdf$/i,''),{localOnly:state.localOnly}).catch(()=>[]);
    const d=await extractPdfDocument(bookFile,{onProgress:({page,total})=>{if(page%10===0||page===total){state.status=`Lendo o livro: página ${page} de ${total}…`;state.progress=10+Math.round(page/total*20);render()}}});
    let pages=d.pages;const sizes=d.pageSizes,layoutPages=d.layoutPages||[];
    // Escaneado/só imagem: detectado na extração. OCR só se a pessoa
    // ligou em Mais opções (desligado por padrão); livro inteiro sem
    // texto e sem OCR para aqui — traduzir vazio seria inventar.
    const scanned=d.scannedPages||[];let ocrInfo=null,ocrNote='';
    const ocrCandidates=api.wholePageOcrPageNumbers?api.wholePageOcrPageNumbers(pages,layoutPages):scanned; // 1.1.124 página inteira
    if(scanned.length&&!state.ocrScanned&&pages.every(t=>String(t||'').trim().length<20))
     throw new Error(`Este PDF parece escaneado/só imagem: ${scanned.length} páginas sem texto extraível. Ligue “OCR das páginas escaneadas do livro” em Mais opções na primeira página e aperte Traduzir de novo — sem OCR não há texto para traduzir, e a IA não deve inventar.`);
    if(ocrCandidates.length&&state.ocrScanned){
     state.status=`OCR da página inteira de ${ocrCandidates.length} páginas — pode levar minutos, página a página neste aparelho…`;render();
     const {ocrScannedPdfPages}=await load('manga');
     const results=await ocrScannedPdfPages(bookFile,{pageNumbers:ocrCandidates,sourceLanguage:state.source,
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
    state.project=project;state._bookStartedAt=Date.now();state._partsDone=0;
    const wantedFormats=state.formats.length?state.formats:['pdf'];
    const result=await makeBook(project,{signal:state.abort?.signal,localOnly:state.localOnly,provider:state.provider,apiKey:state.apiKey,endpoint:state.endpoint||undefined,projectId:state.watsonProjectId,...alternateOptions(),sourceLanguage:state.source,targetLanguage:state.target,onlineSources:online,formats:wantedFormats,profile:state.pdfProfile,showCreditFooter:state.showCreditFooter,onProgress:({part,total,phase,round,issues,status,statusCode,code,failures,quemTrabalhou})=>{if(phase==='qwen-fallback'||phase==='qwen-fallback-falhou'){state.status=status||'Qwen local trabalhando…';state.progress=Math.max(35,Math.min(95,35+(Math.max(0,(part||1)-1)/Math.max(1,total||1))*60));render();return}if(phase==='esperando-limite'){const esp=classificarEsperaIa({statusCode,code,failures});state.status=(typeof status==='string'&&status&&!(/lotad/i.test(status)&&esp.causa!=='lotada')?status:esp.rotulo);render();return}agentEvent(phase==='loop'?'corrigir':phase==='auditando'||phase==='concordancia'?'auditar':'traduzir',phase==='loop'?`corrigindo a parte ${part} (rodada ${round}, ${issues} problemas)`:phase==='auditando'?'auditando glossário e concordância':phase==='concordancia'?'conferindo concordância final':status==='conferida'?`parte ${part} pronta`:status==='com problema'?`parte ${part} com problema, vai pra auditoria`:`traduzindo a parte ${part}`,part,total);const bp=state.project?.parts?.[part-1];if(bp){if(phase==='loop')bp._board='corrigindo';else if(status==='traduzindo')bp._board='traduzindo';else if(status==='conferida')bp._board='pronto';else if(status==='com problema')bp._board='auditando'}if(phase==='auditando'){state.progress=92;state.status='Auditando glossário e concordância de todas as partes…';for(const q of state.project?.parts||[])if(q.translation&&q._board!=='pronto')q._board='auditando'}else if(phase==='loop'){state.progress=94;state.status=`Loop verificar-corrigir, rodada ${round}: corrigindo a parte ${part} (${issues} ${plural(issues,'problema','problemas')} na auditoria)…`}else if(phase==='sem-correcao'){state.status='Auditoria aprovada: nenhuma correção foi necessária (sem gastar chamada).'}else if(phase==='concordancia'){state.progress=96;state.status='Verificação final de concordância antes de colocar de volta no livro…'}else{state.progress=35+part/total*60;
     if(status==='conferida'||status==='com problema')state._partsDone=Math.min(total,(state._partsDone||0)+1);
     const doneN=state._partsDone||0,elapsed=Date.now()-(state._bookStartedAt||Date.now());
     const eta=doneN>=1&&elapsed>3000&&doneN<total?` · faltam ~${Math.max(1,Math.round(elapsed/doneN*(total-doneN)/60000))} min no ritmo atual`:'';
     state.status=`Página ${bp?.start||'?'} de ${project.pages.length} · parte ${part} de ${total} · esperando a sua IA responder${eta}.`}const donePart=status==='conferida'||status==='com problema'||phase==='concordancia';
     // Salvar no IndexedDB só com parte pronta (ou concordância):
     // salvar em todo 'traduzindo' copiava o livro inteiro à toa e
     // engasgava o Android. Render idem: no máximo 1x/800ms durante
     // a tradução; parte pronta/fase final renderiza na hora.
     if(donePart&&!autoSaveOff(localStorage))memoria.resumeStore.save(memoria.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
     const now=Date.now();
     if(donePart||phase==='auditando'||phase==='loop'||now-(state._lastProgressRender||0)>=800){state._lastProgressRender=now;render()}}});
    for(const q of project.parts)q._board=q.status==='conferida'?'pronto':'auditando';
    state.chapters=result.chapters||[];
    if(!autoSaveOff(localStorage))await memoria.memoryStore.saveAll(memoria.segmentsFromProject(project,state.target)).catch(()=>{});
    state.memoryCount=(await memoria.memoryStore.list().catch(()=>[])).length;
    if(!autoSaveOff(localStorage))await memoria.resumeStore.save(memoria.resumableState({project,type:state.type,source:state.source,target:state.target,formats:state.formats})).catch(()=>{});
    const deliveredExports=api.assertDeliveredExportFiles(result.exports,wantedFormats.length);
    const deliveredReady=api.deliveredExportReady(project, deliveredExports, wantedFormats);
    if(deliveredReady)for(const file of deliveredExports){download(file.name,file.data,file.mime);stats('exportou',{tipo:'livro',formato:file.name.split('.').pop()})}
    if(deliveredReady&&bookId&&!autoSaveOff(localStorage))await fila.queueStore.markDone({id:bookId,kind:'livro',title:bookFile.name,pages:pages.length,fingerprint:bfp}).catch(()=>{});
    booksDone++;if(deliveredReady)booksDelivered++;
    const degraded=(result.layoutReport||[]).filter(line=>line.includes('NÃO coube')||line.includes('não recolocada')||line.includes('não embutível')).length;
    state.lastBookStatus=`${deliveredReady?'Livro pronto':'Parcial — entrega barrada, guardado fica; diagnóstico separado, sem selo'}: ${deliveredReady?'baixei':'não baixei entrega; arquivos conferidos'} ${deliveredExports.map(f=>f.name).join(', ')}.${result.loop?` Loop verificar-corrigir: ${result.loop.ok?'auditoria aprovada':`${result.loop.issues.length} ${plural(result.loop.issues.length,'problema restante','problemas restantes')} no relatório`} (${result.loop.aiCalls} ${plural(result.loop.aiCalls,'chamada','chamadas')} de correção à sua IA).`:''}${degraded?` Atenção: ${degraded} ${plural(degraded,'página degradou','páginas degradaram')} na diagramação — detalhe no relatório de alinhamento do Markdown ZIP.`:''}`+ocrNote;
   }catch(error){
    if(error.code==='aborted'||state.abort?.signal.aborted)throw error; // parado pela pessoa não é falha do livro nem segue pro próximo
    if(books.length===1)throw error;
    booksFailed.push(`${bookFile.name}: ${error.message}`);
   }
  }
  stats('terminou',{tipo:'livro'});
  const loteParcial=booksFailed.length||/Parcial/.test(state.lastBookStatus||'')||booksDelivered<booksDone||(booksSkipped>0&&booksDelivered===0);agentEvent('auditar',loteParcial?'documento parcial, entrega barrada':'documento conferido e exportado');state.progress=loteParcial?99:100;
  state.status=books.length>1
   ?`Livros em lote: ${booksDelivered} de ${books.length} livros baixados${booksFailed.length||booksDelivered<booksDone?' (parcial, guardado fica)':' e conferidos'}.`+(booksSkipped?` Fila retomável: ${booksSkipped} livros já prontos neste aparelho foram pulados; faltam ${booksFailed.length}.`:'')+(booksFailed.length?` Livros com falha na fila: ${booksFailed.length}. Ficaram para tentar de novo: ${booksFailed.join('; ')}.`:'')+(pair?.segments.length?` ${state.pairNote}`:'')
   :(state.lastBookStatus||'Livro exportado para conferir.')+(pair?.segments.length?` ${state.pairNote}`:'');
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
const PT_LABELS={"next": "Próxima página", "back": "Voltar", "lucky": "Estou com sorte", "startLearn": "Começar a aprender", "login": "Já fiz login, continuar", "statistics": "Estatísticas", "bandSite": "Website da banda", "privacy": "Privacidade (LGPD)", "playlist": "Playlist no Spotify", "soviet": "botão da união soviética", "typeLearn": "Aprender com o livro", "typeBook": "Livro de RPG", "typeManga": "Mangá", "typeComic": "Comic (quadrinhos)", "typeSubs": "Legendas", "uploads": "Uploads", "translate": "Traduzir", "reference": "Referência", "remove": "Tirar", "delete": "Apagar", "listenScreen": "Ouvir esta tela", "stopVoice": "Parar a voz", "saveOffline": "Guardar para usar offline", "exportAll": "Exportar tudo deste aparelho", "deleteAll": "Apagar tudo deste aparelho", "continueWhere": "Continuar de onde parou", "examMode": "Modo prova", "reviewNow": "Revisar agora", "askCitation": "Perguntar com citação", "check": "Conferir", "nextStep": "Próximo passo", "finish": "Terminar", "hint": "Pedir uma dica", "exampleBook": "Exemplo do próprio livro", "summaryPage": "Resumo de 1 página do passo atual", "listen": "Ouvir", "pause": "Pausar", "resume": "Continuar", "prevChapter": "Capítulo anterior", "nextChapter": "Próximo capítulo", "stop": "Parar", "exportMemory": "Exportar memória", "deleteMemory": "Apagar memória", "exportGraph": "Exportar grafo", "deleteGraph": "Apagar grafo", "saveEdit": "Salvar edição", "addNote": "Adicionar anotação", "deleteNote": "Apagar nota", "sendNotes": "Enviar notas para a IA corrigir de uma vez", "consult": "Consultar", "downloadDict": "Baixar dicionário (.md)", "printOpen": "Abrir para imprimir", "downloadProject": "Backup/transferência (.json) — não é entrega", "saveReference": "Guardar como referência verificável", "useReference": "Usar como referência", "saveReferences": "Guardar referências atuais", "exportLibrary": "Exportar biblioteca", "exportObsidian": "Exportar cofre Obsidian (.zip)", "exportReport": "Exportar relatório visual (HTML)", "storySkin": "skin visual novel (opcional)"};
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
let languageSeq=0;
async function applyLanguage(code,{save=false}={}){
 const seq=++languageSeq; // corrida: dicionário lento de troca antiga não pinta por cima da nova
 if(save)state.target=languageName(code); // alvo só muda em troca explícita, não na abertura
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
  const loaded=await loadDictionary(code);
  if(seq!==languageSeq)return; // troca mais nova já assumiu
  dict=loaded;
  ptMap={};
  // Mapa inteiro: todas as chaves da fonte pt (keys.json), não só os
  // rótulos principais — senão metade da tela fica em português.
  const source=await loadSourceLabels().catch(()=>({}));
  if(seq!==languageSeq)return;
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
// mutação (canvas/chat) engasgava celular simples.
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
applyLanguage(basicUiLanguage({search:location.search, // sem preferência salva: pt-BR primeiro
 stored:(()=>{try{return localStorage.getItem(LANGUAGE_STORAGE_KEY)}catch{return null}})()}));
// música de fundo: um player só, rolando automática (musica.js).
addEventListener('message',async event=>{if(event.origin!==location.origin)return; // API só mesma origem
 if(!event.data||event.data.api!=='tradutor-livros-rpg')return;const {handleApiMessage}=await load('api');event.source?.postMessage(await handleApiMessage(event.data),{targetOrigin:event.origin})});
const swVersion=new URL(import.meta.url).searchParams.get('v'); if('serviceWorker' in navigator&&swVersion)afterInteractionOrIdle(()=>{navigator.serviceWorker.register('sw.js?v='+swVersion,{updateViaCache:'none'}).then(reg=>{
 // Offline completo (todos os módulos e línguas) só em segundo plano
 // tardio: na abertura ele competia com a tela e com a tradução.
 setTimeout(()=>{const sw=reg.active||navigator.serviceWorker.controller;
  sw?.postMessage({type:'precache'},[new MessageChannel().port2])},20000);
}).catch(()=>{})});
(()=>{let feito=false;const go=()=>{if(feito)return;feito=true;stats('visita');
// Contador de visitas no rodapé: total agregado do Worker, atualiza a
// cada minuto conforme o pessoal entra. Só leitura; quem conta é o
// evento 'visita' acima (respeita desligar estatística/DNT/GPC).
(()=>{const el=document.getElementById('visitas-contador');if(!el)return;
 const ler=()=>fetch('https://tradutor-livros-rpg-api.guca0.workers.dev/v1/visitas',{cache:'no-store'})
  .then(r=>r.ok?r.json():null).then(j=>{const n=j?.porSite?.tradutor?.visitas;
   if(typeof n==='number'){el.textContent='👁 '+n.toLocaleString('pt-BR')+(n===1?' visita':' visitas');
    el.title='Contador agregado e anônimo: só o total, sem IP nem fingerprint.'}}).catch(()=>{});
 ler();setInterval(()=>{if(!document.hidden)ler()},60000);})();};['pointerdown','keydown'].forEach(e=>addEventListener(e,go,{once:true,passive:true}))})();
library.list().then(items=>{state.library=items;renderUploads()}).catch(()=>{});
afterInteractionOrIdle(()=>load('memoria').then(async m=>{state.resume=await m.resumeStore.load().catch(()=>null);state.memoryCount=(await m.memoryStore.list().catch(()=>[])).length;if(state.scene===4)render()}).catch(()=>{}));
afterInteractionOrIdle(()=>load('aprender').then(async m=>{state.learn.graph=await m.graphStore.load();state.learn.session=await m.sessionStore.load().catch(()=>null);if(state.type==='aprender')render()}).catch(()=>{}));
applyStorySkin();render();
