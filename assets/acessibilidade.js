// Acessibilidade: fonte amigável à dislexia, contraste alto, texto
// grande, menos movimento e voz da interface. Preferências só neste
// aparelho (localStorage), sem conta e sem rastreio.
export const A11Y_KEY='tradutor-acessibilidade-v1';
export const A11Y_DEFAULTS={dislexia:false,contraste:false,grande:false,movimento:false,voz:false};
export function loadA11y(storage){
 try{return {...A11Y_DEFAULTS,...JSON.parse(storage?.getItem(A11Y_KEY)||'{}')}}
 catch{return {...A11Y_DEFAULTS}}
}
export function saveA11y(storage,prefs){
 try{storage?.setItem(A11Y_KEY,JSON.stringify({...A11Y_DEFAULTS,...prefs}))}catch{}
 return {...A11Y_DEFAULTS,...prefs};
}
// Aplica as classes no <html>. Sem fonte externa: a CSP do site
// (style-src/font-src 'self') barraria fonts.cdnfonts.com — defeito
// achado na leitura do lote 1 (Qwen). OpenDyslexic entra se já estiver
// instalada no aparelho; senão Verdana/Tahoma com espaçamento.
export function applyA11y(prefs,doc=document){
 const root=doc.documentElement;
 root.classList.toggle('a11y-dislexia',!!prefs.dislexia);
 root.classList.toggle('a11y-contraste',!!prefs.contraste);
 root.classList.toggle('a11y-grande',!!prefs.grande);
 root.classList.toggle('a11y-movimento',!!prefs.movimento);
 return prefs;
}
// Voz da interface com a voz do aparelho: lê a tela, para quando mandar.
export function speakInterface(text,{lang='pt-BR',synth=globalThis.speechSynthesis}={}){
 if(!synth||!String(text||'').trim())return false;
 synth.cancel();
 const utter=new SpeechSynthesisUtterance(String(text).slice(0,1200));
 utter.lang=lang;synth.speak(utter);return true;
}
export function stopInterfaceVoice(synth=globalThis.speechSynthesis){synth?.cancel()}

export function applyKissA11y(doc=document){
 const st=doc.createElement('style');
 st.textContent=':focus-visible{outline:3px solid #f4c542;outline-offset:2px}'
  +'summary,.check{min-height:48px;display:flex;align-items:center;cursor:pointer}'
  +'.mini,footer a{min-height:48px;display:inline-flex;align-items:center;padding:6px 12px}'
  +'input[type=checkbox]{width:28px;height:28px;flex:none}'
  +'#pular{position:absolute;left:-9999px}#pular:focus{left:8px;top:8px;z-index:9;background:#f4c542;color:#17243d;padding:12px;border-radius:10px;font-weight:800}'
  +'@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}';
 doc.head.append(st);
 const skip=doc.createElement('a');skip.id='pular';skip.href='#traduzir';
 skip.textContent=(doc.documentElement.lang||'pt').startsWith('en')?'Skip to Translate':'Pular pro Traduzir';
 doc.body.prepend(skip);
 doc.querySelector('main')?.setAttribute('aria-label','Tradutor');
 doc.getElementById('barra')?.setAttribute('aria-label','Progresso / Progress');
}

