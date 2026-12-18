// Idioma da interface, compartilhado pelo tradutor direto (padrão,
// visual novel é skin opcional) e pela explicação direta: entra no
// idioma do sistema/navegador, o seletor troca e a escolha fica
// guardada no aparelho. O botão da união soviética leva o idioma
// junto (?lang=), para o outro lado abrir na mesma língua.
// Tradução própria do site, nas 37 línguas dos READMEs: dicionário nosso
// em assets/i18n/<código>.json, carregado sob demanda, funciona offline
// depois de guardado. Só se o idioma fugir das 37 é que entra o Google
// Tradutor, como reserva para esse caso — nunca nas 37.
export const LANGUAGE_STORAGE_KEY='tradutor-idioma';
export const LANGUAGES=[
 {code:'pt-BR',name:'português brasileiro',label:'Selecione seu idioma'},
 {code:'gn',name:'Guarani',label:"Eiporavo nde ñe'ẽ"},
 {code:'en',name:'English',label:'Select your language'},
 {code:'es',name:'Español',label:'Selecciona tu idioma'},
 {code:'fr',name:'Français',label:'Choisissez votre langue'},
 {code:'ar',name:'العربية',label:'اختيار لغتك'},
 {code:'da',name:'Dansk',label:'Vælg dit sprog'},
 {code:'de',name:'Deutsch',label:'Wähle deine Sprache'},
 {code:'zh-CN',name:'中文',label:'选择你的语言'},
 {code:'ja',name:'日本語',label:'言語を選択'},
 {code:'ru',name:'Русский',label:'Выберите язык'},
 {code:'sl',name:'Slovenščina',label:'Izberite svoj jezik'},
 {code:'uk',name:'Українська',label:'Оберіть свою мову'},
 {code:'az',name:'Azərbaycanca',label:'Dilinizi seçin'},
 {code:'it',name:'Italiano',label:'Seleziona la tua lingua'},
 {code:'rm',name:'Rumantsch',label:'Tscherna tia lingua'},
 {code:'fa',name:'فارسی',label:'زبان خود را انتخاب کنید'},
 {code:'af',name:'Afrikaans',label:'Kies jou taal'},
 {code:'zu',name:'isiZulu',label:'Khetha ulimi lwakho'},
 {code:'xh',name:'isiXhosa',label:'Khetha ulwimi lwakho'},
 {code:'id',name:'Bahasa Indonesia',label:'Pilih bahasa Anda'},
 {code:'eo',name:'Esperanto',label:'Elektu vian lingvon'},
 {code:'sv',name:'Svenska',label:'Välj ditt språk'},
 {code:'ga',name:'Gaeilge',label:'Roghnaigh do theanga'},
 {code:'jv',name:'Basa Jawa',label:'Pilih basa sampeyan'},
 {code:'zh-TW',name:'台灣中文',label:'選擇你的語言'},
 {code:'hi',name:'हिन्दी',label:'अपनी भाषा चुनें'},
 {code:'ko',name:'한국어',label:'언어를 선택하세요'},
 {code:'tr',name:'Türkçe',label:'Dilinizi seçin'},
 {code:'vi',name:'Tiếng Việt',label:'Chọn ngôn ngữ của bạn'},
 {code:'th',name:'ไทย',label:'เลือกภาษาของคุณ'},
 {code:'pl',name:'Polski',label:'Wybierz swój język'},
 {code:'nl',name:'Nederlands',label:'Kies je taal'},
 {code:'he',name:'עברית',label:'בחירת השפה שלך'},
 {code:'tup',name:'Tupi (tupinambá)',label:'Tupi (tupinambá)'},
 {code:'sux',name:'Eme-ĝir15 (sumério)',label:'eme-zu šu-ti'},
 {code:'ms',name:'Bahasa Melayu',label:'Pilih bahasa anda'},
];
const byCode=new Map(LANGUAGES.map(l=>[l.code,l]));
export function normalizeLanguage(tag){
 if(!tag||typeof tag!=='string')return null;
 const t=tag.trim().toLowerCase().replace('_','-');
 if(!t)return null;
 if(t.startsWith('zh-tw')||t.startsWith('zh-hk')||t.startsWith('zh-mo')||t.includes('hant'))return 'zh-TW';
 if(t.startsWith('zh'))return 'zh-CN';
 if(t.startsWith('pt'))return 'pt-BR';
 const base=t.split('-')[0];
 return byCode.has(base)?base:null;
}
// Prioridade: ?lang= (veio pelo botão da união soviética) > escolha
// guardada no seletor > idiomas do sistema/navegador, na ordem deles >
// português brasileiro.
const fallbackCode=candidate=>{
 const base=typeof candidate==='string'?candidate.trim().toLowerCase().split(/[-_]/)[0]:'';
 return /^[a-z]{2,3}$/.test(base)&&candidate?base:null;
};
export function detectLanguage({search='',stored=null,languages=[]}={}){
 // Idioma escolhido fica até a pessoa trocar (campo: "muda sozinho"):
 // preferência guardada manda sobre ?lang= e sobre o sistema, inclusive
 // fora das 37. ?lang= só vale na primeira visita, sem escolha guardada.
 const saved=normalizeLanguage(stored)||fallbackCode(stored);
 if(saved)return saved;
 let fromUrl=null;
 try{fromUrl=new URLSearchParams(search).get('lang')}catch{}
 if(fromUrl)return normalizeLanguage(fromUrl)||fallbackCode(fromUrl)||'pt-BR';
 for(const candidate of languages){
  const code=normalizeLanguage(candidate);
  if(code)return code;
 }
 for(const candidate of languages){
  const base=fallbackCode(candidate);
  if(base)return base;
 }
 return 'pt-BR';
}
export const isOwnLanguage=code=>byCode.has(code);
export const languageName=code=>{
 if(byCode.has(code))return byCode.get(code).name;
 try{return new Intl.DisplayNames([code],{type:'language'}).of(code)||code}catch{return code}
};
export const languageLabel=code=>byCode.get(code)?.label||'Selecione seu idioma';
export const isRtlCode=code=>['he','ar','fa','ur','ps','sd','skr','pnb','bal','ckb','ug','dv','yi','prs','pes'].includes(String(code||'').toLowerCase().split(/[-_]/)[0]);
// Dicionário próprio da língua, sob demanda. Português é a língua-fonte
// das páginas: dicionário vazio, texto original. Falha de rede/offline
// sem cache: volta vazio e a página fica em português, sem quebrar.
const dictionaries=new Map();
export async function loadDictionary(code,{base='assets/i18n/',version='fundo1',fetchFn=fetch}={}){
 if(code==='pt-BR')return {};
 if(dictionaries.has(code))return dictionaries.get(code);
 try{
  const res=await fetchFn(`${base}${code}.json?v=${version}`);
  const dict=res.ok?await res.json():{};
  dictionaries.set(code,dict);
  return dict;
 }catch{return {}}
}
// Fonte pt de todas as chaves (keys.json): é dela que sai o mapa
// pt→tradução inteiro — botão, ajuda, placeholder e status estático,
// não só os rótulos principais. Carregada uma vez, sob demanda.
let sourceLabels=null;
export async function loadSourceLabels({base='assets/i18n/',version='fundo1',fetchFn=fetch}={}){
 if(sourceLabels)return sourceLabels;
 try{
  const res=await fetchFn(`${base}keys.json?v=${version}`);
  sourceLabels=res.ok?await res.json():{};
 }catch{sourceLabels={}}
 return sourceLabels;
}
// Traduz nós de texto exatos pelo mapa pt→tradução, guardando o
// original para trocar de língua sem recarregar a página. Atributos
// visíveis (placeholder, title, aria-label, alt) entram junto.
const originals=new WeakMap();
const attrOriginals=new WeakMap();
// Padrões com {0},{1}…: texto dinâmico (contagem, página, nome de
// arquivo) traduz sem tocar em cada lugar que monta a frase.
const patternCache=new WeakMap();
function patternsOf(ptMap){
 if(!patternCache.has(ptMap)){
  const list=[];
  for(const [pt,tr] of Object.entries(ptMap)){
   if(!/\{\d+\}/.test(pt))continue;
   const rx=new RegExp('^'+pt.split(/(\{\d+\})/).map(part=>
    /^\{\d+\}$/.test(part)?'(.+?)':part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$');
   list.push([rx,tr]);
  }
  patternCache.set(ptMap,list);
 }
 return patternCache.get(ptMap);
}
function translateText(text,ptMap){
 if(ptMap[text])return ptMap[text];
 for(const [rx,tr] of patternsOf(ptMap)){
  const m=text.match(rx);
  if(m)return tr.replace(/\{(\d+)\}/g,(_,n)=>m[Number(n)+1]??'');
 }
 return null;
}
export function translateDom(root,ptMap){
 if(!root)return;
 const walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  // notranslate: nome de marca/língua, código e texto do livro da
  // pessoa não são interface — nem dicionário próprio nem Google mexem.
  if(node.parentElement?.closest?.('.notranslate,[translate="no"],pre,code,textarea,script,style'))continue;
  if(!originals.has(node))originals.set(node,node.nodeValue);
  const original=originals.get(node);
  const trimmed=original.trim();
  if(!trimmed)continue;
  const translated=translateText(trimmed,ptMap);
  if(translated){const next=original.replace(trimmed,translated);if(node.nodeValue!==next)node.nodeValue=next;continue;} // Q-045: atribuir igual dispara characterData e o observer re-agenda a 60fps
  // Q-034: voltar p/ pt-BR (dicionário vazio) restaura o original.
  if(!original.includes('\n')){if(node.nodeValue!==original)node.nodeValue=original;continue;}
  // Terminal multilinha (etapa EN + log PT no campo): traduz linha
  // a linha, preservando o prefixo '> ' de cada linha do log.
  if(original.includes('\n')){const next=original.split('\n').map(line=>{
   const m=line.match(/^(\s*>\s*)(.*)$/);const body=m?m[2]:line;
   const t=translateText(body.trim(),ptMap);
   return t?(m?m[1]:'')+t:line;}).join('\n');if(node.nodeValue!==next)node.nodeValue=next;}
 }
 for(const el of root.querySelectorAll?.('[placeholder],[title],[aria-label],[alt]')||[]){
  if(el.closest?.('.notranslate,[translate="no"],pre,code,textarea'))continue;
  if(!attrOriginals.has(el))attrOriginals.set(el,{});
  const saved=attrOriginals.get(el);
  for(const attr of ['placeholder','title','aria-label','alt']){
   const value=el.getAttribute(attr);
   if(value==null)continue;
   if(!(attr in saved))saved[attr]=value;
   const original=saved[attr];
   const next=translateText(original.trim(),ptMap)||original;if(el.getAttribute(attr)!==next)el.setAttribute(attr,next);
  }
 }
}

// Volta para uma das 37 depois do Google: desliga e remove o widget
// (script, iframe/banner, container, classes e cookie googtrans).
// Se ele já traduziu a página, o texto foi reescrito no DOM (embrulhado
// em <font>) e não há original guardado para restaurar à mão — remover
// o widget não desfaz isso. Só nessa transição, recarrega uma vez: a
// escolha da língua já foi guardada por quem chamou (localStorage) e o
// estado do app também (tradutor-estado-v1/retomada), e com cookie/hash
// limpos o Google não volta. Widget só carregado, sem traduzir: limpa
// sem recarregar.
export function removeGoogleFallback({doc=document,loc=location}={}){
 const root=doc.documentElement;
 const translated=!!(root?.classList?.contains('translated-ltr')||
  root?.classList?.contains('translated-rtl'));
 const cookie=/(?:^|;\s*)googtrans=([^;]*)/.exec(doc.cookie||'')?.[1]||'';
 let cookieActive=false;try{cookieActive=!!cookie&&!/\/pt$/.test(decodeURIComponent(cookie))}catch{cookieActive=!!cookie}
 const junk=doc.querySelectorAll?.('#google_translate_element,#google-translate-script,'+
  'script[src*="translate.google.com/translate_a"],.goog-te-banner-frame,'+
  '.goog-te-menu-frame,.goog-te-gadget,.goog-tooltip,iframe[src*="translate.google"]')||[];
 const hashActive=String(loc?.hash||'').includes('googtrans');
 if(!translated&&!cookieActive&&!junk.length&&!hashActive&&
    !doc.defaultView?.googleTranslateElementInit)
  return {removed:false,reloaded:false,wasTranslated:false};
 for(const node of junk)node.remove?.();
 root?.classList?.remove('translated-ltr','translated-rtl');
 if(doc.body?.style){doc.body.style.removeProperty?.('top');doc.body.style.top=''}
 if(doc.defaultView){doc.defaultView.googleTranslateElementInit=undefined;
  if(doc.defaultView.google?.translate)doc.defaultView.google.translate=undefined}
 // Cookie googtrans pode estar no host ou no domínio pai: apaga nos dois.
 const expired='googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
 try{doc.cookie=expired;
  if(loc?.hostname){doc.cookie=`${expired}; domain=${loc.hostname}`;
   doc.cookie=`${expired}; domain=.${loc.hostname}`}}catch{}
 if(hashActive){
  const clean=(loc.pathname||'')+(loc.search||'');
  if(doc.defaultView?.history?.replaceState&&clean)
   doc.defaultView.history.replaceState(null,'',clean);
  else loc.hash='';
 }
 const wasTranslated=translated||cookieActive;
 const reloaded=!!(wasTranslated&&loc?.reload);
 if(reloaded)loc.reload();
 return {removed:true,reloaded,wasTranslated};
}
// Reserva fora das 37: Google Tradutor da página, só para idioma que
// não tem dicionário próprio. Nas 34 ele nunca é chamado — e se estava
// ligado de uma língua anterior, é desligado/removido aqui.
export function applyGoogleFallback(code,{doc=document,loc=location}={}){
 if(isOwnLanguage(code)){removeGoogleFallback({doc,loc});return false;}
 loc.hash=`googtrans(pt|${code})`;
 if(!doc.defaultView.googleTranslateElementInit){
  const holder=doc.createElement('div');
  holder.id='google_translate_element';holder.style.display='none';
  doc.body.append(holder);
  doc.defaultView.googleTranslateElementInit=()=>
   new doc.defaultView.google.translate.TranslateElement(
    {pageLanguage:'pt',autoDisplay:false},'google_translate_element');
  const script=doc.createElement('script');
  script.id='google-translate-script';
  script.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  doc.body.append(script);
 }else if(doc.documentElement.classList.contains('translated-ltr')||
          doc.documentElement.classList.contains('translated-rtl')){
  loc.reload();
 }
 return true;
}

// Tela básica (fechamento 1.1): seletor pt/gn/en primeiro no rodapé,
// dicionário próprio, texto dinâmico pelo mapa pt→tradução, RTL hebraico.
// Raiz (tela básica) abre em português: headless en-US sem escolha
// guardada via inglês 1/5 enquanto ?nucleo=1 com escolha ia pt.
// Escolha guardada e ?lang= mandam; navegador não troca sozinho.
export function basicUiLanguage({search='',stored=null}={}){
 const saved=normalizeLanguage(stored)||fallbackCode(stored);
 if(saved)return saved;
 let fromUrl=null;try{fromUrl=new URLSearchParams(search).get('lang')}catch{}
 if(fromUrl)return normalizeLanguage(fromUrl)||fallbackCode(fromUrl)||'pt-BR';
 return 'pt-BR';
}
export async function applyBasicI18n(doc = document) {
  const sel = doc.getElementById('idioma-ui'); if (!sel) return;
  for (const l of LANGUAGES) { const o = doc.createElement('option');
    o.value = l.code; o.textContent = l.name; sel.append(o); }
  let ptMap = {};
  const apply = async code => {
    const [src, dict] = await Promise.all([
      loadSourceLabels({ version: '1.1.76' }), loadDictionary(code, { version: '1.1.76' })]);
    ptMap = {}; for (const [k, pt] of Object.entries(src)) if (dict[k]) ptMap[pt] = dict[k];
    doc.documentElement.lang = code;
    doc.documentElement.dir = isRtlCode(code) ? 'rtl' : 'ltr';
    sel.setAttribute('aria-label', languageLabel(code));
    translateDom(doc.body, ptMap);
  };
  const code = basicUiLanguage({ search: location.search,
    stored: localStorage.getItem(LANGUAGE_STORAGE_KEY) });
  sel.value = isOwnLanguage(code) ? code : 'pt-BR';
  await apply(sel.value);
  sel.addEventListener('change', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, sel.value); await apply(sel.value); });
  let queued = false;
  new MutationObserver(() => { if (queued || !Object.keys(ptMap).length) return; queued = true;
    requestAnimationFrame(() => { queued = false; translateDom(doc.body, ptMap); });
  }).observe(doc.body, { childList: true, subtree: true, characterData: true });
}
