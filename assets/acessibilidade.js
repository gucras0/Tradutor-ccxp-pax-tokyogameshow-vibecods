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
// Aplica as classes no <html>; a fonte OpenDyslexic só baixa se a pessoa
// ligar a opção (lazy, com reserva de fonte do sistema se falhar).
export function applyA11y(prefs,doc=document){
 const root=doc.documentElement;
 root.classList.toggle('a11y-dislexia',!!prefs.dislexia);
 root.classList.toggle('a11y-contraste',!!prefs.contraste);
 root.classList.toggle('a11y-grande',!!prefs.grande);
 root.classList.toggle('a11y-movimento',!!prefs.movimento);
 if(prefs.dislexia&&!doc.querySelector('link[data-a11y-font]')){
  const link=doc.createElement('link');link.rel='stylesheet';link.dataset.a11yFont='1';
  link.href='https://fonts.cdnfonts.com/css/opendyslexic';doc.head.append(link);
 }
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
