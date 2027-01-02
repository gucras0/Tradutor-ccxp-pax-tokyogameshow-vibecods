// 1.1.151: módulo limpo de rota e execução automática de OCR (sem ler
// estado frágil do DOM nem engolir erro da IA Labs). AGPL-3.0 (FSF).
export function automaticOcrRoute({
  scannedMajority: maj = false, candidates = 0,
  restricted = false, mission = false, localOnly = false,
  hasGeminiKey = false, ocrLocal = false
} = {}) {
  if (!maj && !candidates) return 'none';
  if (restricted || mission || localOnly) return 'local';
  void ocrLocal; // checkbox velho nunca veta IA Labs; só restrito/Missão/Estação trava no aparelho
  return maj && hasGeminiKey ? 'ia-labs' : 'local';
}

export function ocrRouteReason({
  route = 'local', restricted = false, mission = false,
  hasGeminiKey = false, candidates = 0
} = {}) {
  if (route === 'ia-labs') return 'chave Gemini permitida: leitura por visão IA Labs, com estimativa antes de enviar';
  if (restricted || mission) return 'restrito/Missão/Estação: leitura neste aparelho, nada sai daqui';
  if (!hasGeminiKey) return 'sem chave Gemini reconhecida: leitura neste aparelho (mais lenta)';
  return `${candidates} página(s) parciais: leitura neste aparelho, sem regastar IA Labs`;
}

export async function runAutoOcrRoute({
  doc, book, restricted = false, mission = false, localOnly = false,
  hasGeminiKey = false, ocrLocal = false, scannedMajorityFn,
  extractIaLabs, onStage = () => {}, logUnified = () => {}, say = () => {},
  signal = null
} = {}) {
  if (!doc?.pages || typeof scannedMajorityFn !== 'function' || !scannedMajorityFn(doc.pages)) {
    return { doc, route: 'none', reason: '', fallbackError: '' };
  }
  const route = automaticOcrRoute({
    scannedMajority: true, candidates: doc.pages.length,
    restricted, mission, localOnly, hasGeminiKey, ocrLocal
  });
  const reason = ocrRouteReason({
    route, restricted, mission, candidates: doc.pages.length, hasGeminiKey
  });
  logUnified('stage', { what: 'rota OCR automática: ' + route + ' — ' + reason });
  say('Livro escaneado: ' + reason + '.');

  if (route !== 'ia-labs') {
    onStage('Livro escaneado detectado — lendo automaticamente…', 15, 'Leitura neste aparelho; nada sai daqui');
    return { doc, route: 'local', reason, fallbackError: '' };
  }

  onStage('Livro escaneado detectado — lendo automaticamente…', 15,
    'Vou pedir sua confirmação da estimativa antes de enviar página');
  let nextDoc = doc;
  let fallbackError = '';
  try {
    const outDoc = await extractIaLabs(book);
    if (outDoc?.pages) nextDoc = outDoc;
    if (nextDoc?.pages && scannedMajorityFn(nextDoc.pages)) {
      fallbackError = nextDoc.warnings?.[nextDoc.warnings.length - 1] || 'cancelado ou sem texto suficiente';
      say('IA Labs não leu o escaneado (' + fallbackError + '). Vou ler neste aparelho, página a página; o pronto fica guardado.');
      onStage('IA Labs indisponível — lendo no aparelho…', 16, fallbackError);
    } else if (nextDoc) {
      nextDoc.ocrRoute = 'ia-labs';
    }
  } catch (e) {
    if (e?.code === 'aborted' || signal?.aborted) throw e;
    fallbackError = String(e?.message || e || 'erro desconhecido');
    logUnified('stage', { what: 'IA Labs falhou na leitura automática: ' + fallbackError });
    say('IA Labs falhou (' + fallbackError + '). Vou tentar leitura neste aparelho.');
    onStage('IA Labs falhou — lendo no aparelho…', 16, fallbackError);
  }
  return { doc: nextDoc, route: nextDoc?.ocrRoute === 'ia-labs' ? 'ia-labs' : 'local', reason, fallbackError };
}

export function wrapOcrCacheWithStats(cache, { onHit = () => {}, onSave = () => {} } = {}) {
  if (!cache) return null;
  let hits = 0, saves = 0;
  return {
    stats: () => ({ hits, saves }),
    async get(page) {
      const txt = await cache.get(page);
      if (typeof txt === 'string' && txt.trim()) {
        hits++;
        onHit(page, hits);
      }
      return txt;
    },
    async set(page, text) {
      await cache.set(page, text);
      if (typeof text === 'string' && text.trim()) {
        saves++;
        onSave(page, saves);
      }
    }
  };
}

// 1.1.159 P1-P4 DeepSeek: resumo OCR limpo, só apresentação/log.
// Linha = {ms|ocrMs, cached, chars|text|charsList[]}; bloco IA Labs
// entra com charsList por página e ms do bloco (média por página,
// soma de paralelos declarada na rota — não é wall-clock da página).
export function ocrSummaryStats(rows = [], what = 'local', partial = 0, window = {}) {
  const list = (rows || []).filter(Boolean);
  const per = list.map(r => {
    const charsList = Array.isArray(r.charsList) ? r.charsList.map(c => Math.max(0, Number(c) || 0))
      : [Math.max(0, Number(r.chars ?? String(r.text || '').length) || 0)];
    const pages = Math.max(1, charsList.length);
    return { msPage: (Number(r.ms ?? r.ocrMs) || 0) / pages, pages,
      cached: r.cached ? pages : 0, cold: !r.cached, charsList };
  });
  const pages = per.reduce((n, r) => n + r.pages, 0);
  const cold = per.filter(r => r.cold);
  const coldPages = cold.reduce((n, r) => n + r.pages, 0);
  const avg = rs => { const p = rs.reduce((n, r) => n + r.pages, 0);
    return p ? Math.round(rs.reduce((n, r) => n + r.msPage * r.pages, 0) / p) : 0; };
  const coldTimes = cold.flatMap(r => Array(r.pages).fill(r.msPage)).sort((a, b) => a - b);
  const chars = per.flatMap(r => r.charsList);
  const hist = [0, 0, 0, 0];
  for (const c of chars) hist[c < 30 ? 0 : c < 100 ? 1 : c < 500 ? 2 : 3]++;
  return { what, pages, ms: avg(per),
    maxMs: per.length ? Math.round(Math.max(...per.map(r => r.msPage))) : 0,
    coldMs: avg(cold), coldMaxMs: cold.length ? Math.round(Math.max(...cold.map(r => r.msPage))) : 0,
    coldMedMs: coldTimes.length ? Math.round(coldTimes[Math.floor((coldTimes.length - 1) / 2)]) : 0,
    coldPages, cached: per.reduce((n, r) => n + r.cached, 0),
    failures: chars.filter(c => c === 0).length,
    charsLt30: hist[0], chars30: hist[1], chars100: hist[2], chars500: hist[3],
    suspect: chars.filter(c => c < 50).length, partial: partial ? 1 : 0,
    branco: list.filter(r => r.classificacao === 'branco_provavel').length,
    ilustracao: list.filter(r => r.classificacao === 'ilustracao_ou_baixa_confianca').length,
    falhaOcr: list.filter(r => r.classificacao === 'falha_ocr').length,
    done: Number(window.done) || 0, totalPages: Number(window.total) || 0 };
}

const countParts=a=>(a||[]).filter(t=>String(t||'').replace(/<!--[^>]*-->/g,'').trim()).length;
const cleanPartLen=t=>String(t||'').replace(/<!--[^>]*-->/g,'').trim().length;
// LIC-118: faltando não tem piso de comprimento. Fonte com letra
// (mesmo 35 caracteres) e tradução vazia/marcador-só é faltando;
// vazio legítimo é só fonte sem letras (branco/dígitos/símbolos).
const cleanPartText=t=>String(t||'').replace(/<!--[^>]*-->/g,'')
  .replace(/<<<\/?(?:FONTE|TRADUCAO)>>>/g,' ').trim();
export const missingPartNumbers=(parts=[])=>parts.map((part,i)=>i+1)
  .filter(n=>!cleanPartText(parts[n-1]?.translation)&&
    /\p{L}/u.test(cleanPartText(parts[n-1]?.source)));
export const legitEmptyPartNumbers=(parts=[])=>parts.map((part,i)=>i+1)
  .filter(n=>!cleanPartText(parts[n-1]?.translation)&&
    !/\p{L}/u.test(cleanPartText(parts[n-1]?.source)));
// Merge qualidade: marcador-só/curto envenenado nunca apaga texto
// bom; texto substancial novo (reparo) entra mesmo se mais curto.
export function betterPartText(oldText='',newText=''){
  const oldLen=cleanPartLen(oldText),newLen=cleanPartLen(newText);
  if(!newLen)return oldText||'';
  if(!oldLen)return newText;
  if(newLen<40&&oldLen>=400)return oldText;
  if(newLen<oldLen*0.25&&oldLen>=400&&newLen<200)return oldText;
  // Indicador existente, sem score inventado: marcador de página.
  // Novo que perde marcador quebra alinhamento página a página.
  const markers=t=>(String(t||'').match(/<!--\s*(?:OCR\s+)?página\s+\d+\s*-->/gi)||[]).length;
  if(markers(oldText)>markers(newText))return oldText; // marcador perdido = paginas regredem no guard, mesmo parte curta
  return newText;
}
// P4: pending/suspect podem vir como 'parte 45', '86', objeto ou
// string solta de Cópia/checkpoint antigo — normaliza sem inventar.
export function normalizePartList(value,total=0){
  const raw=Array.isArray(value)?value:value==null||value==='' ?[]:[value];
  const nums=[];
  for(const item of raw){
    const v=item&&typeof item==='object'?(item.part??item.parte??item.index??item.indice):item;
    for(const m of String(v??'').matchAll(/\d+/g)){
      const n=Number(m[0]);
      if(n>0&&(!total||n<=total))nums.push(n);
    }
  }
  return [...new Set(nums)].sort((a,b)=>a-b);
}
// 1.1.200 Frente 1 tickets #68/#59/#57/#58: progresso nunca regride.
export function mergePartsMonotonic(oldParts=[],newParts=[]){
  const n=Math.max(oldParts.length,newParts.length),merged=[];
  for(let i=0;i<n;i++)merged.push(betterPartText(oldParts[i]||'',newParts[i]||''));
  return countParts(merged)>=countParts(oldParts)?merged:[...oldParts];
}
export function progressGuardDecision(existing={},incoming={}){
  const blocked=(incoming.pages||0)<(existing.pages||0)||(incoming.parts||0)<(existing.parts||0);
  return {blocked,existing,incoming,
    message:blocked?`Guardado maior (${existing.pages||0} página(s), ${existing.parts||0} parte(s)) não foi substituído pelo menor (${incoming.pages||0} página(s), ${incoming.parts||0} parte(s)). Baixe a Cópia progresso antes de continuar.`:'ok'};
}
export function filterOcrCandidates(candidates=[],parts=[]){
  return (candidates||[]).filter(page=>!(parts||[]).some(part=>
    String(part?.translation||'').replace(/<!--[^>]*-->/g,'').trim() &&
    page>=(part.start||1)&&page<=(part.end||part.start||1)));
}
// LIC-292 (campo ZIP46, livro com foto): parte já traduzida pulava
// o OCR e a geometria (ocrLines) nunca voltava na retomada — layout
// fresco sem linhas = sem reconstrução = PDF pelado conferido.
// Página escaneada conhecida (rawOcrCandidates) com layout presente
// e sem ocrLines entra no OCR só p/ recuperar geometria, mesmo com
// tradução pronta e mesmo em onlyRepair: cache com linhas é leitura
// local, tradução pronta não é regastada nem guardado/chave é
// apagado. Livro grande (301p): só essas páginas escaneadas entram;
// sem layout conhecido p/ a página, onlyRepair segue sem OCR, e com
// ocrLines no layout nada relê. Fora do onlyRepair, candidata por
// texto faltando segue entrando como antes (união, sem duplicar).
export function ocrCandidatesForResume(candidates=[],parts=[],
  layoutPages=[],onlyRepair=false){
  const geometry=(candidates||[]).filter(page=>{
    const lp=(layoutPages||[])[page-1];
    if(!lp||typeof lp!=='object')return false;
    if(!lp.ocrLines?.length)return true;
    // LIC-295 (ZIP49): linha guardada com espaços de calha é a
    // fileira das duas colunas fundida (pré-separação) — geometria
    // envenenada relê uma vez, tradução pronta não regasta.
    return lp.ocrLines.some(l=>/\s{4,}/.test(String(l?.text||'')));
  });
  if(onlyRepair)return [...new Set(geometry)].sort((a,b)=>a-b);
  return [...new Set([...filterOcrCandidates(candidates,parts),
    ...geometry])].sort((a,b)=>a-b);
}
export function resumePlan({totalPages=0,totalParts=0,saved=[],expectedPages=0,expectedParts=0}={}){
  const info={parts:countParts(saved),pages:saved.reduce((n,t)=>n+(String(t||'').trim()?Math.max(1,(String(t).match(/<!--\s*(?:OCR\s+)?página\s+\d+\s*-->/gi)||[]).length):0),0)}; const prontas=info.parts;
  const faltam=Math.max(0,(totalParts||saved.length)-prontas);
  const incomplete=!!((expectedParts&&totalParts&&expectedParts!==totalParts)||
    (expectedPages&&totalPages&&expectedPages!==totalPages));
  return {prontas,faltam,pages:info.pages,totalPages,totalParts,incomplete,
    message:`Guardado: ${info.pages} página(s), ${prontas} parte(s) prontas; faltam ${faltam} parte(s) de ${totalParts||saved.length}. Baixe a Cópia progresso antes de confirmar.`};
}
// 1.1.213 ticket #72: estado guardado decide antes de OCR/gasto.
// 88/88 = só QA/reparo; meta dizia mais PARTE pronta do que o array
// tem = incompleto, para antes de gastar e manda baixar/restaurar.
// 1.1.244 tickets #88/#89: página não é uma métrica só. Cobertura
// por intervalo e marcadores reconhecidos ficam separados; partes
// conferindo + divergência só de páginas vira aviso/suspeita pontual,
// nunca trava o livro inteiro nem some como se fosse prova de perda.
const markerNumbers=t=>[...String(t||'').matchAll(/<!--\s*(?:OCR\s+)?página\s+(\d+)\s*-->/gi)].map(m=>Number(m[1]));
const markerCount=t=>markerNumbers(t).length;
const markerPagesOf=saved=>(saved||[]).reduce((n,t)=>n+(cleanPartLen(t)?markerCount(t):0),0);
export const mergeSuspectParts=(existing=[],detected=[],total=0)=>
  normalizePartList([...(existing||[]),...(detected||[])],total);
const coverageOf=(saved=[],projectParts=[])=>{
  if(!Array.isArray(projectParts)||!projectParts.length)return null;
  let coverage=0,seen=false;
  (saved||[]).forEach((t,i)=>{
    if(!cleanPartLen(t))return;
    const part=projectParts[i],start=Number(part?.start),end=Number(part?.end);
    if(start>0&&end>=start){coverage+=end-start+1;seen=true;}
  });
  return seen?coverage:null;
};
export function resumeStateDecision({saved=[],totalParts=0,totalPages=0,projectParts=[],
  expectedReadyParts=0,expectedReadyPages=0,pendingRepair=[],suspectParts=[],legitEmpty=[]}={}){
  const plan=resumePlan({totalPages,totalParts,saved});
  const legit=normalizePartList(legitEmpty,totalParts)
    .filter(n=>!cleanPartLen(saved[n-1]));
  const prontasEfetivas=plan.prontas+legit.length;
  const expParts=totalParts?Math.min(Number(expectedReadyParts)||0,totalParts):Number(expectedReadyParts)||0;
  const expPages=totalPages?Math.min(Number(expectedReadyPages)||0,totalPages):Number(expectedReadyPages)||0;
  const complete=totalParts>0&&prontasEfetivas>=totalParts&&saved.length<=totalParts;
  const markerPages=markerPagesOf(saved);
  const coveragePages=coverageOf(saved,projectParts);
  const referencePages=Math.max(expPages,coveragePages||0);
  const markerSuspects=[];
  let duplicateMarkers=0;
  if(Array.isArray(projectParts))saved.forEach((t,i)=>{
    if(!cleanPartLen(t)||legit.includes(i+1))return;
    const part=projectParts[i],start=Number(part?.start),end=Number(part?.end);
    if(!(start>0&&end>=start))return;
    const numbers=markerNumbers(t),unique=new Set(numbers);
    const duplicates=numbers.length-unique.size;
    duplicateMarkers+=duplicates;
    if(numbers.length<end-start+1||duplicates)markerSuspects.push(i+1);
  });
  const missingMarkers=Math.max(0,referencePages-markerPages);
  const pageDivergence=(missingMarkers||duplicateMarkers)?{
    markerPages,coveragePages,expectedPages:expPages,
    missingMarkers,duplicateMarkers,
    unit:'coverage+markers-separated',
  }:null;
  // Subset legítimo (array curto, meta ausente) retoma faltantes;
  // bloqueio duro só para parte realmente faltando contra o registro
  // ou divisão maior que o livro atual.
  const incomplete=!!((totalParts&&saved.length>totalParts)||
    (!complete&&expParts&&plan.prontas<expParts));
  const onlyRepair=!incomplete&&complete&&prontasEfetivas>=totalParts;
  const suspect=normalizePartList([...(suspectParts||[]),...markerSuspects],totalParts)
    .filter(n=>!legit.includes(n));
  const divergenceText=pageDivergence
    ?` Divergência de páginas separada: ${markerPages} marcador(es) reconhecido(s), cobertura ${coveragePages==null?'NÃO DISPONÍVEL':coveragePages+' página(s)'}, registro ${expPages||'NÃO DISPONÍVEL'} página(s); parte(s) suspeita(s) ${suspect.length?suspect.join(', '):'não identificada(s) sem intervalo'} para QA/reparo pontual, sem bloquear o livro inteiro.`
    :'';
  return {...plan,incomplete,onlyRepair,blocked:incomplete,
    markerPages,coveragePages,expectedReadyParts:expParts,expectedReadyPages:expPages,
    pageDivergence,
    legitEmpty:legit,
    pendingRepair:normalizePartList(pendingRepair,totalParts).filter(n=>!legit.includes(n)),
    suspectParts:suspect,
    message:incomplete
      ?`Progresso guardado incompleto: achei ${plan.prontas} parte(s)/${markerPages} marcador(es), mas o registro dizia ${expParts||totalParts} parte(s)/${expPages||totalPages} página(s). Baixe a Cópia progresso ou restaure uma cópia antes de continuar — nada foi gasto agora.`
      :onlyRepair
        ?`${plan.prontas} parte(s) guardadas de ${totalParts}: Retomar reconheceu tudo e vai só ao reparo/QA, sem OCR nem retraduzir pronto.${divergenceText}`
        :plan.message+divergenceText};
}
// Frente 2 G3 (missão Jules): completude honesta numa decisão pura.
// P07 vazia/incerta/reparo/suspeita nunca vira completo nem 100%:
// marcador-só é faltando, legitEmpty (fonte sem letras) completa,
// incerta com texto em memória só completa depois de persistir.
// PDF parcial continua permitido — marcado, nunca disfarçado.
export function completenessDecision({saved=[],parts=null,totalParts=0,
  pendingRepair=[],suspectParts=[],uncertain=[],legitEmpty=[],verifyFix=null,gateComplete=null}={}){
  const texts=parts?parts.map(p=>p?.translation||''):saved;
  const total=Number(totalParts)||texts.length;
  const legit=new Set(normalizePartList(legitEmpty,total));
  const faltando=[],prontasList=[];
  for(let n=1;n<=total;n++){
    if(cleanPartLen(texts[n-1])||legit.has(n))prontasList.push(n);
    else faltando.push(n);
  }
  const repair=normalizePartList(pendingRepair,total);
  const suspect=normalizePartList(suspectParts,total);
  const unc=normalizePartList(uncertain,total);
  const retomar=normalizePartList([...faltando,...repair,...suspect,...unc],total);
  const vfFailed=verifyFix===false||verifyFix?.ok===false;
  const gateFailed=gateComplete===false||gateComplete?.complete===false;
  const complete=total>0&&!faltando.length&&!repair.length&&!suspect.length&&!unc.length&&!vfFailed&&!gateFailed;
  const prontas=prontasList.length;
  return {prontas,totalParts:total,faltando,faltam:faltando.length,
    snapshot:{total,prontas,faltando:faltando.length,invarianteOk:prontas+faltando.length===total,repair:repair.length,
      suspect:suspect.length,uncertain:unc.length,legitEmpty:legit.size,complete},
    pendingRepair:repair,suspectParts:suspect,uncertain:unc,retomar,
    complete,pct:complete?100:(total?Math.min(99,Math.floor(prontas/total*100)):0),
    message:complete?`${prontas} de ${total} parte(s) prontas.`
      :`${prontas} de ${total} parte(s) prontas; falta(m) ${faltando.length?faltando.join(', '):'nenhuma'}`+
        `${repair.length?`; reparo pendente ${repair.join(', ')}`:''}`+
        `${suspect.length?`; suspeita(s) ${suspect.join(', ')}`:''}`+
        `${unc.length?`; incerta(s) ${unc.join(', ')}`:''}${vfFailed?'; conferência verifyFix reprovou':''}${gateFailed?'; gate reprovou (complete=0)':''}. PDF parcial; Retomar só o que falta.`};
}
// Apagar guardado nunca é um toque cego quando há trabalho: a
// confirmação nomeia contagens e a Cópia antes de destruir.
export function eraseSavedDecision(info={},confirmed=false){
  const parts=Number(info.parts)||0,pages=Number(info.pages)||0;
  const documents=Number(info.documents)||0,done=Number(info.done)||0;
  const pendingRepair=Number(info.pendingRepair)||0;
  const hasWork=parts>0||pages>0||documents>0||done>0||pendingRepair>0;
  return {allowed:!hasWork||!!confirmed,hasWork,parts,pages,documents,done,pendingRepair,
    message:hasWork
      ?`Apagar guardado destrói ${parts} parte(s) prontas (${pages} página(s)), ${documents} documento(s) guardado(s) (o arquivo aberto nesta aba fica), ${done} pronto(s)${pendingRepair?` e ${pendingRepair} reparo(s) pendente(s)`:''} neste aparelho. Baixe a Cópia progresso antes se quiser voltar. Apagar mesmo assim e começar do zero?`
      :'Nada guardado para apagar.'};
}
// Apagar durante a tradução nunca: rodando, fechando (Parar
// apertado mas a rodada ainda grava o checkpoint) e apagando
// (segundo toque) barram — sem depender de Web Lock existir.
export function eraseSavedRunDecision({running=false,closing=false,erasing=false}={}){
  if(running)return {allowed:false,reason:'rodando',
    message:'Para a tradução antes de apagar o guardado — nada foi apagado.'};
  if(closing)return {allowed:false,reason:'fechando',
    message:'A rodada anterior ainda está fechando e guardando o pronto — espera um instante e apaga de novo. Nada foi apagado.'};
  if(erasing)return {allowed:false,reason:'apagando',
    message:'Já estou apagando o guardado — espera terminar, nada foi apagado duas vezes.'};
  return {allowed:true,reason:'parado',message:''};
}
const cleanLangMeta=v=>String(v||'').slice(0,80);
const cleanRuntimeMeta=(rt,n)=>({runtimeLocal:cleanLangMeta(rt),nGpuLayers:n==null?null:Math.max(0,Number(n)||0)});
export function checkpointMetaFields(meta={}){
  const coveragePages=meta.coveragePages==null?null:Math.max(0,Number(meta.coveragePages)||0);
  return {sourceLanguage:cleanLangMeta(meta.sourceLanguage),
    targetLanguage:cleanLangMeta(meta.targetLanguage),
    translationEngine:cleanLangMeta(meta.translationEngine),...cleanRuntimeMeta(meta.runtimeLocal,meta.nGpuLayers),totalParts:Math.max(0,Number(meta.totalParts)||0),
    totalPages:Math.max(0,Number(meta.totalPages)||0),
    readyParts:Math.max(0,Number(meta.readyParts)||0),
    readyPages:Math.max(0,Number(meta.readyPages)||0),
    coveragePages,markerPages:Math.max(0,Number(meta.markerPages)||0),
    readyPagesUnit:coveragePages==null?'legacy-unknown':'coverage+markers-separated',
    usageReconciledTokens:Math.max(0,Number(meta.usageReconciledTokens)||0)};
}
export function mergeCheckpointMetaFields({parts=[],info={parts:0,pages:0},old={},incoming={}}={}){
  const coveragePages=old.coveragePages==null&&incoming.coveragePages==null?null:
    Math.max(Number(old.coveragePages)||0,Number(incoming.coveragePages)||0);
  const totalParts=Math.max(Number(old.totalParts)||0,Number(incoming.totalParts)||0,parts.length);
  const totalPages=Math.max(Number(old.totalPages)||0,Number(incoming.totalPages)||0,Number(info.pages)||0);
  return {sourceLanguage:cleanLangMeta(incoming.sourceLanguage||old.sourceLanguage),
    targetLanguage:cleanLangMeta(incoming.targetLanguage||old.targetLanguage),
    translationEngine:cleanLangMeta(incoming.translationEngine||old.translationEngine),
    ...cleanRuntimeMeta(incoming.runtimeLocal||old.runtimeLocal,incoming.nGpuLayers??old.nGpuLayers),
    totalParts,totalPages,
    readyParts:Math.min(totalParts||Infinity,Math.max(Number(old.readyParts)||0,Number(incoming.readyParts)||0,Number(info.parts)||0)),
    readyPages:Math.min(totalPages||Infinity,Math.max(Number(old.readyPages)||0,Number(incoming.readyPages)||0,Number(info.pages)||0,coveragePages||0)),
    coveragePages,
    markerPages:Math.max(markerPagesOf(parts),Number(old.markerPages)||0,Number(incoming.markerPages)||0),
    readyPagesUnit:coveragePages==null?'legacy-unknown':'coverage+markers-separated',
    usageReconciledTokens:Math.max(Number(old.usageReconciledTokens)||0,Number(incoming.usageReconciledTokens)||0)};
}

// LIC-224 (F5): anel de memória negativa no checkpoint — só
// assinaturas validadas, sem texto/chave, teto 64, união por
// exactSig (mais novo manda); registro sem anel não apaga o anel.
export function cleanNegativeRing(list=[]){
  const by=new Map();
  for(const r of Array.isArray(list)?list:[]){
    if(!r||typeof r!=='object')continue;
    if(!/^fnv1a-[0-9a-f]{8}$/.test(r.exactSig||'')||
       !/^fnv1a-[0-9a-f]{8}$/.test(r.classSig||''))continue;
    const clean={schemaVersion:Number(r.schemaVersion)||1,
      classSig:r.classSig,exactSig:r.exactSig,
      version:String(r.version||'').slice(0,20),
      ts:Math.min(Number(r.ts)||0,4102444800000),
      count:Math.min(1000,Math.max(1,Number(r.count)||1))};
    const old=by.get(clean.exactSig);
    if(!old||clean.ts>=old.ts)by.set(clean.exactSig,clean);
  }
  return [...by.values()].slice(-64);
}
export const unionNegativeRing=(a=[],b=[])=>cleanNegativeRing([...(a||[]),...(b||[])]);
export function collectCheckpointMeta(entries=[],infoOf=()=>({parts:0,pages:0})){
  const out=new Map();
  for(const[key,rec]of entries){
    if(!String(key).startsWith('partes:')||!rec||typeof rec!=='object')continue;
    // Chave do IDB manda: rec.jobKey divergente não rouba outro livro.
    const job=String(key).slice(7),info=infoOf(rec.parts||[]);
    const totalParts=Number(rec.totalParts)||0,totalPages=Number(rec.totalPages)||0;
    const coveragePages=rec.coveragePages==null?null:Math.max(0,Number(rec.coveragePages)||0);
    out.set(job,{sourceLanguage:cleanLangMeta(rec.sourceLanguage),
      targetLanguage:cleanLangMeta(rec.targetLanguage),
      translationEngine:cleanLangMeta(rec.translationEngine),...cleanRuntimeMeta(rec.runtimeLocal,rec.nGpuLayers),
      pendingRepair:normalizePartList(rec.pendingRepair,totalParts),
      suspectParts:normalizePartList(rec.suspectParts,totalParts),
      legitEmpty:normalizePartList(rec.legitEmpty,totalParts),negativeMemory:cleanNegativeRing(rec.negativeMemory),quality:rec.quality||{},usageUnknown:Number(rec.usageUnknown)||0,usageReconciledTokens:Number(rec.usageReconciledTokens)||0,timeHistory:Array.isArray(rec.timeHistory)?rec.timeHistory:[],
      totalParts,totalPages,coveragePages,
      markerPages:Math.max(markerPagesOf(rec.parts||[]),Number(rec.markerPages)||0),
      readyPagesUnit:coveragePages==null?'legacy-unknown':'coverage+markers-separated',coverageRegression:Math.max(0,Number(rec.coverageRegression)||0),
      readyParts:totalParts?Math.min(totalParts,Math.max(info.parts,Number(rec.readyParts)||0)):Math.max(info.parts,Number(rec.readyParts)||0),
      readyPages:totalPages?Math.min(totalPages,Math.max(info.pages,Number(rec.readyPages)||0,coveragePages||0)):Math.max(info.pages,Number(rec.readyPages)||0,coveragePages||0)});
  }
  return out;
}
export function cleanUsageByPart(v={}){const out={};
  for(const[k,u]of Object.entries(v||{}).slice(0,2000)){if(!/^\d+$/.test(k)||!u||typeof u!=='object')continue;
    const n=x=>x==null||!Number.isFinite(Number(x))?null:Math.max(0,Math.trunc(Number(x)));
    const row={inputTokens:n(u.inputTokens),outputTokens:n(u.outputTokens),cachedTokens:n(u.cachedTokens),
      thinkingTokens:n(u.thinkingTokens),totalTokens:n(u.totalTokens),usageIncomplete:!!u.usageIncomplete};
    if(row.totalTokens>0||row.usageIncomplete)out[k]=row;}
  return out;}
export function mergeUsageByPart(a={},b={}){const out=cleanUsageByPart(a);
  for(const[k,u]of Object.entries(cleanUsageByPart(b))){
    if(!out[k]||(u.totalTokens||0)>=(out[k].totalTokens||0))out[k]={...u,usageIncomplete:!!(u.usageIncomplete||out[k]?.usageIncomplete)};}
  return out;}
export function checkpointMetaFor({parts=[],info={parts:0,pages:0},project=null,pendingRepair=[],suspectParts=[],legitEmpty=null,old={}}={}){
  const totalParts=project?.parts?.length||old.totalParts||parts.length;
  const totalPages=project?.pages?.length||old.totalPages||info.pages;
  const readyParts=Math.min(totalParts||Infinity,Math.max(info.parts,old.readyParts||0));
  const coverageNow=coverageOf(parts,project?.parts||[]);
  const coveragePages=coverageNow==null?(old.coveragePages==null?null:Math.max(0,Number(old.coveragePages)||0))
    :Math.max(coverageNow,Number(old.coveragePages)||0);
  const markerPages=Math.max(markerPagesOf(parts),Number(old.markerPages)||0);
  return {sourceLanguage:cleanLangMeta(project?.sourceLanguage||old.sourceLanguage),
    targetLanguage:cleanLangMeta(project?.targetLanguage||old.targetLanguage),
    translationEngine:cleanLangMeta(project?.translationEngine||old.translationEngine),
    ...cleanRuntimeMeta(project?.runtimeLocal||old.runtimeLocal,project?.nGpuLayers??old.nGpuLayers),
    pendingRepair:normalizePartList(pendingRepair,totalParts),
    suspectParts:normalizePartList(suspectParts,totalParts),
    legitEmpty:normalizePartList(legitEmpty??old.legitEmpty,totalParts)
      .filter(n=>!cleanPartLen(parts[n-1])),
    // Sidecar opcional de qualidade/usage/tempo: parts continua
    // array de strings, schema de parts/Cópia v1 não muda.
    quality:Object.fromEntries(parts.map((t,i)=>[i+1,{
      markers:(String(t||'').match(/<!--\s*(?:OCR\s+)?página\s+\d+\s*-->/gi)||[]).length,
      len:cleanPartLen(t)}]).filter(([,q])=>q.len||q.markers)),
    negativeMemory:unionNegativeRing(old.negativeMemory,project?.negativeMemory),
    usageByPart:mergeUsageByPart(old.usageByPart,Object.fromEntries((project?.parts||[]).map((p,i)=>[i+1,p?.usage]).filter(([,u])=>u))),
    usageUnknown:Number(old.usageUnknown)||0,usageReconciledTokens:Number(old.usageReconciledTokens)||0,
    timeHistory:Array.isArray(old.timeHistory)?old.timeHistory.slice(-20):[],
    totalParts,totalPages,readyParts,coveragePages,markerPages,
    coverageRegression:coverageNow!=null&&Number(old.coveragePages)>coverageNow
      ?Number(old.coveragePages)-coverageNow:0,
    readyPagesUnit:coveragePages==null?'legacy-unknown':'coverage+markers-separated',
    readyPages:Math.min(totalPages||Infinity,Math.max(info.pages,old.readyPages||0,coveragePages||0,
      totalParts&&readyParts>=totalParts?totalPages:0))};
}
// Escrita em duas abas: registro menor/stale não sobrescreve maior
// já no IDB. Se incoming é maior/igual, reparo dele entra com
// guarda de qualidade; pending/suspect do maior manda no escopo.
export function mergeCheckpointRecords(existing=null,incoming=null){
  if(!existing)return incoming;
  if(!incoming)return existing;
  const readyOf=r=>Math.max(Number(r.readyParts)||0,countParts(r.parts||[]));
  const eReady=readyOf(existing),iReady=readyOf(incoming);
  const incomingWins=iReady>=eReady;
  const parts=incomingWins
    ? mergePartsMonotonic(existing.parts||[],incoming.parts||[])
    : mergePartsMonotonic(incoming.parts||[],existing.parts||[]);
  const totalParts=Math.max(Number(existing.totalParts)||0,Number(incoming.totalParts)||0,parts.length);
  const totalPages=Math.max(Number(existing.totalPages)||0,Number(incoming.totalPages)||0);
  const winner=incomingWins?incoming:existing;
  return {...existing,...incoming,jobKey:incoming.jobKey||existing.jobKey,parts,sourceLanguage:cleanLangMeta(incoming.sourceLanguage||existing.sourceLanguage),targetLanguage:cleanLangMeta(incoming.targetLanguage||existing.targetLanguage),translationEngine:cleanLangMeta(incoming.translationEngine||existing.translationEngine),...cleanRuntimeMeta(incoming.runtimeLocal||existing.runtimeLocal,incoming.nGpuLayers??existing.nGpuLayers),
    uncertain:normalizePartList([...(existing.uncertain||[]),...(incoming.uncertain||[])],totalParts)
      .filter(n=>!cleanPartLen(parts[n-1])),
    // LIC-186: com prontas iguais, quem manda nas listas é o
    // registro mais novo (savedAt); stale não apaga suspeita nova
    // nem ressuscita a que reparo aceito já limpou. Sem carimbo,
    // união segura: suspeita nunca some em silêncio.
    ...(()=>{const eT=Number(existing.savedAt)||0,iT=Number(incoming.savedAt)||0;
      const lists=(eT&&iT&&eReady===iReady)?(iT>=eT?incoming:existing):null; // registro menor novo não apaga suspeita do maior: união
      return lists?{pendingRepair:normalizePartList(lists.pendingRepair,totalParts),
        suspectParts:normalizePartList(lists.suspectParts,totalParts)}
      :{pendingRepair:normalizePartList([...(existing.pendingRepair||[]),...(incoming.pendingRepair||[])],totalParts),
        suspectParts:normalizePartList([...(existing.suspectParts||[]),...(incoming.suspectParts||[])],totalParts)};})(),
    negativeMemory:unionNegativeRing(existing.negativeMemory,incoming.negativeMemory),
    usageByPart:mergeUsageByPart(existing.usageByPart,incoming.usageByPart),
    legitEmpty:normalizePartList([...(existing.legitEmpty||[]),...(incoming.legitEmpty||[])],totalParts)
      .filter(n=>!cleanPartLen(parts[n-1])),
    quality:{...(winner===incoming?existing:incoming).quality||{},...(winner.quality||{})},
    // 1.1.223: usageUnknown é cumulativo (incoming deriva do meta
    // guardado) — somar dobrava a cada gravação (2->4->8->16).
    usageUnknown:Math.max(Number(existing.usageUnknown)||0,Number(incoming.usageUnknown)||0),usageReconciledTokens:Math.max(Number(existing.usageReconciledTokens)||0,Number(incoming.usageReconciledTokens)||0),
    timeHistory:[...new Map([...(existing.timeHistory||[]),...(incoming.timeHistory||[])]
      .map(h=>[JSON.stringify(h),h])).values()].slice(-20),
    totalParts,totalPages,
    coveragePages:existing.coveragePages==null&&incoming.coveragePages==null?null:
      Math.max(Number(existing.coveragePages)||0,Number(incoming.coveragePages)||0),
    markerPages:Math.max(markerPagesOf(parts),Number(existing.markerPages)||0,Number(incoming.markerPages)||0),
    readyPagesUnit:existing.coveragePages==null&&incoming.coveragePages==null?'legacy-unknown':'coverage+markers-separated',coverageRegression:Math.max(Number(existing.coverageRegression)||0,Number(incoming.coverageRegression)||0),
    readyParts:Math.min(totalParts||Infinity,Math.max(eReady,iReady,countParts(parts))),
    readyPages:Math.min(totalPages||Infinity,Math.max(Number(existing.readyPages)||0,Number(incoming.readyPages)||0,
      Number(existing.coveragePages)||0,Number(incoming.coveragePages)||0))};
}

// Guard de estimativa pelo MÁXIMO da faixa (decisão Gustavo):
// planejar pelo mínimo estoura fichinha sem aviso.
export function estimateGuardDecision(range = [0, 0], ceiling = 0) {
  const min = Math.max(0, Number(range?.[0]) || 0);
  const guardTokens = Math.max(0, Number(range?.[1]) || 0);
  const budget = Math.max(0, Number(ceiling) || 0);
  const exceeds = !!budget && guardTokens > budget;
  const blocked = guardTokens <= 0 || exceeds;
  return { guardTokens, exceeds, blocked,
    message: blocked ? `Estimativa bloqueada pelo guard: faixa ${min}–${guardTokens} tokens, máximo ${guardTokens}, orçamento ${budget || 'desconhecido'}.` : '' };
}
export function hashJobKey(jobKey = '') {
  let h = 0x811c9dc5;
  for (const ch of String(jobKey)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'job-' + h.toString(16).padStart(8, '0');
}
export function timeHistoryDecision(store = {}, { provider = '', model = '', jobKey = '' } = {}) {
  const jobSamplesMs = store.jobs?.[hashJobKey(jobKey)] || [];
  const providerSamplesMs = store.providerModel?.[`${provider}|${model}`] || [];
  return estimateTimeWithHistory({ chars: 16000, languages: 1,
    providerSamplesMs, jobSamplesMs });
}
export function usageUnknownDecision(meta = {}) {
  const n = Math.max(0, Number(meta?.usageUnknown) || 0);
  return { needsReconcile: n > 0, usageUnknown: n,
    message: n > 0 ? `${n} chamada(s) sem usage do provedor na rodada anterior: gasto real desconhecido, nunca zero. OK = continuar cego com este aviso; Cancelar = parar pra conciliar no painel da empresa antes de gastar mais.` : '' };
}
// Tempo: base é histórico do provedor; job só manda com >=3 amostras.
export function estimateTimeWithHistory({ chars = 0, languages = 1,
  providerSamplesMs = [], jobSamplesMs = [] } = {}) {
  const parts = Math.max(1, Math.ceil(chars / 16000));
  const median = a => { const v = a.filter(x => Number(x) > 0).sort((x, y) => x - y);
    return v.length ? v[Math.floor(v.length / 2)] : 0; };
  const job = (jobSamplesMs || []).filter(x => Number(x) > 0);
  const prov = (providerSamplesMs || []).filter(x => Number(x) > 0);
  if (job.length >= 3) { const sec = median(job) / 1000 * parts * Math.max(1, languages) / 4;
    return { source: 'job', seconds: [Math.round(sec), Math.round(sec * 2)] }; }
  if (prov.length) { const sec = median(prov) / 1000 * parts * Math.max(1, languages) / 4;
    return { source: 'provedor', seconds: [Math.round(sec), Math.round(sec * 2)] }; }
  return { source: 'faixa', seconds: (()=>{const parts=Math.max(1,Math.ceil(chars/16000));const rounds=Math.ceil(parts/4)*Math.max(1,languages);return [rounds*20,rounds*60];})() };
}

export const cleanMetaSidecar = v => ({
  totalParts:Math.max(0,Number(v?.totalParts)||0),totalPages:Math.max(0,Number(v?.totalPages)||0),
  readyParts:Math.max(0,Number(v?.readyParts)||0),readyPages:Math.max(0,Number(v?.readyPages)||0),
  coveragePages:v?.coveragePages==null?null:Math.max(0,Number(v.coveragePages)||0),
  markerPages:Math.max(0,Number(v?.markerPages)||0),
  readyPagesUnit:v?.coveragePages==null?'legacy-unknown':'coverage+markers-separated',coverageRegression:Math.max(0,Number(v?.coverageRegression)||0),
  legitEmpty:normalizePartList(v?.legitEmpty),negativeMemory:cleanNegativeRing(v?.negativeMemory),
  usageByPart:cleanUsageByPart(v?.usageByPart),
  usageUnknown:Math.max(0,Number(v?.usageUnknown)||0),usageReconciledTokens:Math.max(0,Number(v?.usageReconciledTokens)||0),
  quality:Object.fromEntries(Object.entries(v?.quality||{}).slice(0,500)
    .filter(([k,q])=>/^\d+$/.test(k)&&q&&typeof q==='object')
    .map(([k,q])=>[k,{markers:Math.max(0,Number(q.markers)||0),len:Math.max(0,Number(q.len)||0)}])),
  timeHistory:(Array.isArray(v?.timeHistory)?v.timeHistory:[]).slice(-20)
    .filter(h=>h&&Number(h.msPerPart)>0)
    .map(h=>({provider:String(h.provider||'').slice(0,40),model:String(h.model||'').slice(0,80),jobHash:String(h.jobHash||'').slice(0,20),msPerPart:Number(h.msPerPart)}))});
export function restoreCopyDecision({ restoredJobs = [], currentJobKey = '' } = {}) {
  const jobs = [...restoredJobs].filter(Boolean);
  const otherBook = !!currentJobKey && jobs.length > 0 && !jobs.includes(currentJobKey);
  return { otherBook, replaceGlossary: !otherBook,
    message: otherBook
      ? 'Cópia de outro livro restaurada no guardado dela, sem misturar com o livro atual nem trocar o glossário. Abre aquele livro pra Retomar.'
      : 'Cópia progresso restaurada sem apagar o guardado: pronto só soma, Retomar continua sem regastar.' };
}

// 1.1.233 Nemotron checkpoint: pular por outra aba ativa não é
// sucesso (rejeita, parte incerta); missão/sem job é no-op intencional.

// 1.1.235 Nemotron restore/boot: snap corrompido saneado, nunca lança.
export function sanitizeSnapshotData(data) {
  const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const parts = {};
  if (data.parts && typeof data.parts === 'object' && !Array.isArray(data.parts))
    for (const [k, v] of Object.entries(data.parts))
      if (Array.isArray(v)) parts[k] = v.map(x => String(x || ''));
  return { ...data, done: arr(data.done), books: arr(data.books),
    training: arr(data.training),
    glossary: Array.isArray(data.glossary) ? data.glossary : [],
    languages: Array.isArray(data.languages) ? data.languages : [],
    fileNames: Array.isArray(data.fileNames) ? data.fileNames : [],
    form: data.form && typeof data.form === 'object'
      ? { ...data.form, chosenCodes: Array.isArray(data.form.chosenCodes) ? data.form.chosenCodes : [] }
      : {}, parts };
}

export const checkpointSaverDecision = ({missionOn=false,currentJobKey='',otherTab=false}={}) =>
  missionOn ? 'missao' : !currentJobKey ? 'sem-job' : otherTab ? 'outra-aba' : 'gravar';

// 1.1.236 Nemotron restoreFile: um arquivo ruim não derruba a
// restauração dos outros; chave só conta após fileFromRecord ok.
export async function restoreOneFile(rec, loadBlob, makeFile, onError) {
  try {
    if (rec?.data) return { file: makeFile(rec), key: null };
    if (!rec?.key) return { file: null, key: null };
    const blob = await loadBlob(rec.key).catch(() => null);
    if (!blob) return { file: null, key: null };
    const file = makeFile({ ...rec, data: blob });
    return { file, key: file ? rec.key : null };
  } catch (e) { onError?.(e); return { file: null, key: null }; }
}

// 1.1.237 Nemotron extract/estimate: arquivo que falhou ao ler não
// é zero caracteres — é desconhecido. Conta separado p/ a tela não
// prometer faixa numérica falsa nem esconder a falha.
export function estimateReadState(files = [], charsByFile = new Map(), failedFiles = new Set()) {
  let failed = 0, unknown = 0, knownChars = 0;
  for (const f of files || []) {
    if (charsByFile?.has?.(f)) knownChars += Number(charsByFile.get(f)) || 0;
    else if (failedFiles?.has?.(f)) failed++;
    else unknown++;
  }
  return { failed, unknown, knownChars, complete: failed === 0 && unknown === 0 };
}
export const estimateReadWarning = r => !r?.failed ? '' : r.knownChars
  ? ` ⚠ Estimativa incompleta: ${r.failed} não lido(s) fora da conta.`
  : `Estimativa desconhecida: ${r.failed} arquivo(s) não lido(s) — não é zero.`;

// 1.1.240 G1: incerta só sai depois da persistência confirmar.
// Sem persistência (pendente/falha/missão), ninguém sai da lista;
// com persistência, sai só quem tem tradução guardada de verdade
// (marcador sozinho não é pronta).
export function settleUncertainAfterPersist(uncertain = [], parts = [], persisted = false) {
  const list = Array.isArray(uncertain) ? uncertain : [];
  if (!persisted) return [...list];
  const clean = t => String(t || '').replace(/<!--[^>]*-->/g, '').trim().length;
  return list.filter(n => !clean(Array.isArray(parts) ? parts[n - 1] : ''));
}

// Página mixed por região/confiança: cada região declara origem
// (nativo/OCR/imagem), caracteres e confiança medida. Confiança
// baixa ou região sem origem não vira texto: página UNKNOWN
// nomeada para diagnóstico, nunca OCR silencioso.
export function classifyMixedRegions(regions = []) {
  const list = Array.isArray(regions) ? regions : [];
  if (!list.length) return { kind: 'UNKNOWN', confidence: null,
    reason: 'sem regiões medidas', regions: [] };
  let native = 0, ocr = 0, images = 0, confSum = 0, confWeight = 0;
  const out = [];
  for (const r of list) {
    const chars = Math.max(0, Number(r?.chars) || 0);
    const conf = r?.confidence == null ? null : Number(r.confidence);
    const origin = ['native','ocr','image'].includes(r?.origin) ? r.origin : 'unknown';
    out.push({ ...r, origin, chars, confidence: conf });
    if (origin === 'native') native += chars;
    else if (origin === 'ocr') ocr += chars;
    else if (origin === 'image') images++;
    if (conf != null && chars > 0) { confSum += conf * chars; confWeight += chars; }
  }
  const confidence = confWeight ? confSum / confWeight : null;
  if (out.some(r => r.chars > 0 && r.confidence != null &&
      (!Number.isFinite(r.confidence) || r.confidence < 0 || r.confidence > 1)))
    return { kind: 'UNKNOWN', confidence: null,
      reason: 'confiança de região inválida (fora de 0..1)', regions: out };
  if (out.some(r => r.origin === 'unknown' && r.chars > 0))
    return { kind: 'UNKNOWN', confidence, reason: 'região com texto sem origem medida', regions: out };
  if (confidence != null && confidence < 0.5 && ocr > 0)
    return { kind: 'UNKNOWN', confidence, reason: 'confiança OCR abaixo de 0,5', regions: out };
  const kind = native >= 50 && (ocr >= 50 || images > 0) ? 'MIXED'
    : ocr >= 50 && native < 50 ? 'SCANNED'
    : native >= 50 ? 'TEXT' : images > 0 ? 'SCANNED' : 'EMPTY';
  return { kind, confidence, reason: 'regiões medidas', regions: out,
    nativeChars: native, ocrChars: ocr, imageRegions: images };
}
