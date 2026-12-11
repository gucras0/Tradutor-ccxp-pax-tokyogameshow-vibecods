// Ledger local opt-in (1.1.190): contadores fechados no aparelho,
// para decidir com dado mínimo sem vigiar ninguém. Allowlist dura:
// tipo e resultado são enums; qualquer outro campo (conteúdo, chave,
// nome, conversa, livro, IP, fingerprint, id) é descartado na porta.
// Envelope versionado: protocol_id/schema_version/consent_version
// acompanham todo registro; evento ou registro com versão errada é
// RECUSADO (não saneado em silêncio). Registro antigo sem as três
// versões não exporta; o próximo registro migra preservando os
// contadores. Registro de protocolo desconhecido nunca é sobrescrito.
// Desligado por padrão; DNT/GPC mandam e nem opt-in liga. Nada sai
// do aparelho: sem fetch, sem cookie, apagável apagando a chave.
export const LEDGER_OPTIN_KEY='tradutor-ledger-optin';
export const LEDGER_KEY='tradutor-ledger-local';
export const LEDGER_PROTOCOL_ID='campo-v1';
export const LEDGER_SCHEMA_VERSION=1;
export const LEDGER_CONSENT_VERSION=1;
export const LEDGER_TIPOS=['intent','outcome','pending','checkpoint','tarefa'];
export const LEDGER_RESULTADOS=['ok','erro','429','abortada','pendente','confirmado','iniciou','completou','abandonou','recusou'];
export function ledgerPrivacidadeBloqueia(nav=globalThis.navigator){
  return nav?.doNotTrack==='1'||nav?.doNotTrack==='yes'||nav?.globalPrivacyControl===true;
}
export function ledgerLigado({store,nav}={}){
  if(ledgerPrivacidadeBloqueia(nav))return false;
  try{return store?.getItem(LEDGER_OPTIN_KEY)==='1';}catch{return false;}
}
const versoesOk=o=>o?.protocol_id===LEDGER_PROTOCOL_ID&&o?.schema_version===LEDGER_SCHEMA_VERSION&&o?.consent_version===LEDGER_CONSENT_VERSION;
const semVersoes=o=>o?.protocol_id===undefined&&o?.schema_version===undefined&&o?.consent_version===undefined;
// Só enum entra; campo extra nunca é copiado (allowlist, não blacklist).
// Versão declarada errada recusa o evento inteiro.
export function ledgerEvento(ev={}){
  if(!LEDGER_TIPOS.includes(ev.tipo))return null;
  if(!semVersoes(ev)&&!versoesOk(ev))return null;
  const out={tipo:ev.tipo,protocol_id:LEDGER_PROTOCOL_ID,schema_version:LEDGER_SCHEMA_VERSION,consent_version:LEDGER_CONSENT_VERSION};
  // Denominador (parte 7): tarefa sem resultado válido polui a conta — recusa.
  if(ev.tipo==='tarefa'&&!['iniciou','completou','abandonou','recusou'].includes(ev.resultado))return null;
  if(LEDGER_RESULTADOS.includes(ev.resultado))out.resultado=ev.resultado;
  return out;
}
const envelope=contadores=>({v:1,site:'tradutor',protocol_id:LEDGER_PROTOCOL_ID,schema_version:LEDGER_SCHEMA_VERSION,consent_version:LEDGER_CONSENT_VERSION,contadores});
function lerBruto(store){
  try{const r=JSON.parse(store?.getItem(LEDGER_KEY)||'null');
    if(r&&r.v===1&&r.contadores&&typeof r.contadores==='object'&&!Array.isArray(r.contadores))return r;}catch{}
  return null;
}
export function lerLedger(store){
  const r=lerBruto(store);
  if(!r)return envelope({});
  if(versoesOk(r))return envelope({...r.contadores});
  if(semVersoes(r))return {...envelope({...r.contadores}),versaoAnterior:true};
  return {...envelope({}),protocoloDesconhecido:true};
}
// Exportar só registro com as três versões certas: legado sem
// versões e protocolo desconhecido são recusados, não maquiados.
export function exportarLedger(store){
  const r=lerBruto(store);
  if(!r||!versoesOk(r))return null;
  return envelope({...r.contadores});
}
// Registra 1 evento allowlist se opt-in ligado e sem DNT/GPC.
// Retorna true só se gravou e conferiu; desligado/bloqueado/inválido
// retorna false sem gravar nada. Legado sem versões migra na escrita
// preservando contadores; protocolo desconhecido não é sobrescrito.
// Pending é contador de intent sem outcome: quem chama registra
// 'pending' ao ver pendente órfão.
export function registrarLedger(store,ev,{nav}={}){
  if(!ledgerLigado({store,nav}))return false;
  const e=ledgerEvento(ev); if(!e)return false;
  const bruto=lerBruto(store);
  if(bruto&&!versoesOk(bruto)&&!semVersoes(bruto))return false;
  const chave=e.resultado?e.tipo+':'+e.resultado:e.tipo;
  const led=envelope(bruto?{...bruto.contadores}:{});
  led.contadores[chave]=(+led.contadores[chave]||0)+1;
  try{store.setItem(LEDGER_KEY,JSON.stringify(led));}catch{return false;}
  return lerLedger(store).contadores[chave]===led.contadores[chave];
}
export function apagarLedger(store){try{store?.removeItem(LEDGER_KEY);return true;}catch{return false;}}
// Denominador explícito (parte 7): missing = iniciou sem desfecho
// (completou/abandonou/recusou). Missing NUNCA é sucesso: fica no
// denominador da taxa e aparece separado. Sem iniciou, taxa é null
// (não 0% nem 100%). Desfecho > iniciou marca inconsistente, sem
// missing negativo. Intent sem outcome é missingOutcome, separado.
export function resumoDenominador(contadores={}){
  const n=k=>{const v=+contadores?.[k];return Number.isFinite(v)&&v>0?Math.floor(v):0;};
  const iniciou=n('tarefa:iniciou'),completou=n('tarefa:completou'),
    abandonou=n('tarefa:abandonou'),recusou=n('tarefa:recusou');
  const desfechos=completou+abandonou+recusou;
  const intent=n('intent');
  let outcome=0; for(const k of Object.keys(contadores||{})) if(k.startsWith('outcome:')) outcome+=n(k);
  return {iniciou,completou,abandonou,recusou,
    missing:Math.max(0,iniciou-desfechos),
    inconsistente:desfechos>iniciou,
    taxaSucesso:iniciou?completou/iniciou:null,
    intent,outcome,missingOutcome:Math.max(0,intent-outcome)};
}
