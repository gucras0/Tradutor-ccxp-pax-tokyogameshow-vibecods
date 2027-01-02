import { criarIdbOp, abrirBancoProgresso, decisaoQuotaIdb, classificarErroIdb, resumoCheckpointIdb } from './idb-checkpoint.js?v=1.2.172';
import * as saidasMod from './saidas.js?v=1.2.172';
// fallback-406:gateScreen:start
const gateScreen=saidasMod.gateScreen??(({stage='',detail='',pct=0,ready=false}={})=>{const n=t=>String(t||'').normalize('NFC').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g,''),c=t=>n(t).replace(/\b(Pronto|Ready|Listo|Pronta|Done|Fertig|Prêt)!?\b!?/gi,'Parcial').replace(/PDF validado/gi,'PDF para conferir');return ready?{etapa:n(stage),detalhe:n(detail),barra:Math.min(100,Math.max(0,pct)),prontoVisual:true}:{etapa:c(stage)||'Parcial — entrega barrada',detalhe:c(detail),barra:Math.min(99,Math.max(0,pct)),prontoVisual:false}});
// fallback-406:gateScreen:end
import * as instantaneoMod from './instantaneo.js?v=1.2.172';
const instantAckText=instantaneoMod.instantAckText??(()=> 'Recebi — preparando agora, neste aparelho. O pronto fica guardado; Parar responde na hora.');
const ocrLiveText=instantaneoMod.ocrLiveText??(({page=0,done=0,total=0,elapsedMs=0}={})=>`lendo a página ${page} · ${done} de ${total} páginas prontas · ${Math.round(elapsedMs/1000)}s nesta etapa · ritmo sem-amostra — página pronta fica guardada`);
const ocrLongDocNotice=instantaneoMod.ocrLongDocNotice??(()=> '');
const ticketInstantRecord=instantaneoMod.ticketInstantRecord??(({version='',stage='',done=0,total=0,at=''}={})=>({estado:'preparado-neste-aparelho',version,stage:String(stage).slice(0,120),done,total,at,texto:'Relato guardado neste aparelho agora, sem chave e sem texto do livro. Ele só sai quando você confirmar o envio no GitHub; nada foi enviado sozinho.'}));
import { stripSecrets } from './sanitizar.js?v=1.2.172';
import { AI_PROVIDERS, detectProvider, stripProviderHint, localEndpoint, priceFor, formatMoney, PRICE_TABLE_AS_OF, providerFastProfile, MODEL_OPTIONS, FREE_KEY_LINKS, keyProbeCandidates, keyProbeNotice } from './providers.js?v=1.2.172';
import { createLastBreath, lastBreathText, createWakeLockGuard, breathStageInfo, logDiagEnabled, honestOcrEta, diagBlock, deveRegistrarEsperaTicket, esperaTicketTexto, progressoMangaFase, contadoresFasesManga } from './terminal.js?v=1.2.172';
import { classificarEsperaIa, coletarSensores, sensoresHumano, sinaisDoLog, mergeSinaisContadores, TICKET_CATEGORIAS, montarPainelTicket, progressoTicketGuardado, qaContagensTicket, estadoTicketGuardado, restoredStageLabel, normalizeSavedStage, normalizeRestoredDetail, novaVersaoDecisao, ticketEhRelato, paginaMaisVelhaQueGuardado, provaMangaDoLog, codigoManga, diagManga,rotEtapa, resumoMangaLog, notaVersaoGuardado, tituloTicketParado, chaveDedupeTicket, fatosTicketAuto, classificacaoTicket } from './sensores-ticket.js?v=1.2.172';
import { automaticOcrRoute, ocrRouteReason, runAutoOcrRoute, wrapOcrCacheWithStats, ocrSummaryStats, mergePartsMonotonic, progressGuardDecision, filterOcrCandidates, ocrCandidatesForResume, resumePlan, resumeStateDecision, eraseSavedDecision, eraseSavedRunDecision, collectCheckpointMeta as collectCheckpointMetaRaw, checkpointMetaFor, checkpointMetaFields, mergeCheckpointMetaFields, normalizePartList, betterPartText, mergeCheckpointRecords, checkpointSaverDecision, sanitizeSnapshotData, estimateGuardDecision, usageUnknownDecision, hashJobKey, timeHistoryDecision, estimateTimeWithHistory, cleanMetaSidecar, restoreCopyDecision, restoreOneFile, estimateReadState as readState, estimateReadWarning as readWarn, settleUncertainAfterPersist, completenessDecision, legitEmptyPartNumbers } from './ocr-rota.js?v=1.2.172';
import { sha256Hex as sha256HexBlocos } from './hash.js?v=1.2.172';
import { buildEvidence, evidenceForProject, cleanNegativeMemory, mergeNegativeMemory } from './evidence.js?v=1.2.172';
import { assertDeliveredExportFiles, assertExportedPdfGate, assertProjectExportAllowed, evidenceBlocksExport, exportedPdfReady, finalReadyDecision, stampDeliveredArtifacts, verifyFixFailed } from './gate.js?v=1.2.172'; // LIC-298 régua única
const LEDGER_OPTIN_KEY='tradutor-ledger-optin';let ledgerP=null;const registrarLedger=(s,ev)=>{ledgerP??=import('./ledger-local.js?v=1.2.172').catch(()=>null);ledgerP.then(m=>m?.registrarLedger(s,ev));};
export function nucleoV2Ligado(search = '', storage = null) {
  try { if (new URLSearchParams(search).get('nucleo') === '1') return true; } catch {}
  try { return storage?.getItem?.('tr_nucleo_v2') === '1'; } catch { return false; }
}
export const LOG_DIAG = (() => { try { return logDiagEnabled(location.search, localStorage.getItem('tradutor-log-diag-v1')); } catch { return false; } })();
export const TOKEN_BASE = (() => { try { const q = new URLSearchParams(location.search).get('tokenbase');
  if (q === '1') return true; if (q === '0') return false;
  return localStorage.getItem('tradutor-token-base-v1') === '1'; } catch { return false; } })();
let modeloLocalP = null;
let storagePersistedState = null;
const refreshStoragePersistedState = async () => {
  try {
    const p = await navigator.storage?.persisted?.();
    storagePersistedState = typeof p === 'boolean' ? (p ? 1 : 0) : null;
  } catch { storagePersistedState = null; }
  return storagePersistedState;
};
const carregarModeloLocal = () => modeloLocalP ??=
  import('./modelo-local.js?v=1.2.172').catch(e => { modeloLocalP = null; throw e; });
const prepararTradutorLocal = async opts =>
  (await carregarModeloLocal()).prepararTradutorLocal(opts);
export { ocrSummaryStats };
export { breathStageInfo };
export { progressoMangaFase, contadoresFasesManga };
export { automaticOcrRoute, ocrRouteReason };
export const APP_VERSION = '1.2.172';
export const pageLabel = (n, singular = '', plural = '') =>
  `${n} ${n === 1 ? 'página' : 'páginas'}${n === 1 ? (singular ? ' ' + singular : '') : (plural ? ' ' + plural : '')}`;

export function stageDedupeKey(stage = '', detail = '') {
  const norm = t => String(t || '')
    .replace(/\b(\d+)s nesta etapa\b/g, (_, n) => 'faixa' + Math.floor(Number(n) / 30) + ' nesta etapa')
    .replace(/\b\d+\s*s\b/g, 'Ns')
    .replace(/tentativa \d+/gi, 'tentativa N');
  return norm(stage) + '|' + norm(detail);
}
export function stageNeedsPersist(prevKey = '', nextKey = '') {
  return prevKey !== nextKey;
}

export function geminiFreeTierWarning(entries = [], { restricted = false } = {}) {
  if (restricted) return '';
  if (!(entries || []).some(e => e?.provider === 'gemini')) return '';
  return 'Aviso Gemini: não dá pra saber daqui se sua chave é gratuita (Free Tier) ou paga. No Free Tier, o Google diz que o conteúdo enviado pode ser usado para melhorar produtos Google (used to improve our products); no plano pago, não. Se o livro é pessoal/confidencial, não envie na chave gratuita: use plano pago, outra empresa ou o modo restrito/local, que não sai do aparelho. Continuar mesmo assim?';
}
export function stampedPdfName(name, version = APP_VERSION, date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return String(name || 'livro-traduzido.pdf').replace(/\.pdf$/i, '') +
    `-v${version}-${stamp}.pdf`;
}
export async function tryOverlayPdf(api, project, book, { onProgress, onReport } = {}) {

  try { onReport?.({ kind: 'diagramado-sempre', accepted: false }); } catch {}
  return null;
}
export const yieldToUi = () => new Promise(r => setTimeout(r, 0));
export function createTrailingSaver(save,{intervalMs=2000,
  now=()=>Date.now(),schedule=(fn,ms)=>setTimeout(fn,ms),
  cancel=id=>clearTimeout(id),onError=null}={}){
  let last = -Infinity, timer = null, running = null, dirty = null;

  const run=()=>{ if(timer!=null){cancel(timer);timer=null;}
    const queued=dirty; dirty=null; last=now();
    const result=(async()=>save())();
    if(queued)result.then(queued.res,queued.rej);
    running=result;
    result.catch(e=>{try{onError?.(e);}catch{}});
    result.finally(()=>{ if(running===result)running=null;
      if(dirty){const d=dirty;dirty=null;run().then(d.res,d.rej);} }).catch(()=>{});
    return result; };
  const queueDirty=()=>{ if(!dirty){let res,rej;const promise=new Promise((a,b)=>{res=a;rej=b;});
      promise.catch(()=>{}); dirty={promise,res,rej}; } return dirty.promise; };
  return {
    request(force=false){
      if (running) return queueDirty(); // estado novo grava logo após a atual
      if (force) return run();
      const wait = intervalMs - (now() - last);
      if (wait <= 0) return run();
      if (timer==null) timer=schedule(()=>{timer=null;if(!running)run();},wait);
      return queueDirty();
    },
  };
}
export async function acquireRunLock(locks, name = 'tradutor-rodada',
    { waitMs = 0, sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  if (!locks?.request) return () => {};
  const deadline = Date.now() + Math.max(0, waitMs);
  for (;;) {
    const got = await acquireRunLockOnce(locks, name);
    if (got || Date.now() >= deadline) return got;
    await sleep(Math.min(250, Math.max(1, deadline - Date.now())));
  }
}
async function acquireRunLockOnce(locks, name) {

  let release; const held = new Promise(r => { release = r; });
  let sinal; const iniciado = new Promise(r => { sinal = r; });
  let solto = false;
  const liberar = () => { if (!solto) { solto = true; release(); } };
  let sinalizado = false;
  const sinalUma = v => { if (!sinalizado) { sinalizado = true; sinal(v); } };
  let done;
  try {
    done = locks.request(name, { ifAvailable: true }, async lock => {
      sinalUma(!!lock);
      if (lock) await held;
    });
  } catch { return () => {}; } // erro síncrono: degradação rotulada
  Promise.resolve(done).catch(() => { sinalUma(false); liberar(); });
  const got = await iniciado;
  if (!got) return null;
  return liberar;
}

export function esperaEtapaTexto(stage='', waited=0) {
  const s = Math.max(0, Math.round(Number(waited) || 0));
  if (/Visão lendo os balões/i.test(String(stage)))
    return `Esperando a visão há ${s}s · teto 60s por tentativa: se passar, corta e gira a chave ou entra a reserva; nova tentativa pode levar o relógio da etapa além de 60s — não está parada em silêncio. Parar guarda o pronto.`;
  return `Esperando há ${s}s nesta etapa — o relógio anda, não está parada em silêncio. Parar guarda o pronto.`;
}
export function fechamentoRetomarTexto(waited=0) {
  const s = Math.max(0, Math.round(Number(waited) || 0));
  return `Fechando a rodada anterior e guardando o pronto há ${s}s — Retomar já está na fila e começa sozinho, sem apertar de novo e sem gastar em dobro.`;
}
export function decisaoCliqueTraduzir({ phase='', running=false, retomarNaFila=false } = {}) {
  // Toque com Retomar ja na fila cancela o automatico: e o escape
  // de quem tocou achando que ainda era Parar (campo 22:14).
  if (phase === 'fechando') return retomarNaFila ? 'cancelar-retomar' : 'enfileirar-retomar';
  if (phase === 'preparando') return 'ja-preparando';
  if (running || phase === 'rodando') return 'parar';
  return 'comecar';
}
// Token de geracao Parar x Retomar (puro, sem DOM): cada rodada
// tem um numero; Parar avanca o numero, cancela o Retomar
// automatico enfileirado e invalida a rodada velha — resultado
// tardio dela (onStage/heartbeat/fechamento) e descartado, nao
// pinta por cima da rodada nova. Progresso e monotonico por
// fase dentro da geracao: fase tardia nao derruba a barra
// (preso 18/91%); geracao nova recomeca do seed do guardado.
export function criarControleGeracao() {
  let geracao = 0, retomarGeracao = null, progressoMax = 0, geracaoParada = null;
  const progressoPorFase = new Map();
  const valida = token => Number.isInteger(token) && token > 0 && token === geracao;
  const zerar = () => { retomarGeracao = null; progressoMax = 0; progressoPorFase.clear(); };
  return {
    geracaoAtual: () => geracao,
    novaGeracao() { geracao++; geracaoParada = null; zerar(); return geracao; },
    parar() { geracaoParada = geracao; geracao++; zerar(); return geracao; },
    // Parada sem rodada nova ainda fecha honesto (saidas guardadas);
    // substituida por rodada nova, o tardio dela e descartado.
    geracaoSubstituida: token => Number.isInteger(token) && token > 0 &&
      token !== geracao && token !== geracaoParada,
    enfileirarRetomar(token = geracao) {
      if (!valida(token)) return false;
      retomarGeracao = token; return true;
    },
    cancelarRetomar() {
      const tinha = retomarGeracao !== null && retomarGeracao === geracao;
      retomarGeracao = null; return tinha;
    },
    retomarNaFila: () => retomarGeracao !== null && retomarGeracao === geracao,
    consumirRetomar() {
      const vale = retomarGeracao !== null && retomarGeracao === geracao;
      retomarGeracao = null; return vale;
    },
    aceitaResultado: valida,
    progressoMonotonico(token, fase, pct) {
      if (!valida(token)) return null;
      const chave = String(fase || 'geral').replace(/\d+/g, '#').slice(0, 80);
      const n = Number.isFinite(+pct) ? Math.max(0, Math.min(100, Math.round(+pct))) : 0;
      const valor = Math.max(progressoPorFase.get(chave) || 0, progressoMax, n);
      progressoPorFase.set(chave, valor); progressoMax = valor;
      return valor;
    },
  };
}
export async function materializeSequentially(outs = [],
  { yieldFn = yieldToUi, onFormat = () => {}, timeoutMs = 180000, onFailure = () => {} } = {}) {
  const files = [], failures = [];
  for (const out of outs) {
    onFormat(out);
    try {
      let timer; const make = out.data ?? await Promise.race([out.make(),
        new Promise((_, reject) => { timer = setTimeout(() =>
          reject(new Error(`${out.name} passou de ${Math.round(timeoutMs/1000)}s gerando`)), timeoutMs); })])
        .finally(() => clearTimeout(timer));
      assertDeliveredExportFiles([{ name: out.name, data: make }], 1);
      files.push({ name: out.name, data: make });
    } catch (e) { // formato travado não segura o ZIP inteiro
      failures.push(`${out.name}: ${e?.message || e}`); onFailure(out, e); }
    await yieldFn(); // respiro entre formatos pro GC/Android
  }
  files.failures = failures;
  return files;
}
export async function downloadOnDemand(out,
  { createUrl = b => URL.createObjectURL(b),
    revokeUrl = u => URL.revokeObjectURL(u),
    trigger = () => {}, yieldFn = yieldToUi, timeoutMs = 180000,
    revokeAfterMs = null, schedule = (fn, ms) => setTimeout(fn, ms) } = {}) {
  await yieldFn();
  let timer;
  let data = out.data ?? await Promise.race([out.make(),
    new Promise((_, reject) => { timer = setTimeout(() =>
      reject(new Error(`${out.name} passou de ${Math.round(timeoutMs/1000)}s gerando — tente de novo ou baixe o ZIP`)), timeoutMs); })])
    .finally(() => clearTimeout(timer));
  assertDeliveredExportFiles([{ name: out.name, data }], 1);
  const bytes = data?.length || 0;
  const url = createUrl(new Blob([data], { type: out.type }));
  data = null; // bytes soltos; quem segura é o Blob, até revogar
  // Revoke cedo cancela download grande (Android): 60s+1s/MB, teto 10min.
  try { trigger(url, out.name); } finally { await yieldFn();
    schedule(() => revokeUrl(url), revokeAfterMs ??
      Math.min(6e5, 6e4 + Math.ceil(bytes / 1048576) * 1000)); }
  return { name: out.name, bytes };
}


export function lightBookText(pages = [], format = 'md') {
  return pages.map((pg, i) => (format === 'md'
    ? `<!-- página ${i + 1} -->\n\n${String(pg || '').trim()}`
    : `--- página ${i + 1} ---\n\n${String(pg || '').trim()}`)).join('\n\n') + '\n';
}


export const AUDITOR_CHECKLIST_UI = [
  ['termos','Termos do glossário conferidos (sem variante rejeitada)','Glossary terms checked (no rejected variant)'],
  ['numeros-datas','Números, datas, valores e dados conferidos um a um','Numbers, dates, amounts and dice checked one by one'],
  ['negacoes','Negações e condições conferidas','Negations and conditions checked'],
  ['nomes-siglas','Nomes próprios e siglas conferidos','Proper names and acronyms checked'],
  ['carimbos','Carimbos, selos, assinaturas e anotações presentes','Stamps, seals, signatures and annotations present'],
  ['sic-lacunas','[sic], [lacuna] e [N. do T.] conferidos, nada inventado','[sic], [lacuna] and translator notes checked, nothing invented'],
  ['omissao-acrescimo','Sem omissão nem acréscimo, parágrafo a parágrafo','No omission or addition, paragraph by paragraph']];
export function auditorChecklistSnapshot(checkedIds = [], now = new Date()) {
  const known = new Set(AUDITOR_CHECKLIST_UI.map(x => x[0]));
  const checked = [...new Set(checkedIds)].filter(id => known.has(id));
  return { checked, naoMarcados: AUDITOR_CHECKLIST_UI.map(x => x[0]).filter(id => !checked.includes(id)),
    completo: checked.length === AUDITOR_CHECKLIST_UI.length,
    conferidoEm: checked.length ? now.toISOString() : null, por: 'auditor humano nesta tela (sem nome coletado)' };
}
export function detectKind(name = '') {
  if (/\.pdf$/i.test(name)) return 'livro';
  if (/\.(cbz|zip|cbr|rar|cb7|7z|cbt|tar|tgz|tar\.(gz|bz2|xz|zst)|epub|png|jpe?g|webp|gif|bmp)$/i.test(name)) return 'manga';
  if (/\.(srt|vtt|ass|ssa)$/i.test(name)) return 'legenda';
  if (/\.(txt|md|markdown)$/i.test(name)) return 'texto';
  return null;
}
export const KIND_LABEL = { livro: 'livro PDF', manga: 'mangá/comics', legenda: 'legenda', texto: 'texto' };
export function validateBasic({ bookName = '', key = '', allowNoKey = false } = {}) {
  if (!bookName) return 'Primeiro toque em “Adicionar o arquivo”.';
  if (!detectKind(bookName)) return 'Esse arquivo não traduzo em 1 clique. Entra: PDF, compactado, EPUB, imagem, legenda, texto.';
  if (!String(key).trim()) return allowNoKey ? '' : 'Cole sua chave de IA. Sem chave, pegue uma grátis no Google AI Studio.';
  if (allowNoKey && !String(key).trim()) return '';
  if (!detectProvider(key)) return 'Não reconheci essa chave. Colou inteira? Formato ambíguo eu testo sozinho; ou force com prefixo: deepseek:/chatgpt:/qwen:/tencent:/huawei:/oracle:/azure:/bedrock:/vertex: + CHAVE, nec:ENDPOINT|CHAVE (sk- sozinho é ambíguo).';
  return '';
}
export const FAST_MODELS = Object.fromEntries(Object.keys(AI_PROVIDERS).map(p=>[p,providerFastProfile(p).model]).filter(([,m])=>m));
let chosenModel = null; // 1.1.132: opção da pessoa, padrão intacto
export function setModelChoice(choice = null) {
  chosenModel = choice?.provider && choice?.model ? { provider: choice.provider, model: choice.model } : null;
  return chosenModel;
}
export function keyEntry(raw = '', { fast = true, modelChoice = chosenModel } = {}) {
  const provider = detectProvider(raw);
  const { key, endpoint: hintEndpoint, model: hintModel, projectId } = stripProviderHint(raw);
  return { raw: String(raw || ''), provider, name: provider ? AI_PROVIDERS[provider].name : '',
    apiKey: key, endpoint: hintEndpoint || localEndpoint(raw) || undefined,
    model: hintModel || (modelChoice?.provider === provider ? modelChoice.model : undefined) || (fast ? FAST_MODELS[provider] : undefined), projectId };
}

export const HASH_MAX_BYTES = 64 * 1024 * 1024;
export async function sha256Hex(data, options = {}) {
  const bytes = data instanceof Uint8Array ? data
    : data instanceof ArrayBuffer ? new Uint8Array(data) : null;
  const subtle = options.subtle === undefined ? globalThis.crypto?.subtle : options.subtle;
  if (bytes && bytes.length <= HASH_MAX_BYTES && subtle) {
    try {
      const digest = await subtle.digest('SHA-256', bytes);
      return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch { /* cai pro cálculo em blocos */ }
  }
  return sha256HexBlocos(data, options);
}
export function collectKeys(rawList = [], options = {}) {
  return rawList.map(raw => keyEntry(raw, options)).filter(e => e.raw.trim());
}
export function parsePastedKeys(text = '') {
  const keys = []; let unrecognized = 0;
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    let found = 0;
    for (const part of line.split(/[,;\t]+/)) {
      const whole = part.trim().replace(/^[-*•]\s*/, '').replace(/^["'`“”]+|["'`“”]+$/g, '');
      if (!whole) continue;
      const limpo = whole.replace(/^(?:chave|key|api[_-]?key)\s*=\s*/i, '').replace(/^[A-Za-zÀ-ÿ ]{2,30}:\s+(?=[A-Za-z0-9_-]{8,})/, '');
      const candidates = (!/\s/.test(limpo) && detectProvider(limpo)) ? [limpo] : limpo.split(/\s+/);
      for (const tokenRaw of candidates) {
        const token = tokenRaw.trim().replace(/^["'`“”(\[]+|["'`“”)\].]+$/g, '');
        if (token && detectProvider(token)) { keys.push(token); found++; }
      }
    }
    if (!found) unrecognized++;
  }
  return { keys, unrecognized };
}
export function mergePastedKeys(existing = [], text = '') {
  const keys = (existing || []).map(k => String(k || '').trim()).filter(Boolean);
  const ident = k => k.replace(/^[a-z][a-z0-9_-]*:/i, '');
  const seen = new Set(keys.map(ident));
  const parsed = parsePastedKeys(text);
  const addedKeys = []; let duplicates = 0;
  for (const key of parsed.keys) {
    if (seen.has(ident(key))) { duplicates++; continue; }
    seen.add(ident(key)); keys.push(key); addedKeys.push(key);
  }
  return { keys, addedKeys, added: addedKeys.length, duplicates, unrecognized: parsed.unrecognized };
}
export function pastedKeysStatus(result = {}, { saved = false } = {}) {
  const added = result.added || 0, duplicates = result.duplicates || 0, unrecognized = result.unrecognized || 0;
  return `Entraram ${added} chave(s) nova(s); ${duplicates} já estava(m) na lista; ${unrecognized} linha(s) não reconheci. `
    + (saved ? 'Todas ficaram salvas aqui neste aparelho.' : 'Ficaram só nesta aba, porque “Salvar chaves aqui” está desligado.');
}
export async function readClipboardText(clipboard) {
  if (!clipboard?.readText) return { ok: false, text: '', reason: 'sem-suporte' };
  try {
    const text = await clipboard.readText();
    return String(text || '').trim() ? { ok: true, text: String(text), reason: '' }
      : { ok: false, text: '', reason: 'vazia' };
  } catch { return { ok: false, text: '', reason: 'negada' }; }
}
export function thermalPlan(device={}){const mem=Number(device.deviceMemoryGB??device.deviceMemory)||0;const cores=Number(device.cores??device.hardwareConcurrency)||0;const mobile=/android|iphone|ipad/i.test(String(device.userAgent||''));const weak=mobile||(mem>0&&mem<=4)||(cores>0&&cores<=4);return weak?{weak:true,concurrencyCap:2,aimdStartCap:1,tokenWaitMs:1000,reason:'aparelho-fraco'}:{weak:false,concurrencyCap:12,aimdStartCap:8,tokenWaitMs:250,reason:'folga'};}
export function speedPlan(entries=[],device={}){const ps=entries.length?entries.map(e=>providerFastProfile(e.provider)):[providerFastProfile('gemini')];const s=ps.reduce((a,p)=>a+p.start,0);const keys=Math.max(1,entries.length);const th=thermalPlan(device);return{keys,concurrency:Math.min(th.concurrencyCap,Math.max(...ps.map(p=>p.cap),s+keys)),aimdStart:Math.min(th.aimdStartCap,s),tokenWaitMs:th.tokenWaitMs,thermal:th.reason,warnings:[...new Set(ps.map(p=>p.warning).filter(Boolean))]};}
export function validateKeys(entries = [], { allowNoKey = false } = {}) {
  if (!entries.length) return allowNoKey ? '' : 'Cole sua chave de IA. Sem chave, pegue uma grátis no Google AI Studio.';
  const bad = entries.findIndex(e => !e.provider);
  if (bad >= 0) return `Não reconheci a chave ${bad + 1}. Confira se colou inteira — ou force a empresa com prefixo, ex.: gemini:SUA_CHAVE ou qwen:SUA_CHAVE (Qwen/Bailian), tencent:/huawei:/oracle:/azure:/bedrock:/vertex: conforme a empresa. NEC cotomi (SaaS) pede o endpoint do seu contrato: nec:ENDPOINT|MODELO|CHAVE. Cisco não tem chave pública de LLM: fora sem fingir — quem tem a plataforma usa gateway:URL|MODELO|CHAVE.`;
  const needProject = entries.findIndex(e => AI_PROVIDERS[e.provider]?.needsProjectId && !e.projectId);
  if (needProject >= 0) { const e = entries[needProject];
    return e.provider === 'cloudflare'
      ? 'Cloudflare pede o Account ID junto: cole cloudflare:ACCOUNT_ID:CHAVE.'
      : 'IBM Watson pede o Project ID junto: cole watson:PROJECT_ID:CHAVE (ou watson:eu-de:PROJECT_ID:CHAVE).'; }
  const necBad = entries.findIndex(e => e.provider === 'nec' && !e.endpoint);
  if (necBad >= 0) return 'NEC cotomi (SaaS) pede o endpoint do seu contrato NEC (a documentação pública não traz base URL): cole nec:https://SEU-ENDPOINT/v1/chat/completions|cotomi-fast-v2.0|SUA_CHAVE.';
  const customBad = entries.findIndex(e => e.provider === 'custom' && (!e.endpoint || !e.model));
  if (customBad >= 0) return 'API desconhecida (OpenAI-compatível) pede endereço e modelo: cole gateway:https://api.exemplo.com/v1/chat/completions|MODELO|CHAVE.';
  return '';
}
export function keyOptions(entries = [], device = {}) {
  const [first, ...rest] = entries;
  const slim = (e, i) => ({ provider: e.provider, apiKey: e.apiKey, endpoint: e.endpoint, model: e.model, projectId: e.projectId, poolIndex: i });
  return { provider: first?.provider, apiKey: first?.apiKey, endpoint: first?.endpoint,
    model: first?.model, projectId: first?.projectId, poolIndex: first ? 0 : null,
    alternates: rest.map((e, i) => slim(e, i + 1)), keyPool: entries.map(slim),
    concurrency: speedPlan(entries,device).concurrency, aimdStart: speedPlan(entries,device).aimdStart, tokenWaitMs: speedPlan(entries,device).tokenWaitMs, warnings: speedPlan(entries,device).warnings };
}
export const KEYS_STORAGE = 'tradutor-chaves-salvas';
export function serializeSavedKeys(rawList = [], enabled = false) {
  if (!enabled) return null;
  const keys = rawList.map(k => String(k || '').trim()).filter(Boolean);
  return keys.length ? JSON.stringify({ v: 1, keys }) : null;
}
export function parseSavedKeys(text) {
  try {
    const data = JSON.parse(text || '');
    if (!data || data.v !== 1 || !Array.isArray(data.keys)) return [];
    return data.keys.map(k => String(k || '').trim()).filter(Boolean);
  } catch { return []; }
}
export function saveKeysTo(storage, rawList = [], enabled = false) {
  const text = serializeSavedKeys(rawList, enabled);
  if (!enabled) return false; // desligado pela pessoa: não grava nada
  try {
    if (text) storage.setItem(KEYS_STORAGE, text);
    else storage.removeItem(KEYS_STORAGE);
  } catch { return false; }
  return !!text;
}
export function loadSavedKeys(storage) {
  try { return parseSavedKeys(storage.getItem(KEYS_STORAGE)); } catch { return []; }
}
export function eraseSavedKeys(storage) {
  try { storage.removeItem(KEYS_STORAGE); } catch {}
}
export const GLOSSARY_MAX_TERMS = 8000;
const plausibleTerm = t => t.original.length <= 60 && t.translation.length <= 60 &&
  t.original.trim().split(/\s+/).length <= 6 &&
  t.translation.trim().split(/\s+/).length <= 6 &&
  !/[.!?]$/.test(t.original.trim());
export function glossaryCollector(api, { filename = '', maxTerms = GLOSSARY_MAX_TERMS } = {}) {
  const isPdf = /\.pdf$/i.test(filename), tabular = /\.(csv|tsv)$/i.test(filename);
  const headerRe = /(gloss[aá]rio|glossary|termo\s+original|original\s*[,;|\t]\s*(tradu|translation)|termo\s*[,;|\t]\s*(tradu|translation))/i;
  const headingRe = /^#{0,4}\s*(ap[êe]ndice|anexo|appendix|cap[íi]tulo|chapter)?[\s:.\w-]{0,12}?(gloss[aá]rio|glossary|terminologia|terminology|l[ée]xico|lexicon)(\s+(de|of)\s+\w+)?\s*:?$/i;
  const terms = new Map(), section = new Map(), seenLines = new Set(), prose = new Map();
  const entryRe = /^([\p{L}0-9][\p{L}0-9'’.-]*(?: [\p{L}0-9][\p{L}0-9'’.-]*){0,3}?)(?:\s*\(([^)]{1,40})\))?\s*[:—–]\s+([A-ZÀ-Þ0-9"“].{9,})$/u;
  let current = null;
  let partial = '', batch = [], sectionBatch = [], inSection = false;
  let totalLines = 0, headerFound = false, proseRun = 0;
  const words = t => t.trim().split(/\s+/).length;
  const strict = t => plausibleTerm(t) && words(t.original) <= 3 && words(t.translation) <= 3;
  const flushInto = (lines, map) => {
    for (const term of lines.length ? api.parseGlossary(lines.join('\n')) : []) {
      const key = term.original.toLowerCase();
      if (!map.has(key) && map.size < maxTerms)
        map.set(key, { ...term, plausible: plausibleTerm(term), strict: strict(term) });
    }
  };
  const flush = () => { flushInto(batch, terms); batch = [];
    flushInto(sectionBatch, section); sectionBatch = []; };
  const line = raw => {
    const text = raw.trim(); if (!text) return;
    if (/^\|?[\s:|-]+\|?$/.test(text)) return;
    if (text.length > 200 && !tabular) { if (inSection && ++proseRun >= 40) inSection = false; return; }
    totalLines++;
    if (headingRe.test(text)) { inSection = true; headerFound = true; proseRun = 0; return; }
    if (headerRe.test(text)) headerFound = true;
    const termLike = text.length <= 110 && !/[.!?]$/.test(text) && /[,;\t|]/.test(text);
    if (inSection) {
      const m = !termLike && text.match(entryRe);
      const stop = /^(the|an|a|or|and|also|within|from|into|that|this|with|without|when|than|then|os|as|o|um|uma|de|do|da|em|no|na|por|pelo|pela|que|com|sem|ao|aos)$/i;
      if (m && m[1].trim().split(/\s+/).length <= 4 && m[3].length >= 15 &&
          !m[1].trim().split(/\s+/).some(w => stop.test(w))) {
        proseRun = 0;
        current = { term: m[1].trim(), paren: (m[2] || '').trim(), definition: m[3].trim(), lines: 1 };
        if (!prose.has(current.term.toLowerCase()) && prose.size < maxTerms)
          prose.set(current.term.toLowerCase(), current);
        return;
      }
      if (current && !termLike && current.lines < 8 && current.definition.length < 700) {
        current.definition += ' ' + text; current.lines++; return;
      }
      current = null;
      if (termLike) proseRun = 0; else if (++proseRun >= 40) inSection = false;
    }
    if (seenLines.has(text)) return;
    if (seenLines.size < 100000) seenLines.add(text);
    if (inSection) { if (termLike) sectionBatch.push(text); }
    else batch.push(text);
    if (batch.length + sectionBatch.length >= 2000) flush();
  };
  return {
    push(text) {
      const parts = (partial + text).split(/\r?\n/);
      partial = parts.pop();
      if (partial.length > 100000) { line(partial); partial = ''; }
      parts.forEach(line);
    },
    finish() {
      if (partial) line(partial);
      flush();
      const strip = list => list.map(({ plausible: _p, strict: _s, ...term }) => term);
      const sectionTerms = strip([...section.values()].filter(t => t.plausible));
      const accent = s => /[à-ÿ]/i.test(s), prosePairs = [], mono = [];
      const ptDef = s => (s.toLowerCase().match(/\b(que|de|uma|um|para|com|por|é|são|ao|na|no|do|da)\b/g) || []).length >
        (s.toLowerCase().match(/\b(the|of|to|and|an|is|for|with)\b/g) || []).length;
      for (const e of prose.values()) {
        if (e.paren && (accent(e.term) !== accent(e.paren) || ptDef(e.definition)))
          prosePairs.push(accent(e.paren) && !accent(e.term)
            ? { original: e.term, translation: e.paren, source: 'glossário em prosa da carga' }
            : { original: e.paren, translation: e.term, source: 'glossário em prosa da carga' });
        else mono.push({ original: e.term, translation: '', definition: e.definition,
          source: 'glossário em prosa da carga' });
      }
      const seenPair = new Set(sectionTerms.map(t => t.original.toLowerCase()));
      const pairs = [...(prose.size >= 3 ? [] : sectionTerms),
        ...prosePairs.filter(t => !seenPair.has(t.original.toLowerCase()))];
      if (pairs.length || mono.length) return [...pairs, ...mono];
      const all = [...terms.values()];
      const plausible = strip(all.filter(t => t.plausible));
      const strictCount = all.filter(t => t.strict).length;
      const majority = plausible.length >= 1 && strictCount > totalLines / 2;
      if (isPdf) return headerFound && majority ? plausible : [];
      if (tabular) return strip(all);
      return majority ? plausible : [];
    }
  };
}
export async function* textChunks(file, chunkBytes = 4 * 1048576, onBytes = () => {}) {
  const decoder = new TextDecoder();
  let read = 0;
  if (!file.stream && !file.slice && file.text) { yield await file.text(); return; }
  if (file.stream) {
    const reader = file.stream().getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        read += value.byteLength; onBytes(read);
        const text = decoder.decode(value, { stream: true });
        if (text) yield text;
      }
    } finally { try { await reader.cancel(); } catch {} }
  } else {
    for (let off = 0; off < file.size; off += chunkBytes) {
      const buf = await file.slice(off, off + chunkBytes).arrayBuffer();
      read += buf.byteLength; onBytes(read);
      const text = decoder.decode(buf, { stream: true });
      if (text) yield text;
    }
  }
  const tail = decoder.decode();
  if (tail) yield tail;
}
async function glossaryFromInteropChunks(file, onStage) {
  const { parseInterop } = await import('./interop.js?v=1.2.172');
  const terms = new Map(); let buffer = '';
  const blockRe = /<(tu|trans-unit|termEntry)\b[^>]*>[\s\S]*?<\/\1>/gi;
  const take = (final = false) => {
    const blocks = [...buffer.matchAll(blockRe)].map(m => m[0]);
    if (blocks.length) {
      const last = blocks[blocks.length - 1];
      buffer = buffer.slice(buffer.lastIndexOf(last) + last.length);
      try {
        const inter = parseInterop(file.name, blocks.join('\n'));
        const list = inter.kind === 'glossario' ? inter.glossary
          : inter.segments.filter(x => x.source.length <= 120)
              .map(x => ({ original: x.source, translation: x.translation, source: 'TMX/XLIFF importado' }));
        for (const term of list) {
          const key = term.original.toLowerCase();
          if (!terms.has(key) && terms.size < GLOSSARY_MAX_TERMS) terms.set(key, term);
        }
      } catch {}
    }
    if (!final && buffer.length > 8 * 1048576) buffer = buffer.slice(-1048576);
  };
  for await (const chunk of textChunks(file, 4 * 1048576,
      read => onStage(`Lendo a carga de treinamento… ${Math.round(read / file.size * 100)}%`))) {
    buffer += chunk; take();
  }
  take(true);
  return [...terms.values()];
}
export async function glossaryFromTraining(api, file, onStage = () => {}, opts = {}) {
  if (!file) return [];
  onStage('Lendo a carga de treinamento…');
  const collector = glossaryCollector(api, { filename: file.name });
  if (/\.pdf$/i.test(file.name)) {
    let pages = 0, textPages = 0, chars = 0, totalPages = 0, stoppedEarly = false;
    await api.extractPdfDocument(file, { textOnly: true, collectPages: false, signal: opts.signal,
      onPage: (text, number, total) => {
        pages = number; totalPages = total || number;
        const n = String(text || '').trim().length;
        chars += n; if (n >= 20) textPages++;
        collector.push(text + '\n');
        if (number >= 25 && total > 25 && chars < 500) { stoppedEarly = true; return false; }
      },
      onProgress: p => onStage(`Lendo a carga de treinamento… página ${p.page} de ${p.total} (${p.total ? Math.round((p.done ?? p.page) / (p.totalWanted ?? p.total) * 100) : 0}%)`,
        p.total ? (p.done ?? p.page) / (p.totalWanted ?? p.total) : 0) });
    if (opts.signal?.aborted) throw Object.assign(new Error('Chamada cancelada.'), { code: 'aborted' });
    if (stoppedEarly && totalPages > 25) {
      const sample = [...Array.from({length:40},(_,i)=>totalPages-39+i),
        Math.floor(totalPages/2), Math.floor(totalPages/2)+1].filter(n=>n>25);
      let sampleChars = 0;
      await api.extractPdfDocument(file, { textOnly:true, collectPages:false, pageNumbers:sample, signal: opts.signal,
        onPage:(text)=>{ sampleChars += String(text||'').trim().length; } }).catch(()=>{});
      if (sampleChars >= 500) {
        pages=0; textPages=0; chars=0; stoppedEarly=false;
        await api.extractPdfDocument(file, { textOnly:true, collectPages:false, signal: opts.signal,
          onPage:(text,number,total)=>{ pages=number; totalPages=total||number;
            const n=String(text||'').trim().length; chars+=n; if(n>=20)textPages++;
            collector.push(text+'\n'); },
          onProgress:p=>onStage(`Lendo a carga de treinamento… página ${p.page} de ${p.total} (${p.total ? Math.round((p.done ?? p.page) / (p.totalWanted ?? p.total) * 100) : 0}%)`, p.total?(p.done ?? p.page)/(p.totalWanted ?? p.total):0) });
      }
    }
    let terms = collector.finish();
    const scanned = !terms.length && totalPages > 0 && chars / Math.max(1, pages) < 20 && textPages / Math.max(1, pages) < 0.2;
    const scan = { scanned, pages, totalPages, textPages, chars, stoppedEarly, ocrPages: 0 };
    if (scanned && !terms.length && opts.ocrLocal) {
      if (file.size > 100 * 1048576) {
        scan.ocrSkipped = 'arquivo acima de 100 MB';
        onStage('Carga escaneada sem texto: OCR não rodou (arquivo acima de 100 MB, memória do aparelho).');
      } else {
        const from = Math.max(1, totalPages - 39);
        const pageNumbers = Array.from({ length: totalPages - from + 1 }, (_, i) => from + i);
        onStage(`Carga escaneada sem texto — OCR local das últimas ${pageNumbers.length} páginas (onde o glossário costuma ficar), pode demorar…`, 0.5);
        const ocrFn = opts.ocrFn || (await import('./manga.js?v=1.2.172')).ocrScannedPdfPages;
        const results = await ocrFn(file, { pageNumbers, signal: opts.signal,
          onProgress: p => onStage(`OCR da carga escaneada… página ${p.page} (${p.index} de ${p.total})`,
            p.total ? p.index / p.total : 0) });
        const ocrCollector = glossaryCollector(api, { filename: file.name });
        for (const r of results || []) if (r?.text) ocrCollector.push(r.text + '\n');
        terms = ocrCollector.finish();
        scan.ocrPages = pageNumbers.length;
        terms.forEach(t => { t.source = (t.source || 'carga') + ' (OCR da carga escaneada, conferir)'; });
      }
    }
    terms.trainingScan = scan;
    return terms;
  }
  if (/\.(tmx|tbx|xlf|xliff)$/i.test(file.name))
    return glossaryFromInteropChunks(file, onStage);
  for await (const chunk of textChunks(file, 4 * 1048576,
      read => onStage(`Lendo a carga de treinamento… ${Math.round(read / file.size * 100)}%`))) {
    collector.push(chunk);
    await new Promise(r => setTimeout(r, 0)); // respiro: tela não congela
  }
  return collector.finish();
}
export function selfReferenceTerms(api, pages = [], filename = '') {
  const collector = glossaryCollector(api, { filename });
  for (const page of pages) collector.push(String(page || '') + '\n');
  return collector.finish().map(t => ({ ...t,
    source: 'auto-referencia-original' + (t.source ? ' · ' + t.source : '') }));
}
export async function selfReferenceTermsAsync(api, pages = [], filename = '', onProgress) {
  const collector = glossaryCollector(api, { filename });
  for (let i = 0; i < pages.length; i++) {
    collector.push(String(pages[i] || '') + '\n');
    if ((i + 1) % 20 === 0 || i === pages.length - 1) {
      onProgress?.(i + 1, pages.length);
      await new Promise(r => setTimeout(r, 0)); // respiro: heartbeat pinta
    }
  }
  return collector.finish().map(t => ({ ...t,
    source: 'auto-referencia-original' + (t.source ? ' · ' + t.source : '') }));
}
export function estimateTokens(chars = 0, languages = 1, { parts = 0, glossaryTerms = 0 } = {}) {
  const nParts = parts || Math.max(1, Math.ceil(chars / 16000));
  const overhead = [nParts * 250 + glossaryTerms * 4, nParts * 700 + glossaryTerms * 16];
  const per = [Math.round(chars / 4 * 1.8) + overhead[0],
    Math.round(chars / 3 * 2.4) + overhead[1]];
  return { perLanguage: per, total: [per[0] * languages, per[1] * languages],
    parts: nParts, overhead };
}
export const formatTokens = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' milhões'
  : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : String(n);
export function estimateTime(chars = 0, languages = 1) {
  const parts = Math.max(1, Math.ceil(chars / 16000));
  const rounds = Math.ceil(parts / 4) * Math.max(1, languages);
  return [rounds * 20, rounds * 60]; // segundos [min, max]
}
export const formatTime = seconds => seconds < 90 ? Math.round(seconds) + 's'
  : seconds < 5400 ? Math.round(seconds / 60) + ' min'
  : (seconds / 3600).toFixed(1).replace('.', ',') + ' h';
export const PRICE_AS_OF = PRICE_TABLE_AS_OF;
export function estimateBreakdown(files = [], languages = 1, keys = [], opts = {}) {
  const langs = Math.max(1, languages);
  const perFile = files.map(f => {
    const t = estimateTokens(f.chars || 0, langs, opts);
    return { name: f.name, chars: f.chars || 0, perLanguage: t.perLanguage,
      total: t.total, time: estimateTime(f.chars || 0, langs) };
  });
  const sum = (pick, i) => perFile.reduce((n, f) => n + pick(f)[i], 0);
  const total = [sum(f => f.total, 0), sum(f => f.total, 1)];
  const priced = keys.map(k => priceFor(k.provider, k.model)).filter(Boolean);
  const known = keys.length > 0 && priced.length === keys.length && total[1] > 0;
  const cost = known ? {
    min: Math.min(...priced.map(pr => total[0] / 2 * (pr.inputPer1M + pr.outputPer1M) / 1e6)),
    max: Math.max(...priced.map(pr => total[1] / 2 * (pr.inputPer1M + pr.outputPer1M) / 1e6 * (pr.peakMultiplier || 1))),
    currency: priced[0].currency, peak: priced.some(pr => pr.peakMultiplier > 1),
    models: priced.map(pr => `${pr.provider}:${pr.model}`)
  } : null;
  return { languages: langs, perFile, total,
    time: [sum(f => f.time, 0), sum(f => f.time, 1)],
    price: { known, asOf: PRICE_AS_OF, ...(cost ? { cost } : {}) } };
}
const faixa = r => `${formatTokens(r[0])}–${formatTokens(r[1])} tokens`;
export function estimateLines(files = [], languages = 1, keys = [], opts = {}) {
  const b = estimateBreakdown(files, languages, keys, opts);
  const lines = b.perFile.map(f => f.chars
    ? `📕 ${f.name}: ${faixa(f.perLanguage)} por língua` +
      (b.languages > 1 ? ` · ${faixa(f.total)} nas ${b.languages} línguas` : '') +
      ` · tempo ~${formatTime(f.time[0])}–${formatTime(f.time[1])}`
    : `📕 ${f.name}: estimativa depois de ler (mangá: depois do OCR)`);
  if (b.perFile.length > 1 || b.languages > 1)
    lines.push(`Total (${b.perFile.length} arquivo(s) × ${b.languages} língua(s)): ${faixa(b.total)} · tempo ~${formatTime(b.time[0])}–${formatTime(b.time[1])}, depende da sua IA.`);
  const guard = estimateGuardDecision(b.total, opts.ceilingTokens || 0);
  lines.push(`Guard pelo máximo da faixa: ${formatTokens(guard.guardTokens)} tokens${guard.exceeds ? ' — acima do teto informado' : ''}.`);
  if (opts.providerSamplesMs?.length || opts.jobSamplesMs?.length) {
    const chars = files.reduce((n, f) => n + (f.chars || 0), 0);
    const th = estimateTimeWithHistory({ chars, languages: b.languages,
      providerSamplesMs: opts.providerSamplesMs, jobSamplesMs: opts.jobSamplesMs });
    lines.push(`Tempo pelo histórico (${th.source}): ~${formatTime(th.seconds[0])}–${formatTime(th.seconds[1])}.`);
  }
  const nParts=Math.max(1,Math.ceil(files.reduce((n,f)=>n+(f.chars||0),0)/16000)); lines.push(`Por parte, em média: ${faixa(b.total.map(n=>Math.round(n/nParts)))} em ~${nParts} parte(s) — 6 mil por parte não é o livro inteiro.`);
  lines.push('Faixa de planejamento: inclui texto, resposta esperada, instruções e glossário por parte; gasto real é o que o provedor devolver. / Planning range including text, expected reply, instructions and glossary per part.');
  lines.push(b.price.known
    ? `Preço estimado: ${formatMoney(b.price.cost.min, b.price.cost.currency)}–${formatMoney(b.price.cost.max, b.price.cost.currency)} (tabela de 09/12/2026, ${b.price.cost.models.join(', ')}; metade entrada/metade saída, sem cache/batch${b.price.cost.peak ? '; máximo pode incluir pico quando aplicável' : ''}; pode ter mudado). / Estimated price from the 2026-12-09 table; half input/half output, cache/batch excluded${b.price.cost.peak ? '; maximum may include peak pricing where applicable' : ''}.`
    : 'Preço em dinheiro: desconhecido na tabela de 09/12/2026 para essa chave/modelo — estimo só os tokens. / Price: unknown in the 2026-12-09 table for this key/model; tokens only.');
  return lines;
}
export const progressSanitizeStats={count:0,pairs:{},runBase:0};let pctLog=null;export const setProgressSanitizeLogger=f=>{pctLog=f};export const progressPctSafe=(v,o='barra')=>{let n,bad=0;try{n=+v}catch{bad=1}if(Number.isFinite(n))return Math.max(0,Math.min(100,Math.round(n)));const kind=bad?'inconversivel':v==null?'ausente':n!=n?'nan':'infinito',origin=['formulario','barra','estagio','job','idioma'].includes(o)?o:'desconhecida',k=kind+'|'+origin,pairCount=(progressSanitizeStats.pairs[k]=(progressSanitizeStats.pairs[k]||0)+1);progressSanitizeStats.count++;progressSanitizeStats.kind=kind;progressSanitizeStats.origin=origin;if(pairCount===1||Number.isInteger(Math.log10(pairCount)))try{pctLog?.({count:progressSanitizeStats.count,kind,origin,pairCount,resumo:pairCount>1?1:0})}catch{}return 0};const pctSafe=progressPctSafe;
export const repairStage=(p,onStage)=>{const t=Math.max(1,+p.fixTotal||1),i=Math.min(t,Math.max(1,+p.fixIndex||t));onStage('Corrigindo só a parte com problema…',91+Math.round(3*i/t),`correção ${i} de ${t} · parte ${p.part||p.total||'?'} de ${p.total||'?'}`);};
export function liveEta({ startedAt = 0, now = Date.now(), pct = 0, totalTokens = [0, 0], done = null, totalParts = 0, repairPending = 0 } = {}) {
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const frac = done != null && totalParts > 0
    ? Math.min(1, Math.max(0, done / totalParts))
    : Math.min(1, Math.max(0, pct / 100));
  // Reparo pendente gasta chamada nova (parte inteira de novo):
  // 88/88 com reparo não é "falta 0". Média por parte da faixa.
  const repair = Math.max(0, Math.min(12, Number(repairPending) || 0));
  const perPart = totalParts > 0 ? totalTokens.map(n => n / totalParts) : [0, 0];
  return { elapsed,
    spent: totalTokens.map(n => Math.round(n * frac)),
    remaining: totalTokens.map((n, i) => Math.round(n * (1 - frac) + perPart[i] * repair)),
    eta: frac >= 0.05 && elapsed >= 3 && frac < 1 ? elapsed / frac * (1 - frac) : null };
}
// Prévia do streaming (throttle 800ms).
export function livePreview(onStage, totalPages = 0) {
  let last = 0;
  return ({ part, total, text }) => {
    const now = Date.now(); if (now - last < 800) return; last = now;
    const clean = String(text || '').replace(/<!--[^>]*-->/g, '').replace(/\s+/g, ' ').trim();
    if (clean && total > 0) onStage('Traduzindo…', 18 + Math.round(part / total * 72),
      `parte ${part} de ${total} · chegando: “${clean.slice(-140)}”`);
  };
}
export function coalesceTokens(fn,waitMs=250){const pending=new Map();let timer=0;
const flush=()=>{timer=0;const l=[...pending.values()];pending.clear();for(const e of l)fn(e);};
const push=e=>{pending.set(e?.part??0,e);if(!timer)timer=setTimeout(flush,waitMs);};
push.flush=()=>{if(timer)clearTimeout(timer);flush();};return push;}
// Prévia "máquina virtual" (pedido 09/12/2026): quadro abaixo da
export const PREVIEW_MAX_PANES = 4;
export function previewClean(text = '') {
  return String(text || '').replace(/<!--[^>]*-->/g, '').replace(/\s+/g, ' ').trim();
}
export function previewTail(text = '', max = 900) {
  const clean = previewClean(text);
  return clean.length > max ? '…' + clean.slice(-max) : clean;
}
// Últimas palavras = região que está mudando (destaque na tela).
export function previewSplitRecent(text = '', max = 900, recentChars = 140) {
  const tail = previewTail(text, max);
  if (tail.length <= recentChars) return { head: '', recent: tail };
  const cut = tail.lastIndexOf(' ', tail.length - recentChars);
  const at = cut > 0 ? cut + 1 : tail.length - recentChars;
  return { head: tail.slice(0, at), recent: tail.slice(at) };
}
// Estado dos painéis por parte: no máximo PREVIEW_MAX_PANES, o pronto
// ver diario.
export function previewReduce(panes = [], event = {}) {
  const key = `${event.language || event.targetLanguage || ''}|${event.part || 0}`;
  let list = panes.map(x => ({ ...x }));
  if (event.type === 'stop') return list.map(x =>
    x.status === 'traduzindo' || x.status === 'aguardando' ? { ...x, status: 'parado' } : x);
  let pane = list.find(x => x.key === key);
  if (!pane) {
    pane = { key, part: event.part || 0, total: event.total || 0, status: 'aguardando',
      provider: '', model: '', poolIndex: null, language: event.language || event.targetLanguage || '',
      start: event.start || null, end: event.end || null, source: '', text: '', streamed: false };
    list.push(pane);
  }
  for (const f of ['total', 'provider', 'model', 'poolIndex', 'start', 'end'])
    if (event[f] != null && event[f] !== '') pane[f] = event[f];
  if (event.source) pane.source = previewTail(event.source, 600);
  if (event.type === 'start') pane.status = 'traduzindo';
  if (event.type === 'token') { pane.status = 'traduzindo'; pane.streamed = true;
    pane.text = previewTail(event.text || (pane.text + (event.delta || '')), 1200); }
  if (event.type === 'done') { pane.status = 'pronto';
    if (event.translation) pane.text = previewTail(event.translation, 1200); }
  while (list.length > PREVIEW_MAX_PANES) {
    const i = list.findIndex(x => x.status === 'pronto' || x.status === 'parado');
    list.splice(i >= 0 ? i : 0, 1);
  }
  return list;
}
// Região em %: união dos itens do trecho; sem casamento, bloco
// inteiro (não é bbox exato). Sem itens: null.
export function previewRegion(layoutPage, source = '') {
  const items = (layoutPage?.items || []).filter(i => i && i.width > 0 && i.height > 0);
  const W = layoutPage?.width, H = layoutPage?.height;
  if (!items.length || !W || !H) return null;
  const norm = t => previewClean(t).toLowerCase();
  const src = norm(source);
  const matched = src ? items.filter(i => { const t = norm(i.text);
    return t.length >= 4 && src.includes(t.slice(0, 60)); }) : [];
  const use = matched.length ? matched : items;
  const x0 = Math.min(...use.map(i => i.x)), y0 = Math.min(...use.map(i => i.y));
  const x1 = Math.max(...use.map(i => i.x + i.width)), y1 = Math.max(...use.map(i => i.y + i.height));
  const pct = (v, total) => Math.max(0, Math.min(100, v / total * 100));
  return { left: pct(x0, W), top: pct(y0, H), width: pct(x1 - x0, W), height: pct(y1 - y0, H),
    exact: matched.length > 0 };
}
// Campo 1.1.54 (print 15:24): quadro da prévia com retângulo branco
export function previewPageNote(state, { page = 0, reason = '', blank = false } = {}, lang = 'pt') {
  const en = !String(lang || 'pt').toLowerCase().startsWith('pt');
  if (state === 'desenhando') return en ? `drawing page ${page} of the PDF…` : `desenhando a página ${page} do PDF…`;
  if (state === 'pronta') return blank
    ? (en ? `page ${page} drawn — it looks blank/white in the original PDF` : `página ${page} desenhada — ela parece em branco no PDF original`)
    : (en ? `page ${page} of the PDF` : `página ${page} do PDF`);
  if (state === 'falhou') return en
    ? `page preview failed${page ? ' (page ' + page + ')' : ''}: ${reason || 'unknown error'} — translation continues without the page image`
    : `prévia da página falhou${page ? ' (página ' + page + ')' : ''}: ${reason || 'erro desconhecido'} — a tradução continua sem a imagem da página`;
  if (state === 'sem-pagina') return en
    ? 'no page image for this file type — parts appear below as they arrive'
    : 'sem imagem de página pra este tipo de arquivo — as partes aparecem abaixo conforme chegam';
  return en ? 'preparing the page preview — no page drawn yet'
            : 'preparando a prévia da página — nenhuma página desenhada ainda';
}
export function canvasLooksBlank(canvas) {
  try { const { width: w, height: h } = canvas; if (!w || !h) return true;
    const ctx = canvas.getContext('2d');
    for (let k = 0; k < 9; k++) { const y = Math.min(h - 1, Math.floor(h * k / 8));
      const d = ctx.getImageData(0, y, w, 1).data;
      for (let i = 0; i < d.length; i += 16)
        if (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240) return false; }
    return true; } catch { return false; }
}
export function createPdfPreviewRenderer(file, { maxSide = 1200, loadPdfJsFn = null } = {}) {
  let pdf = null, openPromise = null, url = null, seq = 0, closed = false, renderTask = null;
  // Q-049: open memoizado, um documento/URL.
  const open = () => (openPromise ??= (async () => {
    const cdn = await import('./cdn.js?v=1.2.172');
    const pdfjs = await (loadPdfJsFn || cdn.loadPdfJs)();
    pdf = await cdn.openPdfBlob(pdfjs, file);
    if (closed) { try { await pdf.destroy(); } catch {} pdf = null; }
    return pdf;
  })().catch(e => { openPromise = null; throw e; }));
  return {
    async show(pageNumber, canvas) {
      const mine = ++seq;
      const doc = await open();
      if (closed || mine !== seq || !doc) return false;
      const page = await doc.getPage(Math.max(1, Math.min(doc.numPages, pageNumber || 1)));
      // Q-049: revalida depois do getPage e cancela/aguarda o render
      // anterior — dois page.render() no mesmo canvas o PDF.js rejeita
      // e a página sumia pelo resto da tradução paralela.
      if (closed || mine !== seq) { page.cleanup(); return false; }
      try { renderTask?.cancel(); } catch {}
      try { await renderTask?.promise; } catch {}
      if (closed || mine !== seq) { page.cleanup(); return false; }
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(maxSide / Math.max(base.width, base.height), 2);
      const viewport = page.getViewport({ scale });
      canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
      const task = renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport });
      try { await task.promise; }
      catch (e) { page.cleanup();
        if (closed || mine !== seq || e?.name === 'RenderingCancelledException') return false;
        throw e; }
      finally { if (renderTask === task) renderTask = null; }
      page.cleanup();
      return mine === seq && !closed;
    },
    async close() { closed = true; seq++; openPromise = null;
      try { renderTask?.cancel(); } catch {} renderTask = null;
      try { await pdf?.destroy(); } catch {}
      pdf = null; if (url) URL.revokeObjectURL(url); url = null; }
  };
}
export function guessNllbSource(t=''){const x=String(t);
 if(/[іїєґІЇЄҐ]/.test(x))return 'ukr_Cyrl'; if(/[\u0400-\u04FF]/.test(x))return 'rus_Cyrl';
 if(/[\u3040-\u30FF]/.test(x))return 'jpn_Jpan'; if(/[\uAC00-\uD7AF]/.test(x))return 'kor_Hang';
 if(/[\u4E00-\u9FFF]/.test(x))return 'zho_Hans'; if(/[\u0600-\u06FF]/.test(x))return 'arb_Arab';
 if(/[\u1200-\u137F]/.test(x))return 'amh_Ethi'; return 'eng_Latn';}
export async function opfsCheckpoint(parts=[],nav=globalThis.navigator,{mission=false,targetLanguage=''}={}){
 if(mission)return false;
 let w=null;
 try{const texto=JSON.stringify({schemaVersion:1,savedAt:Date.now(),targetLanguage:String(targetLanguage||''),partsCount:parts.length,parts});
  // OPFS 26/12: quota compartilhada conferida antes de criar o
  // arquivo; estimate ausente/invalido nao bloqueia nem inventa.
  const est=await nav?.storage?.estimate?.().catch(()=>null);
  if(Number.isFinite(est?.quota)&&Number.isFinite(est?.usage)&&
   Math.max(0,est.quota-est.usage)<new TextEncoder().encode(texto).length)
   return false;
  const root=await nav?.storage?.getDirectory?.(); if(!root)return false;
  const fh=await root.getFileHandle('tradutor-checkpoint.json',{create:true});
  w=await fh.createWritable(); await w.write(texto); await w.close(); return true; // LIC-210 metadados aditivos
 }catch{ try{await w?.abort?.();}catch{} return false}}
export async function opfsClear(nav=globalThis.navigator){
 try{const root=await nav?.storage?.getDirectory?.(); if(!root?.removeEntry)return false;
  await root.removeEntry('tradutor-checkpoint.json'); return true;
 }catch(e){ return e?.name==='NotFoundError'; }} // ausente ja esta limpo
export function mergeRestoreMeta(old={},incoming={}){
 const seen=new Set(),timeHistory=[];
 for(const t of [...(old.timeHistory||[]),...(incoming.timeHistory||[])]){
  const k=JSON.stringify(t); if(seen.has(k))continue; seen.add(k); timeHistory.push(t);}
 return {usageUnknown:Math.max(old.usageUnknown||0,incoming.usageUnknown||0),
  timeHistory:timeHistory.slice(-20)};}

// Cascata NLLB+Qwen: motor em nllb-qwen-cascata.js (preguicoso).
export async function fillHybridLocally(project,opts={}){
 const c=await import('./nllb-qwen-cascata.js?v=1.2.172');
 return c.fillHybridLocally(project,{...opts,
  carregarModeloLocal,buildEvidence:(await import('./evidence.js?v=1.2.172')).buildEvidence});}

export async function fillMissingLocally(project,{language,missionOn=false,sourceLanguage='',requireExplicitSource=false,onStage=()=>{},signal,localTranslate,onPartDone,localModelId=null,localRestricted=false,localConfirmed=false,localClient=null,glossary=[],progressBase=18,hybrid=false}={}){
 if(hybrid)return fillHybridLocally(project,{language,sourceLanguage,onStage,signal,glossary,onPartDone,progressBase});
 const missing=project.parts.filter(x=>!String(x.translation||'').trim());
 if(!missing.length)return 0;
 let nllb=null,explicitSrc=null;
 if(!localModelId){
  nllb=await import('./local-ia.js?v=1.2.172');
  if(!nllb.nllbCode(language))throw new Error(`NLLB local não conhece a língua “${language}” — nada inventado; o pronto segue guardado.`);
  if(sourceLanguage){
   explicitSrc=nllb.nllbCode(sourceLanguage);
   if(!explicitSrc)throw new Error(`Neurotradução: NLLB não conhece a língua de origem “${sourceLanguage}” — nada inventado, nenhum modelo foi carregado; o pronto segue guardado.`);
  }else if(requireExplicitSource)
   throw new Error('Neurotradução: escolha a língua de origem explicitamente (sem detectar automaticamente nesta rota); nenhum modelo foi carregado e o pronto segue guardado.');
 }
 const stageTitle=localModelId?'Modelo local sem fichinha':requireExplicitSource?'Neurotradução neural':'Estação Espacial: motor local neste aparelho';
 const base=Math.min(89,Math.max(0,Number(progressBase)||0));
 const pctOf=frac=>Math.round(base+Math.min(1,Math.max(0,frac))*(90-base));
 onStage(stageTitle,base,
  localModelId?`${missing.length} parte(s) no LLM local deste aparelho — qualidade abaixo de IA grande; confira nomes, números e glossário`
  :`${missing.length} parte(s) sem rede/chave — NLLB-200 local (~600 MB na 1ª vez)${sourceLanguage?` · ${sourceLanguage} → ${language}`:''}, qualidade abaixo de IA grande e NÃO MEDIDA; confira o glossário`);
 let fn=localTranslate;
 if(!fn&&localModelId)fn=await prepararTradutorLocal({localModelId,localRestricted,localConfirmed,localClient,language,glossary,signal,onStage});
 if(!fn){const m=nllb||await import('./local-ia.js?v=1.2.172');
  // tamanho/licença + disco + cancelamento antes de baixar ~600 MB.
  const confirmDownload=typeof confirm==='function'
   ? confirm('Baixar o modelo local NLLB-200 (~600 MB, uma vez, licença CC-BY-NC-4.0)? Ele roda neste aparelho e pode demorar/esquentar no celular. Cancelar não baixa nada e o pronto segue guardado.')
   : false;
  const pipe=await m.loadNllb({signal,checkStorage:true,confirmDownload,
   onProgress:t=>onStage(stageTitle,base,t)});
  fn=(text,src)=>pipe(text,{src,tgt:m.nllbCode(language)});}
 let done=0;
 // auto-pausa local
 let autoPauseDecision=null; try{ ({autoPauseDecision}=await import('./manga.js?v=1.2.172')); }catch{}
 const paceSamples=[];
 // Local/neural roda 1 por vez no aparelho; dedup+cache fazem
 // parte repetida/confirmada nunca regastar. Teto = faltantes.
 const {runParallel}=await import('./parallel-executor.js?v=1.2.172');
 const {createTranslationBus}=await import('./translation-bus.js?v=1.2.172');
 const {chooseConcurrency}=await import('./scheduler.js?v=1.2.172');
 const {buildEvidence}=await import('./evidence.js?v=1.2.172');
 const cache=new Map();
 for(const part of project.parts)
  if(part.translation&&part.source)cache.set(part.source,{text:part.translation});
 const aplicar=(part,text)=>{
  part.translation=text; part.origin=localModelId?'local-llm':'local-nllb';
  part.translationEngine=localModelId?'local-llm':'neural';
  part.translationModel=localModelId||nllb?.NLLB_MODEL||'Xenova/nllb-200-distilled-600M';
  part.sourceLanguage=sourceLanguage||part.sourceLanguage||'';
  part.targetLanguage=language; part.evidence=buildEvidence(part);};
 const engineName=localModelId?'local-llm':'neural';
 const bus=createTranslationBus({[engineName]:async part=>{
  const partT0=Date.now();
  const src=explicitSrc||nllb?.nllbCode(part.sourceLanguage)||guessNllbSource(part.source);
  // Ticket #141: trecho curto por frase (NLLB não é modelo de
  // parte inteira) + etapa viva por trecho, sem silêncio longo.
  const maxCharsNllb=nllb?.maxCharsNllbArm?.(nllb?.planoNllbArm?.({userAgent:globalThis.navigator?.userAgent,deviceMemoryGB:globalThis.navigator?.deviceMemory,cores:globalThis.navigator?.hardwareConcurrency}))??420;
  const chunks=localModelId?[{text:part.source,translate:true,sep:''}]:nllb.splitNeuralChunks(part.source,maxCharsNllb);
  const totalChunks=chunks.filter(c=>c.translate).length||1;
  const partNo=missing.indexOf(part)+1;
  let chunkNo=0; const out=[];
  for(const chunk of chunks){
   if(!chunk.translate){out.push(chunk.text+chunk.sep);continue;}
   chunkNo++;
   onStage(stageTitle,pctOf((done+(chunkNo-1)/totalChunks)/missing.length),
    `parte ${partNo} de ${missing.length} · trecho ${chunkNo} de ${totalChunks} · há ${Math.round((Date.now()-partT0)/1000)}s neste aparelho`);
   out.push(String(await fn(chunk.text,src)||'').trim()+chunk.sep); }
  paceSamples.push({ms:Date.now()-partT0,code:null});
  const decision=autoPauseDecision?.(paceSamples,{floorMs:60000,severeMs:180000});
  if(decision?.pause)
   throw Object.assign(new Error('Pausei sozinho para o aparelho descansar — o pronto está guardado; espera esfriar e toca Retomar.'),{code:'auto-pausa-aparelho',reason:decision.reason});
  return {text:out.join('')};}});
 const {results,stats}=await runParallel(missing,
  part=>bus.translate(engineName,part,{sourceLanguage,targetLanguage:language}),
 {concurrency:chooseConcurrency({deviceMemoryGB:globalThis.navigator?.deviceMemory}),
  cache,maxCalls:missing.length,signal,
  keyOf:part=>part.source,
  onEvent:e=>{ if(e.type!=='result')return;
   for(const part of missing)if(part.source===e.key&&!part.translation){
    aplicar(part,cache.get(e.key).text); done++;
    onPartDone?.(project,{part:project.parts.indexOf(part)+1,status:'conferida'});}
   opfsCheckpoint(project.parts.map(x=>x.translation||''),globalThis.navigator,{mission:missionOn,targetLanguage:language});
   onStage(stageTitle,pctOf(done/missing.length),`parte ${done} de ${missing.length} pronta e guardada`);}});
 // Cache/dedup: resultado alinhado aplica a quem o evento não tocou.
 missing.forEach((part,i)=>{ if(!part.translation&&results[i]?.text!=null){
  aplicar(part,results[i].text); done++; }});
 onStage(stageTitle,90,
  `${done} parte(s) · ${stats.calls} despacho(s) · ${stats.fromCache} do guardado · ${stats.deduped} repetida(s) sem regastar`);
 return done;}
// Rota OCR em ocr-rota.js (sem DOM, sem engolir erro).
export async function translateBasic(api, { book, training, key, keys, language, sourceLanguage='', translationEngine='llm', doc: preDoc, glossary: preGlossary, preTranslations, expectedReadyParts=0, expectedReadyPages=0, pendingRepair=[], suspectParts=[], legitEmpty=[], negativeMemory=[], sworn, diplomatic, ocrLocal, focusPage, spaceStation, consensus, pivot, enterprise, deferPdf, localModelId=null, localRestricted=false, localConfirmed=false, missionOn=false }, hooks = {}) {
  const { onStage = () => {}, signal } = hooks;
  // ainda não ligado é erro nomeado, nunca troca silenciosa.
  const engine=String(translationEngine||'llm').trim().toLowerCase();
  if(!['llm','neural','hybrid'].includes(engine))
    throw new Error(`motor de tradução desconhecido ou ainda não ligado: “${translationEngine}”. Motores ligados: llm, neural, hybrid; nada foi traduzido.`);
  const neuralOn=engine==='neural'||engine==='hybrid'; const hybridOn=engine==='hybrid';
  const { provider, apiKey: cleanKey, endpoint, alternates, keyPool, concurrency, aimdStart, tokenWaitMs, model, projectId } = keyOptions(keys?.length ? keys : collectKeys([key]), {deviceMemoryGB:globalThis.navigator?.deviceMemory,cores:globalThis.navigator?.hardwareConcurrency,userAgent:globalThis.navigator?.userAgent});
  onStage('Extraindo o texto do livro…', 0);
  const doc = preDoc || await api.extractPdfDocument(book, { signal, deferArt: true, // 1.1.76 ticket #14
    onProgress: p => onStage('Extraindo o texto do livro…', p?.page && p?.total ? Math.round(p.page / p.total * 15) : 0,
      p?.page ? `Página ${p.done ?? p.page} de ${p.total} (${Math.round((p.done ?? p.page) / Math.max(1,p.total) * 100)}% da leitura)` : '')
  });
  const scanned = api.scannedPageNumbers ? api.scannedPageNumbers(doc.pages, doc.layoutPages) : [];
  // a folha toda; a fusão só troca parcial por OCR bem mais completo.
  const rawOcrCandidates = api.wholePageOcrPageNumbers
    ? api.wholePageOcrPageNumbers(doc.pages, doc.layoutPages) : scanned;
  const provisional=preTranslations?.length?api.createProject?.({pages:doc.pages,glossary:preGlossary||[],pdfName:book.name}):null;
  let resumeState=null;
  if(provisional && preTranslations?.length){
    if(api.applyPreTranslations) api.applyPreTranslations(provisional,preTranslations);
    else preTranslations.forEach((t,i)=>{if(t&&provisional.parts[i])provisional.parts[i].translation=t;});
    resumeState=resumeStateDecision({saved:preTranslations,totalPages:doc.pages.length,
      totalParts:provisional.parts.length,projectParts:provisional.parts,
      expectedReadyParts,expectedReadyPages,pendingRepair,suspectParts,legitEmpty});
    if(resumeState.blocked) throw new Error(resumeState.message);
    if(resumeState.pageDivergence) hooks.onEvent?.({type:'checkpoint-page-divergence',
      markerPages:resumeState.markerPages,coveragePages:resumeState.coveragePages,
      expectedPages:resumeState.expectedReadyPages,suspectParts:resumeState.suspectParts});
    if(resumeState.onlyRepair) onStage('Continuando de onde parou…',92,resumeState.message);
    else if(resumeState.pageDivergence) onStage('Continuando de onde parou…',18,resumeState.message);
  }
  const ocrCandidates=ocrCandidatesForResume(rawOcrCandidates,provisional?.parts||[],doc.layoutPages,resumeState?.onlyRepair);
  let ocrPages = [], ocrFailed = [];
  const autoOcr = ocrCandidates.length > 0 && !(doc.ocrRoute === 'ia-labs' && !scannedMajority(doc.pages, 0.7));
  const progressBase = autoOcr ? 45 : 18;
  if (autoOcr) {
    onStage('Livro escaneado detectado — lendo as páginas automaticamente…', 16,
      `${ocrCandidates.length} página(s) sem texto ou com camada parcial; preparando a leitura neste aparelho (página pronta fica guardada)${ocrCandidates.length > 60 ? ' · ' + ocrLongDocNotice({ total: ocrCandidates.length, persisted: storagePersistedState == null ? null : !!storagePersistedState }) : ''}`);
    let ocrBeat = null;
    try {
      const mangaMod = await import('./manga.js?v=1.2.172');
      const ocrFn = hooks.ocrPagesFn || mangaMod.ocrScannedPdfPages;
      const ocrHeartbeatText = mangaMod.ocrHeartbeatText;
      const ocrRoute = doc.ocrRoute === 'ia-labs' ? 'fallback-local' : 'local', ocrSeen = [];
      let ocrWorstMs = 0, ocrPageStartedAt = Date.now(), ocrLastPage = 0;
      // Ticket #145: relógio da etapa sem página pronta.
      let ocrLast = { phase: 'abrindo-pdf', page: 0, done: 0, total: ocrCandidates.length };
      // Ticket #146: relógio vivo de 1s (antes 5s), ritmo medido,
      // espera nomeada — cliente nunca espera no escuro.
      const ocrBeatT0 = Date.now(); let ocrProgressAt = ocrBeatT0, ocrDoneSeen = 0, ocrFreshDone = 0;
      ocrBeat = setInterval(() => { try {
        if ((ocrLast.done || 0) > ocrDoneSeen) { ocrDoneSeen = ocrLast.done; ocrProgressAt = Date.now(); }
        onStage('Lendo página escaneada neste aparelho…', 16 + Math.round((ocrLast.done || 0) / Math.max(1, ocrLast.total) * 29),
          ocrLiveText({ ...ocrLast, freshDone: ocrFreshDone, elapsedMs: Date.now() - ocrBeatT0, sinceProgressMs: Date.now() - ocrProgressAt })); } catch {} }, 1000);
      const ocrResults = await ocrFn(book,
        { pageNumbers: ocrCandidates, signal, sourceLanguage, requireOcrLines: true, ocrCache: hooks.ocrCache || null,
          onEvent: hooks.onEvent,
          onProgress: p => { ocrLast = { phase: p.phase || 'reconhecendo', page: p.page || 0, done: p.done ?? p.index ?? 0, total: p.total || ocrCandidates.length }; if (p.phase === 'auto-pausa') { hooks.onEvent?.({type:'auto-pausa',what:ocrRoute,page:p.page,reason:p.reason,baselineMs:p.baselineMs,recentMs:p.recentMs}); onStage('Pausei para o aparelho descansar', 16 + Math.round((p.done||0) / Math.max(1,p.total||ocrCandidates.length) * 29), 'o ritmo caiu muito — o pronto está guardado; espera esfriar e toca Retomar'); return; } if (p.phase && p.ocrMs == null) hooks.onEvent?.({type:'ocr-stage',what:ocrRoute,page:p.page,index:p.index,total:p.total,phase:p.phase,width:p.width,lane:p.lane}); const done = p.done ?? p.index;
            const total = Math.max(1, p.total || ocrCandidates.length);
            if (p.page !== ocrLastPage) { ocrLastPage = p.page; ocrPageStartedAt = Date.now(); }
            if (p.ocrMs != null) ocrWorstMs = Math.max(ocrWorstMs, p.ocrMs);
            const etaObj = LOG_DIAG ? honestOcrEta({ done, total, etaMs: p.etaMs || 0,
              currentMs: Date.now() - ocrPageStartedAt, worstMs: ocrWorstMs, timeoutMs: 60000 }) : null;
            const eta = etaObj ? (etaObj.text ? ' · ' + etaObj.text : '')
              : (p.etaMs > 0 && done > 0 && done < total
              ? ` · faltam ~${Math.max(1, Math.round(p.etaMs / 60000))} min pelo ritmo medido`
              : (done === 0 ? ' · lendo 1ª página no aparelho…' : ''));
            if (done > ocrDoneSeen) { ocrDoneSeen = done; ocrProgressAt = Date.now(); }
            if (p.phase === 'pronta' && p.ocrMs != null && !p.cached) ocrFreshDone++;
            onStage('Lendo página escaneada neste aparelho…',
              16 + Math.round(done / total * 29),
              ocrLiveText({ phase: p.phase || 'reconhecendo', page: p.page || 0, done, total,
                freshDone: ocrFreshDone,
                elapsedMs: Date.now() - ocrBeatT0, sinceProgressMs: Date.now() - ocrProgressAt }));
            if (p.ocrMs != null) { hooks.onEvent?.({ type: 'ocr-page', what: ocrRoute, page: p.page, index: done, total, ms: p.ocrMs, renderMs: p.renderMs || 0, preprocessMs: p.preprocessMs || 0, recognizeMs: p.recognizeMs || 0, chars: p.chars || 0, cached: p.cached || 0, densityPct: p.density == null ? null : Math.round(p.density * 100), confidence: p.confidence, classificacao: p.classificacao });
              ocrSeen.push({ ms: p.ocrMs, chars: p.chars || 0, cached: p.cached || 0, classificacao: p.classificacao });
              if (done % 10 === 0 && done < total) hooks.onEvent?.({ type: 'ocr-summary', ...ocrSummaryStats(ocrSeen, ocrRoute, 1, { done, total }) }); } } });
      clearInterval(ocrBeat);
      const ocrList = Array.isArray(ocrResults) ? ocrResults : [];
      hooks.onEvent?.({ type: 'ocr-summary', ...ocrSummaryStats(ocrList.map(r => ({ ms: r?.ocrMs, cached: r?.cached, text: r?.text || '', classificacao: r?.classificacao })), ocrRoute, 0, { done: ocrList.length, total: ocrCandidates.length }) });
      if (LOG_DIAG) hooks.onEvent?.({ type: 'diag', what: diagBlock({ version: APP_VERSION, logdiag: 1,
        persisted: storagePersistedState,
        pages: doc.pages.length, page: ocrList.at(-1)?.page || 0, done: ocrList.length, total: ocrCandidates.length,
        phase: 'pronta', elapsedSec: 0, timeoutSec: 60, pending: 0, fichinhas: 0,
        classificacao: ocrList.at(-1)?.classificacao }) });
      // (colunas detectadas sem rede; imagem nunca guardada).
      try { const { columnsFromOcrLines } = await import('./manga.js?v=1.2.172');
        for (const r of (Array.isArray(ocrResults) ? ocrResults : [])) {
          const lp = doc.layoutPages?.[r.page - 1];
          if (lp && r.ocrLines?.length) { lp.ocrLines = r.ocrLines;
            lp.columns = Math.max(lp.columns || 1, columnsFromOcrLines(r.ocrLines)); }
        } } catch { /* geometria é dica; texto segue */ }
      const merged = api.mergeOcrPages(doc.pages, ocrResults);
      doc.pages = merged.pages; ocrPages = merged.ocrPages; ocrFailed = merged.failed;
      if (merged.failed.length) onStage('Leitura automática terminou com falhas', 45, `sem texto reconhecido: p. ${merged.failed.join(', p. ')}`);
      if (LOG_DIAG) { const c = k => ocrList.filter(r => r?.classificacao === k).length;
        onStage('Leitura escaneada: resumo', 45,
          `${ocrList.length} página(s) em imagem: ${c('ok') + c('pouco-texto')} com texto, ${c('branco_provavel')} prováveis em branco, ${c('ilustracao_ou_baixa_confianca')} ilustrações/ilegíveis, ${c('falha_ocr')} falha(s) — toque para conferir`); }
    } catch (e) {
      clearInterval(ocrBeat);
      if (e?.code === 'aborted' || e?.code === 'auto-pausa-aparelho' || signal?.aborted) throw e;
      if (!resumeState?.onlyRepair && (scannedMajority(doc.pages, 0.7) || !doc.pages.some(pg => pg.trim())))
        throw new Error(`Livro escaneado: ${scanned.length || doc.pages.filter(pg => pg.trim().length < 20).length} de ${doc.pages.length} páginas sem texto legível (foto de página). Tentei ler automaticamente neste aparelho e não consegui (${e?.message || e}). O pronto fica guardado; tenta de novo ou manda ticket.`);
      onStage('Leitura automática falhou nas páginas escaneadas', 45, String(e?.message || e));
    }
  }
  // #45: escaneado sem leitura = parar honesto, nunca PDF branco.
  if (scannedMajority(doc.pages, 0.7) && !resumeState?.onlyRepair) throw new Error(
    `Livro escaneado: ${scanned.length || doc.pages.filter(p => p.trim().length < 20).length} de ${doc.pages.length} páginas sem texto legível (foto de página). ` +
    'A leitura automática não reconheceu texto bastante. O pronto fica guardado; tenta de novo ou manda ticket.');
  if (!doc.pages.some(p => p.trim()) && !resumeState?.onlyRepair) throw new Error(scanned.length
    ? 'Sem texto nesse PDF — a leitura automática do escaneado não reconheceu nada.'
    : 'Sem texto nesse PDF.');
  const glossary = preGlossary || await glossaryFromTraining(api, training, s => onStage(s, progressBase), { ocrLocal: autoOcr, signal, ocrFn: hooks.ocrFn }); // Q-032: OCR da carga também neste caminho…
  const gp = ocrPages.length ? ocrPages : doc.ocrRoute === 'ia-labs' ? ocrCandidates : [];
  if (gp.length) { const ts = [...new Set((glossary||[]).map(t=>String(t.original||'').trim().toLowerCase()).filter(t=>t.length>1))], hay = gp.map(n=>String(doc.pages[n-1]||'').toLowerCase());
    hooks.onEvent?.({ type:'ocr-glossary', pages:gp.length, terms:ts.length, matches:ts.filter(t=>hay.some(h=>h.includes(t))).length }); }
  const project = api.createProject({ pages: doc.pages, glossary, pdfName: book.name, restricted:localRestricted||missionOn, localOnly:localRestricted||missionOn||!!spaceStation });
  project.targetLanguage = language; project.sourceLanguage = sourceLanguage || '';
  project.translationEngine = engine; project.sworn = !!sworn; // Q-022: offline não passa por automateTranslation
  project.pendingRepair=normalizePartList(pendingRepair,project.parts.length);
  project.negativeMemory=cleanNegativeMemory(negativeMemory); // LIC-224: anel restaurado semeia o Retomar
  project.suspectParts=normalizePartList([...(suspectParts||[]),...(resumeState?.suspectParts||[])],project.parts.length);
  // absoluto, não só pelo índice (slot errado = licença na p.1).
  if (api.applyPreTranslations) api.applyPreTranslations(project, preTranslations || []);
  else (preTranslations || []).forEach((text, i) => {
    if (text && project.parts[i]) project.parts[i].translation = text;
  });
  hooks.onProject?.(project);
  const resumed = savedPartsInfo(preTranslations || [], project.parts);
  if (resumed.parts) onStage('Continuando de onde parou…', progressBase, resumeLine(resumed));
  project.layoutPages = doc.layoutPages; project.pageSizes = doc.pageSizes; project.ocrPages = ocrPages; project.ocrFailed = ocrFailed;
  const totalPages = doc.pages.length;
  const live = livePreview(onStage, totalPages);
  onStage('Traduzindo…', progressBase, `${pageLabel(totalPages)} · ${glossary.length} termos da carga`);
  const localFill=()=>fillMissingLocally(project,{language,missionOn,sourceLanguage,requireExplicitSource:false,onStage,signal,progressBase,localTranslate:hooks.localTranslate,localModelId:neuralOn?null:localModelId,localRestricted,localConfirmed,localClient:hooks.localClient,glossary,hybrid:hybridOn,
    onPartDone:(pr,p)=>{ const part=pr.parts[p.part-1]; // Estação Espacial: prévia na chegada, sem fingir streaming
      hooks.onPreview?.({type:'done',part:p.part,total:pr.parts.length,language,project:pr,
        start:part?.start,end:part?.end,source:part?.source,translation:part?.translation,
        provider:neuralOn?'local-nllb':localModelId?'local-llm':'local-nllb',
        model:neuralOn?'Xenova/nllb-200-distilled-600M':localModelId||'',poolIndex:null});
      hooks.onPartDone?.(pr,p); }});
  const offline=typeof navigator!=='undefined'&&navigator.onLine===false;
  if(neuralOn){
    // Escolha explícita não cai calado para IA geral se falhar:
    // erro sobe nomeado e o pronto guardado não se perde.
    onStage('Neurotradução neural',progressBase,
      `NLLB-200 local · ${sourceLanguage||'origem não escolhida'} → ${language} · qualidade NÃO MEDIDA, QA e gate conferem depois`);
    await localFill();
  } else if(localModelId||(spaceStation&&(!provider||offline))){
    onStage('Estação Espacial: sem rede/chave, motor local',progressBase,'nada sai deste aparelho; o pronto fica guardado parte a parte');
    await localFill();
  } else try{ await api.automateTranslation(project, { appVersion: APP_VERSION,
    provider, apiKey: cleanKey, endpoint, alternates, keyPool, model, projectId, sourceLanguage: sourceLanguage||undefined, targetLanguage: language, tokenBase: TOKEN_BASE,
    signal, concurrency, aimdStart, maxFixRounds: 1, sworn: !!sworn, consensus: !!consensus, pivot: !!pivot, enterprise: !!enterprise, fetchImpl: hooks.fetchImpl,
    // ver diario.
    focusPart: focusPage ? (project.parts.findIndex(p => focusPage >= p.start && focusPage <= p.end) + 1 || undefined) : undefined,
    translationCache: hooks.translationCache,
    onCheckpoint: snap => hooks.onCheckpoint?.(project, snap),
    onApiEvent: e => hooks.onEvent?.({ type: 'api', ...e, language }),
    onToken: coalesceTokens(e => { live(e);
      hooks.onEvent?.({ type: 'token', ...e, language });
      hooks.onPreview?.({ type: 'token', ...e, language, project }); }, tokenWaitMs || 250),
    onProgress: p => {
      hooks.onEvent?.({ type: 'progress', ...p, language });
      if (p.status === 'traduzindo') hooks.onPreview?.({ type: 'start', ...p, language, project });
      if (p.status === 'conferida' || p.status === 'com problema')
        hooks.onPreview?.({ type: 'done', ...p, language, project });
      if (p.phase === 'loop-fim') hooks.onPartDone?.(project, { part: p.total, total: p.total, status: 'conferida' }); // checkpoint agrupado
      else if ((p.status === 'conferida' || p.status === 'com problema') && p.phase !== 'loop') hooks.onPartDone?.(project, p);
      if (p.phase === 'api-plano' || p.phase === 'api-lote') { onStage('Traduzindo…', p.phase === 'api-plano' ? progressBase : progressBase + Math.round(((p.doneParts?.length || 0) / Math.max(1, project.parts.length)) * (90 - progressBase)), p.status); return; }
      if (p.phase === 'auditando' || p.phase === 'sem-correcao') {
        onStage('Conferindo glossário e marcadores…', 92, 'correção local primeiro, sem gastar chave'); return;
      }
      if (p.phase === 'loop' || p.phase === 'loop-fim') { repairStage(p, onStage); return; }
      if (p.phase === 'reparo-esperando') {
        onStage('Chave em espera…', progressBase, p.status || 'aguardando a IA liberar'); return; }
      if(p.phase?.startsWith('reparo-'))return;
      if (p.phase === 'esperando-limite') {
        const doneWait = project.parts.filter(x => x.translation).length;
        const espera = classificarEsperaIa(p); // #123/#124: lotada só com 429
        onStage(espera.rotulo,
          progressBase + Math.round((doneWait / Math.max(1, project.parts.length)) * (90 - progressBase)),
          (typeof p.status === 'string' && p.status && !(/lotad/i.test(p.status) && espera.causa !== 'lotada') ? p.status : '')
            || `${espera.frase}; pausa de ~${Math.ceil((p.waitMs || 0) / 1000)}s (tentativa ${p.attempt || 1}); nada se perdeu`);
        return;
      }
      const part = project.parts[p.part - 1];
      // índice despachado (ordem LPT fazia a % pular pra trás).
      const doneN = p.done ?? project.parts.filter(x => x.translation).length;
      const pct = progressBase + Math.round((doneN / Math.max(1, p.total)) * (90 - progressBase));
      const eta = doneN > 0 && p.elapsedMs > 0 && doneN < p.total
        ? ` · faltam ~${Math.max(1, Math.round(p.elapsedMs / doneN * (p.total - doneN) / 60000))} min (estimativa pelo ritmo)` : '';
      onStage('Traduzindo…', pct,
        `Página ${part?.start ?? '?'}–${part?.end ?? '?'} de ${totalPages} · ${doneN} de ${p.total} partes prontas · ${concurrency} em paralelo · esperando a sua IA responder${eta}`);
    }
  }); }catch(error){
    if((!spaceStation&&!localModelId)||signal?.aborted||error?.code==='aborted')throw error;
    onStage('Rede/chave falhou — Estação Espacial local',progressBase,
      `${error?.message||error} · chaveando só as partes que faltam pro motor local; o pronto não se perde`);
    await localFill();
  }
  if (project.metrics?.tokenBase) { const { formatTokenBaseline } = await import('./token-base.js?v=1.2.172');
    hooks.onEvent?.({ type: 'token-base', what: formatTokenBaseline(project.metrics.tokenBase) }); }
  if (!project.metrics) finalizeLocalProject(api, project, { sworn: !!sworn, language });
  const pdfBytes = deferPdf ? null : await (async () => {
    onStage('Diagramando a tradução…', 94, 'PDF traduzido página por página, sem página original de fundo');
    return api.exportPdfBook(project, { swornPageNumbers: !!sworn, diplomatic: !!diplomatic, preTranslations, enforceExportGate: true }); })();
  // G3: falha de OCR dita no fim; Pronto só com completude provada.
  const completion = completenessDecision({ parts: project.parts || [],
    totalParts: project.parts?.length || 0,
    pendingRepair: project.pendingRepair || [], suspectParts: project.suspectParts || [],
    legitEmpty: legitEmptyPartNumbers(project.parts || []), verifyFix: project.verifyFix || null,
    gateComplete: project.gateComplete ?? null }); // LIC-118/220/275 uma regua so
  project.completion = completion;
  try { onStage(completion.complete && exportedPdfReady(project, pdfBytes) ? 'Pronto!' : completion.complete ? 'Tradução conferida — PDF ainda não gerado' : 'Tradução parcial — PDF ainda não gerado', completion.pct,
    (completion.complete ? `${pageLabel(totalPages, 'traduzida', 'traduzidas')} para ${language}` : completion.message) +
    (ocrFailed.length ? ` — atenção: ${ocrFailed.length} página(s) escaneada(s) sem texto reconhecido (p. ${ocrFailed.join(', p. ')}); confira no original, pode ser página em branco ou falha de leitura` : '')); } catch {}
  return { pdfBytes, project };
}
export async function translateManyBasic(api, { book, training, key, keys, languages, doc, glossary }, hooks = {}) {
  const { onStage = () => {}, signal } = hooks;
  const files = [], failures = [];
  for (let i = 0; i < languages.length; i++) {
    const language = languages[i];
    try {
      const { pdfBytes } = await translateBasic(api,
        { book, training, key, keys, language, doc, glossary },
        { signal, onStage: (stage, pct, detail) =>
          onStage(`${language} (${i + 1} de ${languages.length}) — ${stage}`,
            Math.round((i + pctSafe(pct, 'idioma') / 100) / languages.length * 100), detail) });
      const slug = language.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'lingua';
      files.push({ name: book.name.replace(/\.pdf$/i, '') + '-' + slug + '.pdf', data: pdfBytes });
    } catch (error) {
      if (signal?.aborted) throw error;
      failures.push(`${language}: ${error?.message || error}`);
    }
  }
  if (!files.length) throw new Error('Nenhuma língua terminou. ' + failures.join(' · '));
  if (failures.length) files.push({ name: 'relatorio.txt', data: 'Não terminaram:\n' + failures.join('\n') });
  return { zipBytes: await api.createZipAsync(files, { signal,
    onProgress: e => onStage('Montando o ZIP…', 99,
      e.phase === 'fallback-sincrono'
        ? 'worker do ZIP quebrou; montando no aparelho, mesmo resultado'
        : 'montando o pacote das línguas prontas') }),
    files: files.map(f => f.name), failures };
}
export async function runQueue(items = [], runOne, { signal, onItem = () => {} } = {}) {
  const outs = [], failures = [];
  for (let i = 0; i < items.length; i++) {
    if (signal?.aborted) throw new Error('Chamada cancelada.');
    onItem(items[i], i, items.length);
    try { outs.push(await runOne(items[i], i)); }
    catch (error) {
      if (signal?.aborted) { error.outs = outs; error.failures = failures; throw error; }
      failures.push(`${items[i].label || i + 1}: ${error?.message || error}`);
    }
  }
  return { outs, failures };
}
export function mergeGlossaries(lists = []) {
  const seen = new Set(), out = [], mono = [];
  for (const term of lists.flat()) {
    const k = String(term.original || '').toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    if (term.translation) out.push(term); else if (term.definition) mono.push(term);
  }
  // Glossários PT×EN: casamento mútuo único; sem certeza não inventa.
  const accent = s => /[à-ÿ]/i.test(s || '');
  const stems = s => new Set(String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().match(/[a-z]{4,}|\d+/g)?.map(w => w.slice(0, 5)) || []);
  const pt = mono.filter(t => accent(t.original + t.definition));
  const en = mono.filter(t => !accent(t.original + t.definition));
  const aligned = new Set(); // monolíngues consumidos por par PT×EN
  if (pt.length && en.length) {
    const index = new Map();
    en.forEach((t, i) => { for (const w of stems(t.definition)) {
      if (!index.has(w)) index.set(w, []); index.get(w).push(i); } });
    const bestFor = t => {
      const score = new Map();
      for (const w of stems(t.definition))
        for (const i of index.get(w) || []) score.set(i, (score.get(i) || 0) + 1);
      return [...score.entries()].sort((a, b) => b[1] - a[1]);
    };
    const claimed = new Set();
    for (const t of pt) {
      const ranked = bestFor(t);
      if (!ranked.length || ranked[0][1] < 3) continue;
      if (ranked[1] && ranked[0][1] <= ranked[1][1]) continue; // empate: sem certeza
      const i = ranked[0][0];
      if (claimed.has(i)) continue;
      // Mútuo: do lado EN, este PT também precisa ser o melhor único.
      const back = pt.map(p => [p, [...stems(p.definition)]
        .filter(w => stems(en[i].definition).has(w)).length])
        .sort((a, b) => b[1] - a[1]);
      if (back[0][0] !== t || (back[1] && back[0][1] <= back[1][1])) continue;
      claimed.add(i); aligned.add(t); aligned.add(en[i]);
      const original = en[i].original, k = original.toLowerCase();
      if (!seen.has(k) || out.every(x => x.original.toLowerCase() !== k)) {
        seen.add(k);
        out.push({ original, translation: t.original,
          source: 'glossários PT×EN alinhados pela definição' });
      }
    }
  }
  // Monolíngue sem par: definição da carga, sem inventar.
  for (const t of mono) if (!aligned.has(t)) out.push({ ...t, translation: '',
    source: (t.source || 'glossário em prosa da carga') + ' (sem equivalente na carga)' });
  return out;
}
export const trainingCacheKey = f => `carga:${f?.name||''}|${f?.size||0}|${f?.lastModified||0}`;
export function fingerprintBytes(bytes = new Uint8Array()) {
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export const extractedCacheKey = (f, sample = '') =>
  `extraido:${APP_VERSION}|${f?.name||''}|${f?.size||0}|${f?.lastModified||0}|${sample}`;
export async function lightFingerprint(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    const tail = file.size > 65536
      ? new Uint8Array(await file.slice(file.size - 65536).arrayBuffer()) : new Uint8Array();
    return fingerprintBytes(head) + '-' + fingerprintBytes(tail);
  } catch { return 'sem-amostra'; }
}
// #45: escaneado sem texto não é extração pronta.
export const scannedMajority = (pages = [], threshold = 0.6) =>
  pages.length >= 4 && pages.filter(pg =>
    String(pg || '').replace(/<!--[^>]*-->/g, '').trim().length < 20).length
    / pages.length > threshold;
export function usableCachedExtracted(cached) {
  return cached?.v === 1 && Array.isArray(cached.pages) && cached.pages.length &&
    Array.isArray(cached.layoutPages) && !scannedMajority(cached.pages)
    ? cached : null;
}
export function extractedCacheRecord(doc) {
  if (!doc?.pages?.length || scannedMajority(doc.pages)) return null;
  const chars = doc.pages.reduce((n, pg) => n + String(pg).length, 0);
  let art = 0;
  for (const lp of doc.layoutPages || []) for (const im of lp.images || []) art += im.bytes?.length || 0;
  if (chars > 30_000_000 || art > 24_000_000) return null; // não estoura a cota
  return { v: 1, savedAt: Date.now(), pages: doc.pages, pageSizes: doc.pageSizes || [],
    layoutPages: doc.layoutPages || [], warnings: doc.warnings || [],
    scannedPages: doc.scannedPages || [], timings: doc.timings || null };
}
export function usableCachedTraining(cached) {
  return cached?.terms?.length ? Object.assign(cached.terms, { trainingScan: cached.scan }) : null;
}
export function glossaryWithSaved(merged=[], saved=[]) {
  return merged.length ? merged : (saved||[]);
}
export function trainingScanWarning(scannedFiles = [], { sworn = false, lang = 'pt', glossaryTerms = 0 } = {}) {
  const names = scannedFiles.map(n => `“${n}”`).join(', ');
  const many = scannedFiles.length > 1;
  if (String(lang).toLowerCase().startsWith('en')) return glossaryTerms
    ? `Heads up: ${names} ${many ? 'are' : 'is'} scanned (page photos, no readable text), so no terms came out of ${many ? 'them' : 'it'}. The ${glossaryTerms} term(s) from your other reference file(s) still apply.`
    : `The training file${many ? 's' : ''} ${names} ${many ? 'are' : 'is'} scanned (page photos, no readable text): 0 terms from ${many ? 'them' : 'it'}.` +
      (sworn ? ' With sworn translation on: exact terms usually come from the glossary, so without this list I cannot promise those exact terms.' : '') +
      ' Continue without these terms? Or stop, turn on "Local OCR" in Advanced, or add a glossary (.csv/.txt) and try again.';
  return glossaryTerms
    ? `Aviso: ${names} ${many ? 'são escaneadas' : 'é escaneada'} (foto de página, sem texto legível), então nenhum termo saiu dela(s). Os ${glossaryTerms} termo(s) das outras referências continuam valendo.`
    : `A referência ${names} ${many ? 'são escaneadas' : 'é escaneada'} (foto de página, sem texto legível): 0 termos dela(s).` +
      (sworn ? ' Com tradução juramentada ligada, termo exato costuma vir do glossário — sem essa lista, não prometo esses termos exatos.' : '') +
      ' Continuar sem esses termos? Ou para, liga "OCR local" no Avançado, ou adiciona um glossário (.csv/.txt) e tenta de novo.';
}
export const LARGE_FILE_BYTES = 50 * 1048576;
export const DONE_PERSIST_MAX = 25 * 1048576;
// Entrada 300 MB (decisao Gustavo); guardar original no aparelho
// segue teto proprio 100 MB: snapshot gigante nao copia sem prova.
export const PERSIST_MAX_BYTES = 100 * 1048576;
export const MAX_FILE_BYTES = 100 * 1048576;
// Limite seguro em lotes: o total da pasta pode passar de 100 MB
// (400–600 imagens entram página a página). Imagem e compactado
// grande seguem pela rota em lotes até 300 MB; PDF/texto gigante
// continua nomeado fora, porque essa leitura copia o arquivo
// inteiro pra memória e travaria o aparelho.
export const MAX_STREAM_FILE_BYTES = 300 * 1048576;
const STREAMING_RE = /\.(pdf|jpe?g|png|webp|cbz|zip|cbr|rar|cb7|7z|cbt|tar|tgz|tar\.gz|tar\.bz2|tar\.xz|tar\.zst|epub)$/i;
export const splitOversizeFiles = (files = []) => {
  const ok = [], refused = [];
  for (const f of files) {
    const limit = STREAMING_RE.test(f?.name || '') ? MAX_STREAM_FILE_BYTES : MAX_FILE_BYTES;
    ((f?.size || 0) > limit ? refused : ok).push(f);
  }
  return { ok, refused };
};
export const oversizeMessage = (refused = [], lang = 'pt') => {
  if (!refused.length) return '';
  const names = refused.map(f => `“${f.name}” (${Math.round((f.size || 0) / 1048576)} MB)`).join(', ');
  return String(lang).toLowerCase().startsWith('en')
    ? `Not added: ${names} — over the safe per-file limit for this format (folder totals can pass 100 MB; images/archives/PDF stream in batches/ranges up to 300 MB). Split it by chapter and add the parts. The other files still go in.`
    : `Não entrou: ${names} — passou do limite seguro por arquivo neste formato (o total da pasta pode passar de 100 MB; imagem/compactado/PDF anda em lotes/faixas até 300 MB). Divide por capítulo e adiciona as partes. Os outros arquivos entram normal.`;
};
export const largeFileWarning = file => (file?.size || 0) > LARGE_FILE_BYTES
  ? `Arquivo grande (${Math.round(file.size / 1048576)} MB): leio em partes, sem copiar ele inteiro pra memória. Pode demorar; deixa a aba aberta. Se o aparelho não tiver espaço pra guardar o original, fecho a aba = adiciona o arquivo de novo (as páginas prontas ficam guardadas).`
  : '';
export async function fileRecord(file) {
  return { name: file.name, type: file.type || '', size: file.size || 0,
    lastModified: file.lastModified || 0, data: file };
}
export function fileFromRecord(rec) {
  if (!rec?.name || !rec.data) return null;
  if (typeof Blob !== 'undefined' && rec.data instanceof Blob) {
    if (typeof File !== 'undefined')
      return new File([rec.data], rec.name, { type: rec.type || rec.data.type || '', lastModified: rec.lastModified || 0 });
    return Object.assign(rec.data, { name: rec.name, lastModified: rec.lastModified || 0 });
  }
  const data = rec.data instanceof Uint8Array ? rec.data : new Uint8Array(rec.data);
  if (typeof File !== 'undefined')
    return new File([data], rec.name, { type: rec.type || '', lastModified: rec.lastModified || 0 });
  const blob = new Blob([data], { type: rec.type || '' });
  return Object.assign(blob, { name: rec.name, lastModified: rec.lastModified || 0 });
}
export function cleanForm(form = {}) {
  return { language: String(form.language || 'português brasileiro'),
    sourceLanguage: String(form.sourceLanguage || '').slice(0, 80),
    translationEngine: ['neural','hybrid','llm'].includes(form.translationEngine) ? form.translationEngine : 'neural',
    many: !!form.many, fast: !!form.fast, sworn: !!form.sworn, diplomatic: !!form.diplomatic, ocrLocal: !!form.ocrLocal, spaceStation: !!form.spaceStation, consensus: !!form.consensus, pivot: !!form.pivot, enterprise: !!form.enterprise,
    chosenCodes: [...new Set((form.chosenCodes || []).map(String))].slice(0, 500), freeLanguage: String(form.freeLanguage || '').slice(0, 80),
    stage: normalizeSavedStage(form.stage).slice(0, 300),
    detail: normalizeRestoredDetail(form.detail).slice(0, 300),
    pct: Math.max(0, Math.min(100, Number(form.pct) || 0)),
    scrollY: Math.max(0, Number(form.scrollY) || 0),
    localModelOn: !!form.localModelOn, localModelId: String(form.localModelId || '').slice(0, 120) };
}
export function progressSnapshot({ done = [], parts = {}, glossary = [], languages = [], fileNames = [],
  books = [], training = [], form = {} } = {}) {
  const rec = f => ({ name: f.name, type: f.type || '', size: f.size || f.data?.length || f.data?.size || 0,
    lastModified: f.lastModified || 0, ...(f.key ? { key: f.key } : { data: f.data }) });
  return { v: 2, savedAt: Date.now(), languages, fileNames, glossary,
    books: books.filter(f => f?.name && (f.data || f.key)).map(rec),
    training: training.filter(f => f?.name && (f.data || f.key)).map(rec),
    form: cleanForm(form),
    done: done.map(d => ({ cacheKey: d.cacheKey, name: d.name, type: d.type,
      bytes: d.data?.length || d.data?.size || d.bytes || 0,
      ...(d.preguicoso && !d.data ? { preguicoso: 1 } : {}),
      data: d.data && (d.data.length || d.data.size || 0) <= DONE_PERSIST_MAX ? d.data : null })),
    parts };
}
export function restoreSnapshot(data) {
  if (!data || (data.v !== 1 && data.v !== 2)) return null;
  try { const clean = progressSnapshot(sanitizeSnapshotData(data));
    clean.savedAt = data.savedAt || 0; return clean; } catch { return null; }
}
export function snapshotBytes(snap) {
  if (!snap) return 0;
  let n = JSON.stringify({ ...snap, done: [], books: [], training: [] }).length;
  for (const d of [...(snap.done || []), ...(snap.books || []), ...(snap.training || [])])
    n += d.data?.length || d.data?.byteLength || d.data?.size || d.bytes || d.size || 0;
  return n;
}
export function mergeSavedParts(oldParts = [], newParts = []) {
  const n = Math.max(oldParts.length, newParts.length), out = [];
  for (let i = 0; i < n; i++) out.push(betterPartText(oldParts[i] || '', newParts[i] || ''));
  return out;
}
export function partsForCheckpoint(saved = [], projectParts = []) {
  const cleanLen = t => String(t || '').replace(/<!--[^>]*-->/g, '').trim().length;
  const incoming = (projectParts || []).map(part => {
    if (/idêntico ao original: não foi traduzido/.test(part?.report || '') ||
        (cleanLen(part?.translation) < 40 && cleanLen(part?.source) >= 400)) return '';
    return part?.translation || '';
  });
  return mergeSavedParts(saved || [], incoming);
}
export function persistPartsDecision(existingParts = [], merged = []) {
  const guard = progressGuardDecision(savedPartsInfo(existingParts), savedPartsInfo(merged));
  if (!guard.blocked) return { guard, parts: merged };
  const candidate = mergePartsMonotonic(existingParts, merged);
  const candidateGuard = progressGuardDecision(savedPartsInfo(existingParts), savedPartsInfo(candidate));
  return { guard, parts: candidateGuard.blocked ? existingParts : candidate };
}
export { cleanMetaSidecar, restoreCopyDecision, estimateGuardDecision, usageUnknownDecision, hashJobKey, timeHistoryDecision, estimateTimeWithHistory, mergePartsMonotonic, progressGuardDecision, filterOcrCandidates, resumePlan, resumeStateDecision, eraseSavedDecision, collectCheckpointMeta as collectCheckpointMetaRaw, checkpointMetaFor, checkpointMetaFields, mergeCheckpointMetaFields, normalizePartList, betterPartText, mergeCheckpointRecords, checkpointSaverDecision };
export function savedPartsInfo(saved = [], projectParts = []) {
  let parts = 0, pages = 0;
  saved.forEach((text, i) => { if (!String(text || '').replace(/<!--[^>]*-->/g, '').trim()) return; parts++;
    const part = projectParts[i];
    pages += part?.end && part?.start ? part.end - part.start + 1
      : Math.max(1, (String(text).match(/<!-- página \d+ -->/g) || []).length); });
  return { parts, pages, totalParts: projectParts.length || saved.length };
}
export const bookIdentity = f => [f?.name||'', f?.size||0, f?.lastModified||0].join('|');
export function dedupeBookFiles(files = []) {
  const seen = new Set(), out = [], duplicates = [];
  for (const f of files || []) { const k = bookIdentity(f);
    if (seen.has(k)) duplicates.push(f); else { seen.add(k); out.push(f); } }
  return { files: out, duplicates };
}
export function countTranslatedParts(project) {
  return (project?.parts || []).filter(part => String(part?.translation || '').replace(/<!--[^>]*-->/g, '').trim()).length;
}
export function savedInfoWithProject(saved = [], projectParts = []) {
  const merged = mergeSavedParts(saved,
    (projectParts || []).map(part => part?.translation || ''));
  return savedPartsInfo(merged, projectParts);
}
export function resumeLine(info = {}) {
  if (!info.parts) return '';
  return `${info.pages} página(s) já traduzidas e guardadas (${info.parts} parte(s)) — continuo de onde parou, sem regastar o pronto.`;
}
export function resumeProgress(savedArrays = []) {
  let done = 0, total = 0;
  for (const saved of savedArrays || []) {
    if (!Array.isArray(saved) || !saved.length) continue;
    total += saved.length;
    done += savedPartsInfo(saved).parts;
  }
  const frac = total ? done / total : 0;
  return { done, total, frac,
    bar: done ? Math.min(99, Math.floor(5 + frac * 87)) : 0 };
}
export const checkpointKey = jobKey => `partes:${jobKey}`;
export function collectCheckpoints(entries = []) {
  const out = new Map();
  // Legado primeiro; checkpoint por job manda. Chave IDB manda no
  // escopo: rec.jobKey divergente não contamina outro livro.
  const ordered=[...(entries||[])].sort((a,b)=>(a[0]==='partes'?0:1)-(b[0]==='partes'?0:1));
  for (const [key, rec] of ordered) {
    if (key === 'partes' && rec?.parts) {
      for (const [job, parts] of Object.entries(rec.parts))
        if (Array.isArray(parts)) out.set(job, mergeSavedParts(parts, out.get(job) || []));
    } else if (String(key).startsWith('partes:') && rec?.parts) {
      const job=String(key).slice(7);
      out.set(job, mergeSavedParts(out.get(job) || [], rec.parts));
    }
  }
  return out;
}
export function collectCheckpointUncertain(entries = []) {
  const out = new Map();
  for (const [key, rec] of entries) {
    if (!String(key).startsWith('partes:') || !Array.isArray(rec?.uncertain)) continue;
    const job = String(key).slice(7);
    const done = new Set((rec.parts || []).map((t, i) => String(t || '').trim() ? i + 1 : 0));
    out.set(job, normalizePartList(rec.uncertain).filter(n => !done.has(n)));
  }
  return out;
}
export const collectCheckpointMeta = entries => collectCheckpointMetaRaw(entries, savedPartsInfo);
// Balões do mangá (visão/OCR) na Cópia, só JSON válido.
export function cleanMangaProgressCache(entries = []) {
  const out = {};
  for (const [k, v] of (Array.isArray(entries) ? entries : Object.entries(entries || {}))) {
    if (!/^manga-(visao|ocr):/.test(k) || typeof v !== 'string') continue;
    try { const p = JSON.parse(v); if (p && typeof p === 'object') out[k] = v; } catch {}
  }
  return out;
}
export function parseProgressBackup(text=''){
 let b;try{b=typeof text==='string'?JSON.parse(text):text}catch{throw new Error('Cópia de progresso inválida: não é o arquivo da Cópia progresso.')}
 if(!b||b.tipo!=='tradutor-progresso'||typeof b.parts!=='object'||!b.parts)
  throw new Error('Cópia de progresso inválida: tipo não confere, nada restaurado.');
 if(Number(b.v||1)>2)throw new Error('Cópia de progresso inválida: versão mais nova que este site, nada restaurado.');
 const parts={},uncertain={},pendingRepair={},suspectParts={},meta={};
 for(const[k,v]of Object.entries(b.parts))if(Array.isArray(v))parts[k]=v.map(x=>String(x||''));
 for(const[k,v]of Object.entries(b.uncertain||{}))uncertain[k]=normalizePartList(v);
 for(const[k,v]of Object.entries(b.pendingRepair||{}))pendingRepair[k]=normalizePartList(v);
 for(const[k,v]of Object.entries(b.suspectParts||{}))suspectParts[k]=normalizePartList(v);
 for(const[k,v]of Object.entries(b.meta||{}))if(v&&typeof v==='object')meta[k]=cleanMetaSidecar(v);
 return{parts,uncertain,pendingRepair,suspectParts,meta,manga:cleanMangaProgressCache(b.manga||{}),
  negativeMemory:cleanNegativeMemory(b.negativeMemory||[]),
  glossary:(Array.isArray(b.glossary)?b.glossary:[]).filter(g=>g&&typeof g==='object')
   .map(g=>({original:String(g.original||''),translation:String(g.translation||''),
    ...(g.definition?{definition:String(g.definition)}:{}),
    ...(Array.isArray(g.forbidden)?{forbidden:g.forbidden.map(String)}:{})})),
  form:cleanForm(b.form||{})};
}
export function progressBackup({ parts = {}, uncertain = {}, pendingRepair = {}, suspectParts = {}, meta = {}, glossary = [], fileNames = [], form = {}, savedAt = Date.now(), negativeMemory = [], manga = {} } = {}) {
  // Cópia exportável do progresso: partes prontas + glossário +
  // incertas. Sem chave, sem bytes do livro (FIM-CURTO3).
  const mangaLimpo = cleanMangaProgressCache(manga);
  return { tipo: 'tradutor-progresso', v: Object.keys(mangaLimpo).length ? 2 : 1, savedAt, fileNames,
    ...(Object.keys(mangaLimpo).length ? { manga: mangaLimpo } : {}),
    form: cleanForm(form),
    glossary:(Array.isArray(glossary)?glossary:[]).filter(g=>g&&typeof g==='object')
     .map(g=>({original:String(g.original||''),translation:String(g.translation||''),
      ...(g.definition?{definition:String(g.definition)}:{}),
      ...(Array.isArray(g.forbidden)?{forbidden:g.forbidden.map(String)}:{})})), parts,
    uncertain:Object.fromEntries(Object.entries(uncertain).map(([k,v])=>[k,normalizePartList(v)])),
    pendingRepair:Object.fromEntries(Object.entries(pendingRepair).map(([k,v])=>[k,normalizePartList(v)])),
    suspectParts:Object.fromEntries(Object.entries(suspectParts).map(([k,v])=>[k,normalizePartList(v)])),
    // Meta por jobKey: sem ela, subset restaurado inventava total
    // pelo tamanho do array e o Retomar perdia a divisão real.
    meta:Object.fromEntries(Object.entries(meta).map(([k,v])=>[k,cleanMetaSidecar(v)])),
    negativeMemory: cleanNegativeMemory(negativeMemory),
    aviso: 'Cópia do progresso: texto traduzido, glossário e balões do mangá; sem chave nem arquivo do livro. Parte incerta pode já ter sido cobrada.' };
}
export function consolidateAudit(projects = [], { exportedAt = null } = {}) {
  const list = projects.filter(Boolean);
  if (exportedAt) for (const p of list) p.exportedAt = exportedAt;
  for (const p of list) if (p.parts?.length) evidenceForProject(p, { version: APP_VERSION, recordNegative: false });
  const sum = k => list.reduce((a, p) => a + (Number(p.metrics?.[k]) || 0), 0);
  const attempted=sum('attempted'),firstPassOk=sum('firstPassOk'),fMed=list.some(p=>p.metrics?.fetches!=null),fT=sum('fetches'),pT=sum('pages');
  const metrics = list.some(p => p.metrics) ? {
    attempted, firstPassOk, firstPassRate: attempted ? Math.round(firstPassOk / attempted * 100) : null,
    repairCalls: sum('repairCalls'), wallMs: sum('wallMs'), parts: sum('parts'),fetches:fMed?fT:null,failedFetches:fMed?sum('failedFetches'):null,fetchesPerPage:fMed&&pT?+(fT/pT).toFixed(3):null,
    criticalParts: sum('criticalParts'), narrativeParts: sum('narrativeParts'),
    noteTerms: [...new Set(list.flatMap(p => p.metrics?.noteTerms || []))],
    hedges: sum('hedges'), schedulerMs: sum('schedulerMs'),
    ttft: (() => { const ts = list.map(p => p.metrics?.ttft).filter(t => t?.n);
      if (!ts.length) return { n: 0, minMs: null, medianMs: null, maxMs: null, meanMs: null };
      const n = ts.reduce((a, t) => a + t.n, 0);
      const meds = ts.map(t => t.medianMs).sort((a, b) => a - b);
      return { n, minMs: Math.min(...ts.map(t => t.minMs)),
        maxMs: Math.max(...ts.map(t => t.maxMs)),
        medianMs: meds[Math.floor(meds.length / 2)],
        meanMs: Math.round(ts.reduce((a, t) => a + t.meanMs * t.n, 0) / n) }; })(),
    keyStats: list.flatMap(p => p.metrics?.keyStats || []),
    // rodada — sem isso, complete=0 de campo não se confere nela.
    suspectParts: list.flatMap(p => p.suspectParts || p.metrics?.suspectParts || []),
    pendingRepair: list.flatMap(p => p.pendingRepair || []),
    evidenceOk: list.flatMap(p => p.parts || []).filter(x => x.evidence?.status === 'ok').length,
    evidenceSuspect: list.flatMap(p => p.parts || []).filter(x => x.evidence?.status === 'suspect').length,
    negativeMemory: list.reduce((a, p) => a + (p.negativeMemory?.length || 0), 0),
    evidenceIndexRows: list.reduce((a, p) => a + (p.evidenceIndex?.length || 0), 0),
    evidenceIndexHoles: list.flatMap(p => p.evidenceIndex || [])
      .reduce((a, r) => a + (r.holes?.length || 0), 0),
    // dizia holes=3, sem dizer quais — contagem sem nome não guia).
    evidenceHoleStages: list.flatMap(p => p.evidenceIndex || [])
      .flatMap(r => r.holes || []),
    // LIC-211: mapas agregados com teto natural (11 estágios) e
    // nomes do impossível/suspeita, não só contagem.
    evidenceHoleStageCounts: list.flatMap(p => p.evidenceIndex || [])
      .flatMap(r => r.holes || [])
      .reduce((a, h) => (a[h] = (a[h] || 0) + 1, a), {}),
    evidenceSuspectStages: list.flatMap(p => p.evidenceIndex || [])
      .flatMap(r => (r.stages || []).filter(x => x.status === 'suspect')
        .map(x => x.stage))
      .reduce((a, h) => (a[h] = (a[h] || 0) + 1, a), {}),
    evidenceImpossibleNames: list.flatMap(p => p.evidenceIndex || [])
      .flatMap(r => r.impossible || [])
      .reduce((a, h) => (a[h] = (a[h] || 0) + 1, a), {}),
    // LIC-208 F3: estado formal por parte + impossíveis nomeados.
    evidenceImpossible: list.flatMap(p => p.evidenceIndex || [])
      .reduce((a, r) => a + (r.impossible?.length || 0), 0),
    partStates: list.flatMap(p => p.evidenceIndex || [])
      .reduce((a, r) => (a[r.state] = (a[r.state] || 0) + 1, a), {}),
    // LIC-298 (ZIP53): mesma régua do gate (LIC-293) — aviso
    // "conferir" sozinho não derruba gateComplete/verifyFixOk
    // com o PDF entregue; crítico/faltante/pendente derrubam.
    gateComplete: list.every(p => p.gateComplete?.complete && !verifyFixFailed(p.verifyFix) && !(p.parts || []).some(x => evidenceBlocksExport(x))) ? 1 : 0,
    verifyFixOk: list.every(p => p.verifyFix && !verifyFixFailed(p.verifyFix)) ? 1 : 0,
    jobs: list.length } : null;
  const notas = [...new Set(list.flatMap(p => p.metrics?.noteTerms || []))];
  const problemasQa = list.flatMap((p, j) => (p.parts || []).flatMap((part, i) =>
    part.status === 'com problema' ? [`Job ${j + 1} parte ${i + 1}: ${part.report || 'com problema'}`] : []));
  const achadosMqm = list.flatMap(p => (p.parts || []).flatMap(part => part.findings || []));
  return { metrics, notas, problemasQa, achadosMqm };
}
// ver diario.
export function finalizeLocalProject(api, project, { sworn = false, language = '' } = {}) {
  if (language && !project.targetLanguage) project.targetLanguage = language; // Q-022
  if (sworn) project.sworn = true;
  api.uniformizeProject?.(project); api.finalConcordanceCheck?.(project);
  let ok = 0; const qaPorParte = [];
  for (const part of project.parts || []) {
    if (!String(part.translation || '').trim()) { qaPorParte.push(null); part.status = 'pendente'; continue; }
    const qa = api.qaTranslation ? api.qaTranslation(part, project.glossary || [],
      { targetLanguage: project.targetLanguage || '', sourceLanguage: project.sourceLanguage || '', sworn: !!sworn }) : { ok: true, issues: [] };
    qaPorParte.push(qa);
    part.status = qa.ok ? 'conferida' : 'com problema'; part.report = qa.report || (qa.issues || []).join('\n'); part.findings = qa.findings || [];
    if (qa.ok) ok++;
  }
  // LIC-144/273: gate local com QA+língua origem (0 chamadas).
  if (api.gateParts) project.gateRecords = api.gateParts(project.parts || [],
    { targetLanguage: project.targetLanguage || '',
      sourceLanguage: project.sourceLanguage || '',
      qaIssuesByIndex: qaPorParte.map(q => q?.issues || []) });
  // LIC-187: evidência com QA+gate reais; swarmVerdict null honesto.
  (project.parts || []).forEach((part, i) => {
    part.evidence = buildEvidence(part, { qa: qaPorParte[i] || null,
      gateRecord: (project.gateRecords || [])[i] || null }); });
  // LIC-211: rota local registra a falha no anel uma vez aqui;
  // auditoria não registra mais (idempotência).
  project.negativeMemory = mergeNegativeMemory(
    project.negativeMemory || [],
    (project.parts || []).map(x => x.evidence), { version: APP_VERSION });
  // LIC-186: SUSPEITA/REJEITA entra nas listas do projeto.
  const gateSuspect = (project.gateRecords || [])
    .filter(r => r.verdict === 'SUSPEITA' || r.verdict === 'REJEITA')
    .map(r => r.index);
  // LIC-274: corrigida (ACEITA/NEUTRA) sai das listas, sem prender.
  const gateAccepted = new Set((project.gateRecords || [])
    .filter(r => /ACEITA|NEUTRA/.test(r.verdict)).map(r => r.index));
  project.suspectParts = normalizePartList(
    [...(project.suspectParts || []).filter(n => !gateAccepted.has(n)),
     ...gateSuspect], project.parts?.length || 0);
  project.pendingRepair = normalizePartList(
    [...(project.pendingRepair || []).filter(n => !gateAccepted.has(n)),
     ...gateSuspect], project.parts?.length || 0);
  if (api.completeByVerdict && project.gateRecords)
    project.gateComplete = api.completeByVerdict(project.gateRecords,
      { pendingRepair: project.pendingRepair || [], suspectParts: project.suspectParts || [] });
  const faltando = (project.parts || []).filter(part =>
    /[A-Za-zÀ-ÿ]/.test(String(part.source || '').replace(/<!--[^>]*-->/g, '')) &&
    !String(part.translation || '').replace(/<!--[^>]*-->/g, '').trim()).length;
  project.verifyFix = { ok: ok === (project.parts?.length || 0) && !faltando &&
      !gateSuspect.length,
    local: true, rounds: 0, aiCalls: 0,
    issues: gateSuspect.map(n => `parte ${n} suspeita no gate local`),
    missingParts: faltando, pendingRepair: project.pendingRepair };
  if (!project.metrics) project.metrics = { attempted: 0, firstPassOk: ok,
    firstPassRate: project.parts?.length ? Math.round(ok / project.parts.length * 100) : null,
    repairCalls: 0, wallMs: 0, parts: project.parts?.length || 0,
    criticalParts: 0, narrativeParts: project.parts?.length || 0, noteTerms: [], local: true };
  return project;
}
// ver diario.
const teleNum = (v, max = 1e9) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n * 100) / 100)) : 0; };
const teleName = v => { const t = String(v || '').slice(0, 80);
  return /sk-|AIza|AQ\.|bearer|nvapi-|gsk_|hf_|xai-|cskb?-|github_pat_/i.test(t) || /[\s<>"']/.test(t) ? '' : t; };
export function clusterTelemetry(input = {}) {
  const q = input.queue || {};
  return {
    ts: teleNum(input.ts || Date.now(), 9e15),
    active_concurrency: teleNum(input.active_concurrency ?? input.activeConcurrency),
    throughput_ppm: teleNum(input.throughput_ppm ?? input.throughputPpm),
    keys: (Array.isArray(input.keys) ? input.keys : []).slice(0, 32).map((k, i) => ({
      idx: teleNum(k?.idx ?? i), provider: teleName(k?.provider), model: teleName(k?.model),
      role: teleName(k?.role),
      state: ['idle', 'streaming', 'cooldown', 'disabled'].includes(k?.state) ? k.state : 'idle',
      inflight: teleNum(k?.inflight), aimd_limit: teleNum(k?.aimd_limit ?? k?.aimd),
      ema_ttfct_ms: teleNum(k?.ema_ttfct_ms ?? k?.emaMs),
      calls_ok: teleNum(k?.calls_ok ?? k?.calls), calls_fail: teleNum(k?.calls_fail ?? k?.failures)
    })),
    queue: { total: teleNum(q.total), interactive_done: teleNum(q.interactive_done ?? q.interactiveDone),
      lpt_pending: teleNum(q.lpt_pending ?? q.lptPending), hedged_runs: teleNum(q.hedged_runs ?? q.hedgedRuns) }
  };
}
export function telemetryPanelText(t, lang = 'pt') {
  if (!t) return '';
  const en = String(lang).toLowerCase().startsWith('en');
  const head = en
    ? `cluster: ${t.active_concurrency} active · ${t.throughput_ppm} parts/min · queue ${t.queue.interactive_done}/${t.queue.total} interactive, ${t.queue.lpt_pending} pending, ${t.queue.hedged_runs} hedge(s)`
    : `cluster: ${t.active_concurrency} ativa(s) · ${t.throughput_ppm} parte(s)/min · fila ${t.queue.interactive_done}/${t.queue.total} interativa, ${t.queue.lpt_pending} pendente(s), ${t.queue.hedged_runs} hedge(s)`;
  const lines = (t.keys || []).map(k =>
    `#${k.idx + 1} ${k.provider || '?'}${k.model ? ' · ' + k.model : ''}${k.role ? ' · ' + k.role : ''} · ${k.state} · inflight ${k.inflight} · AIMD ${k.aimd_limit} · EMA ${k.ema_ttfct_ms}ms · ok ${k.calls_ok} · falha ${k.calls_fail}`);
  return [head, ...lines].join('\n');
}
// R-005: Modo Missão = zero disco nesta tela; RAM só.
export const missionBlocksWrite = (missionOn, mode) => !!missionOn && mode === 'readwrite';
export const APP_IDB_DBS = ['tradutor-basico', 'tradutor-aprender', 'tradutor-biblioteca', 'tradutor-fila', 'tradutor-memoria'];
export const APP_CACHE_PREFIXES = ['tradutor-livros-rpg-', 'tradutor-runtime-'];
export function appStorageKeys(keys = []) {
  return [...keys].filter(k => typeof k === 'string' &&
    (k.startsWith('tradutor-') || k === 'stats:counters:v1'));
}
// Destruição forense: só o do app; outros sites intactos.
export async function forensicClear({ local = null, session = null, deleteDb = null, cacheStorage = null, opfsNav = null } = {}) {
  const done = { local: 0, session: 0, dbs: 0, caches: 0, opfs: 0 };
  for (const [store, field] of [[local, 'local'], [session, 'session']]) {
    if (!store) continue;
    const keys = []; for (let i = 0; i < (store.length || 0); i++) keys.push(store.key(i));
    for (const k of appStorageKeys(keys)) { store.removeItem(k); done[field]++; }
  }
  if (deleteDb) for (const db of APP_IDB_DBS) { await deleteDb(db); done.dbs++; }
  if (cacheStorage?.keys) for (const k of await cacheStorage.keys())
    if (APP_CACHE_PREFIXES.some(pre => k.startsWith(pre))) { await cacheStorage.delete(k); done.caches++; }
  if (opfsNav && await opfsClear(opfsNav)) done.opfs = 1; // LIC-187
  return done;
}
export function sanitizeTicketText(text = '', cap = 2000) {
  return stripSecrets(text)
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '[e-mail removido]')
    .replace(/["“”']?[\wÀ-ÿ][\wÀ-ÿ .()-]*\.(?:pdf|epub|mobi|cbz|zip|txt|md|docx|srt|vtt|ass|png|jpe?g|webp|csv|tsv|tmx|tbx|xlf|xliff)["“”']?/gi, '[arquivo]')
    .replace(/https?:\/\/\S+/g, '[link removido]')
    .replace(/\b(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})\b/g,'[doc removido]').replace(/"[^"\n]{30,}"/g,'[trecho]')
    .slice(0, cap);
}
// 1.1.51: Contribua morto (modal invisível/exceção calada). Helpers:
export function openModalSafely(dlg) {
  if (!dlg) return false;
  try { if (!dlg.open) dlg.showModal(); return true; }
  catch { try { dlg.setAttribute('open', ''); return true; } catch { return false; } }
}
export function closeModalSafely(dlg) {
  try { if (dlg?.open) dlg.close(); else dlg?.removeAttribute?.('open'); } catch {}
}
export async function copyTextHonest(text, { clipboard = null, doc = null } = {}) {
  const clean = sanitizeTicketText(text, 8000);
  try { if (clipboard?.writeText) { await clipboard.writeText(clean); return true; } } catch {}
  try { if (!doc?.createElement || !doc.body) return false;
    const ta = doc.createElement('textarea'); ta.value = clean;
    ta.style.cssText = 'position:fixed;opacity:0'; doc.body.append(ta);
    ta.select?.(); const ok = !!doc.execCommand?.('copy'); ta.remove?.(); return ok;
  } catch { return false; }
}
export const SESSION_LOG_CAP = 200;
export function sanitizeSessionEvent(e = {}) {
  const type = ['click', 'stage', 'error', 'open', 'ticket'].includes(e.type) ? e.type : 'stage';
  return { t: Number.isFinite(Number(e.t)) && e.t !== '' && e.t != null ? Number(e.t) : Date.now(), type,
    id: sanitizeTicketText(e.id || '', 60).replace(/[^\w-]/g, ''),
    label: sanitizeTicketText(e.label || '', 120) };
}
export function createSessionRecorder({ cap = SESSION_LOG_CAP, storage = null,
  storageKey = 'tradutor-sessao-log', persist = () => true } = {}) {
  let events = [];
  try { const raw = storage?.getItem(storageKey);
    if (raw) events = JSON.parse(raw).slice(-cap).map(sanitizeSessionEvent); } catch {}
  const save = () => { try { if (storage && persist())
    storage.setItem(storageKey, JSON.stringify(events)); } catch {} };
  return {
    record(e) { events.push(sanitizeSessionEvent(e));
      if (events.length > cap) events.splice(0, events.length - cap); save(); },
    list: () => events.map(e => ({ ...e })),
    clear() { events = []; try { storage?.removeItem(storageKey); } catch {} },
    get size() { return events.length; }
  };
}
export const HEAT_COLS = 8, HEAT_ROWS = 12;
export function createHeatmap({ storage = null, storageKey = 'tradutor-heatmap',
  persist = () => true } = {}) {
  let grid = Array(HEAT_COLS * HEAT_ROWS).fill(0);
  try { const raw = storage?.getItem(storageKey); const parsed = raw && JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === grid.length)
      grid = parsed.map(v => Math.min(9999, Math.max(0, Number(v) || 0))); } catch {}
  const save = () => { try { if (storage && persist())
    storage.setItem(storageKey, JSON.stringify(grid)); } catch {} };
  return {
    hit(xRatio, yRatio) { const x = Math.min(HEAT_COLS - 1, Math.max(0, Math.floor(xRatio * HEAT_COLS)));
      const y = Math.min(HEAT_ROWS - 1, Math.max(0, Math.floor(yRatio * HEAT_ROWS)));
      grid[y * HEAT_COLS + x] = Math.min(9999, grid[y * HEAT_COLS + x] + 1); save(); },
    grid: () => [...grid], total: () => grid.reduce((a, v) => a + v, 0),
    clear() { grid = grid.map(() => 0); try { storage?.removeItem(storageKey); } catch {} }
  };
}
export function heatmapText(grid = [], lang = 'pt') {
  const en = String(lang).toLowerCase().startsWith('en');
  const rows = [];
  for (let y = 0; y < HEAT_ROWS; y++)
    rows.push(grid.slice(y * HEAT_COLS, (y + 1) * HEAT_COLS).join(' '));
  return (en ? `Click heatmap ${HEAT_COLS}x${HEAT_ROWS} (counts only):\n`
    : `Mapa de calor de cliques ${HEAT_COLS}x${HEAT_ROWS} (só contagens):\n`) + rows.join('\n');
}
// Súmula da sessão: agregado, sem conteúdo.
export function sessionSummary(events = [], { partsDone = 0, lang = 'pt' } = {}) {
  const all = (events || []).map(sanitizeSessionEvent);
  // ver diario.
  const lastOpen = all.map(e => e.type).lastIndexOf('open');
  const list = lastOpen >= 0 ? all.slice(lastOpen) : all;
  const en = String(lang).toLowerCase().startsWith('en');
  const count = t => list.filter(e => e.type === t).length;
  const secs = list.length > 1 ? Math.round((list[list.length - 1].t - list[0].t) / 1000) : 0;
  const stages = [...new Set(list.filter(e => e.type === 'stage').map(e => e.label))].slice(-8);
  return { clicks: count('click'), stages: count('stage'), errors: count('error'),
    durationSec: secs, partsDone: teleNum(partsDone),
    text: (en ? `Session summary: ${count('click')} clicks, ${count('stage')} stages, ${count('error')} error(s), ${secs}s, ${teleNum(partsDone)} part(s) done. Last stages: ${stages.join(' → ') || '-'}`
      : `Súmula da sessão: ${count('click')} cliques, ${count('stage')} etapas, ${count('error')} erro(s), ${secs}s, ${teleNum(partsDone)} parte(s) prontas. Últimas etapas: ${stages.join(' → ') || '-'}`) };
}
// Súmula conta guardado e suspiro (real × legado).
export const breathVersion = b => String(b?.version || b?.v || '');
export const breathIndex = b => Number(b?.index) ||
  Number(String(b?.idx || '').split('/')[0]) || 0;
export function partsDoneForTicket({ metricsParts=0, savedParts=0, allSavedParts=0, doneParts=0, lastBreath=null }={}) {
  const idx = breathIndex(lastBreath);
  return Math.max(0, metricsParts||0, savedParts||0, allSavedParts||0, doneParts||0, idx);
}

// Ticket sem privacidade: DIAG canônico no topo, zero livro/chave.
export function pageDist(pageChars = []) {
  const bucket = n => n <= 0 ? '0' : n < 100 ? '1' : n < 500 ? '100'
    : n < 1000 ? '500' : n < 2000 ? '1000' : n < 4000 ? '2000' : '4000+';
  const runs = [];
  for (const c of (Array.isArray(pageChars) ? pageChars : []).slice(0, 2000)) {
    const b = bucket(Number(c) || 0), last = runs[runs.length - 1];
    if (last && last.b === b) last.n++; else runs.push({ b, n: 1 });
  }
  return runs.map(r => r.n + 'x' + r.b).join(',').slice(0, 80);
}
export function symptomCode(proof = {}, { version = '', lastBreath = null, error = '', inFlight = 0, waiting = false, stage = '' } = {}) {
  // #92
  if (/Primeiro toque em “Adicionar o arquivo”/.test(error || '')) return 'STATE_SEM_ARQUIVO'; // #192: validação, não morte súbita
  // #193: reabrir no meio do upscale mostra Guardado/Retomar; isso e
  // estado guardado nomeado, nao morte subita sem prova.
  if (/Guardado \(não está rodando\)|aperte Retomar/.test(stage || '')) return 'STATE_GUARDADO_RETOMAR';
  if (/Você parou|You stopped/.test(error || '')) return 'STATE_USER_STOPPED';
  if (/pausou.*descansar/.test(error || '')) return 'STATE_AUTO_PAUSED';
  if (/Não traduziu de verdade|idêntic[ao]s? ao original/.test(error || ''))
    return 'ERR_UNTRANSLATED_COPY'; // #47: pelo erro, não por prova velha
  // #129: CORS medido nomeia causa, não NO_PROOF.
  if (/não respondeu do navegador|bloqueio CORS|failed to fetch/i.test(error || ''))
    return 'ERR_PROVIDER_NETWORK';
  const n = k => Number(proof?.[k]) || 0;
  const pages = n('pdfPages') || n('pages'), rendered = n('pdfRendered'),
    placed = n('pdfPlaced'), off = n('pdfOffBox');
  const mg = !placed && !rendered && !n('parts') && !n('pdfPages')
    ? codigoManga(proof, { error, stage, inFlight, waiting }) : '';
  if (mg) return mg;
  if (!pages && !placed && !rendered && !n('parts')) {
    // 
    if (paginaMaisVelhaQueGuardado(version, breathVersion(lastBreath)))
      return 'ERR_STALE_CACHE';
    // #55: morte súbita sem prova não é NO_PROOF genérico.
    return lastBreath?.step && lastBreath.step !== 'idle'
      ? 'ERR_SUDDEN_DEATH' : 'NO_PROOF'; }
  if (off > 0 && off > 0.2 * (rendered + off)) return 'ERR_CROPBOX_CLIP';
  if (n('pdfCached') > 0 && n('pdfHydrated') === 0 && n('pdfMissing') > 0)
    return 'ERR_HYDRATION_GAP';
  const zeroPages = String(proof?.pdfPDist || '').split(',')
    .reduce((s, r) => { const m = r.match(/^(\d+)x0$/); return s + (m ? Number(m[1]) : 0); }, 0);
  // scan só com PDF montado; antes é relato, não prova
  if (n('pdfPages') >= 10 && (rendered || placed) < 10000 &&
      (n('firstPage') > pages / 2 || zeroPages > pages / 2))
    return 'ERR_SCAN_NO_OCR';
  // #123/#124: clique no meio (voo/espera, sem erro real) é foto
  // em curso, não parcial parado; erro real continua erro.
  if (n('parts') > 0 && n('ready') < n('parts'))
    return !error && (inFlight > 0 || waiting || /retomando sozinho|^Traduzindo…/.test(stage || ''))
      ? 'STATE_IN_PROGRESS' : 'ERR_PARTIAL_SESSION';
  if (!n('pdfPages') && !placed && !rendered) return 'NO_PROOF';
  return 'STATE_CLEAN';
}
const proofFromLog = log => {
  const line = String(log || '').split('\n') // #47: prova guardada é de outro livro
    .filter(l => /prova da ordem|order proof/.test(l) && !/guardada da sessão/.test(l)).pop() || '';
  const q = {};
  for (const m of line.matchAll(/\b(pages|páginas|ready|parts|partes|firstPage|selfOk|pdfPages|pdfPlaced|pdfRendered|pdfOffBox|pdfCached|pdfHydrated|pdfMissing)=(\d+)/g))
    q[{ 'páginas': 'pages', 'partes': 'parts' }[m[1]] || m[1]] = Number(m[2]);
  const sm = line.match(/selfMatch=(\d+)\/(\d+)/);
  if (sm) { q.selfOk = Number(sm[1]); q.selfOf = Number(sm[2]); }
  const pd = line.match(/\bpDist=([0-9x,+]+)/);
  if (pd) q.pdfPDist = pd[1];
  const rp = line.match(/\bready=(\d+)\/(\d+)/) || line.match(/\bpartes=(\d+)\/(\d+)/);
  if (rp) { q.ready = Number(rp[1]); q.parts = Number(rp[2]); }
  // P2/P3: por rota, maior resumo vence parcial; fallback acumula.
  const byRoute = new Map();
  for (const l of String(log || '').split('\n').filter(x => /ocr-resumo/.test(x))) {
    const m = l.match(/rota=([\w-]+) paginas=(\d+) ocrMsAvg=(\d+) ocrMsMax=(\d+)(?: ocrMsColdAvg=(\d+) ocrMsColdMax=(\d+) ocrMsColdMed=(\d+) cold=(\d+))? cached=(\d+) falhas=(\d+)(?: parcial=\d+ charsHist=(\d+)\/(\d+)\/(\d+)\/(\d+) suspeitas=(\d+))?/);
    if (!m) continue;
    const r = { route: m[1], pages: +m[2], msAvg: +m[3], msMax: +m[4], coldAvg: +(m[5]||0),
      coldMax: +(m[6]||0), coldMed: +(m[7]||0), coldPages: +(m[8]||0), cached: +m[9],
      failures: +m[10], hist: [11,12,13,14].map(i => +(m[i]||0)), suspect: +(m[15]||0) };
    const old = byRoute.get(r.route);
    if (!old || r.pages >= old.pages) byRoute.set(r.route, r);
  }
  if (byRoute.size) { const rs = [...byRoute.values()];
    const wavg = (f, w) => { const p = rs.reduce((n, r) => n + w(r), 0);
      return p ? Math.round(rs.reduce((n, r) => n + f(r) * w(r), 0) / p) : 0; };
    const sum = f => rs.reduce((n, r) => n + f(r), 0);
    q.ocrPages = sum(r => r.pages); q.ocrMsAvg = wavg(r => r.msAvg, r => r.pages);
    q.ocrMsMax = Math.max(...rs.map(r => r.msMax));
    q.ocrColdAvg = wavg(r => r.coldAvg, r => r.coldPages);
    q.ocrColdMax = Math.max(...rs.map(r => r.coldMax));
    q.ocrColdMed = wavg(r => r.coldMed, r => r.coldPages);
    q.ocrCached = sum(r => r.cached); q.ocrFailures = sum(r => r.failures);
    q.ocrHist = [0,1,2,3].map(i => sum(r => r.hist[i])).join('/');
    q.ocrSuspect = sum(r => r.suspect);
    q.ocrRoutes = rs.map(r => `${r.route}:${r.pages}`).join('+'); }
  const gm = String(log||'').match(/ocr-glossario paginas=(\d+) termos=(\d+) glossarioMatches=(\d+)(?![\s\S]*ocr-glossario)/);
  if (gm) [q.ocrGlossPages,q.ocrGlossTerms,q.ocrGlossMatches]=gm.slice(1).map(Number);
  Object.assign(q, provaMangaDoLog(log));
  return q;
};
export function diagLine({ version = '', browser = '', proof = {}, progress = null,
  lastBreath = null, env = {}, error = '', stage = '', signals = null } = {}) {
  const ua = String(browser || '').toLowerCase();
  const dev = /android/.test(ua) ? (/chrome|crios/.test(ua) ? 'and-chr' : 'and')
    : /iphone|ipad/.test(ua) ? 'ios' : /windows/.test(ua) ? 'win'
    : /macintosh|mac os/.test(ua) ? 'mac' : /linux/.test(ua) ? 'linux' : 'other';
  const n = k => Number(proof?.[k]) || 0;
  const k = v => v >= 1000 ? Math.round(v / 1000) + 'k' : String(v);
  const mem = Math.min(64, Math.max(0, Number(env.mem) || 0));
  const cores = Math.min(256, Math.max(0, Math.round(Number(env.cores) || 0)));
  const planPages=Number(progress?.pages)||0,planReady=Number(progress?.ready)||0,
    planParts=Number(progress?.parts)||0;
  const hasPlan=!!(planPages||planParts);
  const proofPages=n('pdfPages')||n('pages');
  const samePlan=!hasPlan||!proofPages||proofPages===planPages;
  const effProof=hasPlan?{...(samePlan?proof:{}),pages:planPages,ready:planReady,parts:planParts,
    pdfPages:samePlan?n('pdfPages'):0}:proof;
  if(proof.manga)effProof.manga=proof.manga;
  const en2=k=>Number(effProof?.[k])||0;
  const maxReady=Math.max(planReady,Number(progress?.maxReady)||0,
    hasPlan&&n('parts')===planParts?n('ready'):0);
  const origem=hasPlan?'plano-atual':(proofPages||n('parts')?'prova-sessao':'');
  const sg=(k,a)=>'|'+a+'='+Math.min(1e6,Math.max(0,Math.floor(Number(signals?.[k])||0)));
  const sinais=signals?sg('tentativasTotais','tries')+sg('erros429','r429')+sg('erros5xx','r5xx')+sg('quotaExcedida','quota')+sg('errosCORS','cors'):'';
  const c=symptomCode(effProof,{version,lastBreath,error,stage,inFlight:Number(progress?.inFlight)||0,waiting:!!progress?.waiting});
  return 'DIAG: v=' + (sanitizeTicketText(version, 20) || 'sem-versao') + '|dev=' + dev +
    '|p=' + (hasPlan?planPages:(en2('pdfPages') || en2('pages') || proof.manga?.paginas || 0)) + '|pts=' + (hasPlan?planReady:en2('ready')) + '/' + (hasPlan?planParts:en2('parts')) +
    (hasPlan?'|maxPts=' + Math.min(maxReady,planParts||maxReady) + '/' + planParts:'') +
    '|cch=' + en2('pdfCached') + '|hyd=' + en2('pdfHydrated') + '|mis=' + en2('pdfMissing') +
    '|plc=' + k(en2('pdfPlaced')) + '|rnd=' + k(en2('pdfRendered')) + '|off=' + k(en2('pdfOffBox')) +
    '|fp=' + en2('firstPage') + '|sm=' + en2('selfOk') + '/' + en2('selfOf') +
    '|pDist=' + (/^[0-9x,+]{1,80}$/.test(effProof?.pdfPDist || '') ? effProof.pdfPDist : '-') +
    diagManga(effProof) +
    (en2('ocrPages') ? '|ocr=' + en2('ocrPages') + '|ocrMs=' + en2('ocrMsAvg') + '/' + en2('ocrMsMax') +
      '|ocrCold=' + en2('ocrColdAvg') + '/' + en2('ocrColdMax') + '/' + en2('ocrColdMed') +
      '|ocrCache=' + en2('ocrCached') + '|ocrFalhas=' + en2('ocrFailures') +
      '|ocrHist=' + (/^[0-9/]{3,40}$/.test(effProof?.ocrHist || '') ? effProof.ocrHist : '0/0/0/0') +
      '|ocrSusp=' + en2('ocrSuspect') +
      '|ocrRotas=' + (/^[\w:+-]{1,80}$/.test(effProof?.ocrRoutes || '') ? effProof.ocrRoutes : '-') +
      (effProof?.ocrGlossTerms!=null?'|ocrGloss='+en2('ocrGlossMatches')+'/'+en2('ocrGlossTerms'):'') : '') +
    '|mem=' + mem + '|cores=' + cores +(origem?'|origem=' + origem:'') +
    (/STATE_[UA]/.test(c)&&lastBreath?.step&&lastBreath.step!=='idle'
      ?'|prev=ERR_SUDDEN_DEATH':'')+sinais+'|code='+c;
}
export const ticketClickAllowed=(last=0,now=Date.now(),win=60000)=>!last||now-last>=win;
export function buildTicket({ version = '', browser = '', stage = '', ultimaEtapa = '', error = '',
  tried = '', happened = '', expected = '', metrics = null, hashes = [],
  events = [], heatmap = null, partsDone = 0, lang = 'pt', githubUser = '', unifiedLog = '', lastBreath = null, env = {}, now = Date.now(), sensores = null, categoria = 'auto', gravarLog = true } = {}) {
  const en = String(lang).toLowerCase().startsWith('en');
  const ks = (gravarLog ? (metrics?.keyStats || []) : []).slice(0, 16).map((k, i) =>
    `#${i + 1} ${teleName(k.provider) || '?'}${teleName(k.model) ? ' ' + teleName(k.model) : ''} chamadas=${teleNum(k.calls)} falhas=${teleNum(k.failures)}`);
  const hs = (gravarLog ? (hashes || []) : []).filter(h => /^[a-f0-9]{64}$/i.test(h || '')).slice(0, 8);
  const log = (gravarLog ? (events || []) : []).slice(-40).map(sanitizeSessionEvent)
    .map(e => `${new Date(e.t).toISOString()} ${e.type}${e.id ? ' #' + e.id : ''}${e.label ? ' ' + e.label : ''}`);
  const auto=fatosTicketAuto({stage,ultimaEtapa,error,en,
    estadoGuardado:sensores?.contexto?.estadoGuardado,paginas:sensores?.progresso?.paginas});
  const body = [
    en ? '## What I tried' : '## O que eu tentei fazer',
    sanitizeTicketText(tried) || sanitizeTicketText(auto.tried), '',
    en ? '## What happened' : '## O que aconteceu',
    sanitizeTicketText(happened) || sanitizeTicketText(auto.happened), '',
    en ? '## What should have happened' : '## O que era pra acontecer',
    sanitizeTicketText(expected) || sanitizeTicketText(auto.expected), '',
    '---',
    (()=>{const d=diagLine({ version, browser, proof: proofFromLog(gravarLog ? unifiedLog : ''),
      progress: (() => { const sp=sensores?.progresso||{};
        // #109: denominador cobre numerador.
        const ready=Math.max(Number(sp.partesProntas)||0,
          Number(sp.partesSessao)||0,Number(sp.partesGuardadas)||0);
        const parts=Math.max(Number(sp.partesTotal)||0,ready,
          Number(sp.partesMax)||0),pages=Number(sp.paginas)||0;
        if(!parts&&!pages)return null;
        return {pages,parts,ready,inFlight:Number(sp.partesVoo)||0,
          maxReady:Math.max(Number(sp.partesMax)||0,Number(sp.partesProntas)||0,
            Number(sp.partesSessao)||0,Number(sp.partesGuardadas)||0,
            Number(sp.guardadoAntesPartes)||0)}; })(),
      lastBreath, env, stage, error: error || happened,
      signals: gravarLog ? sensores?.sinais : null });return d+'\n'+classificacaoTicket(d,{sinais:sensores?.sinais})})(),
    sensores ? sensoresHumano({ ...sensores, categoria, gravarLog },
      { links: ['raiz do Tradutor', 'mesmo site com ?nucleo=1',
        'SHA: conferir no GitHub (não embutido)'] }) : '',
    /^[A-Za-z0-9-]{1,39}$/.test(githubUser || '') ? 'GitHub: @' + githubUser : '',
    (en ? 'Version: ' : 'Versão: ') + sanitizeTicketText(version, 30)
      + notaVersaoGuardado(version, breathVersion(lastBreath), en),
    (en ? 'Browser/device: ' : 'Navegador/aparelho: ') + (/android/i.test(browser)?'android':/iphone|ipad/i.test(browser)?'ios':/windows/i.test(browser)?'windows':/macintosh/i.test(browser)?'mac':/linux/i.test(browser)?'linux':'outro') + (/chrome|crios/i.test(browser)?'/chrome':'') ,
    (en ? 'Stage: ' : 'Etapa: ') + sanitizeTicketText(stage, 200),
    error ? (en ? 'Error: ' : 'Erro: ') + sanitizeTicketText(error, 400) : '',
    lastBreath ? sanitizeTicketText(lastBreathText(lastBreath, lang, now), 320) : '',
    ks.length ? (en ? 'Keys (index only):\n' : 'Chaves (só índice):\n') + ks.join('\n') : '',
    hs.length ? hs.map(h => 'hash SHA-256: ' + h).join('\n') : '',
    gravarLog ? sessionSummary(events, { partsDone, lang }).text : 'Log da sessão: não gravado (escolha da pessoa).',
    (gravarLog && unifiedLog && /ocr-manga-pagina/.test(unifiedLog))
      ? 'Medição OCR mangá (só números):\n' + String(unifiedLog).split('\n')
          .filter(l => /ocr-manga-pagina.*fase=(lida|falha|guardado|segunda)/.test(l))
          .slice(-10).map(l => sanitizeTicketText(l, 240)).join('\n') : '',
    (gravarLog && unifiedLog) ? (en ? 'Unified log (progress + API fetch + stage + errors, sanitized, capped; no key/book text/filename):\n'
      : 'Log unificado (progresso + fetch da IA + etapa + erros, sanitizado, com teto; sem chave/texto do livro/nome de arquivo):\n')
      + (() => { const all = String(unifiedLog).split('\n');
        const tailLines = all.slice(-120).filter(l => !/fase=(lida|falha|guardado)/.test(l));
        const lines = [...all.filter(l=>/prova da ordem|order proof|caminho do PDF|ocr-/.test(l)).slice(-8)
            .filter(l => !tailLines.includes(l) && !/fase=(lida|falha|guardado)/.test(l)),
          ...tailLines]
          .map(line => sanitizeTicketText(line, /prova da ordem|order proof|caminho do PDF/.test(line) ? 480 : 240));
        const tail = lines.join('\n').slice(-2600);
        const proof = lines.filter(l => /prova da ordem|order proof|caminho do PDF/.test(l) && !tail.includes(l));
        return proof.length ? proof.join('\n').slice(0, 1000) + '\n' + tail : tail; })() : '',
    (gravarLog && heatmap?.length) ? heatmapText(heatmap, lang) : '',
    log.length ? (en ? 'Session log (screen events only, no typed text/key/book):\n'
      : 'Registro da sessão (só eventos da tela, sem texto digitado/chave/livro):\n') + log.join('\n') : '',
    en ? 'No key and no book text in this ticket.' : 'Sem chave e sem texto do livro neste ticket.'
  ].filter(x => x !== '').join('\n');
  const sucesso=ticketEhRelato({stage,error,inFlight:Number(sensores?.progresso?.partesVoo)||0});
  return { title: sanitizeTicketText(
    (sucesso?(en?'[report] ':'[relato] '):(en?'[bug] ':'[problema] '))+(/^parado\.?$/i.test(String(stage||'').trim()) ? tituloTicketParado(ultimaEtapa) : (stage||error||'Tradutor')),120), body };
}
// Ticket: hash que não confere = alterado, não é prova.
export function ticketSha256(text = '') {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const bytes = new TextEncoder().encode(String(text));
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  padded.set(bytes); padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 4, bitLen >>> 0);
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296));
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w = new Uint32Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i-15],7) ^ rr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rr(w[i-2],17) ^ rr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
    }
    let [a,b,c,d,e,f,g,hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e,6) ^ rr(e,11) ^ rr(e,25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rr(a,2) ^ rr(a,13) ^ rr(a,22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h = h.map((v, i) => (v + [a,b,c,d,e,f,g,hh][i]) >>> 0);
  }
  return h.map(v => v.toString(16).padStart(8, '0')).join('');
}
const TICKET_HASH_LINE = /\n\nIntegridade: sha256:([a-f0-9]{16})\s*$/;
export function ticketIntegrityHash(title = '', body = '') {
  const clean = String(body).replace(/\r\n?/g, '\n').replace(TICKET_HASH_LINE, '');
  return ticketSha256('tradutor-ticket-v1\n' + String(title) + '\n' + clean).slice(0, 16);
}
export function withTicketIntegrity(title = '', body = '') {
  const clean = String(body).replace(/\r\n?/g, '\n').replace(TICKET_HASH_LINE, '');
  return clean + '\n\nIntegridade: sha256:' + ticketIntegrityHash(title, clean);
}
// Só ticket inalterado vale como prova.
export function verifyTicketIntegrity(title = '', body = '') {
  const text = String(body).replace(/\r\n?/g, '\n');
  const m = text.match(TICKET_HASH_LINE);
  if (!m) return { ok: false, reason: 'sem linha de integridade', hash: '', expected: '' };
  const expected = ticketIntegrityHash(title, text);
  return { ok: m[1] === expected,
    reason: m[1] === expected ? 'inalterado' : 'hash não confere: ticket alterado',
    hash: m[1], expected };
}
export function ticketIdCurto(t={}){return 'TKT-'+ticketSha256('tradutor-ticket-curto-v2\n'+String(t?.title||'')+'\n'+String(t?.body||'')).slice(0,12).toUpperCase()}
export function ticketCompletoMarkdown(t={}){const ti=sanitizeTicketText(t?.title||'[problema] Tradutor',120),id=ticketIdCurto(t);
 return ['# Ticket completo — '+id,'','ID curto: '+id,'Versão: '+APP_VERSION,'',withTicketIntegrity(ti,String(t?.body||'').replace(TICKET_HASH_LINE,'').trim())].join('\n')}
export function baixarTicketCompleto(t,{documentRef:doc=globalThis.document,urlApi=globalThis.URL}={}){
 const md=ticketCompletoMarkdown(t),id=ticketIdCurto(t);
 if(!doc?.createElement||!urlApi?.createObjectURL)return{ok:false,motivo:'download-indisponivel',id,md};
 const url=urlApi.createObjectURL(new Blob([md],{type:'text/markdown;charset=utf-8'})),a=doc.createElement('a');
 a.href=url;a.download=id+'-completo.md';a.textContent='Ticket completo '+id;a.className='mini';
 (doc.querySelector?.('#ticket-defeito')||doc.querySelector?.('footer')||doc.body)?.append?.(' · ',a);
 const tm=setTimeout(()=>{try{urlApi.revokeObjectURL(url)}catch{}},60000);tm.unref?.();
 return{ok:true,id,url,md}}
export function ticketIssueUrl(t){const id=ticketIdCurto(t),
 raw=sanitizeTicketText(String(t?.body||'').replace(TICKET_HASH_LINE,''),30000),
 ti=sanitizeTicketText(t?.title||'[problema] Tradutor',100),
 base='https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/new?template=bug.yml&title='+encodeURIComponent(ti)+'&body=',
 monta=c=>base+encodeURIComponent(withTicketIntegrity(ti,c)),
 provaL=[...new Set(raw.match(/^(?:Versão:.*|Version:.*|DIAG:.*|SENSORES.*|.*(?:prova da ordem|order proof|caminho do PDF|ocr-manga-pagina).*)$/gm)||[])],prova=[...provaL.filter(l=>/^(Versão:|Version:|DIAG:)/.test(l)),...provaL.slice(-3)].join('\n').slice(0,800),
 resto=raw.split('\n').filter(l=>!provaL.includes(l)).join('\n'),cab='ID curto: '+id+'\nResumo; completo neste aparelho como '+id+'-completo.md (Baixar ticket completo), use o ID para relacionar.\n'+(prova?prova+'\n':'');
 for(let alvo=1800;alvo>=200;alvo-=200){const c=cab+resto.slice(0,Math.round(alvo*.6))+'\n'+resto.slice(-Math.round(alvo*.4));
  if(monta(c).length<=3800)return monta(c)}
 return monta(cab+resto.slice(0,200))}
export function metricsPanelText(metrics, failures = []) {
  if (!metrics) return '';
  const secs = Math.round((metrics.wallMs || 0) / 1000);
  return `Métricas medidas nesta rodada: ${metrics.attempted} parte(s) chamada(s) agora, ` +
    `${metrics.firstPassOk} aprovada(s) de primeira (${metrics.firstPassRate == null ? 'sem amostra' : metrics.firstPassRate + '%'}), ` +
    `${metrics.repairCalls} chamada(s) de reparo, ${secs}s de parede`+(metrics.fetches!=null?`, ${metrics.fetches} fetches (${metrics.failedFetches||0} falhos,${metrics.fetchesPerPage??0}/página)`:'') +
    (metrics.criticalParts != null ? `, ${metrics.criticalParts} parte(s) crítica(s)/${metrics.narrativeParts} narrativa(s)` : '') +
    (metrics.ttft?.n ? `, TTFT mediana ${metrics.ttft.medianMs}ms (n=${metrics.ttft.n}, mín ${metrics.ttft.minMs}ms, máx ${metrics.ttft.maxMs}ms)` : ', TTFT sem amostra (sem streaming)') +
    (failures.length ? `, ${failures.length} falha(s) listada(s)` : '') +
    '. Parte guardada ou de cache não conta como chamada ao vivo.';
}
// Q-021: resultado guardado só reaproveita com mesmo modo+glossário.
export function glossaryFingerprint(glossary = []) {
  const s = JSON.stringify((glossary || []).map(t => [t.original, t.translation, t.forbidden || []]));
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36) + ':' + (glossary || []).length;
}
// Chave leva identidade de amostra; legado nunca funde/apaga calado.
export const stableJobKey = (file, language) => [file.name, file.size, language].join('|');
const contentIdCache = new WeakMap();
export async function sampleContentId(file) {
  if (!file || typeof file.slice !== 'function' || !Number.isFinite(file.size)) return null;
  if (contentIdCache.has(file)) return contentIdCache.get(file);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;
  try {
    const W = 256 * 1024, size = file.size;
    const starts = size <= 3 * W ? [0] : [0, Math.floor(size / 2 - W / 2), size - W];
    const chunks = [new TextEncoder().encode(`id1:${size}:${starts.join(',')}:`)];
    for (const start of starts) {
      const end = size <= 3 * W ? size : start + W;
      chunks.push(new Uint8Array(await file.slice(start, end).arrayBuffer()));
    }
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const bytes = new Uint8Array(total); let off = 0;
    for (const c of chunks) { bytes.set(c, off); off += c.length; }
    const digest = await subtle.digest('SHA-256', bytes);
    const id = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    contentIdCache.set(file, id);
    return id;
  } catch { return null; }
}
export const identifiedJobKey = (file, language, contentId) =>
  contentId ? stableJobKey(file, language) + '#id1:' + contentId : stableJobKey(file, language);
export function parseJobKeyIdentity(key = '') {
  const m = /#id1:([0-9a-f]{32})$/.exec(String(key || ''));
  return m ? m[1] : null;
}
export function legacyCheckpointDecision({ identifiedReady = 0, legacyReady = 0, identity = 'ok' } = {}) {
  if (!identity) return { action: 'bloquear-sem-identidade' };
  if (identifiedReady > 0) return { action: 'usar-identificado' };
  if (legacyReady > 0) return { action: 'perguntar-copia' };
  return { action: 'novo' };
}
// Renomear não orfana o pronto: mesma amostra/língua/tamanho.
export function renamedCheckpointCandidates(savedParts = new Map(),
  { jobKey = '', contentId = null, language = '', size = null } = {}) {
  if (!contentId || !language || !Number.isFinite(size)) return [];
  const atual = savedParts.get(jobKey) || [];
  const temTexto = t => !!String(t || '').replace(/<!--[^>]*-->/g, '').trim();
  const out = [];
  for (const [k, parts] of savedParts) {
    if (k === jobKey || parseJobKeyIdentity(k) !== contentId) continue;
    const base = String(k).slice(0, -('#id1:' + contentId).length);
    const segmentos = base.split('|');
    if (segmentos.at(-1) !== language) continue;
    if (Number(segmentos.at(-2)) !== size) continue;
    const lista = Array.isArray(parts) ? parts : [];
    const ready = lista.filter(temTexto).length;
    const novas = lista.filter((t, i) => temTexto(t) && !temTexto(atual[i])).length;
    if (novas) out.push({ k, ready, novas });
  }
  return out.sort((a, b) => b.novas - a.novas || b.ready - a.ready);
}
export const podeAtivarSw = ({ running = false, extracted = false, outraAbaFresca = false } = {}) =>
  !running && !extracted && !outraAbaFresca;
export function doneCacheKey(file, language, modes = {}, glossary = [], contentId = null) {
  const base = [file.name, file.size, language, modes.sworn ? 'jur' : '', modes.diplomatic ? 'onu' : '',
    modes.pivot ? 'pivo' : '', modes.consensus ? 'cons' : '', modes.spaceStation ? 'local' : '', modes.fast ? 'rapido' : '', modes.ocrLocal ? 'ocr' : '',
    glossaryFingerprint(glossary)].join('|');
  return contentId ? base + '#id1:' + contentId : base;
}
// Q-036: placeholder manda "ISO:ukr,tlh" — aceita prefixo e lista.
export function parseFreeLanguages(raw = '') {
  const v = String(raw || '').trim(); if (!v) return null;
  if (/^iso\s*:/i.test(v) || v.includes(',')) {
    const list = v.replace(/^iso\s*:/i, '').split(',').map(x => x.trim()).filter(Boolean);
    return list.length ? list : null;
  }
  return [v];
}
export function nextStep({ hasBook = false, hasKey = false, done = false, ready = false } = {}) {
  if (done && ready) return 'Pronto! Baixa aí embaixo 👇 Quer traduzir outro? É só trocar o livro.';
  if (done) return 'Tradução conferida — arquivo ainda não gerado; baixa aí embaixo 👇 Quer traduzir outro? É só trocar o livro.';
  if (!hasBook) return 'Oi! Eu traduzo seu livro em 1 clique. Primeiro: coloca o livro aqui 👇';
  if (!hasKey) return 'Livro recebido! Agora cola sua chave de IA ali embaixo.';
  return 'Tudo pronto. Confere a língua e aperta Traduzir.';
}
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  // Modelo local fora do DOM: Retomar não apaga a escolha guardada.
  let localModelOnState = false, localModelIdState = 'qwen3-0.6b-gguf';
  const nucleoV2 = nucleoV2Ligado(location.search, (() => { try { return localStorage; } catch { return null; } })());
  const montarModeloLocalUi = async () => {
    const ui = $('modelo-local-ui'); if (!ui || ui.dataset.montado) return;
    const m = await carregarModeloLocal();
    m.montarUiModeloLocal(ui);
    if ($('modelo-local')) $('modelo-local').checked = localModelOnState;
    if ($('modelo-local-escolhido') && [...$('modelo-local-escolhido').options].some(o => o.value === localModelIdState))
      $('modelo-local-escolhido').value = localModelIdState;
    // Sem dispatch de change aqui: montar UI não é gesto da pessoa
    // e salvar antes do Retomar poderia sobrescrever o guardado.
    const btnLocal = $('modelo-local-botao');
    if (btnLocal) { btnLocal.setAttribute('aria-pressed', localModelOnState ? 'true' : 'false');
      btnLocal.textContent = localModelOnState
        ? '🆓 Modelo local primeiro — sem fichinha (ligado)'
        : '🆓 Usar modelo local primeiro — sem fichinha (desligado)'; }
    m.ligarApagarCacheLocal({ $, say });
    travarMotores(motoresTravados); // #181
  };
  {
    const hyBtn=$('tencent-hy-mt3-botao'),hyEst=$('tencent-hy-mt3-estado');
    const hyPinta=(texto,estado)=>{if(hyEst)hyEst.textContent=texto;
      if(hyBtn){hyBtn.textContent='Tencent Hy-MT3 — '+estado;hyBtn.ariaPressed='true';}};
    hyBtn?.addEventListener('click',async()=>{hyPinta('Hy: toque.','preparando');
      try{const m=await carregarModeloLocal();await m.acionarHyMt3(hyPinta,APP_VERSION);}
      catch(e){hyPinta('Hy-MT3 não rodou: '+(e?.message||e),'erro nomeado');}});
    $('tencent-hy-mt3-parar')?.addEventListener('click',async()=>{hyPinta('Hy parado.','parado');try{(await carregarModeloLocal()).pararHyMt3();}catch{}});
    $('tencent-hy-mt3-ticket')?.addEventListener('click',()=>{hyPinta('Relato guardado.','ticket');
      try{localStorage.setItem('tradutor-ticket-hy-mt3',JSON.stringify({provedor:'tencent-hy-mt3',versao:APP_VERSION}));}catch{}});
    const ui = $('modelo-local-ui');
    if (ui) {
      ui.innerHTML = '<button id="modelo-local-abrir" type=button aria-pressed="false">🆓 Qwen obrigatoria se o Google travar — Qwen3 0.6B (~378 MB)</button>' +
        '<p class=nota>Fallback local sem chave. Nada baixa sem confirmar tamanho.</p>';
      ui.addEventListener('change', e => {
        if (e.target?.id === 'modelo-local') localModelOnState = !!e.target.checked;
        if (e.target?.id === 'modelo-local-escolhido') localModelIdState = e.target.value || localModelIdState;
        if (e.target?.id === 'modelo-local' || e.target?.id === 'modelo-local-escolhido') saveSoon();
      });
      $('modelo-local-abrir')?.addEventListener('click', async e => {
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Abrindo opções do modelo local…';
        try { await montarModeloLocalUi(); }
        catch (err) { btn.disabled = false; btn.textContent = '🆓 Usar modelo local primeiro — sem fichinha (desligado)';
          say('Não abri o modelo local: ' + (err?.message || err) + ' — o resto continua; toque de novo quando houver rede/cache.'); }
      });
      // ver diario.
    }
  }
  // Ticket #26: versão do link != carregada recarrega furando cache.
  // Crash 22/12: propagando, apagar cache/SW e recarregar 3x
  // derrubava a pagina. Agora 1 recarga, nada apagado, aviso nomeado.
  try { const wanted = new URLSearchParams(location.search).get('v');
    const tries = Number(sessionStorage.getItem('tradutor-atualizou-' + wanted) || 0);
    if (wanted && wanted !== APP_VERSION && tries < 1) {
      sessionStorage.setItem('tradutor-atualizou-' + wanted, String(tries + 1));
      const u = new URL(location.href);
      u.searchParams.set('atualiza', Date.now().toString(36));
      location.replace(u.href);
    } else if (wanted && wanted !== APP_VERSION) {
      const x = $('erro');
      if (x) { x.className = 'on';
        x.textContent = 'Versão ' + wanted + ' ainda propagando; esta aba é a ' +
          APP_VERSION + '. Nada apagado. Espera esfriar e abre o link de novo.'; }
    } } catch {}
  // crash abertura v170: UI opcional nao importa na abertura;
  // idle longo ou 1o toque/tecla, o que vier antes.
  const adiarBoot = fn => { let feito = false; const vai = () => { if (feito) return; feito = true; fn(); };
    addEventListener('pointerdown', vai, { once: true, passive: true });
    addEventListener('keydown', vai, { once: true });
    if ('requestIdleCallback' in window) requestIdleCallback(vai, { timeout: 12000 });
    else setTimeout(vai, 8000); };
  import('./acessibilidade.js?v=1.2.172').then(m=>m.applyKissA11y()).catch(()=>{});import('./idioma.js?v=1.2.172').then(m => m.applyBasicI18n()).catch(() => {});
  let motoresTravados=false;
  const travarMotores=on=>{motoresTravados=!!on;
    try{document.documentElement.dataset.motoresTravados=on?'1':'';}catch{}
    for(const id of ['modelo-local-abrir','modelo-local-baixar','modelo-local-baixar-avancado','modelo-local-prova','modelo-local-botao','modelo-local','modelo-local-escolhido','modelo-local-avancado','modelo-local-benchmark','modelo-local-benchmark-qwen','modelo-local-benchmark-parar','modelo-local-apagar','tencent-hy-mt3-botao','tencent-hy-mt3-parar']){const b=$(id);if(b){b.disabled=on;b.setAttribute('aria-disabled',String(on));b.title=on?'Travado: um motor':''}}};
  let controller = null, downloadUrl = null, extracted = null, extractedFor = null, ultimaEtapaAtiva = '', running = false, resumeMode = false, activeRunLockRelease = null;
  let faseClique = ''; // #163 single-flight + fila
  const controleGeracao = criarControleGeracao(); // Parar cancela Retomar automatico; geracao velha nao pinta
  let erasingSaved = false, eraseGeneration = 0; // apagar × rodada/gravação em voo
  let missionOn = false, forensicBypass = false; // R-005: padrão desligado
  let term = null, logBox = null, tracker = null, folgadoUndo = null;
  let lastProgressAt = Date.now();
  // log unificado sanitizado
  const unifiedSeed = [];
  // prova da ordem guardada (só números)
  const ORDER_PROOF_KEY = 'tradutor-prova-ordem';
  const PROOF_FIELDS = ['pages','ready','parts','firstLicense','originalFirstLicense','frontMatter','matchPage','matchScore','ownScore','selfOk','selfOf','lastLicense','firstPage','originalFirstChars','pdfPages','pdfFirstPage','pdfFirstLicense','pdfLastLicense','pdfPlaced','pdfRendered','pdfRenderedPages','pdfRenderedFirst','pdfOffBox','pdfCached','pdfHydrated','pdfMissing','pdfBytes'];
  const persistOrderProof = data => { try {
    if (missionOn) return;
    // nao-gerado não apaga prova de PDF já gerado.
    if (!['fluxo','pagina'].includes(data.pdfPath) &&
      ['fluxo','pagina'].includes(JSON.parse(localStorage.getItem(ORDER_PROOF_KEY)||'null')?.pdfPath)) return;
    const q = { version: APP_VERSION, ts: Date.now(),
      pdfPath: ['fluxo','pagina'].includes(data.pdfPath) ? data.pdfPath : 'nao-gerado' };
    for (const f of PROOF_FIELDS) if (data[f] != null && data[f] !== '' && Number.isFinite(Number(data[f]))) q[f] = Number(data[f]);
    if (/^[0-9x,+]{1,80}$/.test(data.pdfPDist || '')) q.pdfPDist = data.pdfPDist;
    localStorage.setItem(ORDER_PROOF_KEY, JSON.stringify(q));
  } catch {} };
  const savedOrderProofLine = () => { try {
    const q = JSON.parse(localStorage.getItem(ORDER_PROOF_KEY) || 'null');
    if (!q || typeof q !== 'object') return '';
    return 'prova da ordem (guardada da sessão anterior, v' +
      String(q.version || 'nao-informada').slice(0, 20) + '): ' +
      PROOF_FIELDS.map(f => f + '=' + (q[f] ?? (['pdfPages','pdfFirstPage','pdfFirstLicense','pdfLastLicense','pdfPlaced','pdfRendered','pdfRenderedPages','pdfRenderedFirst','pdfOffBox','pdfCached','pdfHydrated','pdfMissing','pdfBytes'].includes(f) ? (q.pdfPath === 'nao-gerado' ? 'nao-gerado' : 'nao-medido') : 'sem-amostra'))).join(' ') +
      ' pDist=' + (/^[0-9x,+]{1,80}$/.test(q.pdfPDist || '') ? q.pdfPDist : (q.pdfPath === 'nao-gerado' ? 'nao-gerado' : 'sem-amostra')) +
      ' pdfPath=' + (['fluxo','pagina','nao-gerado'].includes(q.pdfPath) ? q.pdfPath : 'nao-gerado');
  } catch { return ''; } };
  // #76 contador de sessão fora do log truncado do ticket.
  const contadoresSessao = { tentativasTotais: 0, erros429: 0, erros5xx: 0 };
  const logUnified = (kind, data = {}) => { try {
    if (kind === 'api-dispatch') contadoresSessao.tentativasTotais++;
    if (kind === 'api-error' || kind === 'api-retry') {
      const st = Number(data.status || data.statusCode) || 0;
      if (st === 429) contadoresSessao.erros429++;
      else if (st >= 500 && st < 600) contadoresSessao.erros5xx++;
    }
    if (kind === 'order-proof') { try { persistOrderProof(data); } catch {} } // 1.1.226: falha da prova não esconde log
    if (logBox) logBox.log(kind, data);
    else { unifiedSeed.push({ kind, data, ts: Date.now() });
      if (unifiedSeed.length > 300) unifiedSeed.splice(0, unifiedSeed.length - 300); }
  } catch {} };

  // Prova GPU/threads (Gustavo 24/12): no inicio de cada rodada, sem
  // baixar nada e sem bloquear a traducao. Adaptador/device obtidos ou
  // nomeados ausentes; workers pingando contam threads que respondem.
  // Nao prova que o motor usou GPU (quem trabalhou nomeia a parte).
  const provarGpuThreads = async () => {
    const nucleos = navigator.hardwareConcurrency || 0;
    let gpu = 'navigator-gpu-ausente', shaderF16 = 0, device = 'nao-tentado';
    try {
      if (navigator.gpu?.requestAdapter) {
        const adapter = await Promise.race([navigator.gpu.requestAdapter(),
          new Promise(r => setTimeout(() => r(null), 5000))]);
        if (!adapter) gpu = 'adapter-nulo';
        else { gpu = 'adapter-obtido'; shaderF16 = adapter.features?.has?.('shader-f16') ? 1 : 0;
          try { const dev = await Promise.race([adapter.requestDevice(),
            new Promise(r => setTimeout(() => r(null), 5000))]);
            device = dev ? 'obtido' : 'nulo-ou-prazo'; dev?.destroy?.();
          } catch { device = 'erro-nomeado'; } }
      }
    } catch { gpu = 'adapter-erro-nomeado'; }
    const tentados = Math.min(Math.max(nucleos, 1), 8);
    const t0 = performance.now(); let ok = 0;
    try {
      const url = URL.createObjectURL(new Blob(['onmessage=e=>postMessage(e.data)'], { type: 'text/javascript' })); // prova threads
      const pings = Array.from({ length: tentados }, (_, i) => new Promise(res => {
        let w; try { w = new Worker(url); } catch { res(0); return; }
        const fim = v => { try { w.terminate(); } catch {} res(v); };
        const timer = setTimeout(() => fim(0), 3000);
        w.onmessage = () => { clearTimeout(timer); fim(1); };
        w.onerror = () => { clearTimeout(timer); fim(0); };
        w.postMessage(i);
      }));
      ok = (await Promise.all(pings)).reduce((a, b) => a + b, 0);
      URL.revokeObjectURL(url);
    } catch {}
    logUnified('gpu-threads', { gpu, shaderF16, device, nucleos,
      workersOk: ok, workersTentados: tentados,
      workerMs: Math.round(performance.now() - t0),
      isolado: globalThis.crossOriginIsolated ? 1 : 0,
      sab: typeof SharedArrayBuffer !== 'undefined' ? 1 : 0, motorUsaGpu: 'nao-provado-motor-nao-carregado' });
  };
  const logProof = (q, x) => logUnified('order-proof', { pages: q.pages, ready: q.readyParts, parts: q.parts,
    firstLicense: q.firstIsLicense ? 1 : 0, originalFirstLicense: q.originalFirstIsLicense ? 1 : 0, frontMatter: q.frontMatter ? 1 : 0,
    matchPage: q.firstMatchesOriginalPage || 0, matchScore: q.firstMatchScore || 0, ownScore: q.ownScore || 0,
    selfOk: q.selfOk || 0, selfOf: q.selfOf || 0, lastLicense: q.lastIsLicense ? 1 : 0, firstPage: q.firstPage || 0,
    originalFirstChars: q.originalFirstChars || 0, pdfPath: q.pdfPath, ...x });
  const logError = msg => logUnified('error', { what: String(msg || '').slice(0, 200) });
setProgressSanitizeLogger(e=>logUnified('progresso-saneado',{code:e.kind,...e}));
  import('./terminal.js?v=1.2.172').then(m=>{let w;w=m.createLongTaskWatch({onLong:()=>{const st=w.stats();if(st.count%20===0)logUnified('longtask',{pages:st.count,ms:st.totalMs,maxMs:st.maxMs,phase:window.__TR_FASE||''})}})}).catch(()=>{}); // 1.1.194 total/máximo, não só a última…
  addEventListener('error', e => logError(e?.message || 'erro na página'));
  addEventListener('unhandledrejection', e => logError(e?.reason?.message || e?.reason || 'promessa rejeitada'));
  const uiLangNow = () => document.documentElement.lang || localStorage.getItem('tradutor-idioma') || 'pt';
  // 1.1.58: último suspiro active/clean; Missão não grava.
  const breathRunId = Date.now().toString(36) + '-' +
    crypto.getRandomValues(new Uint32Array(1))[0].toString(36); // ID local: crypto, rede não entra
  let sameSessionRun = '';
  try { sameSessionRun = sessionStorage.getItem('tradutor-suspiro-run') || ''; } catch {}
  const breath = createLastBreath({ storage: localStorage, version: APP_VERSION,
    runId: breathRunId, sameSessionRun, staleMs: 12000,
    heapBytes: () => performance.memory?.usedJSHeapSize ?? null,
    visibility: () => document.visibilityState,
    enabled: () => !missionOn });
  let suddenDeath = breath.sudden;
  // wake lock na rodada.
  const wakeGuard = createWakeLockGuard({
    wakeLock: navigator.wakeLock || null,
    visibleNow: () => !document.hidden,
    log: (kind, data) => logUnified(kind, data) });
  const paintSuddenDeath = () => { if (!suddenDeath) return;
    const en = !String(uiLangNow()).toLowerCase().startsWith('pt');
    const [index, total] = suddenDeath.idx.split('/').map(Number);
    logUnified('last-breath', { step: suddenDeath.step, part: index, total,
      heapMB: suddenDeath.heapMB, vis: suddenDeath.vis,
      ageSec: Math.max(0, Math.round((Date.now() - suddenDeath.ts) / 1000)) });
    const banner = document.createElement('p');
    banner.id = 'ultimo-suspiro-aviso'; banner.className = 'bolha nota';
    banner.setAttribute('role', 'status');
    banner.textContent = en
      ? `The previous session ended without a clean finish at ${suddenDeath.step} ${suddenDeath.idx} (tab closed or killed by Android; this is not proof of OOM). Saved parts are still here — Resume continues without re-spending. The last-breath record goes in the ticket if you report it.`
      : `A sessão anterior terminou sem fechamento limpo em ${suddenDeath.step} ${suddenDeath.idx} (aba fechada ou morta pelo Android; não é prova de OOM). As partes guardadas continuam aqui — Retomar continua sem regastar. O registro de último suspiro vai no ticket se você relatar.`;
    document.querySelector('main')?.prepend(banner); };
  if (suddenDeath) { paintSuddenDeath(); breath.clean('idle'); }
  else if (breath.blocked) { // outra aba viva ou morte há <12s: confere 1x
    const prev = breath.previous;
    setTimeout(() => { if (running || suddenDeath || !prev) return;
      try { const raw = JSON.parse(localStorage.getItem('tradutor-ultimo-suspiro') || 'null');
        if (raw?.st === 'active' && raw.run === prev.run && raw.ts === prev.ts) {
          suddenDeath = prev; paintSuddenDeath(); breath.clean('idle'); } } catch {} }, 12500);
  }
  const markBreath = (step, index = 0, total = 0, force = false, extra = {}) => {
    if (missionOn) return null;
    try { sessionStorage.setItem('tradutor-suspiro-run', breathRunId); } catch {}
    return breath.mark(step, index, total, { force, ...extra }); };
  const breathFromStage = (stage = '', detail = '') => {
    const info = breathStageInfo(stage, detail);
    markBreath(info.step, info.index, info.total); };
  const auditLogged = new Set(), streamLogged = new Map(), dispatchInfo = new Map(), watchdogLogged = new Set();
  let lastProviderModel = { provider: '', model: '' }; // #74 ticket no meio da rodada
  const savedUncertain = new Map(); let persistPartsSoon = null; // 1.1.77: em voo = incerto se fechar
  const inflightApi = new Map(); // 1.1.53: só há 'esperando IA' com despacho em voo nomeado
  const inflightWho = () => [...inflightApi.values()].map(x => `${x.provider || 'IA'}${x.model ? '/' + x.model : ''}${x.poolIndex != null ? ' chave #' + (x.poolIndex + 1) : ''}${x.part != null ? ' parte ' + x.part + '/' + x.total : ''}`).join(' + ');
  const feedEvent = (e, jobId) => {
    if (!e) return;
    lastProgressAt = Date.now();
    if (e.provider) lastProviderModel = { provider: e.provider, model: e.model || '' };
    if (e.type === 'api') {
      const k = [jobId, e.part, e.provider, e.poolIndex].join('|');
      if (e.kind === 'api-dispatch' || e.kind === 'api-start')
        inflightApi.set(k, { provider: e.provider, model: e.model, poolIndex: e.poolIndex, part: e.part, total: e.total });
      if (['api-done','api-error','api-timeout'].includes(e.kind)) inflightApi.delete(k);
      logUnified(e.kind, e); return; }
    if (e.type === 'token-base') { logUnified('token-base', e); return; }
    if (e.type?.startsWith('ocr-')) { logUnified(e.type, e);
      // 1.1.170 marcador antes de cada subetapa OCR
      if (e.type === 'ocr-stage' && e.phase)
        markBreath('extract', e.index || 0, e.total || 0, true,
          { sub: e.phase, page: e.page || 0, width: e.width || 0, worker: e.lane ?? null });
      return; }
    if (e.type === 'token') {
      const ttft = tracker?.token(jobId, e.part);
      if (ttft != null) logUnified('ttft', { part: e.part, total: e.total, ms: ttft, provider: e.provider, model: e.model });
      const k = jobId + '|' + e.part, now = Date.now();
      if (now - (streamLogged.get(k) || 0) >= 4000) { streamLogged.set(k, now);
        logUnified('stream', { part: e.part, total: e.total, tokens: Math.round(String(e.text || '').length / 4), poolIndex: e.poolIndex }); }
      return;
    }
    if (e.phase === 'esperando-limite') { logUnified('wait-limit', e); return; }
    if (e.phase === 'auditando' || e.phase === 'sem-correcao') {
      if (!auditLogged.has(jobId)) { auditLogged.add(jobId); logUnified('audit', {}); } return; }
    if (e.phase === 'reparo-tentativa') { logUnified(e.phase, e); return; }
    if (e.phase === 'reparo-resumo') { // complete daqui (suspeita/incerta), pdfReal/checkpoint seguem NÃO DISPONÍVEL se ausentes
      const comp = currentProject?.parts?.length && e.pendentesDepois != null
        ? completenessDecision({ parts: currentProject.parts, totalParts: currentProject.parts.length,
            pendingRepair: currentProject.pendingRepair || [],
            suspectParts: Array.isArray(currentProject.suspectParts)
              ? [...currentProject.suspectParts] // LIC-162: reconciliada do texto atual
              : [...(savedSuspectParts.get(jobId) || [])],
            uncertain: [...(savedUncertain.get(jobId) || [])],
            gateComplete: currentProject.gateComplete ?? null }).complete ? 1 : 0 : undefined;
      logUnified(e.phase, { ...e, completenessDecision: e.completenessDecision ?? comp, saneadosRodada: progressSanitizeStats.count - progressSanitizeStats.runBase }); return; }
    if (e.phase === 'loop') { if (!e.status) logUnified('repair', { part: e.part, total: e.total, issues: e.issues }); return; }
    if (e.status === 'traduzindo') {
      tracker?.setJob(jobId, { label: e.language || '', total: e.total });
      tracker?.startPart(jobId, e.part);
      dispatchInfo.set(jobId + '|' + e.part, { provider: e.provider, model: e.model, poolIndex: e.poolIndex });
      inflightApi.set([jobId, e.part, e.provider, e.poolIndex].join('|'), { provider: e.provider, model: e.model, poolIndex: e.poolIndex, part: e.part, total: e.total });
      markBreath('translate', e.part, e.total);
      if (jobId && e.part) { const u = new Set(savedUncertain.get(jobId) || []); u.add(e.part);
        savedUncertain.set(jobId, [...u]); persistPartsSoon?.(); }
      logUnified('dispatch', { part: e.part, total: e.total, provider: e.provider, model: e.model, poolIndex: e.poolIndex, label: e.language });
    } else if (e.status === 'falhou') {
      if (jobId && e.part) savedUncertain.set(jobId,
        (savedUncertain.get(jobId) || []).filter(n => n !== e.part));
      logUnified('part-failed', { part: e.part, total: e.total, code: e.errorCode, status: e.errorStatus });
    } else if (e.status === 'conferida' || e.status === 'com problema') {
      // G1: incerta NÃO sai no evento; só sai em persistParts,
      // depois que a gravação do checkpoint confirmar.
      const ms = tracker?.donePart(jobId, e.part);
      logUnified('done', { part: e.part, total: e.total, ms, provider: e.provider, model: e.model, poolIndex: e.poolIndex });
      logUnified(e.status === 'conferida' ? 'qa-ok' : 'qa-problem',
        { part: e.part, total: e.total, issues: Array.isArray(e.issues) ? e.issues.length : e.issues });
    }
  };
  let lastTicketData = null;// 1.1.48: métricas/hashes p/ ticket (sem chave/texto)
  let completedPartsCount = 0; // 1.1.89 ticket #22: job pronto conta mesmo após apagar checkpoint
  const bookFiles=[],trainingFiles=[],charsByFile=new Map(),readFailed=new Set(),outputUrls=[];
  const doneCache = new Map();
  const sessionCache = new Map();
  const savedParts = new Map(); let savedGlossary = [], currentProject = null, currentJobKey = '';
  const savedPendingRepair = new Map(), savedSuspectParts = new Map(), savedCheckpointMeta = new Map();
  let guardadoAntesApagar = { parts: 0, pages: 0 }, apagadoNestaSessao = { parts: 0, pages: 0 };
  const extractingMap = new Map();
  const idb = () => abrirBancoProgresso();
  const idbOp = criarIdbOp({ abrirBanco: idb,
    bloqueado: mode => missionBlocksWrite(missionOn, mode) && !forensicBypass });
  const otherTabActive = () => { try {
    const a=JSON.parse(localStorage.getItem('tradutor-rodada-ativa')||'null');
    return !running&&a&&a.id!==window.__trTabId&&Date.now()-a.at<15000;
  } catch { return false; } };
  // Loader readonly: snapshot+legado+checkpoints do mesmo instante.
  const idbRestoreEntries = async () => {
    const db=await idb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('progresso','readonly'),store=tx.objectStore('progresso');
      let snap=null;const entries=[];
      const snapReq=store.get('atual');snapReq.onsuccess=()=>{snap=snapReq.result||null;};
      const legacyReq=store.get('partes');
      legacyReq.onsuccess=()=>{if(legacyReq.result)entries.push(['partes',legacyReq.result]);};
      const cursorReq=store.openCursor(IDBKeyRange.bound('partes:','partes:\uffff'));
      cursorReq.onsuccess=()=>{const c=cursorReq.result;
        if(c){entries.push([String(c.key),c.value]);c.continue();}};
      tx.oncomplete=()=>{db.close();resolve({snap,entries});};
      tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||new Error('restaurar abortado'));};
    });
  };
  // Checkpoint na mesma tx: aba stale não sobrescreve maior.
  const writeCheckpointRecords = async (jobKeys=[],snap=null) => {
    const gen = eraseGeneration; // apagar no meio invalida esta gravação
    const keys=[...new Set((jobKeys||[]).filter(Boolean))];
    if(missionOn)return;
    if(!keys.length&&!snap)return;
    // cota antes de gravar: estimate da origem compartilhada;
    // sem espaço, erro nomeado em vez de QuotaExceeded no meio.
    try { const est=await navigator.storage?.estimate?.();
      const dq=decisaoQuotaIdb(est);
      if (!dq.ok)
        throw Object.assign(new Error('quota: sem espaço na origem pra checkpoint'),{code:'quota',livreBytes:dq.livreBytes,usoPct:dq.usoPct});
    } catch(e) { if(e?.code==='quota') throw e; }
    if (gen !== eraseGeneration) return; // guardado apagado: não ressuscita
    const db=await idb();
    if (gen !== eraseGeneration) { db.close(); return; }
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('progresso','readwrite'),store=tx.objectStore('progresso');
      // done preguicoso: salvar nao apaga a saida guardada (funde data)
      const putSnap=()=>{if(snap)store.put(snap,'atual')};
      if(snap?.done?.some(d=>d.preguicoso&&!d.data)){const g=store.get('atual');
        g.onsuccess=()=>{for(const d of snap.done)if(d.preguicoso&&!d.data){
          const od=g.result?.done?.find(x=>x.cacheKey===d.cacheKey);
          if(od?.data){d.data=od.data;delete d.preguicoso;}}putSnap();};
        g.onerror=putSnap;}else putSnap();
      const ap=[];
      for(const jobKey of keys){
        const key=checkpointKey(jobKey),getReq=store.get(key);
        getReq.onsuccess=()=>{
          const merged=mergeCheckpointRecords(getReq.result||null,checkpointRecord(jobKey));
          store.put(merged,key);
          ap.push([jobKey,merged]);
        };
      }
tx.oncomplete=()=>{for(const[jobKey,merged]of ap){ savedParts.set(jobKey,merged.parts||[]); if(merged.pendingRepair?.length)savedPendingRepair.set(jobKey,merged.pendingRepair); else savedPendingRepair.delete(jobKey); if(merged.suspectParts?.length)savedSuspectParts.set(jobKey,merged.suspectParts); else savedSuspectParts.delete(jobKey); savedCheckpointMeta.set(jobKey,{pendingRepair:merged.pendingRepair||[], suspectParts:merged.suspectParts||[],legitEmpty:merged.legitEmpty||[],negativeMemory:cleanNegativeMemory(merged.negativeMemory||[]),quality:merged.quality||{},usageByPart:merged.usageByPart||{},usageUnknown:merged.usageUnknown||0,timeHistory:merged.timeHistory||[],...checkpointMetaFields(merged),coverageRegression:merged.coverageRegression||0}); }db.close();resolve();};
      tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||new Error('gravação abortada'));};
    });
  };
  const deleteCheckpoints = async (jobKeys = null) => {
    try {
      const all = await idbOp('readonly', store => store.getAllKeys()).catch(() => []);
      const doomed = (all || []).filter(k => jobKeys
        ? jobKeys.some(j => k === checkpointKey(j) || String(k).startsWith('ocr-local:' + j + ':'))
        : (k === 'partes' || String(k).startsWith('partes:') || String(k).startsWith('ocr-local:') || /^manga-(visao|ocr):/.test(k)));
      if (!doomed.length) return;
      await idbOp('readwrite', store => { let req; for (const k of doomed) req = store.delete(k); return req; });
    } catch {}
  };
  let lastSave = 0, saveChain = Promise.resolve();
  const persistedFiles = new Set(), skippedFiles = new Set();
  const fileKey = file => `arquivo:${file.name}|${file.size}|${file.lastModified || 0}`;
  const metaOf = file => ({ name: file.name, type: file.type || '', size: file.size || 0,
    lastModified: file.lastModified || 0, key: fileKey(file) });
  // original 1x como Blob; snapshot só metadados
  const saveFilesOnce = async files => {
    for (const file of files) {
      const key = fileKey(file);
      if (persistedFiles.has(key) || skippedFiles.has(key)) continue;
      if (file.size > PERSIST_MAX_BYTES) {
        skippedFiles.add(key);
        say(`“${file.name}” tem ${Math.round(file.size / 1048576)} MB: não guardo o original inteiro no aparelho (estoura memória/espaço). Leio em partes e guardo só páginas prontas e glossário; se fechar a aba, adiciona o arquivo de novo e retoma sem regastar.`);
        continue;
      }
      try {
        const est = await navigator.storage?.estimate?.().catch(() => null);
        if (est?.quota && est.usage + file.size > est.quota * 0.95) {
          skippedFiles.add(key);
          say(`Sem espaço neste aparelho pra guardar o original “${file.name}” (${Math.round(file.size / 1048576)} MB). Traduzo mesmo assim; se fechar a aba, adiciona o arquivo de novo — as páginas prontas ficam guardadas.`);
          continue;
        }
        await idbOp('readwrite', store => store.put(file, key));
        persistedFiles.add(key);
      } catch {
        skippedFiles.add(key);
        say(`Não consegui guardar o original “${file.name}” neste aparelho. Traduzo mesmo assim; se fechar a aba, adiciona o arquivo de novo — as páginas prontas ficam guardadas.`);
      }
    }
  };
  // extração: ouvintes recebem última página na hora
  const extractBookOnce = async (book, onProgress, opts = {}) => {
    if (extractedFor === book && extracted) return extracted;
    let entry = extractingMap.get(book);
    if (!entry) {
      entry = { listeners: new Set(), last: null, promise: null, abort: new AbortController() }; // 1.1.76: Parar alcança a extração
      entry.promise = (async () => {
        const api=await import('./api.js?v=1.2.172');
        const t0 = performance.now();
        // ver diario.
        const iaRestricted = !!$('ia-labs-restrito')?.checked;
        const rawMode = opts.iaModeOverride || ($('ia-labs-doc')?.value || 'off');
        const iaMode = running && !missionOn && !iaRestricted ? rawMode : 'off';
        const iaCfg = iaMode !== 'off' ? ($('docai-cfg')?.value || '') : '';
        const cacheKey = missionOn ? null
          : extractedCacheKey(book, await lightFingerprint(book)) + (iaMode !== 'off' ? '|ialabs:' + iaMode : '');
        let doc = cacheKey ? usableCachedExtracted(
          await idbOp('readonly', store => store.get(cacheKey)).catch(() => null)) : null;
        if (doc) {
          entry.last = { page: doc.pages.length, total: doc.pages.length };
          for (const l of [...entry.listeners]) { try { l(entry.last); } catch {} }
          logUnified('extract-timing', { what: 'cache', ms: performance.now() - t0,
            pages: doc.pages.length, cacheHit: 1 });
        } else {
          const iaOcrSeen = []; let iaNextPartial = 10;
          const onP = p => { entry.last = p; markBreath('extract', p?.page || 0, p?.total || 0);
            if (p?.ocrMs != null && p?.rangePages) { const charsList = Array.isArray(p.charsList) ? p.charsList : [];
              logUnified('ocr-page', { what: 'ia-labs', page: p.rangeEnd, total: p.total, ms: p.ocrMs, chars: charsList.reduce((a, b) => a + (Number(b) || 0), 0), cached: p.cached || 0 });
              iaOcrSeen.push({ ms: p.ocrMs, cached: p.cached || 0, charsList });
              const seenPages = iaOcrSeen.reduce((n, r) => n + Math.max(1, r.charsList.length), 0);
              if (seenPages >= iaNextPartial && seenPages < (p.total || 0)) {
                logUnified('ocr-summary', ocrSummaryStats(iaOcrSeen, 'ia-labs', 1));
                iaNextPartial = Math.floor(seenPages / 10) * 10 + 10; } }
            for (const l of [...entry.listeners]) { try { l(p); } catch {} } };
          if (iaMode !== 'off') {
            const labs = await import('./ia-labs-documentos.js?v=1.2.172');
            const en = term?.termLang(uiLangNow()) === 'en'; // ticket #144: m solto quebrava a leitura
            doc = await labs.extractPdfIaLabs(book, { mode: iaMode, config: iaCfg,
              restricted: iaRestricted, localOnly: iaRestricted, signal: entry.abort.signal,
              parallel: iaMode === 'gemini'
                ? Math.min(6, Math.max(Number($('ia-labs-paralelo')?.value) || 3,
                    allKeyRaws().map(k => labs.parseGeminiKey(k)).filter(Boolean).length))
                : Number($('ia-labs-paralelo')?.value) || 3,
              pageLimit: Number($('ia-labs-limite-paginas')?.value) || 0,
              userPrice: $('ia-labs-preco')?.value === '' ? null : Number($('ia-labs-preco')?.value),
              geminiKey: labs.parseGeminiKey(iaCfg) || allKeyRaws().map(k => labs.parseGeminiKey(k)).find(Boolean) || '',
              geminiKeys: [...new Set([labs.parseGeminiKey(iaCfg),
                ...allKeyRaws().map(k => labs.parseGeminiKey(k))].filter(Boolean))],
              fetchImpl: fetch, onProgress: onP,
              cacheBase: missionOn ? '' : extractedCacheKey(book, await lightFingerprint(book)),
              cacheGet: k => idbOp('readonly', store => store.get(k)),
              cacheSet: (k, v) => idbOp('readwrite', store => store.put(v, k)),
              confirm: plan => confirm((plan.batches > 1 ? (en ? `Batch ${plan.batch} of ${plan.batches} (${plan.totalPages} pages total).\n` : `Lote ${plan.batch} de ${plan.batches} (${plan.totalPages} páginas no total).\n`) : '') +
                (en ? plan.estimateEn : plan.estimatePt) +
                (en ? '\n\nSend now? Cancel = nothing new leaves.' : '\n\nEnviar agora? Cancelar = nada novo sai.')),
              localExtract: () => api.extractPdfDocument(book, { onProgress: onP, deferArt: true, signal: entry.abort.signal }) });
          } else doc = await api.extractPdfDocument(book, { onProgress: onP, deferArt: true, signal: entry.abort.signal });
          const tm = doc.timings || {};
          if (iaOcrSeen.length) logUnified('ocr-summary', ocrSummaryStats(iaOcrSeen, 'ia-labs', 0));
          else if (tm.ocrPages) logUnified('ocr-summary', { what: 'ia-labs', pages: tm.ocrPages, ms: tm.ocrMsAvg, maxMs: tm.ocrMsMax, cached: tm.ocrCached, failures: tm.ocrFailures });
          logUnified('extract-timing', { what: 'extracao', ms: tm.totalMs,
            openMs: tm.openMs, textMs: tm.textMs, layoutMs: tm.layoutMs,
            artMs: tm.artMs, pages: tm.pages ?? doc.pages.length });
          const record = cacheKey && extractedCacheRecord(doc);
          if (record) idbOp('readwrite', store => store.put(record, cacheKey)).catch(() => {});
        }
        charsByFile.set(book, doc.pages.reduce((n, pg) => n + pg.length, 0));
        if (!running) breath.clean('idle');
        if (!extracted) { extracted = doc; extractedFor = book; }
        return doc;
      })().finally(() => extractingMap.delete(book));
      extractingMap.set(book, entry);
    }
    if (onProgress) { entry.listeners.add(onProgress);
      if (entry.last) { try { onProgress(entry.last); } catch {} } }
    try { return await entry.promise; }
    finally { if (onProgress) entry.listeners.delete(onProgress); }
  };
  // checkpoint+snapshot na mesma tx (atômico)
  const checkpointRecord = (jobKey = currentJobKey) => {
    const parts = savedParts.get(jobKey) || [], project = jobKey === currentJobKey ? currentProject : null;
    const totalHint=project?.parts?.length||savedCheckpointMeta.get(jobKey)?.totalParts||parts.length;
    const pendingRepair = normalizePartList(Array.isArray(project?.pendingRepair)
      ? project.pendingRepair : savedPendingRepair.get(jobKey) || [],totalHint);
    const suspectParts = normalizePartList(Array.isArray(project?.suspectParts)
      ? project.suspectParts : savedSuspectParts.get(jobKey) || [],totalHint);
    if (pendingRepair.length) savedPendingRepair.set(jobKey, pendingRepair);
    else savedPendingRepair.delete(jobKey);
    if (suspectParts.length) savedSuspectParts.set(jobKey, suspectParts);
    else savedSuspectParts.delete(jobKey);
    const cleanLen = t => String(t || '').replace(/<!--[^>]*-->/g, '').trim().length;
    const legitEmpty = project ? legitEmptyPartNumbers(project.parts.map((part,i)=>
        ({source:part?.source,translation:parts[i]})))
      : (savedCheckpointMeta.get(jobKey)?.legitEmpty || []);
    const meta = checkpointMetaFor({ parts, info: savedPartsInfo(parts,project?.parts||[]), project,
      pendingRepair, suspectParts, legitEmpty, old: savedCheckpointMeta.get(jobKey) || {} });
    savedCheckpointMeta.set(jobKey, meta);
    return { v: 4, jobKey, savedAt: Date.now(), parts, uncertain: normalizePartList(savedUncertain.get(jobKey)||[],totalHint), ...meta };
  };
  const neuroUiP=import('./neuro-ui.js?v=1.2.172').then(m=>m.mountNeuroUi($('neuro-ui'),{lingua:$('lingua'),onChange:()=>{updateEstimate();saveSoon();refresh();}})).catch(()=>null); // LIC-141: controles preguiçosos, index enxuto
  const formNow = () => ({ language: $('lingua').value, sourceLanguage: $('lingua-origem')?.value || '', translationEngine: $('metodo-traducao')?.value || 'neural', many: $('varias').checked,
    fast: true, sworn: $('juramentado').checked, diplomatic: $('diplomatico').checked, ocrLocal: $('ocr-local').checked, spaceStation: $('estacao-espacial')?.checked, localModelOn: $('modelo-local') ? !!$('modelo-local').checked : localModelOnState, localModelId: $('modelo-local-escolhido')?.value || localModelIdState, consensus: $('consenso')?.checked, pivot: $('pivo')?.checked, enterprise: $('enterprise')?.checked, chosenCodes: [...chosenCodes], freeLanguage: $('lingua-livre')?.value || '',
    stage: normalizeSavedStage($('etapa')?.textContent || ''), detail: $('detalhe')?.textContent || '',
    pct: Number($('barra')?.value) || 0, scrollY: scrollY });
  let saveTrailingTimer = 0;
  const saveProgress = (languages = chosenLanguages(), glossary = savedGlossary, force = false) => {
    if (missionOn) return saveChain;
if(otherTabActive())return saveChain; // 2ª aba só leitura
    if (!force && Date.now() - lastSave < 2000) { // trailing: não descarta
      if (!saveTrailingTimer) saveTrailingTimer = setTimeout(() => {
        saveTrailingTimer = 0; saveProgress(chosenLanguages(), savedGlossary, true); },
        2000 - (Date.now() - lastSave));
      return saveChain;
    }
    lastSave = Date.now();
    saveChain = saveChain.then(async () => { try {
      await saveFilesOnce([...bookFiles, ...trainingFiles]);
      const snap = progressSnapshot({
        done: [...doneCache.entries()].map(([cacheKey, o]) => ({ cacheKey, name: o.name, type: o.type, data: o.data, bytes: o.bytes, preguicoso: o.preguicoso })),
        parts: {}, glossary, languages, // partes vivem no checkpoint por job
        books: bookFiles.filter(f => persistedFiles.has(fileKey(f))).map(metaOf),
        training: trainingFiles.filter(f => persistedFiles.has(fileKey(f))).map(metaOf),
        form: formNow(),
        fileNames: bookFiles.map(f => f.name) });
await writeCheckpointRecords(currentJobKey?[currentJobKey]:[],snap); // snapshot+checkpoint fundido na mesma tx
      paintGuardado(snap);
    } catch {
      say('Não consegui guardar neste aparelho (espaço cheio?). Se fechar a aba, perde. Baixa o pronto e apaga o guardado.');
    } });
    return saveChain;
  };
  const saveSoon = () => saveProgress(chosenLanguages(), savedGlossary, true);
  addEventListener('pagehide', () => { if (running) breath.flush(); else breath.clean('idle'); savePartsOnly(true); saveSoon(); });
  let scrollTimer = 0;
  addEventListener('scroll', () => { clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => saveProgress(), 800); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wakeGuard.hidden();
      if (running) breath.flush(); savePartsOnly(true); saveSoon(); return; }
    // voltou: wake lock + salva pronto, nunca recomeça
    if (running) { breath.flush();
      wakeGuard.visible(inflightApi.size).then(r => {
        if (r.seconds >= 30) say(term?.termLang(uiLangNow()) === 'en'
          ? `Back after ${r.seconds}s hidden — finished parts are saved; a call the suspension aborted retries/rotates on its own.`
          : `Voltou depois de ${r.seconds}s escondida — o pronto está guardado; chamada que a suspensão abortou tenta de novo/gira sozinha.`);
      }).catch(() => {}); savePartsOnly(true); } });
  const paintGuardado = snap => {
    const docs = (snap?.books?.length || 0) + (snap?.training?.length || 0);
    if (!snap || (!docs && !snap.done?.length && !savedParts.size)) {
      $('guardado').hidden = true; return;
    }
    const mb = (snapshotBytes(snap) / 1048576).toFixed(1).replace('.', ',');
    $('guardado').hidden = false;
    $('guardado-texto').textContent =
      `Guardado neste aparelho: ${snap.books?.length || 0} documento(s), ${snap.training?.length || 0} referência(s), ${snap.done.length} pronto(s), ~${mb} MB. Trocar de aplicativo, dar F5 ou fechar a aba não perde.` +
      (snapshotBytes(snap) > 50 * 1048576 ? ' Está grande: baixa o pronto e apaga o guardado pra liberar espaço.' : '');
  };
  // trailing: grava estado fresco no fim da janela
const partsSaver = createTrailingSaver(async () => { const d=checkpointSaverDecision({missionOn,currentJobKey,otherTab:otherTabActive()}); if (d==='missao'||d==='sem-job') return; if (d==='outra-aba') throw Object.assign(new Error('outra aba ativa'),{code:'outra-aba'}); const jobKey = currentJobKey; registrarLedger(localStorage,{tipo:'intent'}); await writeCheckpointRecords([jobKey]); registrarLedger(localStorage,{tipo:'checkpoint',resultado:'confirmado'}); registrarLedger(localStorage,{tipo:'outcome',resultado:'ok'}); }, { onError: e => { registrarLedger(localStorage,{tipo:'checkpoint',resultado:'erro'}); registrarLedger(localStorage,{tipo:'pending',resultado:'pendente'}); $('erro').className = 'on'; const motivoIdb=classificarErroIdb(e); logUnified('checkpoint-erro',{motivo:motivoIdb,resumo:resumoCheckpointIdb(savedCheckpointMeta.get(currentJobKey))}); if(motivoIdb==='quota-estourada')controller?.abort(); $('erro').textContent = e?.code==='outra-aba' ? 'Outra aba ativa — checkpoint não gravado (incerta). Fecha a outra ou baixa a Cópia.' : 'Não consegui guardar neste aparelho — não salvou (espaço cheio?). Pausei: baixa a Cópia e o pronto, depois apaga o guardado.'; logError('não salvou'); } });
  const savePartsOnly = (force = false) => partsSaver.request(force);
  { const box=$('ledger-optin'); if(box){ try{box.checked=localStorage.getItem(LEDGER_OPTIN_KEY)==='1';}catch{}
    box.onchange=()=>{ try{localStorage.setItem(LEDGER_OPTIN_KEY,box.checked?'1':'0');}catch{} }; } }
  const persistParts = (force = false) => {
    if (!currentProject || !currentJobKey) return Promise.resolve();
    const existingParts=savedParts.get(currentJobKey)||[];
    const merged=partsForCheckpoint(existingParts,currentProject.parts);
    const decision=persistPartsDecision(existingParts,merged);
    if(decision.guard.blocked)logUnified('checkpoint-guard',{pages:decision.guard.existing.pages,parts:decision.guard.existing.parts});
    savedParts.set(currentJobKey, decision.parts);
    if (Array.isArray(currentProject.pendingRepair)) {
      const v=normalizePartList(currentProject.pendingRepair,currentProject.parts.length);
      if (v.length) savedPendingRepair.set(currentJobKey,v);
      else savedPendingRepair.delete(currentJobKey);
    }
    const suspectNow=currentProject.parts.map((part,i)=>i+1)
      .filter(n=>/idêntic[ao] ao original|sem traduzir/.test(currentProject.parts[n-1]?.report||''));
    const suspectAll=normalizePartList([...(currentProject.suspectParts||[]),...suspectNow],
      currentProject.parts.length);
    if (suspectAll.length) savedSuspectParts.set(currentJobKey,suspectAll);
    else if (Array.isArray(currentProject.suspectParts)) savedSuspectParts.delete(currentJobKey);
    const jobKey = currentJobKey, gravadas = decision.parts;
    return savePartsOnly(force).then(() => {
      // G1: confirmação durável é a fronteira — incerta sai só
      // agora, e só quem tem tradução guardada. Missão não grava,
      // então não confirma; job trocado no meio também não.
      if (!missionOn && currentJobKey === jobKey)
        savedUncertain.set(jobKey,
          settleUncertainAfterPersist(savedUncertain.get(jobKey), gravadas, true));
    });
  };
  persistPartsSoon = () => persistParts(false);
  const uncertainNow = () => [...savedUncertain.values()].flat();
  const savedInfoNow = () => currentProject
    ? savedInfoWithProject(savedParts.get(currentJobKey) || [], currentProject.parts)
    : [...savedParts.values()].reduce((a, v) => { const i = savedPartsInfo(v); return { parts: a.parts + i.parts, pages: a.pages + i.pages }; }, { parts: 0, pages: 0 });
  // um botão: Começar/Parar/Retomar
  const paintRetomar = () => {
    if (running) return;
    if (faseClique === 'fechando') { const b=$('traduzir'); if(b){b.disabled=false;b.textContent=controleGeracao.retomarNaFila()?'⏳ Retomar na fila — começa sozinho ao fechar (toque de novo cancela)':'▶ Retomar a tradução — entra na fila ao fechar';} return; }
    const info = savedInfoNow(), btn = $('traduzir');
    if (!btn) return;
    const unc = uncertainNow(), en = term?.termLang(uiLangNow()) === 'en';
    btn.textContent = info.parts && !missionOn
      ? (en ? `▶ Resume translation — ${info.pages} saved page(s)` : `▶ Retomar a tradução — ${info.pages} página(s) guardadas, continuo de onde parou${[...savedPendingRepair.values()].flat().length ? ` · só reparo/QA (${[...savedPendingRepair.values()].flat().length} pendente(s))` : ''}`)
        + (unc.length ? ` · ⚠ ${unc.join(', ')}` : '')
      : unc.length && !missionOn
        ? (en ? `▶ Resume — ${unc.length} uncertain part(s), none confirmed yet` : `▶ Retomar — ${unc.length} parte(s) incerta(s), nenhuma confirmada ainda`)
      : (en ? "▶ Translate - I'm feeling lucky" : '▶ Traduzir - estou com sorte');
    btn.setAttribute('aria-label', info.parts || unc.length
      ? (en ? 'Resume the translation from where it stopped' : 'Retomar a tradução de onde parou')
      : (en ? "Translate - I'm feeling lucky: start translating the book" : 'Traduzir - estou com sorte: começar a traduzir o livro'));
  };
  // Tirar o aviso é só tela: não apaga guardado, checkpoint, arquivo,
  // Retomar nem chaves. A escolha fica neste aparelho para o mesmo
  // aviso não voltar ao recarregar; trabalho novo mostra a caixa.
  const avisoGuardadoId = () => [currentJobKey || '', bookFiles.map(f => `${f.name}:${f.size}`).join(','), normalizeSavedStage($('etapa')?.textContent || ''), normalizeRestoredDetail($('detalhe')?.textContent || '')].join('|');
  $('tirar-aviso-guardado')?.addEventListener('click', () => {
    try { if (!missionOn) localStorage.setItem('tradutor-aviso-guardado-tirado', avisoGuardadoId()); } catch {}
    $('progresso').className = 'bolha';
    $('progresso').hidden = true;
    say('Tirei só o aviso da tela. Suas páginas prontas, o arquivo, o Retomar e suas chaves continuam guardados.');
    paintRetomar();
  });
  $('baixar-guardado')?.addEventListener('click', async () => {
    const backupParts = {}; savedParts.forEach((v, k) => { backupParts[k] = v; });
    if (currentJobKey && currentProject) backupParts[currentJobKey] =
      partsForCheckpoint(savedParts.get(currentJobKey) || [], currentProject.parts); // #74 Cópia leva prontas em memória
    const mangaKeys = (await idbOp('readonly', st => st.getAllKeys()).catch(() => []) || [])
      .filter(k => /^manga-(visao|ocr):/.test(k));
    const manga = cleanMangaProgressCache(await Promise.all(mangaKeys.map(async k =>
      [k, await idbOp('readonly', st => st.get(k)).catch(() => null)])));
    const backup = progressBackup({ parts: backupParts, manga,
      uncertain: Object.fromEntries(savedUncertain),
      pendingRepair: Object.fromEntries(savedPendingRepair),
      suspectParts: Object.fromEntries(savedSuspectParts),
      meta: Object.fromEntries(savedCheckpointMeta), glossary: savedGlossary,
      negativeMemory: cleanNegativeMemory([...savedCheckpointMeta.values()].flatMap(m=>m.negativeMemory||[]).concat(currentProject?.negativeMemory||[])),
      fileNames: bookFiles.map(f => f.name), form: formNow() });
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url;
    a.download = 'tradutor-progresso-copia.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000); // 4s cancelava copia grande
    say(`Cópia baixada: partes, glossário, incertas e ${Object.keys(manga).length} página(s) de balões do mangá. Sem chave nem livro.`); });
  $('restaurar-copia')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;
   let releaseRestoreLock=null;
   try{
    if(running){say('Para a tradução antes de restaurar a Cópia progresso — nada foi mexido.');return;}
    if(erasingSaved){say('Apagando o guardado — espera terminar pra restaurar a Cópia, nada foi mexido.');return;}
    releaseRestoreLock=await acquireRunLock(navigator.locks); // Missão: lock não grava, só evita gasto dobrado
    if(!releaseRestoreLock){say('Outra aba está traduzindo neste aparelho — não restaurei a Cópia agora pra não misturar guardados. Termina ou para lá primeiro.');return;}
    const r=parseProgressBackup(await f.text());
    const restoredJobs=new Set([...Object.keys(r.parts),...Object.keys(r.pendingRepair||{}),...Object.keys(r.suspectParts||{}),...Object.keys(r.meta||{})]);
    // Existente manda no conflito não-vazio; Cópia só preenche/soma.
    for(const[k,v]of Object.entries(r.parts))savedParts.set(k,mergeSavedParts(v,savedParts.get(k)||[]));
    for(const[k,v]of Object.entries(r.uncertain))savedUncertain.set(k,normalizePartList([...(savedUncertain.get(k)||[]),...v]));
    for(const[k,v]of Object.entries(r.pendingRepair||{}))savedPendingRepair.set(k,normalizePartList([...(savedPendingRepair.get(k)||[]),...v]));
    for(const[k,v]of Object.entries(r.suspectParts||{}))savedSuspectParts.set(k,normalizePartList([...(savedSuspectParts.get(k)||[]),...v]));
    for(const k of restoredJobs){
      const parts=savedParts.get(k)||[],info=savedPartsInfo(parts),old=savedCheckpointMeta.get(k)||{},bm=r.meta?.[k]||{};
      savedCheckpointMeta.set(k,{pendingRepair:savedPendingRepair.get(k)||[],
        suspectParts:savedSuspectParts.get(k)||[],
        legitEmpty:normalizePartList([...(old.legitEmpty||[]),...(bm.legitEmpty||[])]),
        quality:{...(bm.quality||{}),...(old.quality||{})},usageByPart:{...(bm.usageByPart||{}),...(old.usageByPart||{})}, // restore sem stale: existente manda
        ...mergeRestoreMeta(old,bm),usageReconciledTokens:Math.max(old.usageReconciledTokens||0,bm.usageReconciledTokens||0),
        ...mergeCheckpointMetaFields({parts,info,old,incoming:bm}),
        negativeMemory:cleanNegativeMemory([...(old.negativeMemory||[]),...(bm.negativeMemory||[]),...(r.negativeMemory||[])]),
        coverageRegression:Math.max(old.coverageRegression||0,bm.coverageRegression||0)});
    }
    const restoreDecision=restoreCopyDecision({restoredJobs:[...restoredJobs],currentJobKey});
    if(r.glossary.length&&restoreDecision.replaceGlossary)savedGlossary=r.glossary;
    // Todos os jobs restaurados gravam (não só currentJobKey), numa
    // tx fundindo com IDB: outro livro não some no reload.
    let mangaRestauradas = 0;
    for (const [k, v] of Object.entries(r.manga || {}))
      if (await idbOp('readonly', st => st.get(k)).catch(() => null) == null) {
        await idbOp('readwrite', st => st.put(v, k)); mangaRestauradas++; }
    await writeCheckpointRecords([...restoredJobs]);
    saveSoon();paintRetomar();
    say(restoreDecision.message + (mangaRestauradas ? ` ${mangaRestauradas} página(s) de balões do mangá restauradas.` : ''));
   }catch(err){say(err.message)}finally{releaseRestoreLock?.();e.target.value='';}});
  $('apagar-guardado').addEventListener('click', async () => {
    const runDecision = () => eraseSavedRunDecision({ running, closing: !!activeRunLockRelease, erasing: erasingSaved });
    if (!runDecision().allowed) { say(runDecision().message); paintRetomar(); return; } // antes do confirm
    const info = savedInfoNow();
    const decision = eraseSavedDecision({ parts: info.parts, pages: info.pages,
      documents: bookFiles.length + trainingFiles.length, done: doneCache.size,
      pendingRepair: [...savedPendingRepair.values()].flat().length }, false);
    if (decision.hasWork && !confirm(decision.message)) {
      say('Não apaguei nada: o guardado continua aqui. Aperta Retomar ou baixa a Cópia progresso.');
      paintRetomar(); return;
    }
    if (!runDecision().allowed) { say(runDecision().message); paintRetomar(); return; }
    erasingSaved = true; // Traduzir/segundo toque não entram no meio
    let releaseEraseLock = null;
    try {
      releaseEraseLock = await acquireRunLock(navigator.locks);
      if (!releaseEraseLock) { say('Outra aba está traduzindo neste aparelho — não apaguei o guardado agora. Termina ou para lá primeiro.'); paintRetomar(); return; }
      if (!runDecision().allowed && runDecision().reason !== 'apagando') { say(runDecision().message); paintRetomar(); return; }
      eraseGeneration++; // gravação em voo não ressuscita o apagado
      clearTimeout(saveTrailingTimer); saveTrailingTimer = 0;
      guardadoAntesApagar = { parts: info.parts, pages: info.pages };
      apagadoNestaSessao = { parts: info.parts, pages: info.pages };
      try {
        const db = await idb();
        await new Promise(resolve => {
          const tx = db.transaction('progresso', 'readwrite'), store = tx.objectStore('progresso');
          store.delete('atual'); store.delete('partes');
          const keysReq = store.getAllKeys();
          keysReq.onsuccess = () => keysReq.result.filter(k => /^(arquivo|partes|extraido|carga|ocr-local|manga-visao|manga-ocr):/.test(k))
            .forEach(k => store.delete(k));
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = tx.onabort = () => { db.close(); resolve(); };
        });
      } catch {}
      await opfsClear(); // LIC-187: apagar guardado apaga também o OPFS
      persistedFiles.clear(); skippedFiles.clear();
      doneCache.clear(); sessionCache.clear(); savedParts.clear(); savedUncertain.clear();
      savedPendingRepair.clear(); savedSuspectParts.clear(); savedCheckpointMeta.clear(); savedGlossary = []; // Q-035
      try { localStorage.removeItem('tradutor-tempo-v1'); localStorage.removeItem('tradutor-tempo-provedor'); } catch {}
      // Ticket #192: apagar guardado apaga o progresso, não o arquivo
      // ver diario.
      currentJobKey = '';
      paintBooks(); paintTraining(); updateEstimate(); refresh(); paintRetomar();
      $('guardado').hidden = true;
      say('Guardado apagado. O arquivo continua nesta aba: aperta Traduzir pra começar do zero.');
    } finally { erasingSaved = false; releaseEraseLock?.(); }
  });
  (async () => {
    try {
      const restoredDb=await idbRestoreEntries().catch(()=>({snap:null,entries:[]}));
      const snap = restoreSnapshot(restoredDb.snap);
      const ckEntries = restoredDb.entries;
      const checkpoints = collectCheckpoints(ckEntries);
      collectCheckpointUncertain(ckEntries).forEach((v, k) => savedUncertain.set(k, v));
      collectCheckpointMeta(ckEntries).forEach((v, k) => { savedCheckpointMeta.set(k, v);
        if (v.pendingRepair.length) savedPendingRepair.set(k, v.pendingRepair);
        if (v.suspectParts.length) savedSuspectParts.set(k, v.suspectParts); });
      if (!snap && !checkpoints.size) return;
      if (!snap) { checkpoints.forEach((v, k) => savedParts.set(k, v)); paintRetomar(); return; }
      // crash abertura v170: saida pronta nao fica retida na memoria;
      // data volta do guardado so no toque (doneHit preguicoso).
      snap.done.filter(d => d.data || d.preguicoso).forEach(d => doneCache.set(d.cacheKey,
        { name: d.name, type: d.type, bytes: d.bytes || d.data?.length || d.data?.size || 0, preguicoso: 1 }));
      Object.entries(snap.parts || {}).forEach(([k, v]) => savedParts.set(k, v)); // snapshot legado
      checkpoints.forEach((v, k) => savedParts.set(k, mergeSavedParts(savedParts.get(k) || [], v)));
      savedParts.forEach((parts,k)=>{const info=savedPartsInfo(parts),old=savedCheckpointMeta.get(k)||{};
        savedCheckpointMeta.set(k,{pendingRepair:savedPendingRepair.get(k)||old.pendingRepair||[],
          suspectParts:savedSuspectParts.get(k)||old.suspectParts||[],legitEmpty:old.legitEmpty||[],negativeMemory:cleanNegativeMemory(old.negativeMemory||[]),quality:old.quality||{},usageByPart:old.usageByPart||{},usageUnknown:old.usageUnknown||0,timeHistory:old.timeHistory||[],
          ...mergeCheckpointMetaFields({parts,info,old,incoming:{}}),
          coverageRegression:old.coverageRegression||0});});
      savedGlossary = snap.glossary || [];
      const restoreFile = async rec => { const r = await restoreOneFile(rec,
        k => idbOp('readonly', store => store.get(k)), fileFromRecord,
        e => logUnified('restore-file-falhou', { what: String(e?.message || e).slice(0, 120) }));
        if (r.key) persistedFiles.add(r.key); return r.file; };
      for (const rec of snap.books || []) {
        const file = await restoreFile(rec); if (file) bookFiles.push(file);
      }
      for (const rec of snap.training || []) {
        const file = await restoreFile(rec); if (file) trainingFiles.push(file);
      }
      const form = cleanForm(snap.form);
      if ([...$('lingua').options].some(o => o.value === form.language)) $('lingua').value = form.language;
      await neuroUiP;
      if ($('lingua-origem') && [...$('lingua-origem').options].some(o => o.value === form.sourceLanguage)) $('lingua-origem').value = form.sourceLanguage;
      if ($('metodo-traducao')) $('metodo-traducao').value = form.translationEngine;
      $('juramentado').checked = form.sworn;
      $('diplomatico').checked = form.diplomatic;
      $('ocr-local').checked = form.ocrLocal;
      if($('estacao-espacial'))$('estacao-espacial').checked = form.spaceStation;
    localModelOnState = !!form.localModelOn;
    if (form.localModelId) localModelIdState = form.localModelId;
    if($('modelo-local'))$('modelo-local').checked = localModelOnState;
    if($('modelo-local-escolhido')&&form.localModelId)$('modelo-local-escolhido').value = form.localModelId;
      if($('consenso'))$('consenso').checked = form.consensus;
      if($('pivo'))$('pivo').checked = form.pivot;
      if($('enterprise'))$('enterprise').checked = form.enterprise;
      form.chosenCodes.forEach(c => chosenCodes.add(c));
      if ($('lingua-livre')) { $('lingua-livre').value = form.freeLanguage || ''; $('lingua-livre').disabled = form.many; if (form.freeLanguage) $('lingua').disabled = true; }
      if (form.many) {
        $('varias').checked = true; $('multi').hidden = false; $('lingua').disabled = true;
        loadCatalog();
      }
      paintBooks(); paintTraining(); paintGuardado(snap); updateEstimate(); refresh(); paintRetomar();
      if (form.stage) {
        // 1.1.76 ticket #15: etapa restaurada é registro, não trabalho
        // rodando — replay cru fazia parecer extração ativa e virava
        // título do ticket.
        $('etapa').textContent = restoredStageLabel(form.stage, form.detail);
        $('detalhe').textContent = normalizeRestoredDetail(form.detail);
        let avisoTirado = false;
        try { avisoTirado = localStorage.getItem('tradutor-aviso-guardado-tirado') === avisoGuardadoId(); } catch {}
        $('progresso').hidden = avisoTirado;
        $('progresso').className = avisoTirado ? 'bolha' : 'bolha on';
        if ($('tirar-aviso-guardado')) $('tirar-aviso-guardado').hidden = avisoTirado;
        try { $('barra').value = pctSafe(form.pct,'formulario'); } catch {} }
      if (form.scrollY) requestAnimationFrame(() => scrollTo(0, form.scrollY));
      if (bookFiles.length)
        say(snap.done.length || savedParts.size || form.stage
          ? `Voltei onde você estava: “${bookFiles[0].name}”${form.stage ? ' — ' + form.stage : ''} ${savedParts.size ? 'Aperta “Retomar a tradução”' : 'Aperta Traduzir'} que continuo dali, sem regastar.` // Q-025…
          : `Restaurei seu documento “${bookFiles[0].name}”. Confere a língua e aperta Traduzir.`);
      // Crash 22/12: restaurar nao reextrai na abertura (manga sem
      // cache relia tudo e a pagina caia). Extracao so no toque.
      updateEstimate();
    } catch (e) { say('Não consegui restaurar o guardado: ' + (e?.message || e) + '. Adiciona o arquivo de novo.'); }
  })();
  const extraKeyRows = [];
  const allKeyRaws = () => [$('chave').value, ...extraKeyRows.map(r => r.input.value)];
  // 1.1.146 comparar IAs: estado da tela (desligado por padrão).
  let compareWinner = null;
  let motorChoice = null; // 1.1.146 motor por etapa
  let pdfProfileState = { options: {} }; let layoutMlUi=null;
  const compareSelected = new Set();
  const compareCandidates = () => {
    const out = [], seen = new Set();
    collectKeys(allKeyRaws()).forEach((e, keyIndex) => {
      if (!e.provider) return;
      for (const model of [e.model, ...(MODEL_OPTIONS[e.provider] || []).slice(0, 3)]) {
        if (!model) continue;
        const id = `${e.provider}|${model}|${keyIndex}`;
        if (seen.has(id)) continue; seen.add(id);
        out.push({ id, provider: e.provider, model, keyIndex, entry: e,
          label: `${AI_PROVIDERS[e.provider]?.name || e.provider} · ${model}` });
      }
    });
    // Meta/Muse primeiro, depois a ordem das chaves.
    return out.sort((a, b) => (/meta|llama/i.test(b.model) - /meta|llama/i.test(a.model))).slice(0, 8);
  };
  const renderCompareCandidates = () => {
    const box = $('comparar-lista'); if (!box) return;
    const list = compareCandidates();
    if (!compareSelected.size) list.slice(0, 3).forEach(c => compareSelected.add(c.id));
    box.replaceChildren();
    if (!list.length) { box.textContent = 'Cole uma chave primeiro — aí marco as IAs pra comparar.'; return; }
    for (const c of list) {
      const label = document.createElement('label'); label.className = 'check';
      const input = document.createElement('input'); input.type = 'checkbox';
      input.checked = compareSelected.has(c.id); input.dataset.compareId = c.id;
      input.addEventListener('change', () => input.checked ? compareSelected.add(c.id) : compareSelected.delete(c.id));
      label.append(input, document.createTextNode(' ' + c.label)); box.append(label);
    }
  };
  const chooseComparisonWinner = results => new Promise(resolve => {
    const box = $('comparar-resultado'); if (!box) return resolve(null);
    box.hidden = false; box.replaceChildren();
    const title = document.createElement('p'); title.className = 'quem';
    title.textContent = 'Compare antes de imprimir — escolha a IA vencedora';
    const note = document.createElement('p'); note.className = 'nota';
    note.textContent = 'Mesma amostra pra todas. Placar local: QA, inglês vazado, glossário, números e estrutura. Leia o trecho e escolha; o livro todo traduz uma vez com ela.';
    box.append(title, note);
    let chosen = results.find(r => r.ok)?.candidate || null;
    for (const r of results) {
      const label = document.createElement('label'); label.className = 'check';
      const radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'comparar-vencedora';
      radio.checked = chosen === r.candidate; radio.disabled = !r.ok;
      radio.addEventListener('change', () => { chosen = r.candidate; });
      const head = document.createElement('span');
      head.textContent = ` ${r.candidate.label} — ${r.ok ? r.score + '/100' : 'falhou'} · inglês ${r.english} · glossário ${r.glossary} · números ${r.numbers} · estrutura ${r.structure} · ${Math.round(r.ms / 100) / 10}s`;
      const pre = document.createElement('pre'); pre.style.whiteSpace = 'pre-wrap';
      pre.textContent = (r.translation || r.issues.join(' ')).replace(/<!--[^>]*-->/g, '').trim().slice(0, 900);
      label.append(radio, head); box.append(label, pre);
      if (r.issues.length) { const iss = document.createElement('p'); iss.className = 'nota';
        iss.textContent = 'QA: ' + r.issues.slice(0, 4).join(' · '); box.append(iss); }
    }
    const use = document.createElement('button'); use.type = 'button'; use.className = 'mini';
    use.textContent = 'Usar esta IA e traduzir';
    use.addEventListener('click', () => { box.hidden = true; resolve(chosen); });
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'mini';
    cancel.textContent = 'Cancelar (padrão)';
    cancel.addEventListener('click', () => { box.hidden = true; resolve(null); });
    box.append(use, cancel); box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  const say = text => { $('assistente').textContent = text; };
  const refresh = () => { const n=allKeyRaws().filter(k=>k.trim()).length; const c=$('chave-conta'); if(c) c.textContent=n?`(${n} ativa${n>1?'s':''})`:'(nenhuma — modo local/offline se ligado no Avançado)'; say(nextStep({
    hasBook: bookFiles.length > 0, hasKey: !!(allKeyRaws().some(k => k.trim())) })); renderCompareCandidates(); };
  let catalog = null; let catalogNote=''; const chosenCodes = new Set();
  const foldSearch=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const indexCatalog=list=>list.map(l=>({...l,_q:foldSearch(l.ptName+' '+l.name+' '+(l.enName||'')+' '+(l.aliases||[]).join(' ')+' '+l.code)}));
  const chosenLanguages = () => $('varias').checked
    ? (catalog || []).filter(l => chosenCodes.has(l.code)).map(l => `${l.ptName} (${l.code})`)
    : parseFreeLanguages($('lingua-livre')?.value) || [$('lingua').value]; // Q-018/Q-036
  const renderCatalog = () => {
    if (!catalog) return;
    const q = foldSearch($('busca-lingua').value).trim();
    const found = catalog.filter(l => !q || (l._q || foldSearch(l.ptName+' '+l.name+' '+(l.enName||'')+' '+l.code)).includes(q));
    const escHtml = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    $('multi-lista').innerHTML = (catalogNote?`<p class=nota>${escHtml(catalogNote)}</p>`:'')
      + found.slice(0, 80).map(l =>
      `<label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" class="multi-lang" value="${escHtml(l.code)}" ${chosenCodes.has(l.code) ? 'checked' : ''} style="width:24px;height:24px"> ${escHtml(l.ptName)} <small>(${escHtml(l.code)})</small></label>`).join('')
      + (found.length > 80 ? `<p>…e mais ${found.length - 80} de ${found.length}. Busca pra achar a sua.</p>` : '')
      + `<p class=nota>Códigos ISO 639-3: <a href="https://iso639-3.sil.org/" target="_blank" rel="noopener">iso639-3.sil.org</a></p>`;
  };
  const loadCatalog = async () => {
    if (catalog) return;
    const mod = await import('./multilingue.js?v=1.2.172');
    catalog = indexCatalog(mod.WORLD_LANGUAGES); // abertura: 604 embutidas (com indígenas do Brasil), leve
    renderCatalog(); updateEstimate();
    // TSV ISO preguiçoso; falhar mantém as 604 com aviso.
    try {
      const cat = await import('./catalogo-7000.js?v=1.2.172');
      const iso = await cat.loadIsoCatalog();
      catalog = indexCatalog(cat.mergeCatalogs(mod.WORLD_LANGUAGES, iso));
      catalogNote = `${catalog.length} línguas carregadas (37 do projeto no topo).`;
      renderCatalog(); updateEstimate();
    } catch {
      catalogNote = `Mostrando ${mod.WORLD_LANGUAGES.length} línguas (offline/reserva; campo livre aceita qualquer língua).`;
      renderCatalog();
    }
  };
  $('busca-lingua').addEventListener('input', renderCatalog);
  $('marcar-todas').addEventListener('click', async () => {
    await loadCatalog();
    catalog.forEach(l => chosenCodes.add(l.code));
    renderCatalog(); updateEstimate(); saveSoon();
    say(`Marquei as ${catalog.length} línguas. É o livro ${catalog.length} vezes — confere a estimativa antes de apertar Traduzir.`);
  });
  $('marcar-nenhuma').addEventListener('click', () => {
    chosenCodes.clear(); renderCatalog(); updateEstimate(); saveSoon();
  });
  $('multi-lista').addEventListener('change', e => {
    if (!e.target.classList.contains('multi-lang')) return;
    e.target.checked ? chosenCodes.add(e.target.value) : chosenCodes.delete(e.target.value);
    updateEstimate(); saveSoon();
  });
  const updateEstimate = () => {
    const langs = chosenLanguages();
    if (!bookFiles.length) { $('estimativa').textContent = 'Adicione o arquivo para ver quanto gasta.'; $('estimativa-linhas').textContent = ''; return; }
    if (!langs.length) { $('estimativa').textContent = 'Marque pelo menos uma língua para ver a estimativa.'; return; }
    const files = bookFiles.map(f => ({ name: f.name, chars: charsByFile.get(f) || 0 })), keys = collectKeys(allKeyRaws());
    const b = estimateBreakdown(files, langs.length, keys), warn = readWarn(readState(bookFiles,charsByFile,readFailed));
    $('estimativa').textContent = warn[0]==='E' ? warn : b.total[1]
      ? `Estimativa antes de gastar: ${faixa(b.total)} no livro inteiro (não por parte) · tempo ~${formatTime(b.time[0])}–${formatTime(b.time[1])}. ` +
        (b.price.known ? `Preço estimado: ${formatMoney(b.price.cost.min, b.price.cost.currency)}–${formatMoney(b.price.cost.max, b.price.cost.currency)} (tabela de 09/12/2026).`
          : 'Preço: desconhecido para essa chave/modelo (tabela de 09/12/2026).') +
        warn
      : 'Estimativa depois de ler o arquivo (mangá: depois do OCR dos balões).';
    let hist=[...savedCheckpointMeta.values()].flatMap(m=>m.timeHistory||[]);
    try { const store=JSON.parse(localStorage.getItem('tradutor-tempo-v1')||'{}');
      hist=Object.values(store.providerModel||{}).flat().map(msPerPart=>({msPerPart})); } catch {}
    $('estimativa-linhas').textContent = estimateLines(files, langs.length, keys,
      { providerSamplesMs: hist.map(h=>h.msPerPart),
        jobSamplesMs: (savedCheckpointMeta.get(currentJobKey)?.timeHistory||[]).map(h=>h.msPerPart) }).join('\n');
  };
  $('lingua').addEventListener('change', () => { updateEstimate(); saveSoon(); });
  $('lingua-livre')?.addEventListener('input', () => { $('lingua').disabled = $('varias').checked || !!$('lingua-livre').value.trim(); updateEstimate(); saveSoon(); });
  $('juramentado').addEventListener('change', saveSoon);
  if(location.hash.includes('p2p='))$('p2p-bloco').open=1;
  document.querySelector('#p2p-bloco')?.addEventListener('toggle', e => {
    if (e.target.open) import('./p2p.js?v=1.2.172').then(m =>
      m.initP2pUi(document.getElementById('p2p-ui'),
        { getShareText: () => JSON.stringify(savedGlossary || [], null, 2), canShare: () => !missionOn })).catch(() => {});
  });
  $('diplomatico').addEventListener('change', saveSoon);
  if(!$('formato-manga'))$('colorido')?.closest?.('label')?.insertAdjacentHTML?.('afterend','<label class=check for=formato-manga>Formato mangá <select id=formato-manga><option value=cbz>CBZ<option value=pdf>PDF<option value=zip-jpg>ZIP JPEG<option value=zip-png>ZIP PNG</select></label>');
  $('ocr-local').addEventListener('change', saveSoon);
  $('estacao-espacial')?.addEventListener('change', saveSoon);
  $('consenso')?.addEventListener('change', saveSoon);
  $('pivo')?.addEventListener('change', saveSoon);
  $('enterprise')?.addEventListener('change', saveSoon);
  $('varias').addEventListener('change', () => {
    $('multi').hidden = !$('varias').checked;
    $('lingua').disabled = $('varias').checked || !!$('lingua-livre')?.value?.trim();
    if ($('lingua-livre')) $('lingua-livre').disabled = $('varias').checked;
    if ($('varias').checked) loadCatalog();
    updateEstimate(); saveSoon();
  });
  const renderFileList = (listEl, files, icon, onRemove) => {
    listEl.innerHTML = '';
    files.forEach((file, i) => {
      const row = document.createElement('div'); row.className = 'arquivo-linha';
      const name = document.createElement('span');
      name.textContent = `${icon} ${i + 1}. ${file.name}`;
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'tirar-chave'; remove.textContent = 'remover';
      remove.addEventListener('click', () => onRemove(file));
      row.append(name, remove); listEl.append(row);
    });
  };
  const paintBooks = () => {
    $('livro-nome').textContent = bookFiles.length ? '+ Adicionar outro arquivo' : 'Adicionar o arquivo';
    renderFileList($('livro-lista'), bookFiles, '📕', async file => {
      const contentId = await sampleContentId(file);
      const doomed0 = contentId ? [...savedParts.entries()].filter(([k]) => parseJobKeyIdentity(k) === contentId) : [];
      const info0 = doomed0.reduce((a,[k,v]) => { const i=savedPartsInfo(v);
        const meta=savedCheckpointMeta.get(k)||{};
        return {parts:a.parts+Math.max(i.parts,meta.readyParts||0),
          pages:a.pages+Math.max(i.pages,meta.readyPages||0)}; }, {parts:0,pages:0}); // #73 meta pronta também confirma
      const decision0 = eraseSavedDecision({ ...info0, documents:1,
        pendingRepair: doomed0.reduce((n,[k])=>n+(savedPendingRepair.get(k)?.length||0),0) }, false);
      if (info0.parts && !confirm(decision0.message)) {
        say('Não removi nada: o guardado continua aqui. Aperta Retomar ou baixa a Cópia progresso.'); return;
      }
      if (info0.parts) { guardadoAntesApagar = info0; apagadoNestaSessao = info0; }
      bookFiles.splice(bookFiles.indexOf(file), 1);
      charsByFile.delete(file);
      if (extractedFor === file) { extracted = null; extractedFor = null; }
      persistedFiles.delete(fileKey(file)); skippedFiles.delete(fileKey(file));
      idbOp('readwrite', store => store.delete(fileKey(file))).catch(() => {});
      const doomedJobs = contentId ? [...savedParts.keys()].filter(k => parseJobKeyIdentity(k) === contentId) : [];
      doomedJobs.forEach(k => { savedParts.delete(k); savedPendingRepair.delete(k); savedSuspectParts.delete(k); savedCheckpointMeta.delete(k); savedUncertain.delete(k); });
      deleteCheckpoints(doomedJobs); // G2: só esta identidade; legado/incerto fica
      if (contentId) [...doneCache.keys()].filter(k => parseJobKeyIdentity(k) === contentId).forEach(k => doneCache.delete(k));
      if (!bookFiles.length || (contentId && parseJobKeyIdentity(currentJobKey) === contentId)) { currentProject = null; currentJobKey = ''; }
      if (!contentId) say('Removi o arquivo da fila; sem identidade conferida, não apaguei guardado nenhum.');
      paintBooks(); paintRetomar(); updateEstimate(); refresh(); savePartsOnly(true); saveSoon();
    });
  };
  const paintTraining = () => {
    $('carga-nome').textContent = trainingFiles.length ? '+ Adicionar outra referência' : 'Adicionar referência (opcional)';
    renderFileList($('carga-lista'), trainingFiles, '📚', file => {
      trainingFiles.splice(trainingFiles.indexOf(file), 1); savedGlossary = []; // Q-023: referência removida não vaza termo
      persistedFiles.delete(fileKey(file)); skippedFiles.delete(fileKey(file));
      idbOp('readwrite', store => store.delete(fileKey(file))).catch(() => {});
      paintTraining(); saveSoon();
    });
  };
  const addBooks = async added => {
    // Compactado expande na fila c/ aviso: todas as unidades (mangá).
    if (added.some(f => /\.(zip|cbz|rar|cbr|7z|cb7|tar|cbt|tgz|tar\.(gz|bz2|xz|zst))$/i.test(f.name))) {
      // Grok-08: expandZipBooks já diz o aviso nomeado uma vez só.
      ({ files: added } =
        await (await import('./manga.js?v=1.2.172')).expandZipBooks(added, say));
      if (!added.length) return;
    }
    const split = splitOversizeFiles(added); added = split.ok;
    const refusedMsg = oversizeMessage(split.refused, uiLangNow());
    if (!added.length) { if (refusedMsg) say(refusedMsg); return; }
    { const ded = dedupeBookFiles([...bookFiles, ...added]);
      if (ded.duplicates.length) say(`Arquivo repetido na fila (${ded.duplicates.map(f=>f.name).join(', ')}) — entra uma vez só, sem retraduzir.`);
      added = ded.files.slice(bookFiles.length); if (!added.length) { if (refusedMsg) say(refusedMsg); return; } }
    if (bookFiles.length + added.length > 50) { const fora = added.slice(Math.max(0, 50 - bookFiles.length)); say(`Fila cheia: no máximo 50 arquivos por vez — ${fora.length} unidade(s) ficaram fora desta vez (${fora.map(f => f.name).join(', ')}); traduz esses e adiciona o resto.`); added = added.slice(0, Math.max(0, 50 - bookFiles.length)); }
    for (const book of added) {
      const kind = detectKind(book.name);
      if (!kind) { say(`“${book.name}” eu não traduzo em 1 clique. Entra: PDF, compactado (ZIP/RAR/7z/TAR, um dentro do outro), imagens, legenda, texto.`); continue; }
      bookFiles.push(book); paintBooks();
      saveSoon(); // guarda em segundo plano
      say(largeFileWarning(book) || `Recebi: ${KIND_LABEL[kind]} “${book.name}”. Deixa eu ler…`);
      try {
        if (kind === 'livro') {
          await extractBookOnce(book, p => say(`Lendo “${book.name}”… página ${p.done ?? p.page} de ${p.total} (${Math.round((p.done ?? p.page) / Math.max(1,p.total) * 100)}%)`));
        } else if (kind === 'legenda' || kind === 'texto') {
          charsByFile.set(book, (await book.text()).length);
        }
      } catch (error) {
        readFailed.add(book);
        $('erro').className = 'on';
        $('erro').textContent = `Não consegui ler “${book.name}”: ` + (error?.message || error);
        logError('ler arquivo: ' + (error?.message || error));
      }
      updateEstimate();
    }
    paintBooks(); refresh(); saveSoon();
    if (refusedMsg) say(refusedMsg);
    else if (bookFiles.length > 1) say(`${bookFiles.length} arquivos na fila, um por um. Confere a língua e aperta Traduzir.`);
  };
  const addTraining = added => {
    const split = splitOversizeFiles(added);
    trainingFiles.push(...split.ok); paintTraining();
    saveSoon(); // guarda em segundo plano, sem travar a tela
    const refusedMsg = oversizeMessage(split.refused, uiLangNow());
    const big = split.ok.map(largeFileWarning).find(Boolean);
    if (refusedMsg) say(refusedMsg);
    else if (split.ok.length) say(big || 'Carga guardada — os termos dela mandam. Pode adicionar outra.');
  };
  $('livro').addEventListener('change', () => { const a = [...($('livro').files || [])]; $('livro').value=''; addBooks(a); });
  adiarBoot(() => { import('./link-manga.js?v=1.2.172').then(m=>m.mount({addBooks})); });
  // ver diario.
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop-on'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop-on'); });
  addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drop-on');
    const f=[...(e.dataTransfer?.files||[])]; if (!f.length) return;
    if (e.target.closest?.('#carga-bloco')) addTraining(f);
    else addBooks(f); });
  $('carga').addEventListener('change', () => {
    const added = [...($('carga').files || [])];
    $('carga').value = '';
    addTraining(added);
  });
  const probeTimers=new WeakMap(),probeDeclined=new WeakMap();
  const paintKeyCompany = (input, span) => {
    const e = keyEntry(input.value);
    const w=providerFastProfile(e.provider).warning; span.textContent=input.value.trim()?(e.provider?'✓ '+e.name+' · rápido automático'+(w?' · ⚠ '+w:''):'empresa? confira a chave'):'';
    clearTimeout(probeTimers.get(input));
    const probeCandidates=keyProbeCandidates(input.value);
    if(!e.provider&&!missionOn&&probeCandidates.length&&probeDeclined.get(input)!==input.value){
      const rawAtStart = input.value;
      probeTimers.set(input, setTimeout(async () => {
        if (input.value !== rawAtStart || keyEntry(input.value).provider) return;
        if(!confirm(keyProbeNotice(probeCandidates))){probeDeclined.set(input,rawAtStart);
          span.textContent='empresa? sonda não autorizada; cole qwen:CHAVE';return}
        span.textContent = 'reconhecendo a empresa sozinho…';
        try {
          const api=await import('./api.js?v=1.2.172');
          const provider = await api.probeKeyCompany(rawAtStart, { consent: true });
          if (input.value !== rawAtStart) return;
          if (provider) { input.value = provider + ':' + rawAtStart.trim().replace(/^Bearer\s+/i, ''); paintKeyCompany(input, span); persistKeys(); updateEstimate(); refresh(); }
          else span.textContent = 'empresa? confira a chave';
        } catch { if (input.value === rawAtStart) span.textContent = 'empresa? confira a chave'; }
      }, 800));
    }
  };
  const persistKeys = () => {
    try {
      const saved = saveKeysTo(localStorage, allKeyRaws(), $('salvar-chaves').checked && !missionOn); // R-005
      $('apagar-chaves').hidden = !saved;
    } catch {}
  };
  $('chave').addEventListener('input', () => { paintKeyCompany($('chave'), $('chave-empresa')); persistKeys(); updateEstimate(); refresh(); });
  const addKeyRow = (value = '', focus = true) => {
    $('chaves-lista').hidden = false;
    const row = document.createElement('div'); row.className = 'chave-extra';
    const input = document.createElement('input');
    input.type = 'password'; input.autocomplete = 'off';
    input.placeholder = 'Outra chave — empresa detectada';
    input.setAttribute('aria-label', 'Outra chave de IA');
    const span = document.createElement('span'); span.className = 'chave-empresa';
    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'tirar-chave'; remove.textContent = 'tirar';
    const entry = { row, input };
    remove.addEventListener('click', () => {
      row.remove();
      extraKeyRows.splice(extraKeyRows.indexOf(entry), 1);
      if (!extraKeyRows.length) $('chaves-lista').hidden = true;
      persistKeys(); updateEstimate(); refresh();
    });
    input.value = value;
    input.addEventListener('input', () => { paintKeyCompany(input, span); persistKeys(); updateEstimate(); refresh(); });
    row.append(input, span, remove);
    $('chaves-lista').append(row);
    extraKeyRows.push(entry);
    paintKeyCompany(input, span);
    if (focus) input.focus();
  };
  $('mais-chave').addEventListener('click', () => {
    addKeyRow();
    say('Cola a outra chave aí — estourou o limite, giro pra ela.');
  });
  // Colar todas soma às existentes: nunca sobrescreve a lista, nunca
  // manda chave pra servidor e nunca põe valor em log/status.
  const aplicarChavesColadas = text => {
    const result = mergePastedKeys(allKeyRaws(), text);
    let added = [...result.addedKeys];
    if (added.length && !$('chave').value.trim()) {
      $('chave').value = added.shift();
      paintKeyCompany($('chave'), $('chave-empresa'));
    }
    added.forEach(k => addKeyRow(k, false));
    persistKeys(); updateEstimate(); refresh();
    const saved = $('salvar-chaves').checked && !missionOn;
    const status = pastedKeysStatus(result, { saved });
    statusChaves(status);
    say(status);
    return result;
  };
  const statusChaves = text => {
    let el = $('chaves-status');
    if (!el) {
      el = document.createElement('p');
      el.id = 'chaves-status'; el.className = 'nota'; el.setAttribute('aria-live', 'polite');
      $('colar-chaves')?.closest('.linha-chave')?.after(el);
    }
    el.textContent = text;
  };
  const mostrarColagemManual = reason => {
    let box = $('colar-chaves-manual');
    if (!box) {
      box = document.createElement('div'); box.id = 'colar-chaves-manual';
      const label = document.createElement('label');
      label.textContent = 'Pressiona e cola todas as chaves aqui';
      const area = document.createElement('textarea');
      area.id = 'colar-chaves-texto'; area.rows = 4; area.autocomplete = 'off';
      area.spellcheck = false; area.setAttribute('aria-label', 'Colar todas as chaves');
      area.style.cssText = 'width:100%;min-height:96px;font-size:16px;padding:9px 12px;border:2px solid #2ea043;border-radius:10px;background:#0b1020;color:#e8f5e9';
      const btn = document.createElement('button');
      btn.id = 'adicionar-chaves-coladas'; btn.type = 'button';
      btn.textContent = 'Adicionar chaves coladas';
      btn.addEventListener('click', () => {
        aplicarChavesColadas(area.value || '');
        area.value = ''; box.hidden = true;
      });
      label.append(area); box.append(label, btn);
      $('colar-chaves')?.closest('.linha-chave')?.after(box);
    }
    box.hidden = false;
    const status = reason === 'vazia'
      ? 'A área de transferência estava vazia. Pressiona e cola todas as chaves na caixa abaixo.'
      : 'O navegador não deixou ler a área de transferência. Pressiona e cola todas as chaves na caixa abaixo; as que já estão aqui continuam.';
    statusChaves(status);
    say(status);
    $('colar-chaves-texto')?.focus();
  };
  $('colar-chaves')?.addEventListener('click', async () => {
    const read = await readClipboardText(navigator.clipboard);
    if (!read.ok) { mostrarColagemManual(read.reason); return; }
    aplicarChavesColadas(read.text);
  });
  $('salvar-chaves').addEventListener('change', () => {
    if ($('salvar-chaves').checked) {
      persistKeys();
      say('Chaves salvas aqui. Quem abrir o navegador pode usar — apaga quando quiser.');
    } else {
      eraseSavedKeys(localStorage);
      $('apagar-chaves').hidden = true;
      say('Salvar desligado e chaves salvas apagadas. Nesta aba elas continuam valendo.');
    }
  });
  $('apagar-chaves').addEventListener('click', () => {
    if (!confirm('Apagar as chaves salvas deste aparelho? O guardado da tradução fica.')) return;
    eraseSavedKeys(localStorage);
    $('salvar-chaves').checked = false;
    $('apagar-chaves').hidden = true;
    say('Chaves salvas apagadas deste aparelho.');
  });
  // 1.1.132: opções de modelo, opcionais.
  (() => { const sel = $('modelo-escolhido'); if (!sel) return;
    for (const [prov, models] of Object.entries(MODEL_OPTIONS)) {
      const g = document.createElement('optgroup'); g.label = AI_PROVIDERS[prov]?.name || prov;
      for (const m of models) { const o = document.createElement('option'); o.value = prov + '|' + m; o.textContent = m; g.append(o); }
      sel.append(g);
    }
    const saved = localStorage.getItem('tradutor-modelo-escolhido') || '';
    if ([...sel.options].some(o => o.value === saved)) sel.value = saved;
    const apply = () => { const [provider, ...rest] = sel.value.split('|');
      setModelChoice(sel.value ? { provider, model: rest.join('|') } : null);
      try { sel.value ? localStorage.setItem('tradutor-modelo-escolhido', sel.value) : localStorage.removeItem('tradutor-modelo-escolhido'); } catch {}
      paintKeyCompany($('chave'), $('chave-empresa')); updateEstimate(); refresh(); };
    sel.addEventListener('change', apply); apply();
    const box = $('chave-gratis');
    if (box) { box.textContent = 'Chave grátis: ';
      FREE_KEY_LINKS.forEach(([label, href], i) => { const a = document.createElement('a');
        a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label;
        box.append(a, document.createTextNode(i < FREE_KEY_LINKS.length - 1 ? ' · ' : ' — crie, copie, cole acima.')); }); }
  })();
  const restoredKeys = loadSavedKeys(localStorage);
  if (restoredKeys.length) {
    $('chave').value = restoredKeys[0];
    paintKeyCompany($('chave'), $('chave-empresa'));
    restoredKeys.slice(1).forEach(k => addKeyRow(k, false));
    $('apagar-chaves').hidden = false;
    $('salvar-chaves').checked = true; // restaurada = salvar ligado (Q-009)
    refresh();
  }
  // 1.1.50: monta log hacker/ETA + Botão do folgado (antes da guia,
  // p/ o tutorial do folgado ancorar no botão).
  import('./terminal.js?v=1.2.172').then(m => {
    term = m; tracker = m.createTracker();
    logBox = m.mountLogBox({ getLang: uiLangNow, buffer: m.createUnifiedLog({ seed: unifiedSeed }) }); unifiedSeed.length = 0;
    (() => { const adv = $('avancado'); if (!adv || $('auto-referencia')) return;
      const label = document.createElement('label'); label.className = 'check';
      const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'auto-referencia';
      box.checked = localStorage.getItem('tradutor-auto-ref') === 'on';
      const text = document.createElement('span');
      const paint = () => { text.textContent = m.termLang(uiLangNow()) === 'en'
        ? ' Original as its own reference (its glossary/lexicon terms, provenance marked)'
        : ' Original como referência de si mesmo (termos do glossário/léxico dele, procedência marcada)'; };
      label.append(box, text); adv.append(label); paint();
      new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      box.addEventListener('change', () => { if (!missionOn)
        localStorage.setItem('tradutor-auto-ref', box.checked ? 'on' : 'off'); });
    })();
    adiarBoot(() => { import('./ia-labs-documentos.js?v=1.2.172').then(labs =>
      labs.mountIaLabsDocuments($('avancado'), { isEn: () => m.termLang(uiLangNow()) === 'en', isMission: () => missionOn, hasGeminiKey: () => allKeyRaws().some(k => labs.parseGeminiKey(k)) })).catch(() => {});
    import('./vlm-layout.js?v=1.2.172').then(v=>v.mountVlmCheckbox($('avancado'),()=>missionOn,$)).catch(()=>{});
    import('./perfis-pdf.js?v=1.2.172').then(p=>p.mountPdfProfilesUi($('avancado'),{isMission:()=>missionOn,onChange:res=>{pdfProfileState=res;}})).catch(()=>{});
    import('./diagramacao-ml.js?v=1.2.172').then(m=>layoutMlUi=m.mountLayoutMlUi({container:$('avancado'),missionOn})).catch(()=>{});
    import('./motor-ia.js?v=1.2.172').then(motor => {
      motor.mountMotorIaUi($('avancado'), {
        isMission: () => missionOn,
        isRestricted: () => !!$('ia-labs-restrito')?.checked || !!$('estacao-espacial')?.checked,
        getKeyEntries: () => collectKeys(allKeyRaws()),
        getProject: () => currentProject || (extracted?.pages ? { pages: extracted.pages,
          layoutPages: extracted.layoutPages || [], scannedPages: extracted.scannedPages || [],
          targetLanguage: $('lingua').value, glossary: savedGlossary || [] } : null),
        onSelectChoice: (choice, plan) => { motorChoice = { choice, plan };
          const chosen = choice.translation || choice.single;
          if (chosen?.provider) { setModelChoice(chosen);
            const sel = $('modelo-escolhido');
            if (sel && [...sel.options].some(o => o.value === chosen.provider + '|' + chosen.model))
              sel.value = chosen.provider + '|' + chosen.model;
            paintKeyCompany($('chave'), $('chave-empresa')); }
          const lay = plan?.layout;
          if (lay?.provider) compareWinner = { provider: lay.provider, model: lay.model }; },
        onRunCompare: async (cands, proj) => {
          if (!proj) return { reason: 'Adicione e leia o arquivo primeiro para comparar na amostra.' };
          const locked = missionOn || !!$('ia-labs-restrito')?.checked || !!$('estacao-espacial')?.checked || !!proj.restricted || !!proj.localOnly;
          const samplePages = motor.selectSamplePages(proj);
          const est = motor.estimateComparisonRun({ candidates: cands, samplePages,
            restricted: locked, mission: missionOn, localOnly: !!proj.localOnly });
          if (!est.allowed) return { reason: est.reason };
          if (!confirm(est.estimatePt)) return { reason: 'Comparação cancelada — nada gasto.' };
          const api=await import('./api.js?v=1.2.172');
          const entries = collectKeys(allKeyRaws());
          return motor.compareEnginesOnSample({ project: proj, candidates: cands, samplePages,
            restricted: locked, mission: missionOn, localOnly: !!proj.localOnly,
            qaFn: api.qaTranslation,
            translatePageFn: async (part, cand, opts) => {
              const entry = entries.find(e => e.provider === cand.provider) || cand;
              const prompt = api.buildPrompt({ start: part.pageNumber, end: part.pageNumber, source: part.source },
                proj.glossary || [], { targetLanguage: part.targetLanguage });
              const text = await api.translateWithProvider(api.providerCallOptions(
                { ...entry, model: cand.model, signal: opts.signal, restricted: locked }, null, prompt));
              return { text }; } });
        } });
    }).catch(()=>{}); });
    (() => { const adv = $('avancado'); if (!adv || $('comparar-ias')) return;
      const label = document.createElement('label'); label.className = 'check';
      label.innerHTML = '<input type=checkbox id=comparar-ias> Comparar IAs antes de imprimir (amostra curta, você escolhe a vencedora)';
      const box = label.firstChild; box.checked = false;
      const list = document.createElement('div'); list.id = 'comparar-lista'; list.hidden = true;
      const result = document.createElement('section'); result.id = 'comparar-resultado';
      result.className = 'bolha'; result.hidden = true;
      const paint = () => { const r = missionOn || $('ia-labs-restrito')?.checked || $('estacao-espacial')?.checked;
        box.disabled = !!r; if (r) box.checked = false; list.hidden = !box.checked;
        if (box.checked) renderCompareCandidates(); };
      box.addEventListener('change', paint); document.addEventListener('change', paint);
      adv.append(label, list, result); paint(); })();
    (() => { const adv = $('avancado'); if (!adv || $('livro-leve-md')) return;
      // Livro leve: converte o PDF adicionado pra .md/.txt e baixa,
      // reusando a extração/cache — sem chave, sem rede, sem traduzir.
      const note = document.createElement('p'); note.className = 'nota';
      const mk = (id, fmt) => { const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'mini'; btn.id = id;
        btn.addEventListener('click', async () => {
          const book = bookFiles[0];
          if (!book) { say('Adiciona o arquivo primeiro — aí converto pra livro leve. / Add the file first.'); return; }
          btn.disabled = true;
          try {
            const pages = detectKind(book.name) === 'texto' ? [await book.text()]
              : (await extractBookOnce(book, p =>
                  say(`Convertendo pra livro leve… página ${p.page} de ${p.total}`))).pages;
            const data = new TextEncoder().encode(lightBookText(pages, fmt));
            const name = book.name.replace(/\.[^.]+$/, '') + '-leve.' + fmt;
            await downloadOnDemand({ name, type: fmt === 'md' ? 'text/markdown' : 'text/plain', data },
              { trigger: (url, n) => { const a = document.createElement('a');
                  a.href = url; a.download = n; document.body.append(a); a.click(); a.remove(); } });
            say(`Livro leve baixado: ${name} (${Math.max(1, Math.round(data.length / 1024))} KB, ${pages.length} página(s)). / Light book downloaded.`);
          } catch (e) { say('Não deu pra converter: ' + (e?.message || e)); }
          finally { btn.disabled = false; }
        });
        return btn; };
      const bMd = mk('livro-leve-md', 'md'), bTxt = mk('livro-leve-txt', 'txt');
      const paint = () => { const en = term?.termLang(uiLangNow()) === 'en'; // ticket #144: m solto quebrava a leitura
        note.textContent = en ? 'Light book: convert the added PDF to .md/.txt and download it (text only, page markers; reuses extraction/cache, no key, nothing leaves the device). Scanned pages come out empty — Local OCR/Document AI read those.'
          : 'Livro leve: converte o PDF adicionado pra .md/.txt e baixa (só texto, com marcador de página; reusa extração/cache, sem chave, nada sai do aparelho). Página escaneada sai vazia — OCR local/Document AI leem essas.';
        bMd.textContent = en ? '⬇ Light book (.md)' : '⬇ Livro leve (.md)';
        bTxt.textContent = en ? '⬇ Light book (.txt)' : '⬇ Livro leve (.txt)'; };
      adv.append(note, bMd, bTxt); paint();
      new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    })();
    const sectionsById = () => {
      const main = document.querySelector('main');
      const bolhas = [...main.querySelectorAll(':scope > section.bolha')];
      const map = { arquivo: bolhas[0], referencia: $('carga-bloco'),
        chave: bolhas.find(b => b.querySelector('#chave')),
        lingua: bolhas.find(b => b.querySelector('#lingua')), traduzir: $('traduzir') };
      return map;
    };
    const applyPlan = (plan, persist = true) => {
      const map = sectionsById(), main = document.querySelector('main');
      if (!folgadoUndo) folgadoUndo = { order: [...main.children],
        bg: document.body.style.background, h1: document.querySelector('h1')?.style.color || '',
        btn: $('traduzir').style.background, greeting: $('assistente').textContent,
        glossaryLen: savedGlossary.length };
      const theme = m.FOLGADO_THEMES[plan.theme] || m.FOLGADO_THEMES.verde;
      document.body.style.background = theme.bg;
      const h1 = document.querySelector('h1'); if (h1) h1.style.color = theme.accent;
      $('traduzir').style.background = theme.button;
      const anchor = $('traduzir');
      for (const id of plan.order) if (map[id]) main.insertBefore(map[id], anchor);
      if (plan.greeting) say(plan.greeting);
      let help = $('folgado-help');
      if (plan.help) { if (!help) { help = document.createElement('p');
          help.id = 'folgado-help'; help.className = 'bolha nota';
          $('folgado-painel')?.after(help); }
        help.textContent = (plan.title ? plan.title + ' — ' : '') + plan.help; }
      for (const g of plan.glossary)
        if (!savedGlossary.some(t => t.original.toLowerCase() === g.original.toLowerCase()))
          savedGlossary.push({ ...g, source: 'folgado-sugerido' });
      if (persist && !missionOn) try { localStorage.setItem('tradutor-folgado', JSON.stringify(plan)); } catch {}
    };
    m.mountFolgado({ say, getLang: uiLangNow,
      log: (k, d) => logUnified(k, d),
      keyCount: () => allKeyRaws().filter(k => k.trim()).length,
      addKeys: list => { let added = 0;
        for (const k of list) { if (allKeyRaws().includes(k)) continue;
          if (!$('chave').value.trim()) { $('chave').value = k;
            paintKeyCompany($('chave'), $('chave-empresa')); }
          else addKeyRow(k, false);
          added++; }
        persistKeys(); updateEstimate(); refresh(); return added; },
      costLine: (lang, cap = 1) => { const en = lang === 'en';
        const keys = collectKeys(allKeyRaws()), first = keys[0];
        const price = first ? priceFor(first.provider, first.model) : null;
        const base = en ? `up to ${cap} real network request(s); each model call ≈ ${m.FOLGADO_TOKENS[0]}–${m.FOLGADO_TOKENS[1]} tokens`
          : `até ${cap} requisição(ões) de rede reais; cada chamada ao modelo ≈ ${m.FOLGADO_TOKENS[0]}–${m.FOLGADO_TOKENS[1]} tokens`;
        const watson = keys.some(k => k.provider === 'watson')
          ? (en ? ' IBM Watson may spend 1 network request only on IAM; cap 1 may end before the model.'
            : ' IBM Watson pode gastar 1 requisição de rede só no IAM; teto 1 pode acabar antes do modelo.') : '';
        return (price ? base + ` ≈ ${formatMoney(m.FOLGADO_TOKENS[0] / 1e6 * price.inputPer1M, price.currency)}–${formatMoney(m.FOLGADO_TOKENS[1] / 1e6 * price.outputPer1M, price.currency)} (${price.provider}:${price.model}, ${en ? 'dated table, may differ' : 'tabela datada, pode diferir'}).`
          : base + (en ? '; money price unknown for this key/model — tokens only, never guessed.'
            : '; preço em dinheiro desconhecido pra essa chave/modelo — só tokens, nunca chutado.')) + watson; },
      buildPlan: async ({ goal, cap, lang }) => {
        if (running) throw new Error(lang === 'en'
          ? 'Translation is running and using the same key quota — wait for it or stop it before building the setup.'
          : 'A tradução está rodando e usando a mesma quota da chave — espera terminar ou para antes de montar a tela.');
        const keys=collectKeys(allKeyRaws()),problem=validateKeys(keys);
        if (problem) throw new Error(problem);
        const api=await import('./api.js?v=1.2.172');
        const opts=keyOptions(keys);
        const prompt=m.folgadoPrompt({ lang, goal, language: $('lingua').value });
        const fetchBudget={remaining:cap,used:0},usedProviders=new Set([opts.provider]);
        const alternates=opts.alternates.filter(e=>!usedProviders.has(e.provider)&&usedProviders.add(e.provider));
        while(fetchBudget.remaining>0){
          const reply = await api.translateWithProvider({ provider: opts.provider,
            apiKey: opts.apiKey, endpoint: opts.endpoint, model: opts.model,
            projectId: opts.projectId, alternates, prompt, fetchBudget,
            maxTokens: 900, temperature: 0.2, maxRetries: 0,
            onApiEvent: e => logUnified(e.kind, e) });
          const plan = m.parseFolgadoPlan(reply);
          if (plan) return plan;
        }
        return null;
      },
      applyPlan,
      undoPlan: () => { if (!folgadoUndo) return false;
        const main = document.querySelector('main');
        for (const el of folgadoUndo.order) main.append(el);
        document.body.style.background = folgadoUndo.bg;
        const h1 = document.querySelector('h1'); if (h1) h1.style.color = folgadoUndo.h1;
        $('traduzir').style.background = folgadoUndo.btn;
        say(folgadoUndo.greeting);
        savedGlossary = savedGlossary.slice(0, folgadoUndo.glossaryLen);
        $('folgado-help')?.remove();
        folgadoUndo = null;
        try { localStorage.removeItem('tradutor-folgado'); } catch {}
        return true; },
    });
    try { const saved = !missionOn && localStorage.getItem('tradutor-folgado');
      if (saved) { const plan = m.parseFolgadoPlan(saved); if (plan) applyPlan(plan, false); } } catch {}
  }).catch(() => {});
  const langSlug = s => String(s || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'lingua';
  const flattenOuts = (list, multi) => list.flatMap(o => [o, ...(o.extras || []).map(e =>
    ({ ...e, name: multi && o.lang ? e.name.replace(/(\.[^.]+)$/, '-' + langSlug(o.lang) + '$1') : e.name }))]);
  const paintSplit = project => { const box=$('split-view'), wrap=$('espelho-view'); if(!box||!wrap) return;
    box.innerHTML=''; let n=0;
    for (const part of (project?.parts||[])) { if(!part.translation||n>=120) continue; n++;
      const a=document.createElement('p'), b=document.createElement('p');
      a.textContent=String(part.source||'').replace(/<!--[^>]*-->/g,'').trim().slice(0,2000);
      b.textContent=String(part.translation).replace(/<!--[^>]*-->/g,'').trim().slice(0,2000);
      for (const el of [a,b]) { el.addEventListener('mouseenter',()=>{a.classList.add('aceso');b.classList.add('aceso');});
        el.addEventListener('mouseleave',()=>{a.classList.remove('aceso');b.classList.remove('aceso');}); }
      box.append(a,b); }
    wrap.hidden=!n; };
  // IA editando em tempo real: página + IAs trabalhando.
  const preview = (() => {
    const style = document.createElement('style');
    style.textContent = '#previa-vm{border:2px solid #2ea043;border-radius:12px;background:#05080f;margin:0 0 8px;overflow:hidden}' +
      '#previa-vm .vm-bar{display:flex;gap:8px;align-items:center;background:#111827;padding:8px 10px;font-weight:700}' +
      '#previa-vm .vm-dot{width:12px;height:12px;border-radius:50%;background:#f85149;flex:none}' +
      '#previa-vm .vm-dot:nth-child(2){background:#f4c542}#previa-vm .vm-dot:nth-child(3){background:#2ea043}' +
      '#previa-vm .vm-title{flex:1;min-width:0}#previa-vm .vm-body{padding:8px}' +
      '#previa-pagina-wrap{position:relative;max-width:100%;margin:0 auto 8px;background:#fff}' +
      '#previa-pagina{display:block;width:100%;height:auto}' +
      '#previa-regiao{position:absolute;border:3px solid #f4c542;background:rgba(244,197,66,.25);pointer-events:none}' +
      '.vm-pane{border:1px solid #2ea043;border-radius:8px;padding:6px 8px;margin:0 0 6px;font-size:.88rem}' +
      '.vm-pane .vm-head{color:#7ee787;font-weight:700;margin:0 0 4px}' +
      '.vm-pane p{margin:0 0 4px;white-space:pre-wrap;word-break:break-word}' +
      '.vm-pane .vm-src{opacity:.65}.vm-pane mark{background:#f4c542;color:#17243d}';
    document.head.append(style);
    const frame = document.createElement('section');
    frame.id = 'previa-vm'; frame.hidden=false; // visível desde a abertura
    frame.setAttribute('aria-label', 'IA editando em tempo real');
    const bar = document.createElement('div'); bar.className = 'vm-bar';
    for (let i = 0; i < 3; i++) { const d = document.createElement('span');
      d.className = 'vm-dot'; d.setAttribute('aria-hidden', 'true'); bar.append(d); }
    const title = document.createElement('span'); title.className = 'vm-title';
    title.textContent = 'IA editando em tempo real';
    const toggleLabel = document.createElement('label'); toggleLabel.className = 'check';
    const toggle = document.createElement('input'); toggle.type = 'checkbox';
    toggle.checked=true; // sempre ligada
    toggleLabel.append(toggle, document.createTextNode(' mostrar'));
    bar.append(title, toggleLabel);
    const body = document.createElement('div'); body.className = 'vm-body';
    const pageWrap = document.createElement('div'); pageWrap.id = 'previa-pagina-wrap';
    pageWrap.className = 'notranslate'; pageWrap.setAttribute('translate', 'no');
    const canvas = document.createElement('canvas'); canvas.id = 'previa-pagina';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'página do PDF sendo traduzida');
    const region = document.createElement('div'); region.id = 'previa-regiao'; region.hidden = true;
    pageWrap.append(canvas, region); pageWrap.hidden = true; // canvas vazio nunca aparece (campo 1.1.54)
    const pageStatus = document.createElement('p'); pageStatus.className = 'nota';
    pageStatus.id = 'previa-pagina-estado';
    const note = document.createElement('p'); note.className = 'nota';
    note.id = 'previa-estado';
    note.textContent='esperando Traduzir — IA editando em tempo real aqui';
    const panesBox = document.createElement('div');
    panesBox.setAttribute('aria-live', 'off'); // sem spam no leitor de tela
    body.append(pageStatus, pageWrap, note, panesBox);
    frame.append(bar, body);
    $('progresso').after(frame);
    let panes = [], renderer = null, shownPage = 0, paintTimer = 0, projectRef = null;
    let rStage='';
    let pageState = 'preparando', pageReason = '', pageBlank = false;
    let drawingPage = 0, failedPage = 0, failedAt = 0, currentFile = null;
    const setPageState = (state, page = shownPage || drawingPage, reason = pageReason, blank = pageBlank) => {
      pageState = state; pageReason = reason; pageBlank = blank;
      pageStatus.textContent = previewPageNote(state, { page, reason, blank },
        document.documentElement.lang || 'pt'); };
    setPageState('preparando', 0, '', false);
    const paintPage = (page, active = null) => {
      if (!renderer || !page || drawingPage === page) return;
      if (page === failedPage && Date.now() - failedAt < 10000) return; // sem martelar CDN/render
      drawingPage = page; setPageState('desenhando', page, '', false);
      const mine = renderer;
      mine.show(page, canvas).then(ok => {
        if (renderer !== mine) return;
        if (drawingPage === page) drawingPage = 0;
        if (!ok) { if (!shownPage) setPageState('desenhando', page, '', false); return; }
        shownPage = page; failedPage = 0; pageWrap.hidden = false;
        canvas.setAttribute('aria-label', `página ${page} do PDF sendo traduzida`);
        const r = previewRegion(projectRef?.layoutPages?.[page - 1], active?.source || '');
        if (r) { region.hidden = false;
          region.style.left = r.left + '%'; region.style.top = r.top + '%';
          region.style.width = r.width + '%'; region.style.height = r.height + '%';
        } else region.hidden = true;
        setPageState('pronta', page, '', canvasLooksBlank(canvas));
      }).catch(e => { if (renderer !== mine) return;
        if (drawingPage === page) drawingPage = 0;
        failedPage = page; failedAt = Date.now(); shownPage = 0;
        pageWrap.hidden = true; region.hidden = true;
        setPageState('falhou', page, String(e?.message || e).slice(0, 140), false); });
    };
    const enabled = () => toggle.checked;
    toggle.addEventListener('change', () => {
      body.hidden = !toggle.checked;
      if (toggle.checked) paint();
    });
    body.hidden = !toggle.checked;
    const paneDom = new Map(); let paintPending = false;
    const frameVisible = () => !document.hidden &&
      frame.getBoundingClientRect().bottom > 0 &&
      frame.getBoundingClientRect().top < innerHeight;
    addEventListener('scroll', () => { if (paintPending && frameVisible()) paint(); }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && paintPending) paint(); });
    const paint = () => {
      frame.hidden = false;
      // 1.1.77 FIM-CURTO3: fora da tela/aba escondida não pinta;
      // volta a pintar quando a pessoa rolar até a prévia.
      if (!frameVisible()) { paintPending = true; return; }
      paintPending = false;
      const en = !String(document.documentElement.lang || 'pt').toLowerCase().startsWith('pt');
      const active0 = panes.filter(x => x.status === 'traduzindo');
      note.textContent = active0.some(x => x.streamed)
        ? (en ? 'AI editing live' : 'IA editando ao vivo, palavra por palavra')
        : active0.length
          ? (en ? 'AI editing — no streaming yet; part appears on arrival'
                : 'IA editando — sem streaming ainda; parte aparece quando chegar')
          : panes.length
            ? (en ? 'parts edited by AI' : 'partes editadas pela IA, conforme chegam')
            : rStage
              ? 'trabalhando agora: '+rStage
              : (en ? 'waiting for Translate — watch your AI editing in real time'
                  : 'esperando Traduzir');
      if (!enabled()) return;
      // Só painel mudado é redesenhado; original fixo não é
      // recriado a cada token (assinatura por painel).
      const alive = new Set(panes.map(x => x.key));
      for (const [key, rec] of paneDom) if (!alive.has(key)) { rec.box.remove(); paneDom.delete(key); }
      for (const pane of panes) {
        const sig = [pane.part, pane.total, pane.provider, pane.model, pane.poolIndex,
          pane.language, pane.status, pane.source, pane.text].join('\u0001');
        let rec = paneDom.get(pane.key);
        if (rec?.sig === sig) { panesBox.append(rec.box); continue; }
        if (!rec) {
          const box = document.createElement('div'); box.className = 'vm-pane';
          const head = document.createElement('p'); head.className = 'vm-head';
          const texts = document.createElement('div');
          texts.className = 'notranslate'; texts.setAttribute('translate', 'no');
          const src = document.createElement('p'); src.className = 'vm-src';
          const out = document.createElement('p');
          texts.append(src, out); box.append(head, texts);
          rec = { box, head, src, out, sig: '' }; paneDom.set(pane.key, rec);
        }
        rec.sig = sig;
        const who = [pane.provider, pane.model].filter(Boolean).join(' · ') || 'IA';
        rec.head.textContent = `parte ${pane.part} de ${pane.total} · ${who}` +
          (pane.poolIndex != null ? ` · chave ${pane.poolIndex + 1}` : '') +
          (pane.language ? ` · ${pane.language}` : '') + ` · ${pane.status}`;
        rec.src.textContent = pane.source || ''; rec.src.hidden = !pane.source;
        const { head: h, recent } = previewSplitRecent(pane.text);
        const mark = document.createElement('mark'); mark.textContent = recent;
        rec.out.replaceChildren(document.createTextNode(h), mark);
        panesBox.append(rec.box);
      }
      setPageState(pageState);
      if(!renderer&&(panes.length||rStage))setPageState('sem-pagina',0,'',false);
      const active = [...panes].reverse().find(x => x.status === 'traduzindo') || panes[panes.length - 1];
      if (active?.start && renderer && active.start !== shownPage) paintPage(active.start, active);
      else if (renderer && !shownPage && !drawingPage) paintPage(1);
    };
    let lastPaintAt = 0;
    const schedule = () => { if (paintTimer) return;
      // rAF em lote (FIM-CURTO3): tokens agrupam num frame,
      // teto ~4 pinturas/s p/ não travar o Android.
      paintTimer = requestAnimationFrame(() => {
        const wait = 250 - (Date.now() - lastPaintAt);
        if (wait > 0) { paintTimer = setTimeout(() => { paintTimer = 0;
          lastPaintAt = Date.now(); paint(); }, wait); return; }
        paintTimer = 0; lastPaintAt = Date.now(); paint(); }); };
    paint();
    return {
      setFile(file) { if (file && file === currentFile && renderer) { paint(); return; }
        renderer?.close(); currentFile = file || null;
        renderer = file ? createPdfPreviewRenderer(file) : null;
        shownPage = 0; drawingPage = 0; failedPage = 0; pageBlank = false;
        pageWrap.hidden = true; region.hidden = true;
        if (!file) { canvas.width = canvas.height = 0; setPageState('sem-pagina', 0, '', false); }
        else paintPage(1); },
      event(e) { if (e.project) projectRef = e.project;
        panes = previewReduce(panes, e); schedule();
        try { const pr = e.project || projectRef; const parts = pr?.parts || [];
          telemetry.update({ active_concurrency: panes.filter(x => x.status === 'traduzindo').length,
            keys: panes.map(x => ({ idx: x.poolIndex ?? 0, provider: x.provider, model: x.model,
              state: x.status === 'traduzindo' ? 'streaming' : 'idle',
              inflight: x.status === 'traduzindo' ? 1 : 0,
              calls_ok: x.status === 'pronto' ? 1 : 0 })),
            queue: { total: e.total || parts.length,
              interactive_done: parts.slice(0, 2).filter(x => x.translation).length,
              lpt_pending: parts.filter(x => !x.translation).length,
              hedged_runs: pr?.metrics?.hedges || 0 } }); } catch {} },
      stage(t){rStage=String(t||'').slice(0,120);schedule();},
      showWaiting() { frame.hidden = false; toggle.checked = true; body.hidden = false; panes = [];
        rStage='rodada';
        if(!renderer)setPageState('sem-pagina',0,'',false);paint();
        frame.scrollIntoView({block:'nearest'}); },
      finish(stopped){rStage=''; if (stopped) panes = previewReduce(panes, { type: 'stop' });
        paint();
        if (!shownPage && pageState === 'desenhando')
          setPageState('falhou', drawingPage, String(document.documentElement.lang || 'pt').toLowerCase().startsWith('pt')
            ? 'prévia encerrada antes de desenhar' : 'preview ended before drawing', false);
        renderer?.close(); renderer = null; currentFile = null; drawingPage = 0; }
    };
  })();
// R-004: painel de telemetria do cluster dentro da prévia (throttle
  // ver diario.
  const telemetry = (() => {
    const box = document.createElement('details'); box.id = 'cluster-telemetria';
    const sum = document.createElement('summary'); sum.className = 'nota'; sum.textContent = 'Detalhes técnicos';
    const toggleLabel = document.createElement('label'); toggleLabel.className = 'check';
    const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.checked = true;
    toggleLabel.append(toggle, document.createTextNode(' mostrar'));
    const pre = document.createElement('pre'); pre.className = 'nota notranslate';
    pre.setAttribute('translate', 'no'); pre.style.whiteSpace = 'pre-line';
    box.append(sum, toggleLabel, pre);
    document.getElementById('previa-vm')?.append(box);
    let last = 0, pending = null, timer = 0;
    const paint = () => { timer = 0; if (!pending) return;
      const lang = document.documentElement.lang || 'pt';
      pre.textContent = telemetryPanelText(pending, lang); last = Date.now(); };
    return { update(input) { pending = clusterTelemetry(input);
        box.hidden = !toggle.checked;
        if (!toggle.checked) return;
        const wait = 250 - (Date.now() - last);
        if (wait <= 0) paint(); else if (!timer) timer = setTimeout(paint, wait); },
      current: () => pending };
  })();
  // R-005: Modo Missão no Avançado (criado aqui p/ index enxuto).
  (() => {
    const adv = $('avancado'); if (!adv) return;
    const label = document.createElement('label'); label.className = 'check';
    const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'modo-missao';
    label.append(box, document.createTextNode(' Modo Missão (zero remanência em disco)'));
    const warn = document.createElement('p'); warn.className = 'nota'; warn.hidden = true;
    warn.textContent = 'Modo Missão ligado: nada é gravado neste aparelho — livro, partes prontas e chaves vivem só na memória desta aba. Se o Android matar a aba por memória (LMK), fechar ou dar F5, perde o que não foi baixado: não há retomada. Mitigação: baixa o parcial sempre que der e, em livro longo, traduz em pedaços menores. Desligado (padrão), guardar e retomar funcionam como sempre.';
    const destroy = document.createElement('button'); destroy.type = 'button';
    destroy.className = 'mini'; destroy.id = 'destruicao-forense';
    destroy.textContent = 'Destruição forense imediata';
    adv.append(label, warn, destroy);
    box.addEventListener('change', () => {
      missionOn = box.checked; warn.hidden = !missionOn;
      if (missionOn) { // o que já estava guardado não alimenta a missão
        savedParts.clear(); doneCache.clear(); sessionCache.clear();
        breath.clear(); suddenDeath = null;
        try { sessionStorage.removeItem('tradutor-suspiro-run'); } catch {}
        $('guardado').hidden = true; paintRetomar();
        say('Modo Missão ligado: zero remanência em disco nesta aba. Baixa o parcial sempre que der — fechar a aba perde o não baixado.');
      } else { breath.clean('idle'); say('Modo Missão desligado: guardar e retomar voltam ao normal.'); }
    });
    destroy.addEventListener('click', async () => {
      if (!confirm('Destruição forense: apagar guardado, chaves salvas, caches e bancos deste app neste aparelho e recarregar limpo? O que não foi baixado se perde.')) return;
      controller?.abort();
      forensicBypass = true;
      try {
        await forensicClear({ local: localStorage, session: sessionStorage,
          deleteDb: name => new Promise(res => { const r = indexedDB.deleteDatabase(name);
            r.onsuccess = r.onerror = r.onblocked = () => res(); }),
          cacheStorage: window.caches, opfsNav: navigator });
        const regs = await navigator.serviceWorker?.getRegistrations?.().catch(() => []);
        for (const reg of regs || []) if (reg.scope.startsWith(location.origin + location.pathname.replace(/[^/]*$/, ''))) await reg.unregister().catch(() => {});
      } catch {}
      location.reload();
    });
  })();
  // ver diario.
  const recordingOn = () => localStorage.getItem('tradutor-gravar-sessao') === 'on';
  const recorder = createSessionRecorder({ storage: localStorage,
    persist: () => !missionOn && recordingOn() });
  if (recordingOn()) recorder.record({ type: 'open', label: 'v' + APP_VERSION });
  const heatmap = createHeatmap({ storage: localStorage,
    persist: () => !missionOn && recordingOn() });
  document.addEventListener('click', e => {
    if (!recordingOn()) return;
    heatmap.hit(e.clientX / Math.max(1, innerWidth), e.clientY / Math.max(1, innerHeight));
  }, true);
  // GitHub bloqueia iframe: modal explica e abre nova aba.
  (() => { const a = document.createElement('button'); a.id = 'entrar-github';
    a.type = 'button'; a.className = 'mini';
    a.style.cssText = 'float:right;color:#7ee787';
    const dlg = document.createElement('dialog'); dlg.id = 'github-login-dialog';
    dlg.style.cssText = 'max-width:420px;width:92vw;max-height:88vh;overflow:auto;border-radius:14px;margin:auto;background:#111827;color:#e8f5e9;border:2px solid #2ea043;padding:16px';
    const h = document.createElement('h2');
    const body = document.createElement('p'); body.className = 'nota';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    const open = document.createElement('button'); open.type = 'button'; open.className = 'mini';
    open.id = 'github-login-abrir';
    const close = document.createElement('button'); close.type = 'button'; close.className = 'mini';
    close.id = 'github-login-fechar';
    row.append(open, close); dlg.append(h, body, row); document.body.append(dlg);
    const paint = () => { const en = term?.termLang(uiLangNow()) === 'en' ||
        !String(uiLangNow()).toLowerCase().startsWith('pt');
      a.textContent = en ? 'Sign in to GitHub' : 'Entrar no GitHub';
      h.textContent = a.textContent;
      body.textContent = en
        ? 'GitHub blocks embedding its login page here (X-Frame-Options), so it opens in a new tab. This site stays exactly as it is — sign in there (free account with Google works), come back to this tab, and close this box.'
        : 'O GitHub bloqueia embutir a página de login aqui dentro (X-Frame-Options), então ela abre em nova aba. Este site fica do jeitinho que está — entra lá (conta grátis com Google serve), volta pra esta aba e fecha esta caixinha.';
      open.textContent = en ? 'Open GitHub in a new tab' : 'Abrir GitHub em nova aba';
      close.textContent = en ? 'Close' : 'Fechar'; };
    paint();
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    a.addEventListener('click', () => { paint(); openModalSafely(dlg); });
    open.addEventListener('click', () => {
      if (!missionOn) try { localStorage.setItem('tradutor-github-entrou', '1'); } catch {}
      document.dispatchEvent(new CustomEvent('tradutor-github-entrou'));
      window.open('https://github.com/login', '_blank', 'noopener'); });
    close.addEventListener('click', () => closeModalSafely(dlg));
    dlg.addEventListener('click', e => { if (e.target === dlg) closeModalSafely(dlg); });
    document.querySelector('h1')?.before(a); })();
  let guia = null;
  adiarBoot(() => { import('./guia.js?v=1.2.172').then(m => { guia = m.mountGuia({ say, missionOn: () => missionOn }); }).catch(() => {}); });
  document.addEventListener('click', e => {
    if (!recordingOn()) return;
    const el = e.target.closest?.('button,a,summary,label,input,select');
    if (!el || el.type === 'password' || el.type === 'file') return;
    recorder.record({ type: 'click', id: el.id || '',
      label: (el.textContent || el.getAttribute?.('aria-label') || '').trim().slice(0, 80) });
  }, true);
  for(const[id,type]of[['etapa','stage'],['erro','error']]){
    const el=$(id);if(!el)continue;let last='';
    new MutationObserver(()=>{const t=type==='stage'
      ?rotEtapa(el.textContent,$('detalhe')?.textContent)
      :el.textContent.trim().slice(0,160);
      if(t&&t!==last){last=t;if(recordingOn())recorder.record({type,label:t});}})
      .observe(el,{childList:true,characterData:true,subtree:true});}
  (() => {
    const adv = $('avancado');
    if (adv) { const label = document.createElement('label'); label.className = 'check';
      const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'gravar-sessao';
      box.checked = recordingOn();
      label.append(box, document.createTextNode(' Gravar sessão neste aparelho (só eventos da tela, p/ relatar problema)'));
      const note = document.createElement('p'); note.className = 'nota';
      note.textContent = 'Na primeira abertura o site pergunta antes de gravar; sem escolha, não grava. Grava cliques/etapas/erros aqui no aparelho, nunca texto digitado, chave, nome de arquivo ou texto do livro. Nada sai sozinho: só se você tocar em “Não funcionou? Clique aqui”, que abre o GitHub com o ticket já pronto e sanitizado.';
      adv.append(label, note);
      box.addEventListener('change', () => {
        if (!missionOn) localStorage.setItem('tradutor-gravar-sessao', box.checked ? 'on' : 'off');
        if (!box.checked) recorder.clear(); }); }
    const ticketLang = () => !String(uiLangNow()).toLowerCase().startsWith('pt');
    const unifiedText = () => { try {
      const base = logBox?.text ? logBox.text(uiLangNow())
        : unifiedSeed.map(e => `${e.kind} ${e.data?.what || e.data?.label || ''}`).join('\n');
      if (/prova da ordem|order proof/.test(base)) return base;
      const saved = savedOrderProofLine();
      return saved ? (base ? base + '\n' + saved : saved) : base;
    } catch { return ''; } };
    const ticketBlocked = () => missionOn || !recordingOn() ||
      !!document.getElementById('ia-labs-restrito')?.checked;
    let ticketSensoresCache = null;
    const somaGuardadas = () => { // LIC-261: só job atual, outro livro não contamina ticket
      if (!currentJobKey) return {parts:0,pages:0};
      const v=savedParts.get(currentJobKey)||[];
      const parts=currentProject?partsForCheckpoint(v,currentProject.parts):v;
      return savedPartsInfo(parts,currentProject?.parts||[]); };
    const ticketProgresso = () => progressoTicketGuardado({ guardadas: somaGuardadas(), info: savedInfoNow(),
      sessaoParts: Math.max(completedPartsCount, countTranslatedParts(currentProject)),
      sessaoPages: currentProject ? savedPartsInfo(currentProject.parts.map(x=>x.translation||''),currentProject.parts).pages : 0,
      antes: guardadoAntesApagar, apagado: apagadoNestaSessao, voo: inflightApi.size,
      suspeitas: currentProject?.suspectParts?.length||0,
      suspeitasGuardadas: (savedSuspectParts.get(currentJobKey)||[]).length, // LIC-263 só job atual
      ...qaContagensTicket(currentProject?.verifyFix?.issues||[]),
      reparo: currentProject?.pendingRepair?.length||0,
      reparoGuardado: (savedPendingRepair.get(currentJobKey)||[]).length, // LIC-263 só job atual
      total: currentProject?.parts?.length||savedCheckpointMeta.get(currentJobKey)?.totalParts
        ||(savedParts.get(currentJobKey)||[]).length, // LIC-263 outro job não infla total
      totalPages: currentProject?.pages?.length||extracted?.pages?.length||savedCheckpointMeta.get(currentJobKey)?.totalPages||0 });
    const ticketEstadoGuardado = () => estadoTicketGuardado({ apagadoParts: apagadoNestaSessao.parts,
      incompleto: [...savedCheckpointMeta.entries()].some(([k,m])=>savedPartsInfo(savedParts.get(k)||[]).parts<(m.readyParts||0)),
      reparoGuardado: [...savedPendingRepair.values()].flat().length, temGuardado: savedParts.size>0 });
    const refreshTicketSensores = async (categoria='auto',gravar=true) => {
      ticketSensoresCache = await coletarSensores({ versao: APP_VERSION,
        categoria, gravarLog: gravar && recordingOn(), progresso: ticketProgresso(),
        contexto: { etapa: /corrigindo|reparo/i.test($('etapa')?.textContent || '') ? 'reparo'
            : /ocr|escaneada/i.test($('etapa')?.textContent || '') ? 'ocr' : 'traducao',
          estadoGuardado: ticketEstadoGuardado(),
          provedor: lastTicketData?.metrics?.keyStats?.[0]?.provider || lastProviderModel.provider,
          modelo: lastTicketData?.metrics?.keyStats?.[0]?.model || lastProviderModel.model },
        sinais: mergeSinaisContadores(sinaisDoLog(unifiedText(), { jobTag: currentJobKey ? hashJobKey(currentJobKey) : '' }), contadoresSessao) }).catch(() => ticketSensoresCache);
      return ticketSensoresCache;
    };
    const build = (opts = {}) => { const blocked = ticketBlocked() || opts.gravarLog === false;
      const log = unifiedText();
      return buildTicket({ version: APP_VERSION, lastBreath: suddenDeath,
        sensores: (opts.sensores || ticketSensoresCache) ? { ...(opts.sensores || ticketSensoresCache),
          progresso: ticketProgresso(), sinais: mergeSinaisContadores(sinaisDoLog(log, { jobTag: currentJobKey ? hashJobKey(currentJobKey) : '' }), contadoresSessao),
          contexto: { ...(opts.sensores || ticketSensoresCache).contexto,
            provedor: lastProviderModel.provider || (opts.sensores || ticketSensoresCache).contexto?.provedor,
            modelo: lastProviderModel.model || (opts.sensores || ticketSensoresCache).contexto?.modelo } } : null, categoria: opts.categoria || ticketSensoresCache?.categoria || 'auto',
        gravarLog: !blocked, happened: opts.happened || '',
        browser: navigator.userAgent, stage: $('etapa')?.textContent || '', ultimaEtapa: ultimaEtapaAtiva,
        error: $('erro')?.textContent || '',
        metrics: lastTicketData?.metrics, hashes: lastTicketData?.hashes || [],
        events: blocked ? [] : recorder.list(),
        heatmap: blocked ? null : heatmap.grid(),
            unifiedLog: blocked
          ? log.split('\n').filter(l => /prova da ordem|order proof/.test(l)).slice(-1).join('\n')
          : log,
        env: { mem: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0 }, partsDone: partsDoneForTicket({ metricsParts: Math.max(lastTicketData?.metrics?.firstPassOk || 0, lastTicketData?.metrics?.parts || 0), savedParts: savedInfoNow().parts || 0, allSavedParts: [...savedParts.values()].reduce((a,v)=>a+savedPartsInfo(v).parts,0), doneParts: Math.max(completedPartsCount, [...doneCache.values()].reduce((a,o)=>a+countTranslatedParts(o?.project),0)), lastBreath: suddenDeath }), lang: document.documentElement.lang || 'pt', githubUser: guia?.githubUser() || '' }); };
    const directHref = () => { try { return ticketIssueUrl(build()); }
      catch { return 'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/new?template=bug.yml'; } };
    // link direto no toque
    const wireDirect = a => { a.target = '_blank'; a.rel = 'noopener';
      a.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;text-decoration:none;font-weight:700';
      const refresh = () => { a.href = directHref();
        refreshTicketSensores().then(() => { a.href = directHref(); }).catch(()=>{}); };
      a.addEventListener('pointerdown', refresh);
      a.addEventListener('focus', refresh);
      a.addEventListener('click', e => { const now=Date.now();refresh();
        const stageKey=($('etapa')?.textContent||'')+'|'+($('erro')?.textContent||'');
        const prev=window.__trTicket||{};
        if(prev.stageKey===stageKey&&!ticketClickAllowed(prev.at,now)){e.preventDefault();return}
        if($('baixar')?.classList.contains('on')&&!$('erro')?.textContent.trim()
          &&!confirm('Já há arquivo para baixar. Abrir ticket de problema mesmo assim?')){e.preventDefault();return}
        window.__trTicket={stageKey,at:now};a.setAttribute('aria-disabled','true');setTimeout(()=>a.removeAttribute('aria-disabled'),60000);
        // Ticket #146: relato guardado neste aparelho NA HORA, estado
        // ver diario.
        try { const rec=ticketInstantRecord({version:APP_VERSION,stage:$('etapa')?.textContent||'',done:savedInfoNow().pages||0,total:currentProject?.pages?.length||extracted?.pages?.length||0,at:new Date(now).toISOString()});
          if(!missionOn) localStorage.setItem('tradutor-ticket-instantaneo',JSON.stringify(rec));
          const st=document.getElementById('ticket-instantaneo-estado'); if(st){st.hidden=false;st.textContent=rec.texto;}
          say(rec.texto); } catch {}
        try { if(!missionOn) localStorage.setItem('tradutor-ticket-completo', JSON.stringify(build())); } catch { /* aparelho cheio: ticket curto segue */ }
        try { recorder.record({ type: 'ticket', label: 'abriu GitHub direto' }); } catch {} });
      return a; };
    const foot = document.createElement('a'); foot.id = 'relatar-problema';
    foot.className = 'mini'; foot.href = directHref(); wireDirect(foot);
    const paintFoot = () => { foot.textContent = ticketLang()
        ? 'Not working? Click here' : 'Não funcionou? Clique aqui';
      foot.setAttribute('aria-label', foot.textContent);
      const td = document.getElementById('tickets-diarios');
      if (td) td.textContent = ticketLang()
        ? 'Ticket enters instantly; code evolves from the ticket'
        : 'Ticket entra na hora; o código evolui a partir do ticket'; };
    paintFoot();
    new MutationObserver(paintFoot).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    document.querySelector('footer')?.append('·', foot);
    const cr=document.createElement('button');cr.id='copiar-relatorio';cr.className='mini';cr.textContent='Copiar relatório';
    cr.onclick=async()=>{const t=build();cr.textContent=await copyTextHonest(t.title+'\n\n'+t.body,{clipboard:navigator.clipboard,doc:document})?'Relatório copiado':'Não copiou'};
    const gs=document.createElement('select');gs.id='gpu-local-opcao';gs.className='mini';gs.setAttribute('aria-label','GPU local');
    gs.innerHTML='<option value=auto>GPU local: auto</option><option value=ligada>GPU local: ligada</option><option value=desligada>GPU local: desligada (CPU)</option>';
    try{gs.value=localStorage.getItem('tradutor-gpu-local')||'auto'}catch{/*sem guardado*/}
    gs.onchange=()=>{try{localStorage.setItem('tradutor-gpu-local',gs.value)}catch{/*sem guardado*/}say('GPU local: '+gs.value+' — falha cai para CPU/WASM nomeado; GPU útil não medida.')};
    const bt=document.createElement('button');bt.id='baixar-ticket-completo';bt.className='mini';bt.textContent='Ticket completo .md';bt.onclick=()=>{const t=build();try{localStorage.setItem('tradutor-ticket-completo',JSON.stringify(t))}catch{}baixarTicketCompleto(t)};document.querySelector('footer')?.append('·',cr,'·',bt,'·',gs);
    // Ticket #146: "Não funcionou?" dentro do cartão de progresso,
    // visível durante OCR/tradução, com estado instantâneo ao lado.
    const progCard=document.getElementById('progresso');
    if(progCard && !document.getElementById('relatar-problema-progresso')){
      const wrap=document.createElement('p'); wrap.className='nota';
      const a=document.createElement('a'); a.id='relatar-problema-progresso'; a.className='mini';
      a.href=directHref(); wireDirect(a);
      const st=document.createElement('span'); st.id='ticket-instantaneo-estado'; st.hidden=true;
      const paintProg=()=>{a.textContent=ticketLang()?'Not working? Click here':'Não funcionou? Clique aqui';a.setAttribute('aria-label',a.textContent);};
      paintProg(); new MutationObserver(paintProg).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
      wrap.append(a,' ',st); progCard.append(wrap);
      // Padrão Google (Antigravity /swarm + Skydive), clean-room:
      // quadro vivo de quem faz o quê, verificador, monitor que
      // acorda quando tudo cala, Stop visível, pausa antes do
      // irreversível. Nenhum código do Google copiado.
      if(!document.getElementById('quadro-vivo')){
        const q=document.createElement('p'); q.id='quadro-vivo'; q.className='nota';
        q.textContent='Quadro vivo: coordenador mostra a etapa · trabalhador lê/traduz · verificador confere antes de Pronto · monitor acorda se tudo calar · Parar sempre visível · pausa antes de enviar/apagar.';
        progCard.append(q); } }
    montarPainelTicket({ doc: document, categorias: TICKET_CATEGORIAS,
      gravarInicial: recordingOn(), montar: async ({ categoria, gravar, texto }) => {
        const sensores = await refreshTicketSensores(categoria, gravar);
        return build({ sensores, categoria, gravarLog: gravar, happened: texto }); },
      enviar: ticket => { try { localStorage.setItem('tradutor-ticket-completo', JSON.stringify(ticket)); } catch { /* aparelho cheio */ } baixarTicketCompleto(ticket); window.open(ticketIssueUrl(ticket), '_blank', 'noopener'); },
      hash: t => chaveDedupeTicket({ etapa: ultimaEtapaAtiva || t.title, pagina: ($('etapa')?.textContent||'').match(/página (\d+)/)?.[1]||'', erro: $('erro')?.textContent||'' }),
      podeEnviar: () => !($('baixar')?.classList.contains('on')
        && !$('erro')?.textContent.trim()
        && !confirm('Já há arquivo para baixar. Abrir ticket de problema mesmo assim?')),
      clickAllowed: ticketClickAllowed });
    if (localStorage.getItem('tradutor-gravar-sessao') === null) {
      const ask = document.createElement('div'); ask.id = 'gravar-sessao-pergunta';
      ask.className = 'bolha'; ask.setAttribute('role', 'dialog');
      const q = document.createElement('p');
      q.textContent = 'Gravar log da sessão pra ajudar a corrigir defeitos? Grava só cliques, etapas e erros neste aparelho — nunca texto digitado, chave ou livro. Nada sai sozinho: tocar em “Não funcionou? Clique aqui” abre o GitHub com o ticket já pronto.';
      const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'mini';
      yes.id = 'gravar-sim'; yes.textContent = 'Gravar';
      const no = document.createElement('button'); no.type = 'button'; no.className = 'mini';
      no.id = 'gravar-nao'; no.textContent = 'Não gravar';
      ask.append(q, yes, ' ', no);
      document.querySelector('main')?.prepend(ask);
      const choose = on => { if (!missionOn)
          localStorage.setItem('tradutor-gravar-sessao', on ? 'on' : 'off');
        const box = $('gravar-sessao'); if (box) box.checked = on;
        if (!on) { recorder.clear(); heatmap.clear(); }
        else recorder.record({ type: 'open', label: 'v' + APP_VERSION });
        ask.remove(); };
      yes.addEventListener('click', () => choose(true));
      no.addEventListener('click', () => choose(false)); }
    refreshTicketSensores().catch(()=>{});
    const banner = document.createElement('p'); banner.id = 'ticket-defeito';
    banner.hidden = true; banner.className = 'nota';
    const bannerLink = document.createElement('a'); bannerLink.className = 'mini';
    bannerLink.id = 'ticket-direto-github'; bannerLink.href = directHref();
    wireDirect(bannerLink);
    const paintBanner = () => { bannerLink.textContent = ticketLang()
        ? 'Not working? Click here' : 'Não funcionou? Clique aqui';
      bannerLink.setAttribute('aria-label', bannerLink.textContent); };
    paintBanner();
    new MutationObserver(paintBanner).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    banner.append(bannerLink);
    $('erro')?.after(banner);
    const erroEl = $('erro'); let lastErr = '';
    if (erroEl) new MutationObserver(() => { const t = erroEl.textContent.trim();
      if (t && t !== lastErr) { lastErr = t; banner.hidden = false; } })
      .observe(erroEl, { childList: true, characterData: true, subtree: true });
  })();
  // ebooks geram no clique
  const lazyEbook = (api, project, base, language, format, jobKey = null) => ({
    name: base + '-traduzido.' + format, format,
    type: format === 'epub' ? 'application/epub+zip' : 'application/x-mobipocket-ebook',
    make: async () => { markBreath('build-' + format, 0, 1, true);
      $('etapa').textContent = 'Gerando ' + format.toUpperCase() + '…';
      await yieldToUi();
      const out = api.exportEbookFormat(project, format,
        { baseName: base + '-traduzido', language, enforceExportGate: true, preTranslations: jobKey ? savedParts.get(jobKey) || [] : [] });
      $('etapa').textContent = format.toUpperCase() + ' gerado — abre o arquivo novo (nome com v' + APP_VERSION + ')';
      return out.data; } });
  const lazyPdf = (api, project, name, opts, book = null) => { const fileName = stampedPdfName(name); return { name: fileName, format: 'pdf', project,
    type: 'application/pdf',
    make: async () => { markBreath('build-pdf', 0, 1, true);
      let vlmRegionsByPage;const iaRestricted=$('ia-labs-restrito')?.checked||$('estacao-espacial')?.checked;
      if(($('vlm-layout')?.checked||motorChoice?.plan?.layout?.mode==='vlm-ia')&&!missionOn&&!iaRestricted&&book){try{const r=await (await import('./vlm-layout.js?v=1.2.172')).collectVlmRegions({project,book,preferredKey:motorChoice?.plan?.layout?.provider?motorChoice.plan.layout:null,keyEntries:allKeyRaws().map(keyEntry).map(e=>compareWinner&&e.provider===compareWinner.provider?{...e,model:compareWinner.model}:e).sort((a,b)=>(compareWinner&&b.provider===compareWinner.provider&&b.model===compareWinner.model)-(compareWinner&&a.provider===compareWinner.provider&&a.model===compareWinner.model)),rendererFactory:createPdfPreviewRenderer,idbOp,fingerprint:await lightFingerprint(book).catch(()=>''),confirmFn:confirm,auto:true});vlmRegionsByPage=r.regionsByPage;if(r.reason)say(r.reason);}catch(e){say('VLM: '+(e?.message||e));}}
      // LIC-280: arte adiada volta antes do export.
      if (book && project.layoutPages?.some(lp => lp?.artDeferred) && api.extractPdfArt) {
        $('etapa').textContent = 'Recolocando a arte original…'; await yieldToUi();
        try { await api.extractPdfArt(book, { layoutPages: project.layoutPages }); }
        catch (e) { say('Arte original não recolocada: ' + (e?.message || e)); }
      }
      $('etapa').textContent = 'Diagramando a tradução…';
      $('detalhe').textContent = 'PDF traduzido página por página, sem página original de fundo.';
      $('etapa').textContent = 'Gerando PDF…'; await yieldToUi();
      const safePdfOpts = { ...(pdfProfileState?.options || {}) };
      delete safePdfOpts.keepOriginalArt; delete safePdfOpts.restricted; delete safePdfOpts.localOnly;
      delete safePdfOpts.diagnostic; delete safePdfOpts.layoutOnly; delete opts.diagnostic; delete opts.layoutOnly;
      const ml=layoutMlUi?.state?.();
      const bytes = await api.exportPdfBook(project, { ...opts, ...safePdfOpts, vlmRegionsByPage,
        ...(ml?.enabled&&!missionOn?{layoutMlMode:ml.mode,layoutMlExamples:ml.examples,layoutMlCollectPages:ml.collectPages,onLayoutMlRecords:r=>layoutMlUi.persist(r)}:{}),
        swornPageNumbers: !!(opts.swornPageNumbers || safePdfOpts.swornPageNumbers),
        preTranslations:opts.preTranslations||(opts.jobKey?savedParts.get(opts.jobKey)||[]:[]), enforceExportGate: true });
      try { api.showPdfPath?.(project.pdfReal, logUnified); } catch {}
      try{const q=api.orderProof?.(project)||{},r=project.pdfReal||{};logProof(q,{what:project.pdfPath==='fluxo'?'PDF saiu pelo fluxo contínuo; prova é da montagem por página':'PDF saiu página por página',pdfPath:project.pdfPath||'nao-gerado',pdfPages:r.pages||0,pdfFirstPage:r.firstPage||0,pdfFirstLicense:r.firstLicense?1:0,pdfLastLicense:r.lastLicense?1:0,pdfPlaced:r.placedChars||0,pdfRendered:r.renderedChars||0,pdfRenderedPages:r.renderedPagesWithText||0,pdfRenderedFirst:r.renderedFirstPage||0,pdfOffBox:r.offBoxChars||0,pdfCached:r.cachedLoaded||0,pdfHydrated:r.hydratedNow||0,pdfMissing:r.missingParts||0,pdfPDist:pageDist(r.pageChars),pdfBytes:r.bytes||0,fbMotivo:r.fb?.motivo||r.fontReport?.motivo||'nao_declarado',fbUnicode:r.fb?.unicode,fbFontkit:r.fb?.fontkit,fbEmbutido:r.fontReport?.embutido?1:0});
      } catch {}
      assertExportedPdfGate(project, bytes, { enforceExportGate: true }); // G0 patch: última porta física do lazy, sem optional chaining
      assertDeliveredExportFiles([{ name: fileName, data: bytes }], 1);
      $('etapa').textContent = exportedPdfReady(project, bytes)
        ? 'Pronto! PDF validado — abre o arquivo novo (nome com v' + APP_VERSION + ' e a hora)'
        : `PDF gerado para conferir — ainda não é Pronto; falta(m) ${project.pdfReal?.missingParts || 'não medido'} parte(s) (${(project.pdfReal?.missingPartNumbers || []).join(', ') || 'sem lista'}); Retomar traduz só o que falta`;
      return bytes; } }; };
  const lazyText = (name, type, makeText) => ({ name, type,
    make: async () => { $('etapa').textContent = 'Gerando ' + name + '…'; await yieldToUi();
      const data = new TextEncoder().encode(makeText());
      $('etapa').textContent = name + ' gerado — abre o arquivo novo.';
      return data; } });
  const triggerDownload = (url, name) => { const a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  // 1.1.63: checklist do auditor — aparece com juramentado ligado,
  // estado lido na hora de gerar laudo/auditoria e antes de baixar.
  const auditorBoxes = new Map();
  const auditorSnapshot = () => auditorChecklistSnapshot(
    [...auditorBoxes].filter(([, b]) => b.checked).map(([id]) => id));
  (() => { const swornBox = $('juramentado'); if (!swornBox) return;
    const box = document.createElement('section'); box.id = 'checklist-auditor'; box.className = 'bolha';
    const sum = document.createElement('p'); sum.className = 'quem';
    sum.textContent = 'Checklist do auditor humano (juramentado)';
    const note = document.createElement('p'); note.className = 'nota';
    note.textContent = 'Confira com o original ao lado antes de baixar. O que ficar sem marcar sai dito no laudo.';
    box.append(sum, note);
    for (const [id, pt, en] of AUDITOR_CHECKLIST_UI) {
      const label = document.createElement('label'); label.className = 'check';
      const input = document.createElement('input'); input.type = 'checkbox'; input.id = 'auditor-' + id;
      auditorBoxes.set(id, input);
      label.append(input, document.createTextNode(' ' + pt)); box.append(label); }
    const paint = () => { box.hidden = !swornBox.checked; };
    swornBox.addEventListener('change', paint);
    swornBox.closest('section')?.append(box); paint(); })();
  // Disclaimer jurídico: botões geram .md, sem carimbo falso.
  (() => { const swornBox = $('juramentado'), screen = $('fe-publica');
    if (!swornBox || !screen) return;
    const paint = () => { screen.hidden = !swornBox.checked;
      const ready = !!currentProject?.parts?.some(part => part.translation);
      $('baixar-minuta').disabled = !ready;
      $('baixar-conformidade').disabled = !ready; };
    swornBox.addEventListener('change', paint); paint();
    const downloadMd = async (name, make) => {
      if (!currentProject) return;
      const api=await import('./api.js?v=1.2.172');
      const text = await make(api);
      triggerDownload(URL.createObjectURL(new Blob([text],
        { type: 'text/markdown' })), name); };
    $('baixar-minuta').addEventListener('click', () =>
      downloadMd('minuta-tpic.md', api => api.tpicMinuta({
        project: currentProject, targetLanguage: $('lingua').value,
        generatedAt: new Date().toISOString() })));
    $('baixar-conformidade').addEventListener('click', () =>
      downloadMd('folha-de-conformidade.md', api => api.conformitySheet({
        project: currentProject, targetLanguage: $('lingua').value,
        generatedAt: new Date().toISOString() })));
    setInterval(paint, 2000); })();
  const auditorGate = () => {
    if (!$('juramentado')?.checked) return true;
    const snap = auditorSnapshot();
    if (snap.completo) return true;
    document.getElementById('checklist-auditor')?.scrollIntoView({ block: 'center' });
    const missing = AUDITOR_CHECKLIST_UI.filter(([id]) => snap.naoMarcados.includes(id))
      .map(([, pt]) => '• ' + pt).join('\n');
    return confirm('Checklist do auditor incompleto — baixar mesmo assim? O laudo registra o que ficou sem marcar:\n\n' + missing);
  };
  const renderOutputs = async (api, rawOuts, failures = [], { multi = false, suffix = '' } = {}) => {
    const outs = flattenOuts(rawOuts, multi);
    outputUrls.forEach(u => URL.revokeObjectURL(u)); outputUrls.length = 0;
    if (downloadUrl) { URL.revokeObjectURL(downloadUrl); downloadUrl = null; }
    const formatosAbertos = document.getElementById('outros-formatos')?.open;
    $('saidas').innerHTML = '';
    const formatos = document.createElement('details'); formatos.id = 'outros-formatos';
    formatos.open = !!formatosAbertos;
    const formatosSum = document.createElement('summary');
    formatosSum.textContent = 'Baixar um formato por vez';
    const note = document.createElement('p'); note.className = 'nota';
    note.textContent = 'Cada formato só é gerado no toque, um por vez, pra não estourar a memória do celular.';
    formatos.append(formatosSum, note);
    try{const pp=[...new Set(outs.map(o=>o.project).filter(Boolean))];if(!pp.length&&currentProject)pp.push(currentProject);
     for(const proofProject of pp){const proof=api.orderProof?.(proofProject);
      if(proof?.pages){const box=document.createElement('section');box.id='prova-ordem';box.className='bolha';box.setAttribute('role','status');
        const title=document.createElement('p');title.className='quem';title.textContent=(proof.suspect?'⚠️ ':'')+'Prova da ordem — confira antes de baixar';
        const body=document.createElement('p');body.className='nota';
        body.textContent=api.proofText(proof);
        try{const o=api.conferirOrdemPaginas?.({total:proof.pages,marcadores:(proofProject.parts||[]).flatMap(pt=>api.partPageMarkers?.(pt.translation||'')||[])});if(o&&!o.inconclusivo)body.textContent+=' Ordem: '+(o.ok?'confere.':'REPROVA faltando['+o.faltando+'] duplicadas['+o.duplicadas+']'+(o.foraDeOrdem?' fora-de-ordem':''));}catch{}
        box.append(title,body);$('saidas').append(box);
        logProof(proof,{what:proof.suspect?'ordem suspeita: '+proof.warnings.join('; '):proof.frontMatter?'front-matter: original da p.1 já é licença/designação':'ordem confere'});}}
     for(const ep of pp){if(!ep.editorialManifest)continue;
const m=await import('./editorial-ui.js?v=1.2.172');
m.paintEditorialProof({api,project:ep,container:$('saidas'),say,onError:e=>say(e.message)});}
    } catch {}
    $('saidas').append(formatos);
    const busy = new Set();
    const baixarUm = async (out, btn) => {
      if (!auditorGate()) return;
      if (busy.has(out)) return; busy.add(out);
      const label = btn.textContent; btn.disabled = true;
      btn.textContent = 'Gerando ' + out.name + '…';
      try {
        try { logUnified('pdf-click', { format: out.format || 'desconhecido' }); } catch {}
        markBreath('download', 0, 1, true);
        await downloadOnDemand(out, { trigger: triggerDownload });
        try { logUnified('pdf-build-success', { format: out.format || 'desconhecido' }); } catch {}
        btn.textContent = '⬇ ' + out.name + suffix + ' (baixado — toque pra gerar de novo)';
        breath.clean('idle');
      } catch (e) {
        btn.textContent = label;
        $('erro').className = 'on';
        $('erro').textContent = 'Não deu pra gerar ' + out.name + ': ' + (e?.message || e);
        try { logUnified('pdf-build-error', { format: out.format || 'desconhecido', fbMotivo: currentProject?.pdfFont?.motivo || 'nao_declarado', fbUnicode: currentProject?.pdfFont?.unicode, fbFontkit: currentProject?.pdfFont?.fontkit }); } catch {} // 1.1.248 fb= também no erro
        logError(e?.message || e);
      } finally { busy.delete(out); btn.disabled = false; }
    };
    for (const out of outs) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'saida-linha mini';
      btn.textContent = '⬇ ' + out.name + suffix;
      btn.addEventListener('click', () => baixarUm(out, btn));
      formatos.append(btn);
    }
    try { logUnified('output-ready', { formats: outs.length }); } catch {}
    const link = $('baixar');
    link.removeAttribute('href'); link.className = 'on';
    if (outs.length > 1 || failures.length) {
      link.textContent = '⬇ Baixar tudo num ZIP (' + outs.length + ' arquivo(s), gera um por vez)';
      link.onclick = async ev => { ev.preventDefault();
        if (!auditorGate()) return;
        if (link.dataset.busy) return; link.dataset.busy = '1';
        const label = link.textContent;
        try {
              // ZIP no clique, sequencial com respiro.
          const files = await materializeSequentially(outs,
            { onFormat: out => { markBreath('build-' + (out.format || 'zip'), 0, 1, true);
                link.textContent = 'Gerando ' + out.name + ' pro ZIP…'; } });
          const zipFailures = [...failures, ...(files.failures || [])];
          if (!files.length) throw new Error('ZIP barrado: nenhum arquivo terminou; guardado fica, nada foi baixado.');
          if (zipFailures.length) files.push({ name: 'relatorio-parcial.txt',
            data: new TextEncoder().encode('Não terminaram:\n' + zipFailures.join('\n')) });
          markBreath('build-zip', 0, files.length, true);
          link.textContent = 'Montando o ZIP…'; await yieldToUi();
          const zip = await api.createZipAsync(files, {
            onProgress: e => { if (e.phase === 'fallback-sincrono')
              link.textContent = 'Worker do ZIP quebrou — montando no aparelho…'; } });
          api.verifyZipEntries(zip, files.map(f => f.name));
          files.length = 0;
          await downloadOnDemand({ name: zipFailures.length ? 'traduzidos-parcial.zip' : 'traduzidos.zip', type: 'application/zip', data: zip },
            { trigger: triggerDownload });
          breath.clean('idle');
        } catch (e) { $('erro').className = 'on';
          $('erro').textContent = 'Não deu pra montar o ZIP: ' + (e?.message || e);
          logError(e?.message || e);
        } finally { delete link.dataset.busy; link.textContent = label; } };
    } else {
      link.textContent = '⬇ Baixar o livro traduzido';
      link.onclick = ev => { ev.preventDefault();
        const btn = $('saidas').querySelector('button');
        if (btn) baixarUm(outs[0], btn); };
    }
    return outs;
  };
  // Parar destrava NA HORA: aborta fetch/SSE, checkpoint guardado.
  const stopNow = async () => {
    wakeGuard.stop().catch(() => {});
    breath.clean('idle'); // parada intencional não vira morte súbita
    controller?.abort();
    for (const e of extractingMap.values()) e.abort?.abort(); // 1.1.76 ticket #14
    logUnified('stopped', {}); logUnified('stop-outcome', { what: 'solicitado-worker-terminado' });
    controleGeracao.parar(); // cancela Retomar automatico + invalida a geracao velha
    faseClique = 'fechando'; running = false;
    $('traduzir').disabled = false;
    $('etapa').textContent = term?.termLang(uiLangNow()) === 'en' ? 'Stopped.' : 'Parado.';
    paintRetomar(); // na hora: botao nao fica "Parar" durante o persist (toque repetido enfileirava Retomar)
    let guardou=true;
    await Promise.race([persistParts(true).catch(()=>{guardou=false;}),
      new Promise(r=>setTimeout(r,2000))]);
    paintRetomar();
    say((term?.termLang(uiLangNow())==='en'
      ?'Stopped: no new sends; what left may finish and be charged. '+(guardou?'Nothing finished is lost. ':'WARNING: could not save finished parts — uncertain, do not close the tab. ')
      :'Parei: nenhum envio novo; o que saiu pode terminar e ser cobrado. '+(guardou?'Nada pronto se perde. ':'ATENÇÃO: não guardei o pronto — incerto, não fecha a aba. '))+
      (resumeLine(savedInfoNow()) || ''));
  };
  $('traduzir').addEventListener('click', async () => {
    const decisao = decisaoCliqueTraduzir({ phase: faseClique, running, retomarNaFila: controleGeracao.retomarNaFila() });
    if (decisao === 'cancelar-retomar') {
      controleGeracao.cancelarRetomar(); paintRetomar();
      try { $('etapa').textContent='Parado — Retomar automático cancelado.';
        $('detalhe').textContent='O pronto está guardado; nada recomeça sozinho. Toque Retomar quando quiser.'; } catch {}
      logUnified('stage', { what: 'Retomar automatico cancelado pelo toque; parado, pronto guardado' });
      return;
    }
    if (decisao === 'enfileirar-retomar') {
      if (!controleGeracao.enfileirarRetomar()) return;
      paintRetomar();
      try { const pc=$('progresso'); if(pc){pc.hidden=false;pc.className='bolha on';}
        $('etapa').textContent='Retomar na fila — começa sozinho ao fechar a rodada anterior…';
        $('detalhe').textContent=fechamentoRetomarTexto(0); } catch {}
      logUnified('stage', { what: 'Retomar na fila (#163): fechamento em curso, sem novo toque' });
      return;
    }
    if (decisao === 'ja-preparando') {
      try { $('etapa').textContent='Já recebi — preparando agora, sem começar duas vezes…'; } catch {}
      return;
    }
    do {
      await executarCliqueTraduzir();
      if (controleGeracao.retomarNaFila() && !running) { faseClique=''; logUnified('stage', { what: 'Retomar da fila começou sozinho (#163)' }); }
    } while (controleGeracao.consumirRetomar() && !running);
    if (!running && faseClique !== 'fechando') faseClique = '';
    paintRetomar();
  });
  const executarCliqueTraduzir = async () => {
    // Ticket #139: bloqueio só no texto do assistente = botão morto
    // na mão da pessoa. Motivo vai pra etapa, pro erro visível e
    // pro log da sessão.
    const naoComecou = msg => {
      $('etapa').textContent = 'Não começou: ' + msg;
      $('erro').className = 'on'; $('erro').textContent = msg;
      say(msg); logError(msg);
      logUnified('stage', { what: 'Não começou: ' + msg });
      $('erro').scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      paintRetomar();
    };
    if (!running && faseClique !== 'fechando') faseClique = 'preparando';
    // Ticket #146: resposta instantânea no toque, antes de qualquer
    // espera (validação, identidade, lock). Cliente nunca no escuro.
    try { const pc=$('progresso'); if(pc){pc.hidden=false;pc.className='bolha on';}
      $('etapa').textContent = running ? 'Parando — encerrando o motor (até 5s), pronto guardado…' : 'Recebi — preparando: lendo arquivo…'; ultimaEtapaAtiva = 'preparando: lendo arquivo';
      $('detalhe').textContent = instantAckText(); } catch {}
    if (running) { await stopNow(); return; } // clicar de novo PARA, nunca recomeça
    const tokenRodada = controleGeracao.novaGeracao(); // rodada nova invalida resultado tardio da velha
    try { $('etapa').textContent='Recebi — preparando: consultando guardado…'; ultimaEtapaAtiva='preparando: consultando guardado'; } catch {}
    if (erasingSaved) { naoComecou('Apagando o guardado — espera terminar pra traduzir, nada foi gasto agora.'); return; }
    if ($('varias').checked && !catalog) await loadCatalog();
    const promptConversa=$('prompt-conversa')?.value?.trim()||''; const files=[...bookFiles]; if(!files.length&&promptConversa)files.push(new File([promptConversa],'prompt.txt',{type:'text/plain'})); const book=files[0];
    const languages = chosenLanguages();
    const keys = collectKeys(allKeyRaws());
    const key = keys[0]?.raw || $('chave').value;
    const localOn=$('modelo-local') ? !!$('modelo-local').checked : localModelOnState;
    const neuralOn=['neural','hybrid'].includes($('metodo-traducao')?.value);
    // H7: Retomar herda source_lang do checkpoint; sem checkpoint,
    // padrão japonês (decisão Gustavo) — nunca erro de língua
    // explícita para quem não escolheu nada.
    if(neuralOn&&!$('lingua-origem')?.value){const herdada=[...savedCheckpointMeta.values()].map(m=>m?.sourceLanguage).find(Boolean)||'';
      if(herdada&&$('lingua-origem'))$('lingua-origem').value=herdada;
      logUnified('stage',{what:`retomar_inicio source_lang=${herdada} target_lang=${languages[0]||''} metodo=${$('metodo-traducao')?.value||'neural'} herdado=${herdada?'checkpoint':'detectar'}`});}
    else if(neuralOn)logUnified('stage',{what:`retomar_inicio source_lang=${$('lingua-origem')?.value||''} target_lang=${languages[0]||''} metodo=${$('metodo-traducao')?.value||'hybrid'}`});
    const allowNoKey = (neuralOn||!!$('estacao-espacial')?.checked||localOn) && !keys.length; // botao unico NLLB: livro, texto, legenda e manga sem chave
    let problem = validateBasic({ bookName: book?.name || '', key, allowNoKey }) || validateKeys(keys, { allowNoKey });
    if (!problem && !languages.length) problem = 'Marque pelo menos uma língua.';
    if (!problem && languages.length > 10 && !confirm(`São ${languages.length} línguas: o documento ${languages.length} vezes, gasto na sua chave. Continuar?`)) { say('Não traduzi nada. Desmarca línguas ou confirma quando quiser.'); return; }
    $('erro').className = problem ? 'on' : '';
    $('erro').textContent = problem;
    if (problem) { naoComecou(problem); if (!book) { try { $('livro')?.click(); } catch {} } return; } // #192: sem arquivo, abre o seletor em vez de só errar // resumeMode fica: corrigiu a chave, Retomar continua valendo
    // G2: identidade de amostra antes de qualquer gasto. Sem
    // identidade não cai na chave legada (fundiria livros).
    const contentIds = new Map();
    for (const file of files) {
      const contentId = await sampleContentId(file);
      if (!contentId) { const msg = 'Não consegui conferir a identidade deste arquivo neste navegador — parei antes de gastar, para não misturar com outro livro de mesmo nome e tamanho. Nada foi apagado.'; naoComecou(msg); return; }
      contentIds.set(file, contentId);
    }
    const jobKeyFor = (file, language) => identifiedJobKey(file, language, contentIds.get(file));
    const adotarCopiaGuardado = async (de, para) => {
      savedParts.set(para, mergeSavedParts(savedParts.get(de) || [], savedParts.get(para) || []));
      if (savedCheckpointMeta.has(de) && !savedCheckpointMeta.has(para)) savedCheckpointMeta.set(para, { ...savedCheckpointMeta.get(de) });
      if (savedPendingRepair.has(de)) savedPendingRepair.set(para, [...savedPendingRepair.get(de)]);
      if (savedSuspectParts.has(de)) savedSuspectParts.set(para, [...savedSuspectParts.get(de)]);
      if (savedUncertain.has(de)) savedUncertain.set(para, [...savedUncertain.get(de)]);
      await writeCheckpointRecords([para]).catch(() => {});
    };
    for (const language of languages) for (const file of files) {
      const jobKey = jobKeyFor(file, language), legacyKey = stableJobKey(file, language);
      const renomeado = renamedCheckpointCandidates(savedParts,
        { jobKey, contentId: contentIds.get(file), language, size: file.size })[0];
      if (renomeado) {
        const usar = confirm(`Achei ${renomeado.novas} parte(s) prontas do mesmo conteúdo com outro nome, para esta língua. Usar uma cópia aqui, sem regastar? O guardado antigo fica intacto de qualquer jeito.`);
        if (usar) {
          await adotarCopiaGuardado(renomeado.k, jobKey);
          say('Cópia do guardado do mesmo conteúdo adotada; o guardado antigo continua guardado, sem apagar.');
        } else say('Guardado do mesmo conteúdo com outro nome ficou intacto; nada foi fundido.');
      }
      const identifiedReady = savedPartsInfo(savedParts.get(jobKey) || []).parts;
      const legacyKeys = [...savedParts.keys()].filter(k => !parseJobKeyIdentity(k) && (k === legacyKey || k.startsWith(legacyKey + '|')));
      const legacyBest = legacyKeys.map(k => ({ k, ready: savedPartsInfo(savedParts.get(k) || []).parts })).sort((a,b)=>b.ready-a.ready)[0];
      const decision = legacyCheckpointDecision({ identifiedReady, legacyReady: legacyBest?.ready || 0, identity: contentIds.get(file) });
      if (decision.action === 'perguntar-copia' && legacyBest) {
        const usar = confirm(`Achei um guardado antigo sem identidade: ${legacyBest.ready} parte(s) prontas para um arquivo com este nome e tamanho. Pode ser este livro ou outro. Usar uma cópia dele aqui? O guardado antigo fica intacto de qualquer jeito.`);
        if (usar) {
          await adotarCopiaGuardado(legacyBest.k, jobKey);
          say('Cópia do guardado antigo adotada nesta identidade; o antigo continua guardado, sem apagar.');
        } else say('Guardado antigo sem identidade ficou intacto; este livro começa pela identidade dele.');
      } else if (decision.action === 'usar-identificado' && legacyBest?.ready) {
        say('Este livro já tem guardado com identidade; o guardado antigo sem identidade ficou intacto, sem fundir.');
      }
    }
    { const restrito = missionOn || !!$('ia-labs-restrito')?.checked || !!$('estacao-espacial')?.checked || localOn;
      const avisoGemini = geminiFreeTierWarning(keys, { restricted: restrito });
      if (avisoGemini && !window.__trGeminiFreeTierAvisado && !confirm(avisoGemini)) { say('Não enviei nada. Livro restrito/local não sai do aparelho; ou troca a chave/empresa e aperta Traduzir de novo.'); paintRetomar(); return; } if (avisoGemini) window.__trGeminiFreeTierAvisado = true; }
    if (!resumeMode && (savedInfoNow().parts || uncertainNow().length)) {
      const unc = uncertainNow();
      if (unc.length && !confirm(`Parte(s) ${unc.join(', ')} estavam em voo quando a aba fechou: podem já ter sido cobradas. Retomar reenvia só o que falta. Continuar?`)) return;
      resumeMode = true; // mesmo botão retoma; zero só via Apagar guardado
    }
    for (const language of languages) for (const file of files) {
      const jobKey = jobKeyFor(file, language), meta = savedCheckpointMeta.get(jobKey);
      const saved = savedParts.get(jobKey) || [], ready = savedPartsInfo(saved).parts;
      if (!ready) continue; // vazio legítimo não trava
      // Meta ausente não pula: total derivável do checkpoint ou do
      // array com placeholders; subset ambíguo deriva a divisão no
      // runOne (extração local) antes de IA Labs/OCR/gasto.
      const totalParts = meta?.totalParts || (saved.length > ready ? saved.length : 0);
      if (!totalParts && !meta?.readyParts) continue;
      const plan = resumeStateDecision({ saved,
        totalParts: totalParts || meta?.readyParts || saved.length,
        totalPages: meta?.totalPages || 0, expectedReadyParts: meta?.readyParts || 0,
        expectedReadyPages: meta?.readyPages || 0, pendingRepair: savedPendingRepair.get(jobKey) || [], legitEmpty: meta?.legitEmpty || [] });
      if (plan.blocked) { naoComecou(plan.message); return; }
      if (plan.pageDivergence) { logUnified('checkpoint-page-divergence', {
        markerPages:plan.markerPages,coveragePages:plan.coveragePages,
        expectedPages:plan.expectedReadyPages,suspectParts:plan.suspectParts.length });
        say(plan.message); }
      const usoDecisao = usageUnknownDecision(meta || {});
      if (usoDecisao.needsReconcile) {
        const colado = prompt(usoDecisao.message + ' Cole o total reconciliado em tokens, deixe vazio pra continuar cego, ou Cancelar pra parar.');
        if (colado === null) { say('Parei pra conciliar o usage desconhecido — nada foi gasto agora.'); paintRetomar(); return; }
        const reconciliado = Number(String(colado).replace(/[^0-9]/g, ''));
        if (reconciliado > 0) meta.usageReconciledTokens = (meta.usageReconciledTokens || 0) + reconciliado;
        meta.usageUnknown = 0; // reconciliado ou continuar cego avisado
      }
    }
    let localConfirmed=false;
    if(localOn&&!missionOn&&!$('ia-labs-restrito')?.checked){
      const m=await import('./modelo-local.js?v=1.2.172');
      localConfirmed=confirm(m.textoConfirmacaoDownload($('modelo-local-escolhido')?.value || localModelIdState));
      if(!localConfirmed){say('Modelo local cancelado — nada baixado, nada traduzido.');return;}
    }
    // outra aba: lock recusa 2ª rodada
    // #163: fechamento mediu 17-19s no campo; teto antigo 15s
    // devolvia erro e exigia novo toque. Mesma aba fechando espera
    // ate 120s com relogio visivel; outra aba segue recusada.
    const fechandoDesde = Date.now();
    const relogioFechamento = activeRunLockRelease ? setInterval(() => {
      try { $('etapa').textContent = 'Fechando a rodada anterior…';
        $('detalhe').textContent = fechamentoRetomarTexto((Date.now()-fechandoDesde)/1000); } catch {}
    }, 1000) : null;
    const releaseRunLock = await acquireRunLock(navigator.locks, 'tradutor-rodada', { waitMs: activeRunLockRelease ? 120000 : 0 })
      .finally(() => { if (relogioFechamento) clearInterval(relogioFechamento); });
    if (!releaseRunLock) {
      // P-LOCK reparo: Parar libera a tela, mas a rodada anterior
      // ainda fecha/grava; Retomar só-reparo espera ela soltar o
      // lock — não é outra aba e não gasta em dobro.
      naoComecou(activeRunLockRelease
        ? 'A rodada anterior passou de 120s fechando e guardando o reparo pendente — nada foi gasto agora; relata no ticket se continuar assim.'
        : term?.termLang(uiLangNow()) === 'en'
        ? 'Another tab is already translating on this device — I did not start a second run (it would spend your key twice). Finish or stop there first.'
        : 'Outra aba já está traduzindo neste aparelho — fecha as outras abas do Tradutor ou para lá primeiro. Não comecei uma segunda rodada (gastaria sua chave em dobro).');
      return;
    }
    activeRunLockRelease = releaseRunLock;
    resumeMode = false;
    faseClique = 'rodando'; running = true; travarMotores(true);window.__trTabId=window.__trTabId||crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
    try{localStorage.setItem('tradutor-rodada-ativa',JSON.stringify({id:window.__trTabId,at:Date.now()}))}catch{}
    $('traduzir').disabled = false;
    $('traduzir').textContent = term?.termLang(uiLangNow()) === 'en' ? '⏸ Stop — finished parts are saved' : '⏸ Parar — o pronto fica guardado';
    $('traduzir').setAttribute('aria-label', term?.termLang(uiLangNow()) === 'en' ? 'Stop translating; finished parts stay saved' : 'Parar a tradução; o pronto fica guardado');
    const guardado = savedInfoNow();
    if (guardado.parts) say(resumeLine(guardado));
    $('baixar').className = '';
    $('progresso').hidden = false;
    $('progresso').className = 'bolha on';
    if ($('tirar-aviso-guardado')) $('tirar-aviso-guardado').hidden = true;
    controller = new AbortController();
    const myController = controller;
    contadoresSessao.tentativasTotais = 0; contadoresSessao.erros429 = 0; contadoresSessao.erros5xx = 0; // LIC-263 rodada nova (incl. Retomar) não herda contador do projeto anterior
    tracker?.reset(); auditLogged.clear(); streamLogged.clear(); dispatchInfo.clear(); watchdogLogged.clear(); inflightApi.clear();
    markBreath('prepare', 0, files.length * languages.length, true);
    wakeGuard.start().catch(() => {}); // tela acesa na rodada (fallback dito no log)
    logUnified('progress', { what: 'início da rodada / run started' });
    provarGpuThreads().catch(() => {}); // prova no log, nao bloqueia
    logUnified('run-header', { what: APP_VERSION, cores: navigator.hardwareConcurrency || 0,
      memGB: navigator.deviceMemory || 0, online: navigator.onLine ? 1 : 0,
      heapMB: performance.memory?.usedJSHeapSize ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      vis: document.visibilityState, nucleo: nucleoV2 ? 1 : 0, logdiag: LOG_DIAG ? 1 : 0, tokenbase: TOKEN_BASE ? 1 : 0,
      display: matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'aba',
      guardadoPartes: savedInfoNow().parts, guardadoPaginas: savedInfoNow().pages,
      reparoPendentes: [...savedPendingRepair.values()].flat().length,
      apagadoPartes: apagadoNestaSessao.parts }); // 1.1.194/195 faixas+flags, sem nome/chave
    preview.showWaiting();
    // 1.1.77: pede armazenamento persistente ao começar a
    // traduzir (não na abertura): navegador pode limpar o
    // guardado; resultado dito no log, nunca prometido.
    if (!missionOn) Promise.resolve(navigator.storage?.persist?.())
      .then(() => refreshStoragePersistedState())
      .then(persisted => logUnified('storage-persist', { persisted }))
      .catch(() => logUnified('storage-persist', { persisted: null }));
    else refreshStoragePersistedState();
    { const firstBook = files.find(f => detectKind(f.name) === 'livro');
      if (firstBook) preview.setFile(firstBook); } // p.1 pinta durante o preparo, sem branco calado
    const startedAt = Date.now();
    let estTotal = estimateBreakdown(
      files.map(f => ({ name: f.name, chars: charsByFile.get(f) || 0 })), languages.length).total;
    let jobIndex = 0, jobTotal = 1, previewShown = false, loadedApi = null, lastStage = '', prepWhat = '', esperaLogAt = 0;
    // 1.1.170: semeia barra com guardado antes de reextrair.
    const resumeSeed = resumeProgress(languages.flatMap(language =>
      files.map(file => savedParts.get(jobKeyFor(file, language)) || [])));
    progressSanitizeStats.runBase=progressSanitizeStats.count;
    let barMax = pctSafe(resumeSeed.bar); let gateReady=false; // autoridade gate.js, pct não decide
    if (resumeSeed.done) {
      for (const language of languages) for (const file of files) {
        const jobKey = jobKeyFor(file, language), saved = savedParts.get(jobKey) || [];
        if (!saved.length) continue;
        tracker?.setJob(jobKey, { label: language, total: saved.length });
        tracker?.markDone(jobKey, saved.map((t, i) =>
          String(t || '').replace(/<!--[^>]*-->/g, '').trim() ? i + 1 : 0).filter(Boolean));
      }
      logUnified('progress', { what: barMax + '% · retomando: ' + resumeSeed.done +
        ' de ' + resumeSeed.total + ' parte(s) já guardadas' });
      try { $('barra').value = pctSafe(barMax); } catch {}
    }
    lastProgressAt = Date.now();
    const paintEta = (waited = 0) => {
      if (!term || !tracker) return;
      const lang = uiLangNow(), L = term.STR[term.termLang(lang)];
      const snap = tracker.global();
      const label = snap.total ? L.progress(barMax, snap.done, snap.total)
        : L.progressNoParts(barMax);
      logBox?.setProgress(label + (waited >= 5 ? ' · ' + (inflightApi.size ? L.waitingAi(waited, inflightWho()) : /modelo-local|motor local|visao|visão/i.test(prepWhat) ? `motor local trabalhando neste aparelho há ${waited}s` : L.preparing(waited)) : '') +
        (snap.inflight ? ' · ' + L.keysFlying(snap.inflight) : ''));
      const live = liveEta({ startedAt, pct: barMax, totalTokens: estTotal, done: snap.done, totalParts: snap.total,
        repairPending: currentProject?.pendingRepair?.length || [...savedPendingRepair.values()].flat().length });
      logBox?.setEta(term.etaText(lang, snap) + ' · ' + L.elapsed(term.fmtDur(live.elapsed)) +
        (estTotal[1] ? ' · ' + L.spent(faixa(live.spent), faixa(live.remaining)) : ''));
    };
    const heartbeat = setInterval(() => { if (!controleGeracao.aceitaResultado(tokenRodada)) { clearInterval(heartbeat); return; } if (running){breath.flush();try{localStorage.setItem('tradutor-rodada-ativa',JSON.stringify({id:window.__trTabId,at:Date.now()}))}catch{}} const waited = Math.round((Date.now() - lastProgressAt) / 1000);
      if (!running || waited < 5) return;
      paintEta(waited);
      try { $('detalhe').textContent = esperaEtapaTexto(prepWhat, waited); } catch {}
      if (recordingOn() && deveRegistrarEsperaTicket(waited, Date.now(), esperaLogAt)) { esperaLogAt = Date.now(); try { recorder.record({type:'stage',label:esperaTicketTexto(prepWhat,waited)}); } catch {} }
      if (waited >= 10) { const first = [...inflightApi.values()][0];
        if (first) logUnified('waiting', { seconds: waited, what: prepWhat, ...first });
        else if(/modelo-local|motor local/i.test(prepWhat))
          logUnified('waiting',{seconds:waited,what:prepWhat,provider:'local',model:'qwen3'});
        else { logUnified('preparing', { seconds: waited, what: prepWhat, heapMB: performance.memory?.usedJSHeapSize ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, vis: document.visibilityState });
        if (LOG_DIAG && waited % 30 < 5) logUnified('diag', { what: diagBlock({ version: APP_VERSION, nucleo: nucleoV2 ? 1 : 0, logdiag: 1, persisted: storagePersistedState, phase: window.__TR_FASE || 'preparo', elapsedSec: waited, timeoutSec: 60, ultSinalSec: waited, pending: inflightApi.size, fichinhas: inflightApi.size }) }); } }
      for (const ip of tracker?.inflightParts() || []) {
        const secs = Math.round((Date.now() - ip.startedAt) / 1000), k = ip.jobId + '|' + ip.part;
        if (secs > 120 && !watchdogLogged.has(k)) { watchdogLogged.add(k);
          logUnified('watchdog', { part: ip.part, total: ip.total, seconds: secs, ...dispatchInfo.get(k) });
          say(term?.termLang(uiLangNow()) === 'en'
            ? `Part ${ip.part} waiting ${secs}s — tap Stop now, then Resume to rotate key/provider. Finished parts are saved.`
            : `Parte ${ip.part} esperando há ${secs}s — toca Parar agora e depois Retomar pra girar chave/provedor. O pronto está guardado.`); }
      }
      if (waited >= 20 && term) { const L = term.STR[term.termLang(uiLangNow())];
        say(inflightApi.size ? `${L.translating} ${L.waitingAi(waited, inflightWho())}. ${missionOn ? L.missionWait : L.notStuck}` : /modelo-local|motor local|visao|visão/i.test(prepWhat) ? `motor local trabalhando neste aparelho há ${waited}s.` : `${L.preparing(waited)}.`); } }, 5000);
    const onStage=(stage,pctIn=0,detail='',optsStage={})=>{if(!controleGeracao.aceitaResultado(tokenRodada))return;let stageNovo=false;try{const pct=pctSafe(pctIn,'estagio'); lastProgressAt = Date.now(); if(stage && !/^parado\.?$/i.test(String(stage).trim())) ultimaEtapaAtiva=String(stage).slice(0,120);
      // onStage inteiro em try.
      let stageShown = stage, detailShown = detail;
      const stageKey = stageDedupeKey(stage, detail);
      stageNovo = stageNeedsPersist(lastStage, stageKey);
      if (stageNovo) lastStage = stageKey;
      breathFromStage(stage, detail);
      const lang = uiLangNow();
      const snap = tracker ? tracker.global() : { frac: null };
      let barPct = Math.round((jobIndex + pct / 100) / jobTotal * 100);
      if (optsStage.barraDireta) barPct = pct; // manga/final: % ja e faixa da fase
      else if (term) barPct = term.weightedBar({ extractFrac: Math.min(1, pct / 18),
        translateFrac: snap.frac, qaFrac: pct >= 92 ? (pct - 92) / 4 : 0, done: pct >= 100 && jobIndex >= jobTotal - 1 });
      barMax=pct>=100&&jobIndex>=jobTotal-1?100:Math.max(pctSafe(barMax),Math.min(99,pctSafe(barPct,'estagio')));
      barMax=controleGeracao.progressoMonotonico(tokenRodada,pct>=100?'pronto':pct>=95?'diagramando':pct>=91?'reparo':pct>=18?'traducao':'extracao',barMax)??barMax; // fase tardia nao derruba a barra (18/91)
      stageShown = term ? term.stageLabel(lang, stage) : stage;
      detailShown = term ? term.detailLabel(lang, detail) : detail;
      const tela = gateScreen({ stage: stageShown, detail: detailShown, pct: barMax, ready: gateReady });
      stageShown = tela.etapa; detailShown = tela.detalhe; barMax = tela.barra;
      $('etapa').textContent = stageShown;
      $('detalhe').textContent = detailShown;
      try { const card=$('progresso'); card?.classList.toggle('pronto-visual', tela.prontoVisual); card?.classList.toggle('export-ready', tela.prontoVisual); card?.classList.toggle('export-blocked', !tela.prontoVisual); card?.setAttribute('data-export-ready', tela.prontoVisual ? '1' : '0'); } catch {}
      prepWhat = stageShown + (detailShown ? ' — ' + detailShown : ''); try { window.__TR_FASE = term?.faseLog ? term.faseLog(stageShown) : 'preparo'; } catch {}
      try { $('barra').value = pctSafe(barMax); } catch {}
      logBox?.setStage(stage, detail); try{preview.stage(stageShown)}catch{}
      if (stageNovo) {
        logUnified('stage', { what: stageShown + (detailShown ? ' — ' + detailShown : '') });
        logUnified('progress', { what: barMax + '% · ' + stageShown }); }
      paintEta(0);
      if (stageNovo) say(stageShown + (detailShown ? ' ' + detailShown : ''));
      } catch (e) { try { logUnified('pintura-erro', { code: 'onstage' }); } catch {} }
      try { if (stageNovo) { persistParts(false)?.catch?.(()=>{});
        // Ticket #197: persistParts grava checkpoint, mas etapa/
        // detalhe do form só salvavam em scroll/pagehide — morte
        // súbita na página 43 reabriu guardado com detalhe da
        // página 1. saveProgress tem throttle trailing de 2s e
        // formNow lê a tela fresca na execução.
        saveProgress(); } } catch {} // countdown não grava a cada segundo
    };
    try {
      onStage('Carregando o motor…', 2);
      const api = loadedApi = await import('./api.js?v=1.2.172');
      let glossary = savedGlossary;
      if (trainingFiles.length) {
        const lists = [], scannedZero = []; var scannedZeroCount = 0;
        for (let i = 0; i < trainingFiles.length; i++) {
          const f = trainingFiles[i];
          onStage(`Carga ${i + 1} de ${trainingFiles.length}: “${f.name}”`, 2 + i / trainingFiles.length * 8);
          let terms = missionOn ? null : usableCachedTraining(await idbOp('readonly', store => store.get(trainingCacheKey(f))).catch(()=>null));
          if (terms) {
            onStage(`Carga ${i + 1} de ${trainingFiles.length} já lida antes: ${terms.length} termo(s) guardados de “${f.name}”`, 2 + (i + 1) / trainingFiles.length * 8);
          } else { terms = await glossaryFromTraining(api, f,
            (s, frac = 0) => onStage(`Carga ${i + 1} de ${trainingFiles.length} — ${s}`,
              2 + (i + Math.min(1, frac || 0)) / trainingFiles.length * 8),
            { ocrLocal: $('ocr-local').checked, signal: controller.signal });
          if (terms.length || !terms.trainingScan?.scanned) idbOp('readwrite', store => store.put({ terms:[...terms], scan:terms.trainingScan||null }, trainingCacheKey(f))).catch(()=>{});
          }
          lists.push(terms);
          if (terms.trainingScan?.scanned && !terms.length) { scannedZero.push(f.name); scannedZeroCount++; }
          onStage(`Carga ${i + 1} de ${trainingFiles.length} lida: ${terms.length} termo(s) de “${f.name}”`,
            2 + (i + 1) / trainingFiles.length * 8,
            terms.trainingScan?.scanned
              ? `escaneada sem camada de texto (${terms.trainingScan.totalPages} páginas${terms.trainingScan.stoppedEarly ? ', parei de ler na página ' + terms.trainingScan.pages : ''}${terms.trainingScan.ocrPages ? ', OCR nas últimas ' + terms.trainingScan.ocrPages : ''})`
              : '');
        }
        glossary = glossaryWithSaved(mergeGlossaries(lists).slice(0, GLOSSARY_MAX_TERMS), savedGlossary); if (glossary===savedGlossary && glossary.length) say(`Releitura da carga deu 0 termos; usando os ${glossary.length} termo(s) guardados neste aparelho. / Re-reading gave 0 terms; using the ${glossary.length} saved term(s).`);
        if (scannedZero.length && !glossary.length) {
  // ver diario.
          const uiLang = document.documentElement.lang || localStorage.getItem('tradutor-idioma') || navigator.language || 'pt';
          // 1.1.51: modal simples (um botão principal), sem confirm()
          // técnico. Fallback confirm só se o terminal não carregou.
          logUnified('stage', { what: 'referência escaneada sem termos: perguntando / scanned reference, asking' });
          const okScanned = term?.askScannedTerms
            ? await term.askScannedTerms({ lang: uiLang, count: scannedZero.length,
                sworn: $('juramentado').checked })
            : confirm(trainingScanWarning(scannedZero,
                { sworn: $('juramentado').checked, lang: uiLang, glossaryTerms: 0 }));
          if (!okScanned) { logError('parou na referência escaneada / stopped at scanned reference');
            throw new Error('Você parou pra trocar o arquivo de referência — nada gasto. Liga “OCR local” no Avançado ou adiciona um glossário (.csv/.txt) e aperta Traduzir de novo. / You stopped to change the reference file — nothing spent. Turn on “Local OCR” in Advanced or add a glossary (.csv/.txt) and press Translate again.'); }
          logUnified('stage', { what: 'continuou sem os termos da referência escaneada / continued without scanned terms' });
          say('Continuando sem esses termos, por sua escolha. / Continuing without these terms, by your choice.');
        } else if (scannedZero.length) {
          const uiLang = document.documentElement.lang || localStorage.getItem('tradutor-idioma') || navigator.language || 'pt';
          say(trainingScanWarning(scannedZero, { lang: uiLang, glossaryTerms: glossary.length }));
        } else if (!glossary.length)
          say('Carga lida em partes, sem travar — mas nenhum glossário pronto foi achado nela (livro de referência sem lista de termos). Traduzo sem termos travados; se tiver um glossário CSV/TBX, adiciona ele na carga.');
      }
      if ($('juramentado').checked && !glossary.length && !(typeof scannedZeroCount !== 'undefined' && scannedZeroCount)) {
        if (!confirm('Tradução juramentada marcada, mas nenhum termo de glossário foi carregado (sem carga ou carga sem lista de termos). Termo exato vai depender só da IA, sem glossário mandando. Continuar assim? Cancelar = adicionar referência/glossário e tentar de novo.'))
          throw new Error('Juramentada sem glossário — nada gasto. Adiciona a referência (livro anterior/glossário) e aperta Traduzir de novo.');
      }
      savedGlossary = glossary;
      // Ponte casos: termo só na língua do caso; IA não promove.
      try {
        const cf = await import('./casos-falante.js?v=1.2.172');
        const stored = JSON.parse(localStorage.getItem(cf.REVIEWED_GLOSSARY_KEY) || '[]');
        const mine = chosenLanguages().flatMap(l => cf.reviewedEntriesForLanguage(stored, l));
        if (mine.length) {
          const before = glossary.length;
          glossary = cf.mergeReviewedGlossary(glossary, mine).slice(0, GLOSSARY_MAX_TERMS);
          if (glossary.length > before) {
            say(`${glossary.length - before} termo(s) revisado(s) por falante entraram do aparelho (procedência guardada).`);
            logUnified('stage', { what: 'casos-revisados ' + (glossary.length - before) });
          }
        }
      } catch {}
      // Auto-referência depois da referência da pessoa.
      let selfTerms = 0;
      if ($('auto-referencia')?.checked === true) {
        const lists = [];
        onStage('Preparando neste aparelho…', 11, 'lendo o original como referência — nenhuma chamada de IA ainda');
        for (const f of files) {
          const kind = detectKind(f.name);
          try {
            if (kind === 'livro') {
              let shownAt = 0, shownPage = 0;
              const doc = extractedFor === f && extracted?.pages ? extracted : null;
              if (doc?.pages) { const tSelf = performance.now();
                lists.push(await selfReferenceTermsAsync(api, doc.pages, f.name,
                (done, total) => onStage('Termos do próprio original…', 14,
                  `página ${done} de ${total} — nenhuma chamada de IA ainda`)));
                logUnified('extract-timing', { what: 'auto-referencia/pre-estudo',
                  ms: performance.now() - tSelf, pages: doc.pages.length }); }
            } else if (kind === 'texto' && f.size <= 20 * 1048576) {
              lists.push(selfReferenceTerms(api, [await f.text()], f.name));
            }
          } catch (e) { if (e?.code === 'aborted' || e?.code === 'auto-pausa-aparelho' || controller.signal.aborted) throw e; }
        }
        const self = mergeGlossaries(lists);
        if (self.length) { selfTerms = self.length;
          glossary = mergeGlossaries([glossary, self]).slice(0, GLOSSARY_MAX_TERMS);
          onStage('Original como referência de si mesmo', 14,
            `${selfTerms} termo(s) do próprio arquivo (procedência marcada; referência sua manda)`);
          logUnified('stage', { what: 'self-reference ' + selfTerms }); }
      }
      const { provider, apiKey: cleanKey, endpoint, alternates, keyPool, concurrency, aimdStart, model, projectId } = keyOptions(keys);
      const runOne = async (language, book, jobFiles, jobKey = '') => {
        const kind = detectKind(book.name);
        const base = book.name.replace(/\.[^.]+$/, '');
        let doc = extractedFor === book ? extracted : null;
        if (kind === 'livro' && !doc && extractingMap.has(book)) {
          let shownAt = 0, shownPage = 0;
          try { doc = await extractBookOnce(book, p => {
            const now = Date.now();
            const done = p.done ?? p.page;
            if (done !== p.total && done - shownPage < 5 && now - shownAt < 2000) return;
            shownAt = now; shownPage = done;
            onStage('Extraindo o texto do livro…',
              Math.round(done / Math.max(1, p.total) * 15),
              `Página ${done} de ${p.total} (${Math.round(done / Math.max(1,p.total) * 100)}% da leitura)`); }); } catch {}
        }
        // Meta ausente não pula resumeState: divisão derivada da
        // extração local (sem OCR/gasto) antes de IA Labs/comparação.
        let resumeOnlyRepair=false;
        if (kind === 'livro' && doc?.pages?.length) {
          const saved=savedParts.get(jobKey)||[];
          if (savedPartsInfo(saved).parts) {
            const provisional=api.createProject?.({pages:doc.pages,glossary:[],pdfName:book.name});
            const meta=savedCheckpointMeta.get(jobKey);
            const plan=resumeStateDecision({saved,
              totalParts:provisional?.parts?.length||meta?.totalParts||saved.length,
              totalPages:doc.pages.length,projectParts:provisional?.parts||[],
              expectedReadyParts:meta?.readyParts||0,
              expectedReadyPages:meta?.readyPages||0,
              pendingRepair:savedPendingRepair.get(jobKey)||[],
              suspectParts:savedSuspectParts.get(jobKey)||[],
              legitEmpty:meta?.legitEmpty||[]});
            if(plan.blocked)throw new Error(plan.message);
            if(plan.suspectParts.length)savedSuspectParts.set(jobKey,plan.suspectParts);
            resumeOnlyRepair=plan.onlyRepair;
            if(resumeOnlyRepair)onStage('Continuando de onde parou…',92,
              plan.message+' Sem IA Labs, sem comparação e sem OCR.');
            else if(plan.pageDivergence)onStage('Continuando de onde parou…',18,plan.message);
          }
        }
        if (kind === 'livro' && doc?.pages && scannedMajority(doc.pages) && !resumeOnlyRepair) {
          // 1.1.151 auditoria: rota limpa sem DOM (iaModeOverride) e
          // erro da IA Labs dito na tela/log, nunca engolido calado.
          const restrictedNow = missionOn || !!$('ia-labs-restrito')?.checked
            || !!$('estacao-espacial')?.checked;
          const labs = await import('./ia-labs-documentos.js?v=1.2.172');
          const resRoute = await runAutoOcrRoute({
            doc, book,
            restricted: restrictedNow, mission: missionOn, localOnly: restrictedNow,
            hasGeminiKey: allKeyRaws().some(k => labs.parseGeminiKey(k)),
            ocrLocal: !!$('ocr-local')?.checked,
            scannedMajorityFn: scannedMajority,
            signal: controller.signal,
            onStage, logUnified, say,
            extractIaLabs: async b => {
              extracted = extractedFor = null;
              extractingMap.delete(b);
              return extractBookOnce(b, p => onStage('Lendo o escaneado automaticamente…',
                Math.round((p.done ?? p.page) / Math.max(1, p.total) * 15),
                `Página ${p.done ?? p.page} de ${p.total}`), { iaModeOverride: 'gemini' });
            }
          });
          doc = resRoute.doc;
        }
        if (kind === 'livro') {
          preview.setFile(book);
          let runKeys = keys;
          if ($('comparar-ias')?.checked && doc?.pages && !resumeOnlyRepair) {
            const restrictedNow = missionOn || !!$('ia-labs-restrito')?.checked || !!$('estacao-espacial')?.checked;
            try {
              const cmp = await import('./comparador-ias.js?v=1.2.172');
              const sample = cmp.sampleFromPages(doc.pages);
              const candidates = compareCandidates().filter(c => compareSelected.has(c.id));
              const res = await cmp.runComparison({ candidates, sample, glossary, targetLanguage: language,
                restricted: restrictedNow, mission: missionOn, localOnly: restrictedNow,
                confirmFn: confirm, qaFn: api.qaTranslation,
                onStage: t => onStage(t, 17, 'amostra curta — livro todo ainda não gastou'),
                callCandidate: (candidate, smp) => api.translateWithProvider(api.providerCallOptions(
                  { provider: candidate.provider, apiKey: candidate.entry.apiKey, endpoint: candidate.entry.endpoint,
                    model: candidate.model, projectId: candidate.entry.projectId, poolIndex: candidate.keyIndex,
                    signal: controller.signal, restricted: restrictedNow }, null,
                  api.buildPrompt({ start: smp.start, end: smp.end, source: smp.source }, glossary,
                    { targetLanguage: language, sworn: $('juramentado').checked }))) });
              if (res.reason) say(res.reason);
              if (res.results?.some(r => r.ok)) {
                const winner = await chooseComparisonWinner(res.results);
                if (winner) {
                  compareWinner = winner; setModelChoice({ provider: winner.provider, model: winner.model });
                  const sel = $('modelo-escolhido');
                  if (sel && [...sel.options].some(o => o.value === winner.provider + '|' + winner.model))
                    sel.value = winner.provider + '|' + winner.model;
                  const entries = collectKeys(allKeyRaws());
                  const winEntry = { ...entries[winner.keyIndex], model: winner.model };
                  runKeys = [winEntry, ...entries.filter((_, i) => i !== winner.keyIndex)];
                  onStage('IA vencedora: ' + winner.label, 17,
                    'Traduzindo o livro uma vez com ela; leitura/redesenho VLM também usa ela quando der');
                }
              }
            } catch (e) { if (e?.code === 'aborted' || e?.code === 'auto-pausa-aparelho' || controller.signal.aborted) throw e;
              say('Comparação falhou (' + (e?.message || e) + '); seguindo no padrão sem regastar.'); }
          }
          const out = await translateBasic(api,
            { book, training: null, key, keys: runKeys, language, sourceLanguage: $('lingua-origem')?.value || '', translationEngine: $('metodo-traducao')?.value || 'neural', sworn: $('juramentado').checked, diplomatic: $('diplomatico').checked, ocrLocal: $('ocr-local').checked, spaceStation: $('estacao-espacial')?.checked, localModelId: localOn?($('modelo-local-escolhido')?.value||localModelIdState):null, localRestricted: missionOn||!!$('ia-labs-restrito')?.checked, localConfirmed, missionOn, consensus: $('consenso')?.checked, pivot: $('pivo')?.checked, enterprise: $('enterprise')?.checked, deferPdf: true, focusPage: Number($('pagina-foco')?.value) || undefined, doc: doc?.pages ? doc : null, glossary,
              preTranslations: savedParts.get(jobKey),
              expectedReadyParts: savedCheckpointMeta.get(jobKey)?.readyParts || 0,
              expectedReadyPages: savedCheckpointMeta.get(jobKey)?.readyPages || 0,
              pendingRepair: savedPendingRepair.get(jobKey) || [],
              suspectParts: savedSuspectParts.get(jobKey) || [],
              legitEmpty: savedCheckpointMeta.get(jobKey)?.legitEmpty || [],
              negativeMemory: savedCheckpointMeta.get(jobKey)?.negativeMemory || [] },
            { onStage, signal: controller.signal, translationCache: sessionCache,
              ocrCache: missionOn ? null : wrapOcrCacheWithStats({
                get: page => idbOp('readonly', store => store.get('ocr-local:' + jobKey + ':' + page)).catch(() => null),
                set: (page, text) => idbOp('readwrite', store => store.put(text, 'ocr-local:' + jobKey + ':' + page)).catch(erro => logUnified('ocr-cache-falhou', { page, erro: String(erro?.name || erro).slice(0, 80) })), // 1.1.224 Nemotron: falha de cache visível, sem identificador
              }, {
                onHit: (_page, hits) => { if (hits === 1) say('Retomando scan: pulando página já guardada neste aparelho.'); }
              }),
              onPreview: e => preview.event(e),
              onCheckpoint: async (project, snap) => { await persistParts(true); paintRetomar();
                logUnified('checkpoint-lote', { batch: snap.batch, batches: snap.batches, missing: snap.missingParts.length, mission: missionOn }); },
              onEvent: e => feedEvent(e, jobKey),
              onProject: project => { currentProject = project; currentJobKey = jobKey;
                if (window.__trBoundaryJob !== jobKey) { window.__trBoundaryJob = jobKey;
                  logUnified('run-header', { what: APP_VERSION, job: hashJobKey(jobKey) }); } // LIC-263 fronteira do job no log
                const chars = project.parts.reduce((n, x) => n + String(x.source || '').length, 0);
                if (chars > 0) estTotal = estimateTokens(chars, languages.length,
                  { parts: project.parts.length }).total;
                tracker?.setJob(jobKey, { label: language, total: project.parts.length,
                  weights: project.parts.map(x => String(x.source || '').length) });
                tracker?.markDone(jobKey, project.parts.map((x, i) => x.translation ? i + 1 : 0).filter(Boolean)); },
              onPartDone:project=>{const f=!previewShown&&project?.parts?.find(x=>x.translation);
                if(f)previewShown=true;
                persistParts(false).then(()=>{paintRetomar();logUnified('checkpoint',{parts:savedInfoNow().parts,mission:missionOn});
                  say((missionOn?'Guardado só nesta aba (Modo Missão não grava): fechar perde. ':'Guardei: '+savedInfoNow().pages+' página(s) prontas. Parar ou fechar não perde.')+
                    (f?' Prévia: “'+f.translation.replace(/<!--[^>]*-->/g,'').trim().replace(/\s+/g,' ').slice(0,160)+'…”':''));})
                .catch(()=>{logUnified('checkpoint-falhou',{parts:savedInfoNow().parts});
                  say('Parte pronta, mas NÃO guardei — incerta. Libera espaço, não fecha a aba.');});
                paintRetomar();}});
          return { ...lazyPdf(api, out.project, base + '-traduzido.pdf',
              { swornPageNumbers: $('juramentado').checked, diplomatic: $('diplomatico').checked, jobKey }, book),
            project: out.project, language,
            extras: [lazyEbook(api, out.project, base, language, 'epub', jobKey),
              lazyEbook(api, out.project, base, language, 'mobi', jobKey),
              { name: base + '-traduzido-memoria.tmx', type: 'application/x-tmx+xml',
                make: async () => { await yieldToUi();
                  return api.exportTmxBook(out.project, { baseName: base + '-traduzido', targetLanguage: language, preTranslations: savedParts.get(jobKey) || [] }).data; } },
              lazyText(base + '-pedra-roseta.md', 'text/markdown;charset=utf-8',
                () => api.rosettaMarkdown(out.project, { targetLanguage: language })),
              lazyText(base + '-arca-linguas.json', 'application/json',
                () => JSON.stringify(api.languageArk(out.project, { targetLanguage: language }), null, 2)),
              { name: base + '-traduzido-arquivo-unico.html', type: 'text/html;charset=utf-8',
                make: async () => { await yieldToUi();
                  return api.exportSingleFileHtml(out.project, { baseName: base + '-traduzido', language, preTranslations: savedParts.get(jobKey) || [] }).data; } }] };
        }
        if (kind === 'legenda') {
          const { makeSubtitles } = await import('./legendas.js?v=1.2.172');
          const out = await makeSubtitles(jobFiles, { nllbLocal:$('metodo-traducao')?.value!=='llm'&&$('metodo-traducao')?.value!=='hybrid', sourceLanguage:$('lingua-origem')?.value||'', confirmFn:confirm, provider, apiKey: cleanKey, endpoint, alternates, model, projectId, keyPool,
            targetLanguage: language, glossary, sworn: $('juramentado').checked, signal: controller.signal,
            onApiEvent: e => feedEvent({ type: 'api', ...e }, jobKey),
            onProgress: p => { tracker?.setJob(jobKey, { label: language, total: p.total });
              tracker?.doneUpTo(jobKey, p.batch, p.total);
              logUnified('done', { part: p.batch, total: p.total });
              onStage('Traduzindo legendas…', Math.round(p.batch / p.total * 95),
              `lote ${p.batch} de ${p.total}`); } });
          const f = out.files[0];
          const subOut = { name: f.name, data: new TextEncoder().encode(f.text), type: 'text/plain;charset=utf-8', failed: out.failed || 0 };
          stampDeliveredArtifacts(subOut, [subOut]); // Grok-07 carimbo na geração
          return subOut;
        }
        if (kind === 'manga') {
          const { makeManga, mangaPaginasPng, innerDocumentsFromZip, runZipDocuments } = await import('./manga.js?v=1.2.172');
          if (jobFiles.length === 1) { // compactado: todas as unidades
            const found = await innerDocumentsFromZip(book).catch(e=>{if(e?.code==='saida-tradutor'||e?.code==='epub-incompleto'||e?.code==='pacote-sem-unidade')throw e;return null});
            if (found?.files.length) return runZipDocuments(found, { bookName: book.name,
              language, jobKey, runOne, say, onStage, lazyText,
              keyFor: async i => identifiedJobKey(i, language, await sampleContentId(i)),
              aborted: () => controller.signal.aborted });
          }
const phases={ocr:'Lendo os balões (OCR)',visao:'Visão lendo os balões','qc-grade':'QC grade seis páginas',desenhando:'Desenhando',empacotando:'Empacotando',revisando:'Revisando',traduzindo:'Traduzindo balões','modelo-local':'Traduzindo no aparelho','upscale-chegada':'Upscale na chegada',detectando:'Detectando'};const mSrc=$('lingua-origem')?.value||'',mKey=p=>'manga-ocr:'+jobKey+':'+(mSrc||'auto')+':'+p,vSuf=':'+jobKey+':'+(mSrc||'auto')+':'+language+':'+provider+':'+model+':'+($('juramentado').checked?'juramentado':'normal')+':g'+(glossary||[]).length+'-'+(glossary||[]).reduce((h,t)=>{const x=String(t.original||'')+'='+String(t.translation||'');for(let i=0;i<x.length;i++)h=((h*31)+x.charCodeAt(i))>>>0;return h},7),vKey=p=>'manga-visao:v3'+vSuf+':'+p,idbC=k=>missionOn?null:{get:p=>idbOp('readonly',st=>st.get(k(p))).catch(()=>null),set:(p,v)=>idbOp('readwrite',st=>st.put(v,k(p)))},vCache=missionOn?null:{get:async p=>{for(const k of['manga-visao:v3'+vSuf+':'+p,'manga-visao:v2'+vSuf+':'+p,'manga-visao:'+jobKey+':'+(mSrc||'auto')+':'+language+':'+p]){const v=await idbOp('readonly',st=>st.get(k)).catch(()=>null);if(v!=null){if(!k.startsWith('manga-visao:v3'))idbOp('readwrite',st=>st.put(v,vKey(p))).catch(()=>{});return v}}return null},set:(p,v)=>idbOp('readwrite',st=>st.put(v,vKey(p)))};const mR=missionOn||!!$('ia-labs-restrito')?.checked||!!$('estacao-espacial')?.checked;const hyAtivo=sessionStorage.getItem('tradutor-hy-mt3-ativo')==='1';const localOnManga=$('modelo-local')?!!$('modelo-local').checked:localModelOnState;const out=await makeManga(jobFiles,{appVersion:APP_VERSION,localModelId:(hyAtivo||localOnManga)?'dois-motores-sequencia':null,localMotores:{smolId:$('modelo-local-escolhido')?.value||localModelIdState,smolConfirmado:!!(localOnManga&&localConfirmed),hyConfirmado:!!hyAtivo},localConfirmed:hyAtivo||localConfirmed,nllbLocal:$('metodo-traducao')?.value!=='llm'&&$('metodo-traducao')?.value!=='hybrid',promptConversa:$('prompt-conversa')?.value?.trim()||'',provider,apiKey:cleanKey,endpoint,alternates,model,projectId,keyPool,sourceLanguage:mSrc,targetLanguage:language,glossary,sworn:$('juramentado').checked,colorido:!!$('colorido')?.checked,diplomatico:!!$('diplomatico')?.checked,signal:controller.signal,title:base,vision:{enabled:!mR&&!!cleanKey&&$('vlm-layout')?.checked!==false,restricted:mR,mission:missionOn,localOnly:!!$('estacao-espacial')?.checked,confirmFn:confirm},visionCache:vCache,ocrPageCache:idbC(mKey),drawnPageCache:idbC(p=>'desenho:'+vKey(p)),gradeQcCache:idbC(p=>'grade-qc:'+vKey(p)),motorLocal:{descarregar:async()=>{try{const m=await carregarModeloLocal();await m.descarregarMotorLocalProduto?.();}catch{}}},onPreFaseDesenho:r=>{try{localStorage.setItem('tradutor-manga-pre-fase',JSON.stringify(r))}catch{}},onApiEvent:e=>feedEvent({type:'api',...e},jobKey),onProgress:p=>{const pctM=progressoMangaFase(p.phase,p.page,p.total,p.detail);if(p.total&&['visao','ocr','upscale-chegada'].includes(p.phase)){tracker?.setJob(jobKey,{label:language,total:p.total});tracker?.doneUpTo(jobKey,Math.max(0,p.page-1),p.total)}onStage((phases[p.phase]||p.phase)+(p.total?` — página ${p.page} de ${p.total}`:'')+'…',pctM??Math.round(Number($('barra')?.value)||0),p.detail,{barraDireta:true})}});
          const mangaOut = { name: base + '-traduzido.cbz', data: out.cbzBytes, type: 'application/vnd.comicbook+zip', mangaAudit: out.audit, coverEditorialIR:out.coverEditorialIR||null,extras: [lazyText(base + '-relatorio-manga.md', 'text/markdown;charset=utf-8', () => out.reportText),
            // v468: log separado por balao, uma linha JSON por balao.
            lazyText(base + '-logs-por-balao.jsonl', 'application/x-ndjson;charset=utf-8',
              () => (out.audit?.metricas?.logsPorBalao?.registros || [])
                .map(r => JSON.stringify(r)).join('\n') + '\n'),
            // ver diario.
            lazyText(base + '-posicoes-sem-texto.json', 'application/json;charset=utf-8',
              () => JSON.stringify({ versao: out.audit?.versao || APP_VERSION,
                regioes: out.audit?.regioes || out.regionLogTicket || [] }, null, 1))] };
          const formato=$('formato-manga')?.value||'cbz';
          if(formato==='pdf'&&out.pdfBytes)Object.assign(mangaOut,{name:base+'-traduzido.pdf',data:out.pdfBytes,type:'application/pdf'});
          else if(formato==='zip-jpg')Object.assign(mangaOut,{name:base+'-traduzido-jpeg.zip',type:'application/zip'});
          else if(formato==='zip-png')Object.assign(mangaOut,{name:base+'-traduzido-png.zip',data:await mangaPaginasPng(out.cbzBytes),type:'application/zip'});
          stampDeliveredArtifacts(mangaOut, [mangaOut]); // Grok-07 carimbo na geração
          return mangaOut;
        }
        preview.setFile(null);
        const text = await book.text();
        const project = api.createProject({ pages: [text], glossary, pdfName: book.name });
        project.targetLanguage = language; project.sworn = $('juramentado').checked; // Q-022
        project.pendingRepair=[...(savedPendingRepair.get(jobKey)||[])]; project.suspectParts=[...(savedSuspectParts.get(jobKey)||[])]; project.negativeMemory=cleanNegativeMemory(savedCheckpointMeta.get(jobKey)?.negativeMemory||[]);
        if (api.applyPreTranslations) api.applyPreTranslations(project, savedParts.get(jobKey) || []); else (savedParts.get(jobKey) || []).forEach((t, i) => { if (t && project.parts[i]) project.parts[i].translation = t; });
        for(const[k,u]of Object.entries(savedCheckpointMeta.get(jobKey)?.usageByPart||{}))if(project.parts[Number(k)-1])project.parts[Number(k)-1].usage=u; // LIC-261 Retomar restaura usage medido
        currentProject = project; currentJobKey = jobKey;
        tracker?.setJob(jobKey, { label: language, total: project.parts.length,
          weights: project.parts.map(x => String(x.source || '').length) });
        tracker?.markDone(jobKey, project.parts.map((x, i) => x.translation ? i + 1 : 0).filter(Boolean));
        const spaceOn=!!$('estacao-espacial')?.checked;
        const neuralOn=['neural','hybrid'].includes($('metodo-traducao')?.value);
        project.sourceLanguage=$('lingua-origem')?.value||''; project.translationEngine=$('metodo-traducao')?.value==='hybrid'?'hybrid':neuralOn?'neural':'llm';
        const localFill=()=>fillMissingLocally(project,{language,sourceLanguage:$('lingua-origem')?.value||'',requireExplicitSource:false,onStage,signal:controller.signal,localModelId:neuralOn?null:localOn?($('modelo-local-escolhido')?.value||localModelIdState):null,localRestricted:missionOn||!!$('ia-labs-restrito')?.checked,localConfirmed,glossary,hybrid:$('metodo-traducao')?.value==='hybrid',
          onPartDone:(pr,p)=>{ const part=pr.parts[p.part-1];
            preview.event({type:'done',part:p.part,total:pr.parts.length,language,project:pr,
              start:part?.start,end:part?.end,source:part?.source,translation:part?.translation,
              provider:neuralOn?'local-nllb':localOn?'local-llm':'local-nllb',model:neuralOn?'Xenova/nllb-200-distilled-600M':localOn?($('modelo-local-escolhido')?.value||localModelIdState):'' ,poolIndex:null});
            persistParts(true).then(()=>paintRetomar()).catch(()=>paintRetomar());paintRetomar();}});
        if(neuralOn||localOn||(spaceOn&&(!provider||navigator.onLine===false))) await localFill();
        else try{ await api.automateTranslation(project, { appVersion: APP_VERSION, provider, apiKey: cleanKey, endpoint, alternates, keyPool, model, projectId, translationCache: sessionCache, tokenBase: TOKEN_BASE,
          sourceLanguage: $('lingua-origem')?.value||undefined, targetLanguage: language, signal: controller.signal, concurrency, aimdStart, maxFixRounds: 1, sworn: $('juramentado').checked,
          consensus: !!$('consenso')?.checked, pivot: !!$('pivo')?.checked, enterprise: !!$('enterprise')?.checked, // Q-037: txt/md igual PDF
          onCheckpoint: async snap => { await persistParts(true); paintRetomar();
            logUnified('checkpoint-lote', { batch: snap.batch, batches: snap.batches, missing: snap.missingParts.length, mission: missionOn }); },
          onApiEvent: e => feedEvent({ type: 'api', ...e, language }, jobKey),
          onToken: e => { feedEvent({ type: 'token', ...e, language }, jobKey);
            preview.event({ type: 'token', ...e, language, project }); },
          onProgress: p => {
            feedEvent({ type: 'progress', ...p, language }, jobKey);
            if (p.phase === 'loop' || p.phase === 'loop-fim') { repairStage(p, onStage);
              if (p.phase === 'loop-fim') { persistParts(true).then(()=>paintRetomar()).catch(() => {}); paintRetomar(); } return; }
            if (p.phase === 'reparo-esperando') {
              onStage('Chave em espera…', 20, p.status || 'aguardando a IA liberar'); return; }
            if(p.phase?.startsWith('reparo-'))return;
            if (p.phase === 'api-plano' || p.phase === 'api-lote') {
              onStage('Traduzindo texto…', 20, p.status || 'lote guardado'); return; }
            if (p.phase === 'esperando-limite') { const esp = classificarEsperaIa(p);
              onStage(esp.rotulo, 20, typeof p.status === 'string' && p.status ? p.status : esp.frase); return; }
            if (p.status === 'traduzindo') preview.event({ type: 'start', ...p, language, project });
            if (p.status === 'conferida' || p.status === 'com problema') {
              preview.event({ type: 'done', ...p, language, project });
              persistParts(true).then(() => { paintRetomar(); logUnified('checkpoint',
                { parts: savedInfoNow().parts, mission: missionOn }); })
              .catch(()=>{logUnified('checkpoint-falhou',{part:p.part});
                const u=new Set(savedUncertain.get(jobKey)||[]);u.add(p.part);
                savedUncertain.set(jobKey,[...u]);paintRetomar();});
              paintRetomar(); }
            onStage('Traduzindo texto…', Math.round(p.part / p.total * 95), `parte ${p.part} de ${p.total}`);
          } }); }catch(e){ if(e?.code==='auto-pausa-aparelho'||(!spaceOn&&!localOn)||controller.signal.aborted)throw e;
          onStage('Rede/chave falhou — Estação Espacial local',20,`${e?.message||e} · só as partes que faltam vão pro local`);
          await localFill(); }
        if (!project.metrics) finalizeLocalProject(api, project, { sworn: $('juramentado').checked, language });
        if ($('diplomatico').checked) {
          project.targetLanguage = language;
          return { ...lazyPdf(api, project, base + '-espelho-onu.pdf',
              { diplomatic: true, swornPageNumbers: $('juramentado').checked, jobKey }, book),
            project, language,
            extras: [lazyEbook(api, project, base, language, 'epub', jobKey),
              lazyEbook(api, project, base, language, 'mobi', jobKey),
              { name: base + '-traduzido-memoria.tmx', type: 'application/x-tmx+xml',
                make: async () => { await yieldToUi();
                  return api.exportTmxBook(project, { baseName: base + '-traduzido', targetLanguage: language, preTranslations: savedParts.get(jobKey) || [] }).data; } }] };
        }
        const ext = /\.md$/i.test(book.name) ? '.md' : '.txt';
        return { ...lazyText(base + '-traduzido' + ext, 'text/plain;charset=utf-8',
            () => { assertProjectExportAllowed(project, { enforceExportGate: true });
              return api.exportMarkdown(project); }),
          project, language,
          extras: [lazyPdf(api, project, base + '-traduzido.pdf',
              { swornPageNumbers: $('juramentado').checked, jobKey }, book),
            lazyEbook(api, project, base, language, 'epub', jobKey),
            lazyEbook(api, project, base, language, 'mobi', jobKey),
            { name: base + '-traduzido-memoria.tmx', type: 'application/x-tmx+xml',
              make: async () => { await yieldToUi();
                return api.exportTmxBook(project, { baseName: base + '-traduzido', targetLanguage: language, preTranslations: savedParts.get(jobKey) || [] }).data; } }] };
      };
      const allManga = files.length > 1 && files.every(f => detectKind(f.name) === 'manga');
      const jobs = [];
      for (const language of languages)
        for (const file of (allManga ? [files[0]] : files))
          jobs.push({ language, file, contentId: contentIds.get(file), jobFiles: allManga ? files : [file],
            label: `${file.name} → ${language}` });
      const uniqueJobs = allManga ? jobs : jobs.filter((job, i) =>
        jobs.findIndex(j => identifiedJobKey(j.file, j.language, j.contentId) === identifiedJobKey(job.file, job.language, job.contentId)) === i);
      const { outs, failures } = await runQueue(uniqueJobs, async job => {
        const jobKey = identifiedJobKey(job.file, job.language, job.contentId); // G2: checkpoint por identidade
        const doneKey = doneCacheKey(job.file, job.language,
          { sworn: $('juramentado').checked, diplomatic: $('diplomatico').checked, pivot: $('pivo')?.checked,
            consensus: $('consenso')?.checked, spaceStation: $('estacao-espacial')?.checked, fast: true, ocrLocal: $('ocr-local').checked }, glossary, job.contentId); // Q-021+G2
        // G2: legado tratado no clique; aqui nunca funde/apaga.
        const pendingBefore = savedPendingRepair.get(jobKey)?.length || savedSuspectParts.get(jobKey)?.length ||
          savedUncertain.get(jobKey)?.length ||
          completenessDecision({ saved: savedParts.get(jobKey) || [],
            totalParts: savedCheckpointMeta.get(jobKey)?.totalParts || 0,
            legitEmpty: savedCheckpointMeta.get(jobKey)?.legitEmpty || [] }).faltam;
        if (doneCache.has(doneKey) && !pendingBefore) {
          let doneHit = doneCache.get(doneKey);
          if (doneHit?.preguicoso && !doneHit.data) { // data so no toque
            const rec = (await idbOp('readonly', store => store.get('atual')).catch(() => null))
              ?.done?.find(d => d.cacheKey === doneKey);
            if (rec?.data) { doneHit = { ...doneHit, data: rec.data }; delete doneHit.preguicoso; doneCache.set(doneKey, doneHit); }
            else { doneCache.delete(doneKey); doneHit = null; } }
          if (doneHit) { completedPartsCount = Math.max(completedPartsCount, countTranslatedParts(doneHit?.project)); savedParts.delete(jobKey);
            await idbOp('readwrite', store => store.delete(checkpointKey(jobKey))).catch(() => {});
            if (currentJobKey === jobKey) { currentProject = null; currentJobKey = ''; }
            return doneHit; } }
        const out = await runOne(job.language, job.file, job.jobFiles, jobKey);
        const name = languages.length > 1
          ? out.name.replace(/(\.[^.]+)$/, '-' + langSlug(job.language) + '$1')
          : out.name;
        const done = { ...out, name, lang: job.language };
        completedPartsCount += countTranslatedParts(out.project);
        // G3: incompleto (faltando/incerta/reparo/suspeita) mantém
        // checkpoint e NÃO entra no doneCache como completo.
        const extrasIncompletos = (out.extras || []).some(e => e?.failures?.length || e?.failed ||
          (e?.mangaAudit && e.mangaAudit.complete !== true) ||
          (e?.project && (e.project.ocrFailed || []).length));
        const completionAfter = (out.failures?.length || extrasIncompletos || (out.project?.ocrFailed || []).length)
          ? { complete: false, message: 'unidade do arquivo/página OCR falhou; guardado fica para Retomar.' }
          : out.project ? completenessDecision({
          parts: out.project.parts || [], totalParts: out.project.parts?.length || 0,
          pendingRepair: out.project.pendingRepair || [],
          suspectParts: out.project.suspectParts || [],
          uncertain: savedUncertain.get(jobKey) || [],
          legitEmpty: legitEmptyPartNumbers(out.project.parts || []),
          verifyFix: out.project.verifyFix || null, gateComplete: out.project.gateComplete ?? null }) // LIC-118/275
          : out.mangaAudit?.complete === false
            ? { complete: false, message: (out.mangaAudit.falhas || []).join(' · ') || 'mangá incompleto; confira o relatório' }
          : out.failed
            ? { complete: false, message: `${out.failed} lote(s) de legenda sem tradução` }
            : { complete: true, message: '' };
        if (out.project) out.project.completion = completionAfter;
        if (completionAfter.complete) doneCache.set(doneKey, done);
        const pendingAfter = !completionAfter.complete;
        { const m = out.project?.metrics || {}, oldMeta = savedCheckpointMeta.get(jobKey) || {};
          const samples = (m.keyStats || []).filter(k => k.calls && k.avgMs)
            .map(k => ({ provider: k.provider || '', model: k.model || '', jobHash: hashJobKey(jobKey), msPerPart: k.avgMs }));
          savedCheckpointMeta.set(jobKey, { ...oldMeta,
            usageUnknown: (oldMeta.usageUnknown || 0) + (m.usageUnknown || 0),
            timeHistory: [...(oldMeta.timeHistory || []), ...samples].slice(-20) });
          try { const store = JSON.parse(localStorage.getItem('tradutor-tempo-v1') || '{}');
            store.providerModel ||= {}; store.jobs ||= {};
            for (const sm of samples) {
              const pk = `${sm.provider}|${sm.model}`;
              store.providerModel[pk] = [...(store.providerModel[pk] || []), sm.msPerPart].slice(-50);
              store.jobs[sm.jobHash] = [...(store.jobs[sm.jobHash] || []), sm.msPerPart].slice(-20);
            }
            localStorage.setItem('tradutor-tempo-v1', JSON.stringify(store)); } catch {}
          if (m.usageUnknown) say(`Aviso: ${m.usageUnknown} chamada(s) sem usage do provedor — gasto real desconhecido, nunca zero. No próximo Retomar eu peço conciliar ou continuar cego.`); }
        if (pendingAfter) {
          // #72: PDF fecha; checkpoint de reparo fica.
          currentProject = out.project || null; currentJobKey = jobKey;
          if (out.project) await persistParts(true).catch(() => {});
          say(`Parcial: ${completionAfter.message} O guardado não foi apagado; Retomar tenta só o que falta, sem regastar o pronto.`);
        } else {
          savedParts.delete(jobKey); savedPendingRepair.delete(jobKey);
          savedSuspectParts.delete(jobKey); savedCheckpointMeta.delete(jobKey);
          await idbOp('readwrite', store => store.delete(checkpointKey(jobKey))).catch(() => {});
          if (currentJobKey === jobKey) { currentProject = null; currentJobKey = ''; } // Q-007: job pronto não ressuscita no Retomar
        }
        await saveProgress(languages, savedGlossary, true);
        return done;
      }, { signal: controller.signal,
        onItem: (job, i, total) => {
          const totalSafe = Number.isFinite(+total) && +total > 0
            ? Math.floor(+total) : (pctSafe(NaN, 'job'), 1);
          const indexSafe = Number.isFinite(+i) && +i >= 0
            ? Math.min(totalSafe - 1, Math.floor(+i)) : (pctSafe(i, 'job'), 0);
          jobIndex = indexSafe; jobTotal = totalSafe;
          logUnified('job', { label: `${indexSafe + 1}/${totalSafe} → ${job.language}` });
          currentProject = null; currentJobKey = ''; // onStage não regrava checkpoint do job anterior
          onStage(`Arquivo ${indexSafe + 1} de ${totalSafe}: ${job.label}`,
          pctSafe(Math.round(indexSafe / totalSafe * 95), 'job')); } });
      if (!outs.length) throw new Error('Nada terminou. ' + failures.join(' · '));
      const flat = flattenOuts(outs, languages.length > 1);
      const swornOn = $('juramentado').checked;
      const hashOf = async data => swornOn ? await sha256Hex(data).catch(() => null) : undefined;
      const entradas = []; for (const f of files) entradas.push({ nome: f.name, bytes: f.size,
        ...(swornOn ? { sha256: await hashOf(f) } : {}) }); // File por slice, sem arrayBuffer inteiro
      const saidas = []; for (const o of flat) { const n = o.data?.length || 0;
        // Formato sob demanda ainda não existe: não inventar hash.
        saidas.push(o.data ? { nome: o.name, bytes: n,
          ...(swornOn ? { sha256: await hashOf(o.data) } : {}) }
          : { nome: o.name, bytes: null, sobDemanda: true,
            ...(swornOn ? { sha256: null, sha256Motivo: 'formato gerado só no clique de baixar (sob demanda); hash não calculado antes de existir' } : {}) }); }
      const auditGeradoEm = new Date().toISOString();
      const quemTrab = await carregarModeloLocal().then(async m => ({
        ...m.registroQuemTrabalhouAudit({ provider, model,
          localOn: $('modelo-local') ? !!$('modelo-local').checked : localModelOnState,
          localModelId: $('modelo-local-escolhido')?.value || localModelIdState,
          parts: outs.flatMap(o => o.project?.parts || []),
          localManga: outs.flatMap(o=>[o,...(o.extras||[])]).map(o=>o.mangaAudit?.metricas?.motorLocal).filter(Boolean).reduce((a,m)=>({chamadas:a.chamadas+(m.chamadas||0),aceitos:a.aceitos+(m.aceitos||0),ultimoMotor:m.ultimoMotor||a.ultimoMotor}),{chamadas:0,aceitos:0,ultimoMotor:null}),
          keyStats: consolidateAudit(outs.map(o => o.project), { exportedAt: auditGeradoEm }).metrics?.keyStats || [] }),
        capacidadeLocal: await m.detectarCapacidadeAtual().catch(() => null),
        aparelhoAuditoria: await m.aparelhoAuditoria().catch(() => null) }))
        .catch(() => ({ quemTrabalhou: [provider + '/' + (model || '') + ' trabalhou'],
          modeloLocal: { ligado: false, escolhido: null, usadoDeVerdade: false, partesLocais: 0 },
          capacidadeLocal: null }));
      const audit = { geradoEm: auditGeradoEm, provedor: provider, modelo: model || '',
        quemTrabalhou: quemTrab.quemTrabalhou, modeloLocal: quemTrab.modeloLocal,
        capacidadeLocal: quemTrab.capacidadeLocal || { estado: 'nao-medido',
          motivo: 'nao-carregado' },
        runtimeAuditoria: quemTrab.capacidadeLocal?.runtimeAuditoria ||
          { runtimeEscolhido: 'nao-escolhido', navigatorGpu: 'nao-tentado',
            adapter: 'nao-tentado', heapJsUsadoMB: null,
            heapTexto: 'heap nao-medido' },
        aparelhoAuditoria: quemTrab.aparelhoAuditoria ||
          { bateria: { estado: 'indisponivel-nomeado' },
            termico: { estado: 'indisponivel-nomeado', motivo: 'calor NAO MEDIDO' } },
        armazenamentoPersistente: { pedido: !missionOn,
          estado: storagePersistedState === 1 ? 'concedido'
            : storagePersistedState === 0 ? 'negado' : 'nao-medido',
          aviso: 'eviction IDB possivel' },
        campoFrio: { id: auditGeradoEm, temperatura: 'nao-medida-navegador',
          estado: 'parcial-sem-prova-fria', completo: false },
        metadados: { versao: APP_VERSION, modoMissao: missionOn, modo: swornOn ? 'juramentado' : 'normal', diplomatico: $('diplomatico').checked, estacaoEspacial: !!$('estacao-espacial')?.checked, consensoMedoide: !!$('consenso')?.checked, pivotamentoIso6393: !!$('pivo')?.checked, enterprisePtu: !!$('enterprise')?.checked, linguas: languages,
          notas: consolidateAudit(outs.map(o => o.project), { exportedAt: auditGeradoEm }).notas, divergencias: failures },
        linguas: languages,
        entradas, saidas,
        falhas: failures, termosGlossario: glossary.length, autoReferencia: { ligada: $('auto-referencia')?.checked === true, termosDoOriginal: selfTerms, fonte: 'auto-referencia-original' }, juramentado: $('juramentado').checked, diplomatico: $('diplomatico').checked,
        notaJuramentada: $('juramentado').checked ? 'Fidelidade integral, termo exato, nota identificada. Fé pública é ato pessoal do tradutor juramentado (TPIC); o site não a promete. / Full fidelity, exact terms, identified notes. Public faith is the sworn translator personal act (TPIC); the site does not promise it.' : '' };
      logUnified('quem-trabalhou', { quemTrabalhou: quemTrab.quemTrabalhou,
        runtime: audit.runtimeAuditoria?.runtimeEscolhido || 'nao-nomeado',
        gpu: audit.runtimeAuditoria?.adapter || 'nao-tentado',
        threadsMotor: 1, nucleos: navigator.hardwareConcurrency || 0,
        modeloLocal: quemTrab.modeloLocal, campoFrio: audit.campoFrio });
      { const partes = outs.flatMap(o => o.project?.parts || []);
        const local = p => /local|nllb|qwen|smol|hy/i.test(String(p?.quemTrabalhou || p?.translationModel || p?.origin || ''));
        const soma = lista => lista.reduce((n, p) => n + (Number(p?.usage?.totalTokens) || 0), 0);
        const on = partes.filter(p => !local(p)), off = partes.filter(local);
        const offMedido = soma(off);
        logUnified('tokens-resumo', { tokensOnline: soma(on) || null,
          tokensOffline: offMedido || (off.length ? Math.round(off.reduce((n, p) => n + String(p?.source || '').length + String(p?.translation || '').length, 0) / 4) : null),
          tokensOfflineEstimado: offMedido ? 0 : 1, partesOnline: on.length,
          partesOffline: off.length,
          usageUnknown: outs.reduce((n, o) => n + (o.project?.metrics?.usageUnknown || 0), 0) }); }
      const consolidated = consolidateAudit(outs.map(o => o.project), { exportedAt: auditGeradoEm });
      audit.metricas = consolidated.metrics;
      const mA=outs.flatMap(o=>[o,...(o.extras||[])]).map(o=>o.mangaAudit).filter(Boolean);
      if(mA.length){audit.manga=mA;audit.falhas=[...audit.falhas,...mA.flatMap(a=>a.falhas||[])];audit.metadados.divergencias=audit.falhas;audit.metricas={...(audit.metricas||{}),manga:mA.map(a=>a.metricas)}
        for(const a of mA)logUnified('ocr-manga-resumo',resumoMangaLog(a));}
      try { const ks = consolidated.metrics?.keyStats || [];
        telemetry.update({ active_concurrency: 0,
          throughput_ppm: consolidated.metrics?.wallMs ? Math.round((consolidated.metrics.attempted || 0) / (consolidated.metrics.wallMs / 60000) * 100) / 100 : 0,
          keys: ks.map((k, i) => ({ idx: i, provider: k.provider, model: k.model, role: k.role,
            state: k.disabled ? 'disabled' : 'idle', aimd: k.aimd, emaMs: k.emaMs,
            calls: k.calls, failures: k.failures })),
          queue: { total: consolidated.metrics?.parts || 0, hedged_runs: consolidated.metrics?.hedges || 0 } });
        audit.telemetriaCluster = telemetry.current();
        lastTicketData = { metrics: consolidated.metrics,
          hashes: [...entradas, ...saidas].map(x => x.sha256).filter(Boolean) }; } catch {}
      if (swornOn) audit.juramentadoDetalhe = {
        glossarioAplicado: glossary.map(t => ({ original: t.original, traducao: t.translation, fonte: t.source || '' })),
        notas: consolidated.notas,
        problemasQa: consolidated.problemasQa,
        achadosMqm: consolidated.achadosMqm || [],
        checklistAuditor: auditorSnapshot(),
        limite: 'QA determinístico pega forma/termo/número/marca; não prova acerto nem fé pública de TPIC.' };
      audit.failsafe = missionOn ? 'Modo Missão: nada guardado em disco; fechar/matar a aba perde o não baixado. Cache/guardado não é apresentado como chamada ao vivo. / Mission Mode: nothing stored on disk; closing/killing the tab loses anything not downloaded.' : 'Parte pronta fica guardada neste aparelho; parar/fechar/F5 retoma sem regastar. Cache/guardado não é apresentado como chamada ao vivo.';
      if (swornOn) { audit.qrForense = api.forensicQrPayload(audit);
        // Caixa-preta: cada saída encadeada no hash da anterior —
        // trocar um arquivo quebra a cadeia na conferência.
        let prev = audit.entradas[0]?.sha256 || '';
        audit.caixaPreta = audit.saidas.map(o => { const elo = { nome: o.nome, sha256: o.sha256 || null, anterior: prev }; prev = o.sha256 || prev; return elo; });
      }
      const qrOut = swornOn ? await import('./qrcode.js?v=1.2.172').then(m =>
        [{ name: 'qr-forense.svg', type: 'image/svg+xml',
           data: new TextEncoder().encode(m.qrSvg(audit.qrForense)) }]).catch(() => []) : [];
      // 1.1.77: batchJsonl fora das saídas da tela (Claude
      // FIM-CURTO3) — função continua na API p/ quem programa,
      // mas lote .jsonl não é entrega do fluxo KISS.
      const refreshAuditChecklist = () => { if (swornOn && audit.juramentadoDetalhe)
        audit.juramentadoDetalhe.checklistAuditor = auditorSnapshot(); return audit; };
      const laudoOut = swornOn ? [lazyText('laudo-pericial.md', 'text/markdown',
        () => api.expertReport(refreshAuditChecklist()))] : [];
      const allOuts = [...outs, ...qrOut, ...laudoOut,
        lazyText('auditoria.json', 'application/json',
          () => JSON.stringify(refreshAuditChecklist(), null, 2))];
      await renderOutputs(api, allOuts, failures, { multi: languages.length > 1, autoDownload: false }); paintSplit([...outs].reverse().find(o => o.project)?.project || currentProject);
      const finalReady = finalReadyDecision({ outs, failures }); gateReady = finalReady.ready && !failures.length;
      const soBaixar = !finalReady.ready && finalReady.reasons
        .every(r => r === 'artefato ainda não gerado');
      // F23: 100/Pronto só com decisão final ready; parcial fica 99.
      onStage(failures.length ? 'Parcial — terminei os que deram; baixa aí embaixo.'
        : finalReady.ready ? 'Pronto — baixa aí embaixo.'
        : soBaixar ? 'Tradução conferida — arquivo ainda não gerado; baixa aí embaixo.'
        : 'Parcial — baixa aí embaixo; Retomar só o que falta.',
        finalReady.ready && !failures.length ? 100 : 99, '', { barraDireta: true });
      const panel = metricsPanelText(consolidated.metrics, failures);
      if (failures.length) say('Terminei os que deram. Não terminaram: ' + failures.join(' · ') + (panel ? ' ' + panel : ''));
      else if (!finalReady.ready && !soBaixar) say('Parcial: o guardado ficou para Retomar só o que falta, sem regastar o pronto.' + (panel ? ' ' + panel : ''));
      else say(nextStep({ done: true, ready: finalReady.ready }) + (panel ? ' ' + panel : ''));
    } catch (error) {
      const autoPausa = error?.code === 'auto-pausa-aparelho';
      const aborted = autoPausa || error?.name === 'AbortError' || error?.code === 'aborted' || /abort|cancelada/i.test(error?.message || '');
      // Rodada nova ja assumiu: fechamento tardio desta nao pinta
      // erro/saida por cima dela (guardado grava de qualquer jeito).
      // So parada, sem substituta, fecha honesto como antes.
      const geracaoVelha = controleGeracao.geracaoSubstituida(tokenRodada);
      if (geracaoVelha) logUnified('stage', { what: 'resultado tardio da geracao velha descartado; pronto guardado continua' });
      if (!geracaoVelha && aborted && error.outs?.length && loadedApi) {
        await renderOutputs(loadedApi, error.outs, error.failures || [], { multi: languages.length > 1, autoDownload: false, suffix: ' (guardado)' });
      }
      if (!geracaoVelha) {
        $('erro').className = 'on';
        $('erro').textContent = autoPausa
          ? 'O site pausou para o aparelho descansar. O pronto está guardado; espera esfriar e toca Retomar — continua sem refazer pronto nem regastar.'
          : aborted
          ? error.outs?.length
            ? 'Você parou. O que já está guardado pode ser baixado; Traduzir retoma sem regastar.'
            : 'Você parou. O que ficou guardado continua aqui; Traduzir retoma sem regastar.'
          : 'Não deu: ' + (error?.message || error);
      }
      if (!aborted) logError(error?.message || error);
      await persistParts(true).catch(() => logUnified('checkpoint-falhou', {}));
      if (!geracaoVelha) {
        onStage('Parado.', Number($('barra')?.value) || 0);
        say(autoPausa ? 'Pausei sozinho para o aparelho descansar, sem perder nada. ' + (resumeLine(savedInfoNow()) || 'Espera esfriar e aperta “Retomar a tradução”.')
          : aborted ? 'Parei sem perder nada. ' + (resumeLine(savedInfoNow()) || 'Aperta “Retomar a tradução”.')
          : 'Deu um problema — olha a mensagem aqui embaixo. O que já foi guardado continua aqui.');
      }
    } finally {
      releaseRunLock?.();
      if(activeRunLockRelease===releaseRunLock)activeRunLockRelease=null;
      clearInterval(heartbeat);
      if (controller !== myController) { /* rodada nova assumiu: não clobbera */ }
      else {
        preview.finish(controller?.signal?.aborted);
        wakeGuard.stop().catch(() => {});
        breath.clean('idle');
        running = false, resumeMode = false; travarMotores(false); if (!controleGeracao.retomarNaFila()) faseClique=''; try{localStorage.removeItem('tradutor-rodada-ativa')}catch{}
        $('traduzir').disabled = false;
        paintRetomar();
        controller = null;
      }
    }
  };
  let music = null, coverTimer = null, backgroundPromise = null;
  const musicBtn = $('musica');
  const startBackground = () => {
    if (music || backgroundPromise) return backgroundPromise;
    backgroundPromise = (async () => { try {
      const [{ CAPAS }, { createMusic }, { randomFloatSync }] = await Promise.all([
        import('./capas.js?v=1.2.172'), import('./musica.js?v=1.2.172'), import('./aleatorio-random-org.js?v=1.2.172')]);
      let i = Math.floor(randomFloatSync() * CAPAS.length); // crypto local
      const paint = () => { $('fundo-cd').style.backgroundImage = `url(${CAPAS[i % CAPAS.length]})`; i++; };
      paint();
      coverTimer = setInterval(() => { if (!document.hidden) paint(); }, 30000);
      const pref = localStorage.getItem('tradutor-musica');
      const on = pref !== 'off';
      // Google24: 'on' guardado = opt-in YouTube.
      music = createMusic({ enabled: on, consent: pref === 'on' });
      musicBtn.textContent = on ? '🎵' : '🎵✕'; musicBtn.setAttribute('aria-label', on ? 'Música ligada — tocar pra desligar' : 'Música desligada — tocar pra ligar');
      if (location.search.includes('musica-teste=1')) { // plugin preguicoso, sem 2o player
        const r = await (await import('./musica-plugin-teste.js?v=1.2.172')).testarMusicaSozinha(music);
        window.__musicaTeste = r; document.documentElement.dataset.musicaTeste = r.estado;
        musicBtn.title = 'Teste da musica: ' + r.estado;
      }
    } catch { clearInterval(coverTimer); coverTimer = null; backgroundPromise = null; musicBtn.textContent = '🎵✕'; musicBtn.setAttribute('aria-label', 'Música indisponível — tocar pra tentar de novo'); }
    })();
    return backgroundPromise;
  };
  // Musica da banda de volta (Gustavo, 02/01/2027): 'on' guardado
  // entra em idle curto; sem preferencia, idle longo anti-crash mas
  // o 1o toque em qualquer lugar marca interacao e chama a musica
  // (antes o toque se perdia e ela so vinha 15 s depois, muda).
  // 'off' guardado nunca carrega YouTube; so o botao religa.
  let prefMusica = null;
  try { prefMusica = localStorage.getItem('tradutor-musica'); } catch {}
  const primeiroToqueMusica = () => {
    window.__interacted = true;
    for (const ev of ['pointerdown', 'keydown'])
      removeEventListener(ev, primeiroToqueMusica, { capture: true });
    if (prefMusica !== 'off') setTimeout(startBackground, 1200);
  };
  for (const ev of ['pointerdown', 'keydown'])
    addEventListener(ev, primeiroToqueMusica, { capture: true, passive: true });
  musicBtn.addEventListener('click', async () => {
    // Estado anterior ao gesto: sem 'on' guardado, este toque liga
    // (toggle cego desligava no mesmo toque que devia ligar).
    const musicaAntesDoToque = { pref: prefMusica, loaded: !!music?.loaded, enabled: !!music?.enabled };
    await startBackground();
    if (!music) return;
    const on = musicaAntesDoToque.pref !== 'on' || !musicaAntesDoToque.loaded || !musicaAntesDoToque.enabled
      ? true : false;
    music.setEnabled(on, true);
    prefMusica = on ? 'on' : 'off';
    if (!missionOn) localStorage.setItem('tradutor-musica', prefMusica);
    musicBtn.textContent = on ? '🎵' : '🎵✕'; musicBtn.setAttribute('aria-label', on ? 'Música ligada — tocar pra desligar' : 'Música desligada — tocar pra ligar');
  });
  if ('requestIdleCallback' in window) requestIdleCallback(startBackground, { timeout: prefMusica === 'on' ? 4000 : 15000 });
  else setTimeout(startBackground, prefMusica === 'on' ? 3000 : 10000);
  // Aba antiga/restaurada não navega de novo: confere versao.txt sem
  // cache ao voltar pra tela. Rodando espera; com livro/guardado só
  // avisa (sem recarregar); parada e sem livro troca pela porta ?v=,
  // que limpa só cache/SW — guardado e chaves ficam.
  let ultimaConferenciaVersao = 0, versaoNovaAvisada = '';
  const conferirVersaoNova = async () => {
    if (document.hidden || running || Date.now() - ultimaConferenciaVersao < 300000) return;
    ultimaConferenciaVersao = Date.now();
    try {
      const r = await fetch('versao.txt', { cache: 'no-store' });
      if (!r.ok) return;
      const publicada = (await r.text()).trim();
      const decisao = novaVersaoDecisao({ atual: APP_VERSION, publicada, running, extracted: !!extracted || bookFiles.length > 0 || savedParts.size > 0 });
      if (decisao === 'avisar' && versaoNovaAvisada !== publicada) {
        versaoNovaAvisada = publicada;
        say(`Saiu a versão ${publicada} e esta aba ainda é a ${APP_VERSION}. Seu guardado e suas chaves ficam: fecha esta aba velha e abre o link de novo quando o celular estiver frio. Não limpa dados do site.`);
      } else if (decisao === 'atualizar' && !otherTabActive()) {
        const u = new URL(location.href);
        u.searchParams.set('v', publicada);
        location.replace(u.href);
      }
    } catch {}
  };
  addEventListener('pageshow', conferirVersaoNova);
  addEventListener('focus', conferirVersaoNova);
  document.addEventListener('visibilitychange', conferirVersaoNova);
  setTimeout(conferirVersaoNova, 4000);
  if ('serviceWorker' in navigator) // SW novo espera parado/sem livro
    navigator.serviceWorker.register('sw.js?v='+APP_VERSION,{updateViaCache:'none'}).then(reg=>{
     const tenta=()=>{if(podeAtivarSw({running,extracted:!!extracted,outraAbaFresca:otherTabActive()})&&reg.waiting)reg.waiting.postMessage({type:'skip-waiting'})};
     reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',tenta));tenta();
     document.addEventListener('visibilitychange',tenta); addEventListener('focus',tenta);
    }).catch(e=>logError('offline (service worker) não registrou: '+(e?.message||e))); // 1.1.223: falha de SW visível no log, nunca silenciosa
}

// Experimento quântico sob demanda ao abrir Mais opções.
globalThis.document?.getElementById('mais-opcoes')?.addEventListener('toggle',e=>{if(e.target.open)import('./quantum-experimento.js?v=1.2.172').then(m=>m.mountQuantumExperiment()).catch(()=>{})},{once:true});
