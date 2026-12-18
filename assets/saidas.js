// Mapa 357 / F19: nem todo download é entrega traduzida.
// Entrega passa pelo Export Gate e pode dizer Pronto. Utilidade,
// diagnóstico, dado do usuário e original ajustado à mão baixam
// com nome honesto, sem selo de Pronto e sem fingir entrega.
export const DOWNLOAD_CLASSES={
 entrega:{gate:true,pronto:true,prefixo:''},
 utilidade:{gate:false,pronto:false,prefixo:'utilidade-'},
 diagnostico:{gate:false,pronto:false,prefixo:'diagnostico-'},
 'dado-usuario':{gate:false,pronto:false,prefixo:''},
 'original-manual':{gate:false,pronto:false,prefixo:'legenda-ajustada-manual-'},
 desconhecido:{gate:true,pronto:false,prefixo:'diagnostico-'}};
const KIND_CLASS={
 'entrega-livro':'entrega','entrega-manga':'entrega','entrega-legenda':'entrega',
 'entrega-audiolivro':'entrega','entrega-multilingue':'entrega',
 'legenda-ajustada-manual':'original-manual','livro-leve':'original-manual',
 dicionario:'utilidade',flashcards:'utilidade',grafo:'utilidade',diagrama:'utilidade',
 resumo:'utilidade',anotacoes:'utilidade',
 'relatorio-visual':'diagnostico',previa:'diagnostico','so-diagramado':'diagnostico',
 minuta:'diagnostico',conformidade:'diagnostico',relatorio:'diagnostico',
 'bundle-projeto':'dado-usuario',biblioteca:'dado-usuario','meus-dados':'dado-usuario',
 memoria:'dado-usuario',xliff:'dado-usuario',tmx:'dado-usuario',tbx:'dado-usuario',
 pack:'dado-usuario','cofre-obsidian':'dado-usuario','copia-progresso':'dado-usuario'};
export const DOWNLOAD_KINDS={...KIND_CLASS};
export function classifyDownload(kind=''){return KIND_CLASS[String(kind)]||'desconhecido'}
export function utilityDownloadName(name='',classe='utilidade'){
 const prefixo=DOWNLOAD_CLASSES[classe]?.prefixo??'diagnostico-';
 const base=String(name||'arquivo').split(/[\\/]/).pop()||'arquivo';
 return prefixo&&!base.startsWith(prefixo)?prefixo+base:base;
}
// Segredo nunca sai em bundle/meus-dados/retomada/pack, nem aninhado.
const SECRET_KEY=/^(api[-_]?key|key|token|access[-_]?token|refresh[-_]?token|secret|client[-_]?secret|password|senha|authorization|auth|bearer|credential|credentials)$/i;
export function stripSecretsDeep(value,seen=new WeakMap()){
 if(!value||typeof value!=='object')return value;
 if(seen.has(value))return seen.get(value);
 if(Array.isArray(value)){const out=[];seen.set(value,out);
  for(const item of value)out.push(stripSecretsDeep(item,seen));return out}
 const out={};seen.set(value,out);
 for(const[k,v]of Object.entries(value)){
  if(SECRET_KEY.test(k)||v===undefined)continue;
  out[k]=stripSecretsDeep(v,seen);}
 return out;
}
// F21: estatística exportou só depois de entrega ready de verdade.
export function statsExportouSe(ready,stats,payload){
 if(!ready)return false;
 stats('exportou',payload);return true;
}
// Status visível: zero-width/BOM não escondem palavra nem quebram busca.
export function normalizeStatusText(text=''){
 return String(text||'').normalize('NFC').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g,'');
}
export function statusTemPronto(text=''){return /\bPronto\b/.test(normalizeStatusText(text))}
