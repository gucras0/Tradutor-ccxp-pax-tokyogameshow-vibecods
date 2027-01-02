// Mapa 357 / F19: nem todo download é entrega traduzida.
// Entrega passa pelo Export Gate e pode dizer Pronto. Utilidade,
// diagnóstico, dado do usuário e original ajustado à mão baixam
// com nome honesto, sem selo de Pronto e sem fingir entrega.
import { exportarEvidenceJson } from './evidence-record.js?v=1.2.174';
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
 evidence:'diagnostico','evidence-json':'diagnostico',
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
// Nome de campo secreto mesmo composto (geminiKey, openai_token,
// x-api-key): normaliza sem separadores e casa pelo sufixo. Contador
// legitimo (tokenCount, tokensUsed) nao termina em token: fica.
function chaveSecretaNome(k){
 const n=String(k).toLowerCase().replace(/[^a-z0-9]/g,'');
 if(['key','auth','bearer','authorization','credential','credentials'].includes(n))return true;
 if(n.includes('apikey')||n.includes('senha')||n.includes('password')||n.includes('secret'))return true;
 return /(accesstoken|refreshtoken|authtoken|token|secret|password|passwd|senha|privatekey|credential|credentials)$/.test(n)
  ||/(gemini|openai|claude|nvidia|groq|qwen|deepseek|provider)key$/.test(n);
}
// Segredo dentro de string (URL com api_key=, header Bearer, chave
// conhecida) tambem nao sai: segunda linha, nunca a primeira.
const SEGREDO_EM_TEXTO=[
 /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g,
 /\bsk-[A-Za-z0-9_-]{16,}/g,
 /\bAIza[A-Za-z0-9_-]{20,}/g,
 /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
 /([?&](?:api[-_]?key|access[-_]?token|token|key|secret|password)=)[^&#\s]+/gi,
 /((?:x-goog-api-key|x-api-key|authorization)\s*[:=]\s*)[^\s,;]+/gi];
function limparSegredoTexto(t){
 let out=t;
 for(const re of SEGREDO_EM_TEXTO)out=out.replace(re,(m,g1)=>g1?g1+'[removido]':'[removido]');
 return out;
}
export function stripSecretsDeep(value,seen=new WeakMap()){
 if(typeof value==='string')return limparSegredoTexto(value);
 if(!value||typeof value!=='object')return value;
 if(seen.has(value))return seen.get(value);
 if(Array.isArray(value)){const out=[];seen.set(value,out);
  for(const item of value)out.push(stripSecretsDeep(item,seen));return out}
 const out={};seen.set(value,out);
 for(const[k,v]of Object.entries(value)){
  if(chaveSecretaNome(k)||v===undefined)continue;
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
// Texto renderizado do .status-card: export barrado/parcial nunca
// mostra Pronto na UI, mesmo se o status interno vier errado.
export function renderStatusCardText({status='',ready=false,progress=null}={}){
 const text=normalizeStatusText(status);
 if(ready)return text;
 if(statusTemPronto(text)||progress===99)
  return 'Parcial — entrega barrada; o guardado ficou para Retomar só o que falta.';
 return text;
}
// Tela amarrada à autoridade gate.js: ready vem de finalReadyDecision/
// deliveredExportReady/exportedPdfReady, nunca de pct. 100% não basta.
export function gateScreen({stage='',detail='',pct=0,ready=false}={}){
 const clean=s=>normalizeStatusText(s)
  .replace(/\b(Pronto|Ready|Listo|Pronta|Done|Fertig|Prêt|Pronto!)\b!?/gi,'Parcial')
  .replace(/PDF validado/gi,'PDF para conferir');
 if(ready)return{etapa:normalizeStatusText(stage),detalhe:normalizeStatusText(detail),
  barra:Math.min(100,Math.max(0,pct)),prontoVisual:true};
 return{etapa:clean(stage)||'Parcial — entrega barrada',detalhe:clean(detail),
  barra:Math.min(99,Math.max(0,pct)),prontoVisual:false};
}
// Evidence no ZIP (v1.2.166): evidence.json sanitizado e
// diagnostico, nunca entrega Pronto. Entrada pronta p/ createZip
// ({name,data}); gate/proofStatus viajam nomeados, sem promover
// saida, apagar guardado ou fechar ticket.
export function evidenceParaZip(registros=[]){
 const entrada=exportarEvidenceJson(registros);
 return{name:entrada.name,data:entrada.data,mime:entrada.mime,
  classe:classifyDownload('evidence'),pronto:false,
  gate:entrada.gate,total:entrada.total,
  proofStatus:entrada.proofStatus,ticketFechado:false,
  evidenciaPreservada:true,saidaPromovida:false,limparDados:false};
}
