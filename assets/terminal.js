import { stripSecrets } from './sanitizar.js?v=1.2.170';
export const termLang = lang =>
  String(lang || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
// #176 espera no ticket: 1 linha/15s.
export const deveRegistrarEsperaTicket = (waited = 0, agora = 0, ultimo = 0) =>
  waited >= 15 && agora - ultimo >= 15000;
export const linhaProvaGpuThreads = (d = {}) =>
  `prova gpu/threads gpu=${d.gpu || 'nao-tentado'} shaderF16=${d.shaderF16 ? 1 : 0} device=${d.device || 'nao-tentado'} nucleos=${Math.round(d.nucleos || 0)} workers=${Math.round(d.workersOk || 0)}/${Math.round(d.workersTentados || 0)} workerMs=${d.workerMs == null ? 'nao-medido' : Math.round(d.workerMs)} crossOriginIsolated=${d.isolado ? 1 : 0} sharedArrayBuffer=${d.sab ? 1 : 0} motorUsaGpu=${/^[a-z0-9_-]{1,64}$/i.test(d.motorUsaGpu || '') ? d.motorUsaGpu : 'nao-provado-motor-nao-carregado'}`;
export const esperaTicketTexto = (stage = '', waited = 0) =>
  `Esperando há ${Math.max(0, Math.round(Number(waited) || 0))}s — ${String(stage || 'etapa sem nome').slice(0, 90)}`;
export const faseLog=s=>([['visao',/vis|vlm/i],['reconhecendo',/ocr/i],['extraindo',/extra/i],['traduzindo',/traduz|qwen|nllb/i],['desenhando',/diagra|desenh|monta/i]].find(x=>x[1].test(s))||['preparo'])[0];
export const STR = {
  pt: { translating: 'Traduzindo…', waitingAi: (s, who='') => `esperando ${who || 'a sua IA'} há ${s}s`, preparing: s => `preparando neste aparelho há ${s}s — nenhuma chamada de IA despachada ainda`,
    notStuck: 'Não travou: parte pronta está guardada; parar/fechar retoma daqui.',
    missionWait: 'Modo Missão: nada em disco — baixa o parcial quando der.',
    estimating: 'ETA: estimando — sai depois da 1ª parte pronta',
    eta: (a, b) => `ETA ~${a}–${b} no ritmo real das partes prontas`,
    parts: (d, t) => `partes ${d}/${t}`, keysFlying: n => `${n} parte(s) em voo`,
    logTitle: 'log — o que a IA está fazendo', autoscroll: 'rolar sozinho',
    copyLog: 'copiar log', copied: 'log copiado (sem chave, sem texto do livro)',
    progress: (pct, d, t) => `${pct}% · feitas ${d}/${t}`,
    progressNoParts: pct => `${pct}% · ainda sem partes (lendo o arquivo)`,
    elapsed: s => `já foram ${s}`, spent: (a, b) => `texto estimado ≈ ${a} · falta ≈ ${b} (visao fora)` },
  en: { translating: 'Translating…', waitingAi: (s, who='') => `waiting for ${who || 'your AI'} for ${s}s`, preparing: s => `preparing on this device for ${s}s — no AI call dispatched yet`,
    notStuck: 'Not stuck: finished parts are saved; stop/close resumes from here.',
    missionWait: 'Mission Mode: nothing on disk — download partials when you can.',
    estimating: 'ETA: estimating — appears after the first part finishes',
    eta: (a, b) => `ETA ~${a}–${b} at the real pace of finished parts`,
    parts: (d, t) => `parts ${d}/${t}`, keysFlying: n => `${n} part(s) in flight`,
    logTitle: 'log — what the AI is doing', autoscroll: 'autoscroll',
    copyLog: 'copy log', copied: 'log copied (no key, no book text)',
    progress: (pct, d, t) => `${pct}% · parts ${d}/${t}`,
    progressNoParts: pct => `${pct}% · no parts yet (reading the file)`,
    elapsed: s => `${s} elapsed`, spent: (a, b) => `text estimated ≈ ${a} · left ≈ ${b} (vision out)` },
};

export function logDiagEnabled(search = '', stored = null) {
  const q = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  if (q.get('logdiag') === '1') return true;
  if (q.get('logdiag') === '0') return false;
  return stored === '1' || stored === 1 || stored === true;
}
export function classifyOcrPage({ chars = 0, density = null, code = '' } = {}) {
  if (code) return 'falha_ocr';
  if (chars >= 30) return 'ok';
  if (chars > 0) return 'pouco-texto';
  if (density == null || !Number.isFinite(Number(density))) return 'sem-texto';
  return Number(density) < 0.001 ? 'branco_provavel'
    : 'ilustracao_ou_baixa_confianca';
}
export function honestOcrEta({ done = 0, total = 0, etaMs = 0,
  currentMs = 0, worstMs = 0, timeoutMs = 60000 } = {}) {
  if (done >= total && total > 0) return { kind: 'pronto', text: '' };
  if (currentMs > 8000 && worstMs > 0 && currentMs > worstMs * 2)
    return { kind: 'fora-do-ritmo',
      text: `aguardando página fora do ritmo há ${Math.round(currentMs / 1000)}s (teto de ${Math.round(timeoutMs / 1000)}s; se travar até lá, marco e sigo sem gastar fichinha)` };
  if (etaMs > 0 && done > 0)
    return { kind: 'ritmo',
      text: `faltam ~${Math.max(1, Math.round(etaMs / 60000))} min pelo ritmo medido` };
  return { kind: 'primeira', text: 'lendo 1ª página no aparelho…' };
}
export function diagBlock(d = {}) {
  const n = (v, fb = 'nao-medido') => v !== '' && v != null && Number.isFinite(Number(v)) ? Math.round(Number(v)) : fb;
  const cls = ['branco_provavel','ilustracao_ou_baixa_confianca','falha_ocr','sem-texto','pouco-texto','ok']
    .includes(d.classificacao) ? d.classificacao : 'nao-medido';
  const phase = cleanName(d.phase) || 'nao-informada';
  return `[DIAG v${sanitizeLogText(String(d.version || 'nao-informada')).slice(0, 12)} flag:nucleo=${n(d.nucleo)} logdiag=${n(d.logdiag)} tokenbase=${n(d.tokenbase)} paginas:${n(d.pages)} persist=${d.persisted == null ? 'nao-medido' : n(d.persisted, 0)}]\n` +
    `etapa:ocr_${phase} p:${n(d.page)} (${n(d.done)}/${n(d.total)}) decorrido:${n(d.elapsedSec)}s/${n(d.timeoutSec, 60)}s ultSinalWorker:${n(d.ultSinalSec)}s classificacao=${cls}\n` +
    `longtasks:${n(d.longtasks, 0)}(max:${n(d.longtaskMaxMs, 0)}ms) pending=${n(d.pending, 0)} fichinhas=${n(d.fichinhas, 0)} repousoChamadas=${n(d.repousoChamadas, 0)}`;
}
const cleanName = v => String(v || '').replace(/[^\w./:+-]/g, '').slice(0, 60);
export const clockOf = ts => new Date(ts).toTimeString().slice(0, 8);
function orderProofLine(d = {}, en = false, t = '') {
  const hasDoc = d.pages != null || d.parts != null || d.matchPage != null || d.selfOf != null;
  const hasLic = d.firstLicense != null || d.originalFirstLicense != null || d.lastLicense != null;
  const licVal = v => v ?? (hasDoc ? 'sem-licenca' : 'sem-amostra');
  const pdfPathVal = cleanName(d.pdfPath) || 'nao-gerado';
  const pdfDone = pdfPathVal !== 'nao-gerado';
  const pdfFluxo = pdfPathVal === 'fluxo';
  const pdfVal = v => v ?? (pdfDone ? 'nao-medido' : 'nao-gerado');
  const pdfOverlayVal = v => v ?? (!pdfDone ? 'nao-gerado' : (pdfFluxo ? 'nao-aplicavel' : 'nao-medido'));
  const pdfLicVal = v => v ?? (!pdfDone ? 'nao-gerado' : (hasLic ? 'nao-medido' : 'sem-licenca'));
  const pDist = /^[0-9x,+]+$/.test(d.pdfPDist || '')
    ? d.pdfPDist
    : (!pdfDone ? 'nao-gerado' : (pdfFluxo ? 'nao-aplicavel' : 'sem-amostra'));
  const fbMotivo = cleanName(d.fbMotivo) || (pdfDone ? 'nao_declarado' : 'nao-gerado');
  const fbFlag = v => v ?? (!pdfDone ? 'nao-gerado' : (d.fbMotivo === 'nao_solicitado' ? 'nao-aplicavel' : 'nao-medido'));
  const frontMatter = d.frontMatter ?? (hasDoc ? (hasLic ? 'nao-medido' : 'sem-licenca') : 'sem-amostra');
  return `${t} 🧭 ${en ? 'order proof' : 'prova da ordem'}: ${sanitizeLogText(String(d.what || 'sem-descricao')).slice(0, 120)} · ${en ? 'pages' : 'páginas'}=${d.pages ?? 'sem-amostra'} ${en ? 'parts' : 'partes'}=${d.ready ?? 'sem-amostra'}/${d.parts ?? 'sem-amostra'} firstLicense=${licVal(d.firstLicense)} originalFirstLicense=${licVal(d.originalFirstLicense)} frontMatter=${frontMatter} matchPage=${d.matchPage ?? 'sem-amostra'} matchScore=${d.matchScore ?? 'sem-amostra'} ownScore=${d.ownScore ?? 'sem-amostra'} selfMatch=${d.selfOk ?? 'sem-amostra'}/${d.selfOf ?? 'sem-amostra'} lastLicense=${licVal(d.lastLicense)} firstPage=${d.firstPage ?? 'sem-amostra'} originalFirstChars=${d.originalFirstChars ?? 'sem-amostra'} pdfPath=${pdfPathVal} pdfPages=${pdfVal(d.pdfPages)} pdfFirstPage=${pdfVal(d.pdfFirstPage)} pdfFirstLicense=${pdfLicVal(d.pdfFirstLicense)} pdfLastLicense=${pdfLicVal(d.pdfLastLicense)} pdfPlaced=${pdfOverlayVal(d.pdfPlaced)} pdfRendered=${pdfOverlayVal(d.pdfRendered)} pdfRenderedPages=${pdfOverlayVal(d.pdfRenderedPages)} pdfRenderedFirst=${pdfOverlayVal(d.pdfRenderedFirst)} pdfOffBox=${pdfOverlayVal(d.pdfOffBox)} pdfCached=${pdfOverlayVal(d.pdfCached)} pdfHydrated=${pdfOverlayVal(d.pdfHydrated)} pdfMissing=${pdfOverlayVal(d.pdfMissing)} pDist=${pDist} pdfBytes=${pdfVal(d.pdfBytes)} fb=${fbMotivo} fbUnicode=${fbFlag(d.fbUnicode)} fbFontkit=${fbFlag(d.fbFontkit)} fbEmbutido=${fbFlag(d.fbEmbutido)}`;
}
export function logEvent(lang, kind, d = {}, ts = Date.now()) {
  const en = termLang(lang) === 'en', t = `[${clockOf(ts)}]`;
  const part = d.part != null ? (en ? `part ${d.part}/${d.total}` : `parte ${d.part}/${d.total}`) : '';
  const who = [cleanName(d.provider), cleanName(d.model)].filter(Boolean).join('/');
  const key = d.poolIndex != null ? (en ? `key #${d.poolIndex + 1}` : `chave #${d.poolIndex + 1}`) : '';
  const job = d.label ? ` (${String(d.label).slice(0, 40)})` : '';
  switch (kind) {
    case 'dispatch': return `${t} → ${part}${job} ${en ? 'dispatched to' : 'despachada pra'} ${who || 'AI'}${key ? ' · ' + key : ''}`;
    case 'ttft': return `${t} ⚡ ${part} ${en ? 'first token in' : '1º token em'} ${Math.round(d.ms)}ms${who ? ' · ' + who : ''}`;
    case 'stream': return `${t} … ${part} ${en ? 'streaming' : 'chegando'} ~${d.tokens} tokens${key ? ' · ' + key : ''}`;
    case 'done': return `${t} ✓ ${part} ${en ? 'done' : 'pronta'}${d.ms != null ? ` em ${Math.round(d.ms / 100) / 10}s`.replace(' em ', en ? ' in ' : ' em ') : ''}${who ? ' · ' + who : ''}${key ? ' · ' + key : ''}`;
    case 'qa-ok': return `${t} ✓ ${part} QA ${en ? 'ok (glossary/markers)' : 'ok (glossário/marcadores)'}`;
    case 'qa-problem': return `${t} ! ${part} QA: ${d.issues ?? 'nao-medido'} ${en ? 'issue(s) — repair queue' : 'problema(s) — fila de reparo'}`;
    case 'reparo-tentativa': return `${t} ↻ reparo-tentativa ${part} qa ${d.qaAntes ?? 'nao-medido'}→${d.qaDepois ?? 'NÃO DISPONÍVEL'} crit ${d.criticosAntes ?? 'nao-medido'}→${d.criticosDepois ?? 'NÃO DISPONÍVEL'} despachada=${d.despachada ?? 0} aiCalls=${d.aiCalls ?? 0} fetches=${d.fetches ?? 0} candidato=${d.candidato ?? 0} aceito=${d.aceito ?? 0} motivo=${cleanName(d.motivo) || 'nao-informado'}`;
    case 'reparo-resumo': return `${t} ↻ reparo-resumo tentadas=${d.partesTentadas ?? 0} aiCalls=${d.aiCalls ?? 0} fetches=${d.fetches ?? 0} candidatos=${d.candidatosAvaliados ?? 0} naoTentadas=${d.elegiveisNaoTentadas ?? 0} pendentes=${d.pendentesDepois ?? 'NÃO DISPONÍVEL'} prontasRam=${d.prontasRam ?? 'NÃO DISPONÍVEL'} complete=${d.completenessDecision ?? 'NÃO DISPONÍVEL'} pdfReal=${d.pdfRealComplete ?? 'NÃO DISPONÍVEL'} verifyFixOk=${d.verifyFixOk ?? 'NÃO DISPONÍVEL'} checkpoint=${d.guardadasCheckpoint ?? 'NÃO DISPONÍVEL'} checkpointMotivo=${cleanName(d.checkpointMotivo) || 'NÃO DISPONÍVEL'} motivoRodada=${cleanName(d.motivoRodada) || 'nao-informado'} saneados=${d.saneadosRodada ?? 'NÃO DISPONÍVEL'}`;
    case 'progresso-saneado': return `${t} ⚠ progresso-saneado count=${d.count ?? 'nao-medido'} tipo=${cleanName(d.code) || 'nao-informado'} origem=${cleanName(d.origin) || 'desconhecida'} par=${d.pairCount ?? 'nao-medido'} resumo=${d.resumo ?? 0}${en ? ' (invalid progress shown as 0)' : ' (progresso inválido mostrado como 0)'}`;
    case 'repair': return `${t} ↻ ${en ? 'repairing only' : 'corrigindo só'} ${part}${d.issues != null ? ` (${d.issues})` : ''}`;
    case 'audit': return `${t} 🔍 ${en ? 'auditing glossary/markers (local first, no key spent)' : 'conferindo glossário/marcadores (local primeiro, sem gastar chave)'}`;
    case 'checkpoint': return `${t} 💾 ${en ? 'checkpoint saved' : 'checkpoint guardado'}: ${d.parts} ${en ? 'part(s) ready' : 'parte(s) pronta(s)'}`;
    case 'wait-limit': return `${t} ⏳ ${en ? 'AI asked to pause' : 'IA pediu pausa'}${d.statusCode ? ' HTTP ' + d.statusCode : ''} ~${Math.ceil((d.waitMs || 0) / 1000)}s (${en ? 'try' : 'tentativa'} ${d.attempt ?? 'nao-medido'})`;
    case 'waiting': return `${t} ⏳ ${en ? 'waiting for' : 'esperando'} ${who || (en ? 'AI' : 'a IA')}${key ? ' · ' + key : ''}${part ? ' · ' + part : ''} ${d.seconds}s${d.what ? ' · ' + sanitizeLogText(String(d.what)).slice(0, 120) : ''} · ${en ? 'bar holds at real work done' : 'barra parada no trabalho real'}`;
    case 'preparing': return `${t} ⏳ ${en ? 'preparing on this device' : 'preparando neste aparelho'} ${d.seconds}s — ${en ? 'no AI call dispatched yet (extracting/pre-study)' : 'nenhuma chamada de IA despachada ainda (extração/pré-estudo)'}${d.what ? ' · ' + sanitizeLogText(String(d.what)).slice(0, 120) : ''}${d.heapMB != null ? ` · heapMB=${Math.round(d.heapMB)}` : ''}${d.vis ? ' · vis=' + cleanName(d.vis) : ''}`;
    case 'job': return `${t} ▶ ${String(d.label || '').slice(0, 60)}`;
    case 'finish': return `${t} ■ ${en ? 'finished' : 'terminou'}${d.ms != null ? ` (${Math.round(d.ms / 1000)}s)` : ''}`;
    case 'stopped': return `${t} ■ ${en ? 'stopped — finished parts are saved, resume continues' : 'parado — pronto guardado, Retomar continua'}`;
    case 'api-dispatch': return `${t} ⇢ ${en ? 'dispatch' : 'despacho'} ${part} ${who || (en ? 'unknown API' : 'API desconhecida')}${key ? ' · ' + key : ''} · ${d.chars ?? d.promptChars ?? 'nao-medido'} chars · ${d.promptTokens != null ? `~${d.promptTokens} tokens` : 'promptTokens=nao-medido'}${d.attempt > 1 ? ` · ${en ? 'try' : 'tentativa'} ${d.attempt}` : ''}${d.reserves ? ` · ${d.reserves} ${en ? 'reserve key(s)' : 'chave(s) reserva'}` : ''}`;
    case 'api-start': return `${t} ⇢ fetch ${part} ${who || 'AI'}${key ? ' · ' + key : ''} · ${d.chars ?? 'nao-medido'} chars · ${d.promptTokens != null ? `~${d.promptTokens} tokens` : 'promptTokens=nao-medido'} ${en ? 'sent (text not logged)' : 'enviados (texto não vai pro log)'}`;
    case 'api-waiting': return `${t} ⏳ fetch ${part} ${who || 'AI'}${key ? ' · ' + key : ''} · ${en ? 'waiting' : 'esperando'} ${d.seconds ?? 'nao-medido'}s${d.what ? ' · ' + sanitizeLogText(String(d.what)).slice(0, 80) : ''}`;
    case 'api-timeout': return `${t} ✗ fetch ${part} ${who || 'AI'}${key ? ' · ' + key : ''} · ${en ? 'no first token in' : 'sem primeiro token em'} ${d.seconds ?? 120}s — ${en ? 'aborting, rotating to reserve if any' : 'abortando, girando pra reserva se houver'}`;
    case 'api-ttft': return `${t} ⚡ fetch ${part} TTFT ${Math.round(d.ms)}ms · ${who}${key ? ' · ' + key : ''}`;
    case 'api-stream': return `${t} … fetch ${part} ${d.chunks} chunks · ~${d.tokens} tokens · ${who}${key ? ' · ' + key : ''}`;
    case 'api-retry': return `${t} ↻ fetch ${part} ${d.status ? 'HTTP ' + d.status : cleanName(d.code) || 'retry'}${d.status === 429 ? ' (rate limit)' : ''} · ${en ? 'retry in' : 'tenta de novo em'} ${Math.ceil((d.waitMs || 0) / 1000)}s (${en ? 'try' : 'tentativa'} ${d.attempt ?? 'nao-medido'}) · ${who}${key ? ' · ' + key : ''}`;
    case 'api-done': return `${t} ✓ fetch ${part} ${en ? 'done' : 'respondeu'} ${Math.round(d.ms)}ms · ${d.tokens != null ? `~${d.tokens} tokens` : 'usage=nao-medido'} · ${who}${key ? ' · ' + key : ''}`;
    case 'api-error': return `${t} ✗ fetch ${part} ${d.status ? 'HTTP ' + d.status + ' ' : ''}${cleanName(d.code) || 'error'} · ${Math.round(d.ms || 0)}ms · ${who}${key ? ' · ' + key : ''}${d.what ? ' · ' + sanitizeLogText(String(d.what)).slice(0, 140) : ''}`;
    case 'watchdog': return `${t} ⚠ ${part} ${en ? 'waiting' : 'esperando'} ${d.seconds}s (>120s) · ${who}${key ? ' · ' + key : ''} — ${en ? 'tap Stop, then Resume to rotate key/provider' : 'toca Parar e depois Retomar pra girar chave/provedor'}`;
    case 'stage': return `${t} ▸ ${en ? 'stage' : 'etapa'}: ${sanitizeLogText(String(d.what || '')).slice(0, 160)}`;
    case 'progress': return `${t} ▸ ${en ? 'progress' : 'progresso'}: ${sanitizeLogText(String(d.what || '')).slice(0, 160)}`;
    case 'error': return `${t} ✗ ${en ? 'error' : 'erro'}: ${sanitizeLogText(String(d.what || d.code || '')).slice(0, 200)}`;
    case 'ocr-page': return `${t} ⏱ OCR ${sanitizeLogText(String(d.what || 'local')).slice(0, 24)} p.${d.page ?? 'nao-medido'}${d.index != null && d.total ? ` ${d.index}/${d.total}` : ''} ocrMs=${Math.round(d.ms || 0)} renderMs=${Math.round(d.renderMs || 0)} preprocessoMs=${Math.round(d.preprocessMs || 0)} reconhecerMs=${Math.round(d.recognizeMs || 0)} chars=${d.chars ?? 'nao-medido'} veredito=${(d.chars ?? 0) <= 0 ? 'sem-texto' : d.chars < 30 ? 'pouco-texto' : 'ok'}${d.classificacao ? ' classificacao=' + cleanName(d.classificacao) : ''}${d.densityPct != null ? ' densidadePct=' + Math.round(d.densityPct) : ''}${d.confidence != null ? ' confianca=' + Math.round(d.confidence) : ''} cached=${d.cached ? 1 : 0}${(d.renderMs || 0) + (d.preprocessMs || 0) + (d.recognizeMs || 0) > (d.ms || 0) ? ' (subtempos acumulados; ocrMs=relógio da página)' : ''}`;
    case 'ocr-manga-pagina': return `${t} ⏱ ocr-manga-pagina p.${d.page ?? 'nao-medido'}/${d.total ?? 'nao-medido'} fase=${d.fase || 'nao-informada'}` + ['abrirMs','prepararMs','reconhecerMs','agruparMs','segundaMs','totalMs','baloes','fracos','segundaPassada','segundaPassadaPulada','partes','partesFalhas','largura'].filter(f => d[f] != null).map(f => ` ${f}=${Math.round(d[f])}`).join('') + (d.code ? ` codigo=${cleanName(d.code)}` : '');
    case 'ocr-stage': return `${t} 🫀 ocr-etapa rota=${d.what||'local'} p.${d.page??'nao-medido'} etapa=${d.phase||'nao-informada'}${d.width?` largura=${Math.round(d.width)}px`:''}${d.lane!=null?` worker=${Math.round(d.lane)}`:''}${d.seconds?` faseHa=${Math.round(d.seconds)}s`:''}`;
    case 'ocr-worker': return `${t} 🫀 Worker encerrado (OCR) x${Math.round(d.workers || 0)}`;
    case 'ocr-glossary': return `${t} ⏱ ocr-glossario paginas=${d.pages||0} termos=${d.terms||0} glossarioMatches=${d.matches||0}`;
    case 'ocr-manga-resumo': return `${t} ⏱ ocr-manga-resumo paginas=${d.pages||0} baloes=${d.baloes||0} traduzidos=${d.traduzidos||0} semTraducao=${d.semTraducao||0} rejeitados=${d.rejeitados||0} completo=${d.completo?1:0}`;
    case 'ocr-summary': return `${t} ⏱ ocr-resumo rota=${sanitizeLogText(String(d.what || 'local')).slice(0, 24)} paginas=${d.pages ?? 0} ocrMsAvg=${Math.round(d.ms || 0)} ocrMsMax=${Math.round(d.maxMs || 0)} ocrMsColdAvg=${Math.round(d.coldMs || 0)} ocrMsColdMax=${Math.round(d.coldMaxMs || 0)} ocrMsColdMed=${Math.round(d.coldMedMs || 0)} cold=${d.coldPages ?? 0} cached=${d.cached ?? 0} falhas=${d.failures ?? 0} parcial=${d.partial ? 1 : 0} charsHist=${d.charsLt30 ?? 0}/${d.chars30 ?? 0}/${d.chars100 ?? 0}/${d.chars500 ?? 0} suspeitas=${d.suspect ?? 0}${d.done != null && d.totalPages ? ` janela=${d.done}/${d.totalPages}` : ''} branco=${d.branco ?? 0} ilustracao=${d.ilustracao ?? 0} falhaOcr=${d.falhaOcr ?? 0}`;
    case 'extract-timing': return `${t} ⏱ ${en ? 'extract timing' : 'tempo de extração'} ${sanitizeLogText(String(d.what || '')).slice(0, 40)}: ${en ? 'open' : 'abrir'} ${Math.round(d.openMs||0)}ms · ${en ? 'text' : 'texto'} ${Math.round(d.textMs||0)}ms · layout ${Math.round(d.layoutMs||0)}ms · ${en ? 'art/fonts' : 'arte/fontes'} ${Math.round(d.artMs||0)}ms · total ${Math.round(d.ms||0)}ms · ${d.pages ?? 'nao-medido'} ${en ? (d.pages === 1 ? 'page' : 'pages') : (d.pages === 1 ? 'página' : 'páginas')}${(d.textMs || 0) + (d.layoutMs || 0) > (d.ms || 0) ? (en ? ' (text/layout accumulated across batches; total=wall clock)' : ' (texto/layout acumulados dos lotes; total=relógio)') : ''}${d.cacheHit ? (en ? ' · cache hit (no re-extract)' : ' · cache (sem reextrair)') : ''}`;
    case 'wake-lock': return `${t} 🔆 ${en ? 'screen wake lock' : 'tela acesa (wake lock)'}: ${cleanName(d.code) || 'nao-informado'}${d.seconds != null ? ` · ${Math.round(d.seconds)}s` : ''}`;
    case 'resume-check': return `${t} ↩ ${en ? 'back to the tab' : 'voltou pra aba'}: ${d.seconds ?? 'nao-medido'}s ${en ? 'hidden' : 'escondida'} · ${d.parts ?? 0} ${en ? 'call(s) in flight' : 'chamada(s) em voo'}${d.code ? ' · ' + cleanName(d.code) : ''}`;
    case 'last-breath': return `${t} 🫀 ${en ? 'last breath' : 'último suspiro'}: ${cleanName(d.step) || 'nao-informado'} ${d.part ?? 'nao-medido'}/${d.total ?? 'nao-medido'}${d.heapMB != null ? ` · heap ${Math.round(d.heapMB)}MB` : ''} · ${cleanName(d.vis) || 'nao-informado'}${d.ageSec != null ? ` · ${Math.round(d.ageSec)}s` : ''}`;
    case 'order-proof': return orderProofLine(d, en, t);
    case 'run-header': return `${t} ▶ ${en ? 'run' : 'rodada'} v${sanitizeLogText(String(d.what || 'nao-informada')).slice(0, 12)}${d.cores ? ` · nucleos=${Math.round(d.cores)}` : ''}${d.memGB ? ` · memGB=${d.memGB}` : ''}${d.online != null ? ` · online=${d.online ? 1 : 0}` : ''}${d.heapMB != null ? ` · heapMB=${Math.round(d.heapMB)}` : ''}${d.vis ? ' · vis=' + cleanName(d.vis) : ''}${d.nucleo != null ? ' · nucleo=' + Math.round(d.nucleo) : ''}${d.logdiag != null ? ' · logdiag=' + Math.round(d.logdiag) : ''}${d.tokenbase != null ? ' · tokenbase=' + Math.round(d.tokenbase) : ''}${d.job ? ' job=' + cleanName(d.job) : ''}`; // LIC-263 fronteira do job
    case 'token-base': return `${t} 🪙 ${sanitizeLogText(String(d.what || 'token-base')).slice(0, 220)}`;
    case 'tokens-resumo': return `${t} \u{1FA99} tokens online=${d.tokensOnline ?? 'nao-medido'} (${Math.round(d.partesOnline || 0)} parte(s), usage do provedor) · tokens offline${d.tokensOfflineEstimado ? '~' : '='}${d.tokensOffline ?? 'nao-medido'}${d.tokensOfflineEstimado ? ' (estimativa chars/4, sem fichinha)' : ' (medido no aparelho, sem fichinha)'} (${Math.round(d.partesOffline || 0)} parte(s)) · usageUnknown=${Math.round(d.usageUnknown || 0)}`;
    case 'quem-trabalhou': return `${t} \u{1F916} LLM quem trabalhou: ${sanitizeLogText((Array.isArray(d.quemTrabalhou) ? d.quemTrabalhou : [d.quemTrabalhou]).filter(Boolean).join(' + ') || 'ninguem-nomeado').slice(0, 200)} runtime=${cleanName(d.runtime) || 'nao-nomeado'} gpu=${cleanName(d.gpu) || 'nao-tentado'} threadsMotor=${d.threadsMotor ?? 'nao-medido'} nucleos=${Math.round(d.nucleos || 0)} n_gpu_layers=${d.nGpuLayers ?? 'nao-medido'} motorUsaGpu=${cleanName(d.motorUsaGpu) || 'nao-provado-motor-nao-carregado'} camadasGpuPedidas=${d.camadasGpuPedidas ?? 'nao-medido'} camadasGpuEfetivas=${d.camadasGpuEfetivas ?? 'nao-medido'} adapter=${cleanName(d.adapter) || 'nao-informado'} fallback=${cleanName(d.fallback) || 'nao-informado'} motivo=${cleanName(d.fallbackMotivo) || 'nao-informado'} motorMs=${d.motorMs ?? 'nao-medido'} gpu_offload_camadas=${cleanName(d.gpuOffloadCamadas) || 'nao-medido'} gpu_hardware_util_pct=null`;
    case 'gpu-threads': return `${t} \u{1F9EA} ${linhaProvaGpuThreads(d)}`;
    case 'storage-persist': return `${t} 💾 storage-persist persist=${d.persisted == null ? 'nao-medido' : (d.persisted ? 1 : 0)}${d.persisted === 0 ? (en ? ' (browser may clear saved progress)' : ' (navegador pode limpar o guardado)') : ''}`;
    case 'stop-outcome': return `${t} ■ parar: ${cleanName(d.what) || 'solicitado'}${d.seconds != null ? ' em ' + Math.round(d.seconds) + 's' : ''} — ${en ? 'finished work stays saved' : 'pronto guardado, nada rodando parado'}`;
    case 'diag': return `${t} ${sanitizeLogText(String(d.what || '')).slice(0, 400)}`;
    case 'longtask': return `${t} ▸ ${en ? 'long tasks >50ms' : 'tarefas longas >50ms'}: ${d.pages ?? 0} · totalMs=${Math.round(d.ms || 0)} · maxMs=${Math.round(d.maxMs || 0)} · mediaMs=${d.pages ? Math.round((d.ms || 0) / d.pages) : 0}${d.phase ? ' · etapa=' + cleanName(d.phase) : ''}`;
    case 'pdf-build-error': return `${t} pdf-build-error fb=${cleanName(d.fbMotivo)||'nao_declarado'} fbUnicode=${d.fbUnicode ?? 'nao-medido'} fbFontkit=${d.fbFontkit ?? 'nao-medido'}`; // 1.1.248
    case 'info': return `${t} ▸ ${sanitizeLogText(String(d.what || '')).slice(0, 160)}`;
    case 'folgado': return `${t} ${en ? 'AI setup' : 'montar com IA'}: ${String(d.what || '').slice(0, 80)}`;
    default: return `${t} ${kind}`;
  }
}
export function sanitizeLogText(text = '') {
  return stripSecrets(text, '[chave]')
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '[e-mail]')
    .replace(/https?:\/\/\S+/g, '[link]')
    .replace(/["“”']?[\wÀ-ÿ][\wÀ-ÿ .()-]*\.(?:pdf|epub|mobi|cbz|zip|txt|md|docx|srt|vtt|ass|png|jpe?g|webp|csv|tsv|tmx|tbx|xlf|xliff)["“”']?/gi, '[arquivo]')
    .slice(0, 30000);
}
export const UNIFIED_LOG_CAP = 300;
export const LOG_SCHEMA_ABC = Object.freeze({
  A: Object.freeze(['quemTrabalhou','runtime','gpu','device','adapter','fallback','fallbackMotivo','motorMs','gpuUtil','gpuOffloadCamadas','nGpuLayers','motorUsaGpu','camadasGpuPedidas','camadasGpuEfetivas','threadsMotor','nucleos','tokensOnline','tokensOffline','usageUnknown']),
  B: Object.freeze(['allowlist','fallback','adapter','nGpuLayers','segredo-fora']),
  C: Object.freeze(['quem-trabalhou','gpu-threads','tokens-resumo']) });
const LOG_FIELDS = ['part','total','ms','tokens','chunks','status','attempt',
  'waitMs','seconds','issues','parts','poolIndex','promptTokens','chars','promptChars','reserves','pages','openMs','textMs','layoutMs','artMs','cacheHit','heapMB','ageSec',
  'ready','firstLicense','originalFirstLicense','frontMatter','matchPage','matchScore','ownScore','selfOk','selfOf','lastLicense','firstPage','originalFirstChars',
  'page','chars','cached','terms','matches','maxMs','failures','coldMs','coldMaxMs','coldMedMs','coldPages','partial','charsLt30','chars30','chars100','chars500','suspect','pdfPages','pdfFirstPage','pdfFirstLicense','pdfLastLicense','pdfPlaced','pdfRendered','pdfRenderedPages','pdfRenderedFirst','pdfOffBox','pdfCached','pdfHydrated','pdfMissing','pdfBytes','renderMs','preprocessMs','recognizeMs','width','lane','workers','index','cores','memGB','online','persisted','nucleo','logdiag','tokenbase','densityPct','confidence','branco','ilustracao','falhaOcr','totalPages','ultSinalSec','execucao','rodadaIa','rodadasIa','qaAntes','qaDepois','criticosAntes','criticosDepois','elegivelAntes','elegivelCandidato','despachada','aiCalls','fetches','candidato','mudou','aceito','partesTentadas','candidatosAvaliados','filaRestauradaAntes','worthyPosRodada0','elegiveisTentadas','elegiveisNaoTentadas','pendentesDepois','prontasRam','verifyFixOk','completenessDecision','pdfRealComplete','guardadasCheckpoint','count','pairCount','resumo','saneadosRodada','fbUnicode','fbFontkit','fbEmbutido','abrirMs','prepararMs','reconhecerMs','agruparMs','segundaMs','totalMs','baloes','fracos','segundaPassada','segundaPassadaPulada','partes','partesFalhas','largura','traduzidos','semTraducao','rejeitados','completo','shaderF16','nucleos','threadsMotor','workersOk','workersTentados','workerMs','isolado','sab','tokensOnline','tokensOffline','tokensOfflineEstimado','partesOnline','partesOffline','usageUnknown','nGpuLayers','motorMs','motorUsaGpu','camadasGpuPedidas','camadasGpuEfetivas'];
export function sanitizeLogEntry(kind, data = {}, ts = Date.now()) {
  const d = {};
  for (const f of LOG_FIELDS) if (Number.isFinite(Number(data[f])) && data[f] != null && data[f] !== '')
    d[f] = Number(data[f]);
  for (const f of ['provider','model','code','step','vis','pdfPath','classificacao','origin','gpu','device','runtime','adapter','fallback','fallbackMotivo','gpuUtil','gpuOffloadCamadas'])
    if (data[f]) d[f] = cleanName(data[f]);
  const MOTIVOS = ['qa_reduziu','saiu_de_copia','qa_aumentou','criticos_subiram','sem_melhoria','sem_chave_viva','sem_provedor','soberania','sem_entrada_viva','teto_reparo','orcamento','transitorio_esgotado','resposta_vazia','parado','sleep_abortado','network','auth','fatal','erro_nao_classificado','concluida','sem_correcao','abortado','ok'];
  if (['inicio','reconhecendo','lida','guardado','falha','segunda-chance'].includes(data.fase)) d.fase = data.fase;
  if (MOTIVOS.includes(data.motivo)) d.motivo = data.motivo;
  if (MOTIVOS.includes(data.motivoRodada)) d.motivoRodada = data.motivoRodada;
  if (['ok','nao_solicitado','falha_unicode','falha_fontkit','sem_fontkit','embed_falhou','nao_declarado'].includes(data.fbMotivo)) d.fbMotivo = data.fbMotivo; // 1.1.246 G0
  if (/^[0-9x,+]{1,80}$/.test(data.pdfPDist || '')) d.pdfPDist = data.pdfPDist;
  if (data.quemTrabalhou) d.quemTrabalhou = (Array.isArray(data.quemTrabalhou)
    ? data.quemTrabalhou : [data.quemTrabalhou]).slice(0, 6)
    .map(x => sanitizeLogText(String(x)).slice(0, 120));
  for (const f of ['what','label','phase'])
    if (data[f]) d[f] = sanitizeLogText(String(data[f]).replace(/\s+/g, ' ')).slice(0, 200);
  return { kind: String(kind || 'info').replace(/[^\w-]/g, '').slice(0, 24) || 'info',
    data: d, ts: Number.isFinite(Number(ts)) ? Number(ts) : Date.now() };
}
export function createUnifiedLog({ cap = UNIFIED_LOG_CAP, seed = [],
  now = () => Date.now() } = {}) {
  const entries = [];
  const push = (kind, data = {}, ts) => {
    const e = sanitizeLogEntry(kind, data, ts ?? now());
    const last = entries[entries.length - 1];
    if ((e.kind === 'waiting' || e.kind === 'preparing' || e.kind === 'wait-limit') && last?.kind === e.kind) entries.pop(); // #74 contagem 1x/s não expulsa api-error do buffer
    // 1.1.194 (log de campo 301p): etapa+progresso repetidos só
    // mudando o número coalescem no par mais novo — o buffer de 300
    // não expulsa o começo da rodada. Etapa nova de verdade fica.
    const norm = x => String(x?.data?.what || '').replace(/\d+/g, '#');
    if (e.kind === 'stage' && last?.kind === 'progress' &&
        entries[entries.length - 2]?.kind === 'stage' &&
        norm(entries[entries.length - 2]) === norm(e)) entries.splice(-2);
    else if (e.kind === 'progress' && last?.kind === 'progress' &&
        norm(last) === norm(e)) entries.pop();
    // ocr-etapa da mesma página: uma linha, fase atual + idade da
    // página (p.240 parada em reconhecendo aparece com faseHa).
    if (e.kind === 'ocr-stage' && last?.kind === 'ocr-stage' &&
        last.data.page === e.data.page) {
      e.data.seconds = Math.max(0, Math.round((e.ts - (last.ts - (last.data.seconds || 0) * 1000)) / 1000));
      entries.pop(); }
    entries.push(e);
    if (entries.length > cap) entries.splice(0, entries.length - cap);
    return e;
  };
  for (const e of seed || []) push(e.kind, e.data || {}, e.ts);
  return { push, list: () => entries.map(e => ({ ...e, data: { ...e.data } })),
    clear: () => { entries.length = 0; }, get size() { return entries.length; } };
}
export function unifiedLogLines(entries = [], lang = 'pt',
  { maxLines = 120, maxChars = 2600 } = {}) {
  const list = Array.isArray(entries) ? entries : entries?.list?.() || [];
  let lines = list.slice(-maxLines)
    .map(e => sanitizeLogText(logEvent(lang, e.kind, e.data || {}, e.ts))
      .slice(0, e.kind === 'order-proof' ? 760 : 240)); // 240 cortava pdf*; estados nomeados pedem 760
  while (lines.length > 1 && lines.join('\n').length > maxChars) lines.shift();
  return lines;
}
export const unifiedLogText = (entries, lang, opts) =>
  unifiedLogLines(entries, lang, opts).join('\n');
// 1.1.58: último suspiro ~300B no localStorage (sem texto/chave/
// arquivo): active no trabalho pesado, clean no fim/parada; reabrir
// active = sessão sem fechamento limpo (não prova OOM). Missão não
// grava; active fresco de outra aba não é roubado.
export const LAST_BREATH_KEY = 'tradutor-ultimo-suspiro';
export const LAST_BREATH_STEPS = ['prepare','reference','extract','pre-study','translate','qa','build-pdf','build-epub','build-mobi','build-zip','download','idle'];
const breathStep = v => LAST_BREATH_STEPS.includes(v) ? v : 'prepare';
export const LAST_BREATH_SUBS = ['cache','renderizando','preprocessando','reconhecendo','pronta'];
const breathSub = v => LAST_BREATH_SUBS.includes(v) ? v : '';
const breathNum = (v, max = 1000000) => Number.isFinite(Number(v))
  ? Math.min(max, Math.max(0, Math.round(Number(v)))) : 0;
export function lastBreathRecord({ version = '', run = '', status = 'active',
  step = 'prepare', index = 0, total = 0, ts = Date.now(), startedAt = ts,
  heapBytes = null, visibility = 'visible', sub = '', page = 0,
  width = 0, worker = null } = {}) {
  return { v: String(version).replace(/[^0-9.]/g, '').slice(0, 12),
    run: String(run).replace(/[^\w-]/g, '').slice(0, 24),
    st: status === 'clean' ? 'clean' : 'active', step: breathStep(step),
    idx: `${breathNum(index)}/${breathNum(total)}`, ts: breathNum(ts, 9999999999999),
    ms: breathNum(ts - startedAt, 86400000),
    heapMB: heapBytes == null || !Number.isFinite(Number(heapBytes)) ? null
      : breathNum(Number(heapBytes) / 1048576, 100000),
    vis: visibility === 'hidden' ? 'hidden' : 'visible',
    sub: breathSub(sub), page: breathNum(page), width: breathNum(width, 10000),
    worker: worker == null || !Number.isFinite(Number(worker)) ? null
      : breathNum(worker, 16) };
}
export function parseLastBreath(raw) {
  try { const o = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!o || !['active','clean'].includes(o.st)) return null;
    const [index, total] = String(o.idx || '0/0').split('/').map(Number);
    return { ...lastBreathRecord({ version: o.v, run: o.run, status: o.st,
      step: o.step, index, total, ts: o.ts, startedAt: o.ts - (o.ms || 0),
      heapBytes: o.heapMB == null ? null : o.heapMB * 1048576,
      visibility: o.vis, sub: o.sub, page: o.page, width: o.width,
      worker: o.worker }), index: breathNum(index), total: breathNum(total) };
  } catch { return null; }
}
export function createLastBreath({ storage = null, version = '', runId = '',
  now = () => Date.now(), heapBytes = () => null,
  visibility = () => 'visible', enabled = () => true,
  sameSessionRun = '', staleMs = 20000, throttleMs = 3000 } = {}) {
  const read = () => { try { return parseLastBreath(storage?.getItem(LAST_BREATH_KEY)); }
    catch { return null; } };
  const previous = read();
  const ageMs = previous ? Math.max(0, now() - previous.ts) : 0;
  const sudden = previous?.st === 'active' &&
    (previous.run === sameSessionRun || ageMs > staleMs) ? previous : null;
  let blocked = previous?.st === 'active' && !sudden && previous.run !== runId;
  let current = null, lastWrite = 0, lastStep = '';
  const write = rec => { try { if (storage && enabled())
    storage.setItem(LAST_BREATH_KEY, JSON.stringify(rec)); } catch {} };
  const unblockIfStale = () => { if (!blocked) return true;
    const stored = read();
    if (!stored || stored.st === 'clean' || stored.run === runId ||
        now() - stored.ts > staleMs) { blocked = false; return true; }
    return false; };
  return { previous, sudden, get blocked() { return blocked; },
    mark(step, index = 0, total = 0, { force = false, sub = '', page = 0,
        width = 0, worker = null } = {}) {
      if (!enabled() || !unblockIfStale()) return null;
      const ts = now(), cleanStep = breathStep(step), cleanSub = breathSub(sub);
      const sameStage = current?.step === cleanStep && (current?.sub || '') === cleanSub;
      current = lastBreathRecord({ version, run: runId, status: 'active',
        step: cleanStep, index, total, ts, sub: cleanSub, page, width, worker,
        startedAt: sameStage ? current.ts - current.ms : ts,
        heapBytes: heapBytes(), visibility: visibility() });
      if (force || cleanStep + '/' + cleanSub !== lastStep || ts - lastWrite >= throttleMs) {
        write(current); lastWrite = ts; lastStep = cleanStep + '/' + cleanSub; }
      return current; },
    flush() { if (current && enabled() && unblockIfStale()) {
      current = lastBreathRecord({ ...current, version: current.v,
        index: current.idx.split('/')[0],
        total: current.idx.split('/')[1], ts: now(),
        startedAt: current.ts - current.ms, heapBytes: heapBytes(),
        visibility: visibility() });
      write(current); lastWrite = now(); } return current; },
    clean(step = 'idle') { if (!unblockIfStale()) return null;
      current = lastBreathRecord({ version, run: runId, status: 'clean',
        step, index: 0, total: 0, ts: now(), heapBytes: heapBytes(),
        visibility: visibility() });
      write(current); lastWrite = now(); lastStep = current.step;
      return current; },
    clear() { current = null; try { storage?.removeItem(LAST_BREATH_KEY); } catch {} },
    current: () => current ? { ...current } : null };
}
// #55: scan ("página inteira 9 de 14") caía em prepare 0/0.
export function breathStageInfo(stage = '', detail = '') {
  const text = `${stage} ${detail}`.toLowerCase();
  const m = text.match(/(?:página inteira|pagina inteira|página|pagina|parte|lote|escaneada|carga)\s+(\d+)\s+de\s+(\d+)/);
  const step = /epub/.test(text) ? 'build-epub' : /mobi/.test(text) ? 'build-mobi'
    : /zip|empacotando/.test(text) ? 'build-zip' : /baixar|download/.test(text) ? 'download'
    : /diagramando|montando o pdf|gerando o pdf/.test(text) ? 'build-pdf'
    : /conferindo|corrigindo|glossário e marcadores/.test(text) ? 'qa'
    : /traduzindo|tradução/.test(text) ? 'translate'
    : /termos do próprio|auto-referência|pré-estudo/.test(text) ? 'pre-study'
    : /extraindo|lendo o original|ocr|escaneada|lendo as páginas|lendo página/.test(text) ? 'extract'
    : /carga|referência/.test(text) ? 'reference' : 'prepare';
  return { step, index: m ? +m[1] : 0, total: m ? +m[2] : 0 };
}
export function lastBreathText(rec, lang = 'pt', now = Date.now()) {
  if (!rec) return '';
  const en = termLang(lang) === 'en';
  const ageSec = Math.max(0, Math.round((now - rec.ts) / 1000));
  return (en ? 'Last breath (previous session ended without a clean finish — tab closed/killed, not proof of OOM): '
    : 'Último suspiro (sessão anterior terminou sem fechamento limpo — aba fechada/morta, não é prova de OOM): ')
    + `step=${rec.step}${rec.sub ? '/' + rec.sub : ''} idx=${rec.idx}${rec.page ? ' page=' + rec.page : ''}${rec.width ? ' width=' + rec.width + 'px' : ''}${rec.worker != null ? ' worker=' + rec.worker : ''} stageMs=${rec.ms ?? 'nao-medido'} heapMB=${rec.heapMB ?? 'nao-medido'} vis=${rec.vis} ageSec=${ageSec} version=${rec.v || 'nao-informada'}`;
}

// 1.1.60 (hipótese da IA convidada): tela apagada/aba em segundo
// plano congela timers/fetch no Android. Wake Lock: tela acesa SÓ na
// rodada; sem suporte/recusa, log diz e segue. Volta: readquire.
export function createWakeLockGuard({ wakeLock = null, log = () => {},
  now = () => Date.now(), visibleNow = () => true } = {}) {
  let sentinel = null, wanted = false, state = wakeLock?.request ? 'idle' : 'unsupported';
  let hiddenAt = 0, generation = 0, pending = null, pendingGen = -1, activeSince = 0;
  const acquire = () => {
    if (!wanted || sentinel) return Promise.resolve(state);
    if (pending && pendingGen === generation) return pending;
    if (!wakeLock?.request) { if (state !== 'unsupported') state = 'unsupported';
      log('wake-lock', { code: 'unsupported' }); return Promise.resolve(state); }
    const gen = generation; pendingGen = gen;
    pending = (async () => {
      try { const s = await wakeLock.request('screen');
        if (!wanted || gen !== generation) {
          try { await s.release?.(); } catch {}
          return state; }
        sentinel = s; state = 'active'; activeSince = now();
        s.addEventListener?.('release', () => {
          if (sentinel !== s) return;
          sentinel = null;
          if (state === 'active') state = 'released';
          log('wake-lock', { code: 'released', seconds: Math.round((now() - activeSince) / 1000) });
          if (wanted && visibleNow() && now() - activeSince > 5000)
            acquire().catch(() => {}); });
        log('wake-lock', { code: 'active' });
      } catch { if (gen === generation) { sentinel = null; state = 'denied';
        log('wake-lock', { code: 'denied' }); } }
      return state; })().finally(() => { if (pendingGen === gen) pending = null; });
    return pending; };
  return { get state() { return state; }, get wanted() { return wanted; },
    async start() { wanted = true; return acquire(); },
    async stop() { wanted = false; generation++;
      const s = sentinel; sentinel = null;
      if (state === 'active') state = 'released';
      try { await s?.release?.(); } catch {}
      if (s) log('wake-lock', { code: 'released' }); return state; },
    hidden() { hiddenAt = now(); return hiddenAt; },
    // Voltou pra aba: segundos escondida + readquire + código fechado
    // pra UI/log decidirem a retomada (rede abortada gira na reserva).
    async visible(inflight = 0) { const seconds = hiddenAt
        ? Math.max(0, Math.round((now() - hiddenAt) / 1000)) : 0;
      hiddenAt = 0;
      const code = !wanted ? 'idle' : inflight > 0 ? 'inflight' : 'preparing';
      if (wanted) await acquire();
      log('resume-check', { seconds, parts: inflight, code });
      return { seconds, inflight, code, state }; } };
}
// Etapa/detalhe vindos do motor (pt) traduzidos na exibição: varredura
// das linhas conhecidas p/ UI em inglês nunca mostrar português.
const STAGE_EN = [
  [/^Guardado \(não está rodando\): /, 'Saved (not running): '], // 1.1.76 ticket #15
  [/^Traduzindo…$/, 'Translating…'], [/^Traduzindo texto…$/, 'Translating text…'],
  [/^Traduzindo legendas…$/, 'Translating subtitles…'], [/^Traduzindo balões…$/, 'Translating speech balloons…'],
  [/^Extraindo o texto do livro…$/, 'Extracting the book text…'],
  [/^Conferindo glossário e marcadores…$/, 'Checking glossary and markers…'],
  [/^Corrigindo só a parte com problema…$/, 'Repairing only the problem part…'],
  [/^Esperando o limite da sua IA…$/, 'Waiting out your AI limit…'],
  [/^Carregando o motor…$/, 'Loading the engine…'], [/^Pronto!$/, 'Done!'],
  [/^Parado\.$/, 'Stopped.'], [/^Colocando o texto de volta no lugar…$/, 'Putting the text back in place…'],
  [/^Continuando de onde parou…$/, 'Resuming where it stopped…'],
  [/^OCR local…$/, 'Local OCR…'], [/^OCR local das páginas escaneadas…$/, 'Local OCR of scanned pages…'],
  [/^Detectando mangá ou quadrinhos…$/, 'Detecting manga/comics…'],
  [/^Lendo os balões \(OCR\)…$/, 'Reading balloons (OCR)…'],
  [/^Desenhando de volta…$/, 'Drawing back…'], [/^Empacotando CBZ…$/, 'Packing CBZ…'],
  [/^Estação Espacial.*$/, 'Space Station: local engine on this device'],
  [/^Rede\/chave falhou.*$/, 'Network/key failed — local Space Station'],
  [/^Arquivo (\d+) de (\d+):/, 'File $1 of $2:'],
  [/^Lendo o original como referência…$/, 'Reading the original as its own reference…'],
  [/^Original como referência de si mesmo$/, 'Original as its own reference'], [/^Carga (\d+) de (\d+)/, 'Reference $1 of $2'],
];
export function stageLabel(lang, stage = '') {
  if (termLang(lang) === 'pt') return stage;
  const saved = stage.match(/^Guardado \(não está rodando\): (.*)$/s);
  if (saved) return 'Saved (not running): ' + stageLabel(lang, saved[1]);
  for (const [re, en] of STAGE_EN) if (re.test(stage)) return stage.replace(re, en);
  return stage;
}
export function detailLabel(lang, detail = '') {
  if (termLang(lang) === 'pt') return detail;
  return String(detail)
    .replace(/Página (\d+) de (\d+)/g, 'Page $1 of $2')
    .replace(/parte (\d+) de (\d+)/g, 'part $1 of $2')
    .replace(/lote (\d+) de (\d+)/g, 'batch $1 of $2')
    .replace(/página (\d+) de (\d+)/g, 'page $1 of $2')
    .replace(/(\d+) em paralelo/g, '$1 in parallel')
    .replace(/esperando a sua IA responder/g, 'waiting for your AI to answer')
    .replace(/(\d+) páginas/g, '$1 pages')
    .replace(/(\d+) termos da carga/g, '$1 reference terms')
    .replace(/correção local primeiro, sem gastar chave/g, 'local fix first, no key spent')
    .replace(/Diagramando página por página/g, 'Laying out page by page')
    .replace(/a IA pediu pausa de ~(\d+)s \(tentativa (\d+)\); nada se perdeu/g,
      'the AI asked to pause ~$1s (try $2); nothing was lost')
    .replace(/escaneada (\d+) de (\d+) \(página (\d+)\)/g, 'scanned $1 of $2 (page $3)')
    .replace(/(\d+) termo\(s\) do próprio arquivo \(procedência marcada; referência sua manda\)/g, '$1 term(s) from the file itself (provenance marked; your reference wins)');
}
// --- ETA + progresso honesto -------------------------------------
// % = trabalho pesado pronto/total: extração 5, tradução 87 (peso =
// caracteres da parte), QA/reparo 4, diagramação 4. Timer NUNCA avança
// a barra: esperando IA, ela para e o rótulo mostra os segundos.
export function weightedBar({ extractFrac = 0, translateFrac = null, qaFrac = 0, done = false } = {}) {
  if (done) return 100;
  const frac=v=>Number.isFinite(+v)?Math.min(1,Math.max(0,+v)):0;
  return Math.min(99, Math.floor(frac(extractFrac) * 5 + frac(translateFrac) * 87 + frac(qaFrac) * 4));
}
// Percentual manga por fase (campo 23:02-23:09): leitura/upscale/
// visao/OCR/traducao dividem a faixa inicial por pagina; desenho,
// QC grade e empacotar tem faixas proprias que ANDAM pagina a
// pagina. Antes toda fase era pagina/total*95: visao p.55 ja dava
// ~91 e desenho p.3..55 + QC + empacotar ficavam presos em 91.
// Respiro nao inventa numero: null = mantem o ultimo percentual.
export function progressoMangaFase(phase = '', page = 0, total = 0, detail = '') {
  const t = Math.max(1, Math.trunc(Number(total) || 1));
  const pg = Math.min(t, Math.max(0, Math.trunc(Number(page) || 0)));
  const frac = Math.max(0, pg - 1) / t; // inicio da pagina atual
  const fase = /QC grade/i.test(String(detail)) ? 'qc-grade' : String(phase || '');
  const faixa = (ini, fim) => Math.floor(ini + (fim - ini) * frac);
  if (fase === 'respiro-termico') return null;
  if (fase === 'detectando') return pg ? faixa(0, 3) : 2;
  if (['upscale-chegada', 'visao', 'ocr'].includes(fase)) return faixa(3, 60);
  if (['modelo-local', 'traduzindo'].includes(fase)) return faixa(60, 70);
  if (fase === 'revisando') return faixa(70, 73);
  if (fase === 'desenhando') return faixa(73, 90);
  if (fase === 'qc-grade') return faixa(90, 96);
  if (fase === 'empacotando') return 97;
  return faixa(3, 60);
}
// Contadores por fase (externa percentual/QC): a barra geral e
// estimativa ponderada; estes contadores sao a verdade semantica.
// Guardado conta como lida E reutilizada (subconjunto), reparo/
// segunda chance fica separado e nao vira progresso novo, e
// nenhuma fase sozinha declara pagina pronta (gate decide).
export function contadoresFasesManga(o = {}) {
  const total = Math.max(0, Math.trunc(Number(o.total) || 0));
  const clamp = v => Math.min(total,
    Math.max(0, Math.trunc(Number(v) || 0)));
  const lidas = clamp(o.lidas);
  const c = { total, lidas,
    reutilizadas: Math.min(lidas, clamp(o.reutilizadas)),
    traduzidas: clamp(o.traduzidas), desenhadas: clamp(o.desenhadas),
    qc: clamp(o.qc), empacotadas: clamp(o.empacotadas),
    reparo: Math.max(0, Math.trunc(Number(o.reparo) || 0)),
    prontas: 0 };
  c.texto = `lidas ${c.lidas}/${total} · reutilizadas ` +
    `${c.reutilizadas}/${total} · traduzidas ${c.traduzidas}/${total} · ` +
    `desenhadas ${c.desenhadas}/${total} · QC ${c.qc}/${total} · ` +
    `empacotadas ${c.empacotadas}/${total}` +
    (c.reparo ? ` · reparo ${c.reparo}` : '');
  return Object.freeze(c);
}
export function createTracker({ now = () => Date.now() } = {}) {
  const jobs = new Map();
  const job = id => {
    if (!jobs.has(id)) jobs.set(id, { label: '', total: 0, weights: [], done: new Set(),
      started: new Map(), firstToken: new Set(), inflight: new Set(),
      emaPerWeight: 0, samples: 0, lastDoneAt: 0 });
    return jobs.get(id);
  };
  const weightOf=(j,part)=>Number.isFinite(+j.weights[part-1])&&+j.weights[part-1]>0?+j.weights[part-1]:1;
  return {
    setJob(id, { label = '', total = 0, weights = [] } = {}) {
      const j = job(id); j.label = label;
      if (total) j.total = total;
      if (weights.length) j.weights = weights;
      // partes já prontas (retomada) contam como trabalho feito, sem
      // fingir ritmo: só entram no %; ETA espera parte nova terminar.
      return j;
    },
    markDone(id, parts = []) { const j = job(id); parts.forEach(p => j.done.add(p)); },
    startPart(id, part) { const j = job(id); j.inflight.add(part);
      if (!j.started.has(part)) j.started.set(part, now()); },
    token(id, part) { const j = job(id);
      if (j.firstToken.has(part) || !j.started.has(part)) return null;
      j.firstToken.add(part); return now() - j.started.get(part); },
    donePart(id, part) {
      const j = job(id), t = now();
      const ms = j.started.has(part) ? t - j.started.get(part) : null;
      j.inflight.delete(part); j.done.add(part); j.lastDoneAt = t;
      if (ms != null && ms > 0) {
        const rate = ms / weightOf(j, part); // ms por unidade de peso
        j.emaPerWeight = j.samples ? j.emaPerWeight * 0.65 + rate * 0.35 : rate;
        j.samples++;
      }
      return ms;
    },
    // legenda/mangá: avanço por lote/página, ritmo entre lotes.
    doneUpTo(id, n, total) {
      const j = job(id), t = now();
      if (total) j.total = total;
      const before = j.done.size;
      for (let p = 1; p <= n; p++) j.done.add(p);
      if (j.done.size > before) {
        const rate = j.lastDoneAt ? (t - j.lastDoneAt) / (j.done.size - before) : 0;
        if (rate > 0) { j.emaPerWeight = j.samples ? j.emaPerWeight * 0.65 + rate * 0.35 : rate; j.samples++; }
        j.lastDoneAt = t;
      }
    },
    snapshot(id) {
      const j = jobs.get(id);
      if (!j || !j.total) return { known: false, done: 0, total: 0, frac: null, inflight: 0 };
      const totalW = Array.from({ length: j.total }, (_, i) => weightOf(j, i + 1))
        .reduce((a, b) => a + b, 0);
      const doneW = [...j.done].reduce((a, p) => a + weightOf(j, p), 0);
      const remainingW = Math.max(0, totalW - doneW);
      const inflight = Math.max(1, j.inflight.size);
      let eta = null;
      if (remainingW === 0) eta = [0, 0];
      else if (j.samples > 0) {
        const base = remainingW * j.emaPerWeight / inflight / 1000; // s
        const [lo, hi] = j.samples === 1 ? [0.55, 1.9] : j.samples <= 3 ? [0.7, 1.6] : [0.8, 1.35];
        // Campo 20:21: ETA 1s com etapa OCR parada ha 25s. Idade
        // desde o ultimo avanco e piso honesto do restante.
        const idadeEtapaS = j.lastDoneAt ? Math.max(0, (now() - j.lastDoneAt) / 1000) : 0;
        eta = [Math.max(base * lo, idadeEtapaS * 0.8),
          Math.max(base * hi, idadeEtapaS * 1.35)];
      }
      return { known: eta != null, done: j.done.size, total: j.total,
        frac: totalW ? doneW / totalW : null, inflight: j.inflight.size,
        samples: j.samples, eta, label: j.label };
    },
    // Global = soma dos jobs conhecidos (arquivo×língua sequenciais);
    global() {
      let done = 0, total = 0, doneW = 0, totalW = 0, etaLo = 0, etaHi = 0,
        anyEta = false, unknownJobs = 0, inflight = 0;
      for (const [id, j] of jobs) {
        const s = this.snapshot(id);
        if (!j.total) { unknownJobs++; continue; }
        done += s.done; total += s.total; inflight += s.inflight;
        const tw = Array.from({ length: j.total }, (_, i) => weightOf(j, i + 1)).reduce((a, b) => a + b, 0);
        totalW += tw; doneW += (s.frac || 0) * tw;
        if (s.eta) { etaLo += s.eta[0]; etaHi += s.eta[1]; anyEta = true; }
        else if (s.done < s.total) unknownJobs++;
      }
      return { done, total, frac: totalW ? doneW / totalW : null, inflight,
        eta: anyEta ? [etaLo, etaHi] : null, unknownJobs };
    },
    inflightParts() { const out = [];
      for (const [id, j] of jobs) for (const part of j.inflight)
        out.push({ jobId: id, part, total: j.total, startedAt: j.started.get(part) || 0 });
      return out; },
    reset() { jobs.clear(); },
  };
}
export const fmtDur = s => s < 90 ? `${Math.max(1, Math.round(s))}s`
  : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`;
export function etaText(lang, snap) {
  const L = STR[termLang(lang)];
  if (!snap || !snap.eta) return L.estimating;
  if (snap.eta[1] <= 0) return termLang(lang) === 'en' ? 'ETA: done' : 'ETA: pronto';
  return L.eta(fmtDur(snap.eta[0]), fmtDur(snap.eta[1])) +
    (snap.unknownJobs ? (termLang(lang) === 'en'
      ? ` (+${snap.unknownJobs} job(s) not measured yet)` : ` (+${snap.unknownJobs} job(s) ainda sem medida)`) : '');
}
// --- Botão do folgado da IA v1: molde seguro ----------------------
// A IA da pessoa sugere TEXTOS/ORDEM/TEMA/GLOSSÁRIO em JSON fechado.
// Código executável, HTML, URL e chave são rejeitados na validação;
// a tela renderiza tudo com textContent. Prévia antes, desfazer depois.
export const FOLGADO_THEMES = {
  verde: { bg: '#0b1020', accent: '#7ee787', button: '#f4c542' },
  dourado: { bg: '#171106', accent: '#f4c542', button: '#7ee787' },
  azul: { bg: '#06121f', accent: '#79c0ff', button: '#f4c542' },
  roxo: { bg: '#150a24', accent: '#d2a8ff', button: '#f4c542' },
  papel: { bg: '#f5efe0', accent: '#5b4a1f', button: '#2ea043' },
};
export const FOLGADO_ORDER = ['arquivo', 'referencia', 'chave', 'lingua', 'traduzir'];
const CODE_RE = /<|>|javascript:|data:text|https?:\/\/|\bfunction\b|=>|\beval\b|\bimport\b|on\w+\s*=|\$\{|;\s*\w+\s*\(/i;
const cleanText = (v, cap) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, cap);
  return s && !CODE_RE.test(s) ? s : '';
};
export function parseFolgadoPlan(text = '') {
  const raw = String(text || '');
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  let data; try { data = JSON.parse(m[0]); } catch { return null; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const plan = {
    title: cleanText(data.title, 60),
    greeting: cleanText(data.greeting, 240),
    help: cleanText(data.help, 400),
    theme: FOLGADO_THEMES[data.theme] ? data.theme : 'verde',
    order: [...new Set((Array.isArray(data.order) ? data.order : [])
      .filter(id => FOLGADO_ORDER.includes(id)))],
    glossary: (Array.isArray(data.glossary) ? data.glossary : []).slice(0, 20)
      .map(g => ({ original: cleanText(g?.original, 60), translation: cleanText(g?.translation, 60) }))
      .filter(g => g.original && g.translation),
  };
  if (plan.order.length < 2) plan.order = [...FOLGADO_ORDER];
  if (!plan.title && !plan.greeting && !plan.help && !plan.glossary.length) return null;
  return plan;
}
export function folgadoPrompt({ lang = 'pt', goal = '', language = '' } = {}) {
  const en = termLang(lang) === 'en';
  return (en
    ? 'You set up a 1-click book translator screen for this person. Reply with ONLY one JSON object, no code, no HTML, no URLs, no keys: {"title":"<=60 chars","greeting":"<=240 chars","help":"<=400 chars, simple steps","theme":"verde|dourado|azul|roxo|papel","order":["arquivo","referencia","chave","lingua","traduzir"],"glossary":[{"original":"term","translation":"term"}]}. Glossary: at most 20 likely terms for the goal, only if confident; empty list if unsure — never invent official terms.'
    : 'Você monta a tela de um tradutor de livros em 1 clique pra esta pessoa. Responda SÓ com um objeto JSON, sem código, sem HTML, sem URL, sem chave: {"title":"<=60 caracteres","greeting":"<=240 caracteres","help":"<=400 caracteres, passos simples","theme":"verde|dourado|azul|roxo|papel","order":["arquivo","referencia","chave","lingua","traduzir"],"glossary":[{"original":"termo","translation":"termo"}]}. Glossário: no máximo 20 termos prováveis pro objetivo, só com confiança; lista vazia se não souber — nunca invente termo oficial.')
    + `\n${en ? 'Goal' : 'Objetivo'}: ${String(goal).slice(0, 300) || (en ? 'translate my file' : 'traduzir meu arquivo')}`
    + (language ? `\n${en ? 'Target language' : 'Língua de saída'}: ${String(language).slice(0, 60)}` : '');
}
// Estimativa da chamada de montar: ~1,5k tokens entrada + 0,8k saída.
export const FOLGADO_TOKENS = [1800, 2600];
export function parseKeysPaste(text = '') {
  return [...new Set(String(text || '').split(/[\s,;]+/).map(s => s.trim()).filter(Boolean))];
}
export const FOLGADO_EXAMPLES = {
  pt: ['Exemplo Mar Morto: objetivo "manuscritos do Mar Morto" → a IA sugere tela com juramentado em destaque no texto de ajuda, glossário hebraico/aramaico sugerido (você confere termo a termo; [lacuna] nunca se completa) e transcrição .txt/.md leve em vez de scan.',
    'Exemplo boleto: objetivo "boleto que chegou na minha mão, em outro país" → a IA sugere ordem arquivo→língua→traduzir e ajuda simples. Aviso honesto: número/código de barras do boleto é dado sensível — confira antes de mandar qualquer texto pra IA; o site não lê código de barras nesta versão.'],
  en: ['Dead Sea example: goal "Dead Sea Scrolls" → the AI suggests help text highlighting sworn mode, a suggested Hebrew/Aramaic glossary (you check term by term; [lacuna] is never filled in) and a light .txt/.md transcription instead of a scan.',
    'Bill example: goal "a bill handed to me in another country" → the AI suggests file→language→translate order and simple help. Honest warning: bill numbers/barcodes are sensitive — check before sending any text to an AI; this version does not read barcodes.'],
};
export const STAGES = {
  pt: [['carga','lendo carga'],['extraindo','extraindo'],['traduzindo','traduzindo'],['qa','QA/reparo'],['montando','montando'],['pronto','pronto']],
  en: [['carga','reading reference'],['extraindo','extracting'],['traduzindo','translating'],['qa','QA/repair'],['montando','assembling'],['pronto','done']],
};
export function stageOf(stage = '', detail = '') {
  const x = (stage + ' ' + detail).toLowerCase();
  if (/pronto|done/.test(x)) return 'pronto';
  if (/carga|reference|glossário da carga/.test(x) && /lendo|reading|carga \d/.test(x)) return 'carga';
  if (/conferindo|corrigindo|audit|repair|qa/.test(x)) return 'qa';
  if (/colocando|diagramando|montando|assembl|empacotando|desenhando/.test(x)) return 'montando';
  if (/extraindo|ocr|detectando|lendo os balões|extract/.test(x)) return 'extraindo';
  if (/traduzindo|translating|traduzir texto|traduzir legendas|traduzir balões|lotada|esperando-limite|retomando sozinho/.test(x)) return 'traduzindo'; // #74 lotada é tradução esperando, não extraindo
  return 'extraindo'; // 1.1.56: preparo/espera sem despacho não é 'traduzindo'
}
// --- DOM: caixa de log hacker ------------------------------------
export function mountLogBox({ getLang = () => 'pt', buffer = null } = {}) {
  const host = document.getElementById('progresso'); if (!host) return null;
  const style = document.createElement('style');
  style.textContent = '#log-hacker{background:#020604;border:1px solid #2ea043;border-radius:10px;padding:8px;margin-top:8px}' +
    '#log-hacker pre{margin:6px 0;max-height:180px;overflow:auto;font-family:ui-monospace,Menlo,Consolas,monospace;' +
    'font-size:.8rem;line-height:1.45;color:#7ee787;white-space:pre-wrap;word-break:break-word}' +
    '#log-hacker .log-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:.85rem}' +
    '#eta-linha{font-weight:800;color:#f4c542;margin:6px 0 0}#progresso-rotulo{font-weight:800;margin:6px 0 0}';
  document.head.append(style);
  const chips = document.createElement('p'); chips.id = 'etapa-atual';
  chips.style.cssText = 'font-weight:800;margin:6px 0 0;color:#7ee787';
  chips.setAttribute('aria-live', 'polite');
  const label = document.createElement('p'); label.id = 'progresso-rotulo';
  label.setAttribute('aria-live', 'polite');
  const eta = document.createElement('p'); eta.id = 'eta-linha';
  eta.setAttribute('aria-live', 'polite');
  const box = document.createElement('div'); box.id = 'log-hacker';
  const bar = document.createElement('div'); bar.className = 'log-bar';
  const title = document.createElement('strong');
  const autoLabel = document.createElement('label'); autoLabel.className = 'check';
  const auto = document.createElement('input'); auto.type = 'checkbox'; auto.checked = true;
  auto.id = 'log-autoscroll';
  const autoText = document.createElement('span');
  autoLabel.append(auto, autoText);
  const copy = document.createElement('button'); copy.type = 'button';
  copy.className = 'mini'; copy.id = 'copiar-log';
  bar.append(title, autoLabel, copy);
  const pre = document.createElement('pre'); pre.id = 'log-linhas';
  pre.setAttribute('aria-live', 'off'); // sem spam no leitor de tela
  box.append(bar, pre);
  const barra = document.getElementById('barra');
  if (barra) { barra.before(chips, label, eta); barra.after(box); } else host.append(chips, label, eta, box);
  const unified = buffer || createUnifiedLog(); // buffer único 1.1.51
  const events = unified.list; // compat: lista viva do buffer
  let stageId = '', stageDetail = '';
  const paintStage = () => {
    const lang = termLang(getLang());
    chips.textContent = STAGES[lang].map(([id, name]) =>
      id === stageId ? `[${name}${stageDetail ? ' ' + stageDetail : ''}]` : name).join(' → ');
  };
  const CAP = UNIFIED_LOG_CAP;
  const render = () => {
    const lang = getLang(), L = STR[termLang(lang)];
    title.textContent = '> ' + L.logTitle;
    autoText.textContent = ' ' + L.autoscroll;
    copy.textContent = L.copyLog;
    pre.textContent = unified.list().map(e => logEvent(lang, e.kind, e.data, e.ts)).join('\n');
    if (auto.checked) pre.scrollTop = pre.scrollHeight;
  };
  copy.addEventListener('click', async () => {
    const text = sanitizeLogText(pre.textContent);
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement('textarea'); ta.value = text;
      document.body.append(ta); ta.select(); document.execCommand?.('copy'); ta.remove(); }
    copy.textContent = STR[termLang(getLang())].copied;
    setTimeout(render, 2500);
  });
  new MutationObserver(() => { render(); paintStage(); }).observe(document.documentElement,
    { attributes: true, attributeFilter: ['lang'] });
  render(); paintStage();
  return {
    buffer: unified,
    log(kind, data = {}) { unified.push(kind, data); render(); },
    refresh: render,
    text: (lang = getLang(), opts) => unifiedLogText(unified, lang, opts),
    setProgress(text) { label.textContent = text; },
    setStage(stage, detail = '') { stageId = stageOf(stage, detail);
      const m = String(detail).match(/(?:parte|part) (\d+)\/(\d+)|(?:parte|part) (\d+) de (\d+)/);
      stageDetail = stageId === 'traduzindo' && m ? `${m[1] || m[3]}/${m[2] || m[4]}` : '';
      paintStage(); },
    setEta(text) { eta.textContent = text; },
    clear() { unified.clear(); label.textContent = ''; eta.textContent = ''; stageId=''; paintStage(); render(); },
    lines: () => pre.textContent.split('\n').filter(Boolean),
  };
}
// --- DOM: Botão do folgado ---------------------------------------
export function mountFolgado({ say = () => {}, getLang = () => 'pt', addKeys = () => 0,
  keyCount = () => 0, costLine = () => '', buildPlan = async () => null,
  applyPlan = () => {}, undoPlan = () => false, log = () => {} } = {}) {
  const anchor = document.getElementById('traduzir'); if (!anchor) return null;
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'botao-folgado';
  btn.style.cssText = 'background:#2ea043;color:#fff;margin-bottom:8px';
  const panel = document.createElement('section'); panel.className = 'bolha';
  panel.id = 'folgado-painel'; panel.hidden = true;
  const intro = document.createElement('p');
  const keysTa = document.createElement('textarea'); keysTa.id = 'folgado-chaves';
  keysTa.rows = 4; keysTa.style.cssText = 'width:100%;font-size:16px;background:#0b1020;color:#e8f5e9;border:2px solid #2ea043;border-radius:10px;padding:9px';
  keysTa.setAttribute('autocomplete', 'off');
  const addBtn = document.createElement('button'); addBtn.type = 'button'; addBtn.className = 'mini';
  const goal = document.createElement('input'); goal.type = 'text'; goal.id = 'folgado-objetivo';
  const capLabel = document.createElement('label'); capLabel.className = 'check';
  const cap = document.createElement('input'); cap.type = 'number';
  cap.min = '1'; cap.max = '3'; cap.value = '1'; cap.style.width = '64px';
  const capText = document.createElement('span');
  capLabel.append(capText, cap);
  const cost = document.createElement('p'); cost.className = 'nota'; cost.id = 'folgado-custo';
  const buildBtn = document.createElement('button'); buildBtn.type = 'button'; buildBtn.id = 'folgado-montar';
  const preview = document.createElement('pre'); preview.id = 'folgado-previa';
  preview.style.cssText = 'white-space:pre-wrap;word-break:break-word;font-size:.85rem';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  const applyBtn = document.createElement('button'); applyBtn.type = 'button'; applyBtn.className = 'mini';
  applyBtn.hidden = true;
  const undoBtn = document.createElement('button'); undoBtn.type = 'button'; undoBtn.className = 'mini';
  const examples = document.createElement('div');
  row.append(applyBtn, undoBtn);
  panel.append(intro, keysTa, addBtn, goal, capLabel, cost, buildBtn, preview, row, examples);
  anchor.before(btn, panel);
  let plan = null, busy = false;
  const render = () => {
    const lang = termLang(getLang()), en = lang === 'en';
    btn.textContent = en ? 'Set up with your AI' : 'Montar com sua IA';
    intro.textContent = en
      ? 'Paste as many keys as you want (20+, NEC, IBM, unknown companies via gateway:URL|MODEL|KEY — no invented endpoints). Your AI, with your tokens, suggests texts/order/theme/glossary inside a safe template. No executable code from the AI, ever. You preview, apply, or undo.'
      : 'Cola quantas chaves quiser (20+, NEC, IBM, empresa desconhecida via gateway:URL|MODELO|CHAVE — sem inventar endpoint). Sua IA, com seus tokens, sugere textos/ordem/tema/glossário dentro de um molde seguro. Código executável da IA, nunca. Você vê a prévia, aplica ou desfaz.';
    keysTa.placeholder = en ? 'Paste keys here, one per line (unlimited)' : 'Cola as chaves aqui, uma por linha (sem limite)';
    keysTa.setAttribute('aria-label', keysTa.placeholder);
    addBtn.textContent = en ? `Add keys to the pool (${keyCount()} now)` : `Adicionar chaves ao pool (${keyCount()} agora)`;
    goal.placeholder = en ? 'Goal, e.g. Dead Sea Scrolls / a bill from another country' : 'Objetivo, ex.: manuscritos do Mar Morto / boleto de outro país';
    goal.setAttribute('aria-label', goal.placeholder);
    capText.textContent = en ? 'Spend cap (real network requests to set up): ' : 'Teto de gasto (requisições de rede reais pra montar): ';
    cost.textContent = costLine(lang, Math.min(3, Math.max(1, Number(cap.value) || 1)));
    buildBtn.textContent = en ? 'Build my setup with my AI' : 'Montar minha tela com minha IA';
    applyBtn.textContent = en ? 'Apply preview' : 'Aplicar prévia';
    undoBtn.textContent = en ? 'Undo setup' : 'Desfazer montagem';
    examples.replaceChildren(...FOLGADO_EXAMPLES[lang].map(t => {
      const p = document.createElement('p'); p.className = 'nota'; p.textContent = t; return p;
    }));
  };
  btn.addEventListener('click', () => { panel.hidden = !panel.hidden; render(); });
  cap.addEventListener('input', render);
  addBtn.addEventListener('click', () => {
    const list = parseKeysPaste(keysTa.value);
    const added = addKeys(list);
    keysTa.value = '';
    log('folgado', { what: `${added} key(s) added to pool` });
    say(termLang(getLang()) === 'en'
      ? `${added} key(s) added — pool now has ${keyCount()}. Unknown company? Use gateway:URL|MODEL|KEY.`
      : `${added} chave(s) adicionada(s) — pool com ${keyCount()} agora. Empresa desconhecida? Usa gateway:URL|MODELO|CHAVE.`);
    render();
  });
  buildBtn.addEventListener('click', async () => {
    if (busy) return;
    const lang = termLang(getLang()), en = lang === 'en';
    const capN = Math.min(3, Math.max(1, Number(cap.value) || 1));
    if (!confirm((en ? 'This spends your key: ' : 'Isso gasta sua chave: ') + costLine(lang, capN) +
      (en ? `\nCap: ${capN} real network request(s). Continue?` : `\nTeto: ${capN} requisição(ões) de rede reais. Continuar?`))) return;
    busy = true; buildBtn.disabled = true;
    try {
      plan = await buildPlan({ goal: goal.value.trim(), cap: capN, lang });
      if (!plan) { say(en ? 'The AI reply was not a safe template — nothing applied, nothing faked.'
        : 'A resposta da IA não veio no molde seguro — nada aplicado, nada fingido.'); return; }
      preview.textContent = [plan.title, plan.greeting, plan.help,
        (en ? 'theme: ' : 'tema: ') + plan.theme,
        (en ? 'order: ' : 'ordem: ') + plan.order.join(' → '),
        ...plan.glossary.map(g => `${g.original} = ${g.translation}`)].filter(Boolean).join('\n');
      applyBtn.hidden = false;
      log('folgado', { what: en ? 'preview ready (not applied yet)' : 'prévia pronta (ainda não aplicada)' });
      say(en ? 'Preview ready below — check it, then Apply or ignore it.'
        : 'Prévia pronta aqui embaixo — confere e aplica, ou ignora.');
    } catch (e) {
      say((en ? 'Could not build: ' : 'Não consegui montar: ') + (e?.message || e));
    } finally { busy = false; buildBtn.disabled = false; render(); }
  });
  applyBtn.addEventListener('click', () => {
    if (!plan) return;
    applyPlan(plan); applyBtn.hidden = true;
    log('folgado', { what: 'setup applied (undo available)' });
    say(termLang(getLang()) === 'en' ? 'Applied. Undo restores the previous screen.'
      : 'Aplicado. Desfazer volta a tela anterior.');
  });
  undoBtn.addEventListener('click', () => {
    const ok = undoPlan();
    say(ok ? (termLang(getLang()) === 'en' ? 'Undone — back to the previous screen.'
      : 'Desfeito — tela anterior de volta.')
      : (termLang(getLang()) === 'en' ? 'Nothing to undo.' : 'Nada pra desfazer.'));
  });
  new MutationObserver(render).observe(document.documentElement,
    { attributes: true, attributeFilter: ['lang'] });
  render();
  return { render };
}

// --- Carga escaneada: linguagem simples, UM botão principal --------
// Campo: o confirm() nativo com textão técnico travava a pessoa.
// Agora: frase curta, botão principal óbvio, detalhe recolhido.
export function scannedTermsText(lang = 'pt', { count = 1, sworn = false } = {}) {
  const en = termLang(lang) === 'en', n = Math.max(1, Number(count) || 1);
  if (en) return {
    title: n > 1 ? 'These reference files are page photos' : 'This reference file is page photos',
    body: 'I could not read any terms from it. The translation can go on without these terms — the AI still translates, just without that list of exact terms.',
    main: 'Continue without these terms', secondary: 'Stop and change the file',
    detailsTitle: 'Details (only if you want)',
    details: [`${n} scanned reference file(s): no readable text inside, so 0 terms came out.`,
      sworn ? 'Sworn translation is on: exact terms usually come from the glossary, so without this list I cannot promise those exact terms.' : 'Nothing was spent yet: no AI call was made for this.',
      'Want the terms anyway? Turn on "Local OCR" in Advanced (slow, reads the last pages on this device), or add a glossary file (.csv/.txt) as reference, then press Translate again.'] };
  return {
    title: n > 1 ? 'Esses arquivos de referência são foto de página' : 'Esse arquivo de referência é foto de página',
    body: 'Não consegui ler nenhum termo dele. A tradução pode continuar sem esses termos — a IA traduz do mesmo jeito, só sem essa lista de termos certos.',
    main: 'Continuar sem esses termos', secondary: 'Parar e trocar o arquivo',
    detailsTitle: 'Detalhes (só se quiser)',
    details: [`${n} arquivo(s) de referência escaneado(s): sem texto legível dentro, então saíram 0 termos.`,
      sworn ? 'A tradução juramentada está ligada: termo exato costuma vir do glossário, então sem essa lista não prometo esses termos exatos.' : 'Nada foi gasto ainda: nenhuma chamada de IA foi feita por isso.',
      'Quer os termos mesmo assim? Liga "OCR local" no Avançado (lento, lê as últimas páginas neste aparelho), ou adiciona um glossário (.csv/.txt) como referência, e aperta Traduzir de novo.'] };
}
export function askScannedTerms({ lang = 'pt', count = 1, sworn = false,
  doc = typeof document !== 'undefined' ? document : null } = {}) {
  const t = scannedTermsText(lang, { count, sworn });
  if (!doc?.createElement || !doc.body) return Promise.resolve(false);
  return new Promise(resolve => {
    const dlg = doc.createElement('dialog'); dlg.id = 'carga-escaneada-dialog';
    dlg.style.cssText = 'max-width:480px;width:92vw;max-height:88vh;overflow:auto;border-radius:14px;margin:auto;background:#111827;color:#e8f5e9;border:2px solid #2ea043;padding:16px';
    const h = doc.createElement('h2'); h.textContent = t.title;
    const body = doc.createElement('p'); body.textContent = t.body;
    const main = doc.createElement('button'); main.type = 'button';
    main.id = 'carga-escaneada-continuar'; main.textContent = t.main;
    const row = doc.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    const secondary = doc.createElement('button'); secondary.type = 'button';
    secondary.className = 'mini'; secondary.id = 'carga-escaneada-parar';
    secondary.textContent = t.secondary;
    const details = doc.createElement('details'); details.id = 'carga-escaneada-detalhes';
    const summary = doc.createElement('summary'); summary.textContent = t.detailsTitle;
    details.append(summary);
    for (const line of t.details) { const p = doc.createElement('p');
      p.className = 'nota'; p.textContent = line; details.append(p); }
    row.append(secondary); dlg.append(h, body, main, row, details);
    doc.body.append(dlg);
    let done = false;
    const finish = ok => { if (done) return; done = true;
      try { dlg.close(); } catch {} dlg.remove?.(); resolve(ok); };
    main.addEventListener('click', () => finish(true));
    secondary.addEventListener('click', () => finish(false));
    dlg.addEventListener('click', e => { if (e.target === dlg) finish(false); });
    dlg.addEventListener('cancel', () => finish(false));
    try { if (!dlg.open) dlg.showModal(); } catch { dlg.setAttribute?.('open', ''); }
    main.focus?.();
  });
}

// Velocidade medida, não inventada: conta tarefas longas (>50ms) da
// thread principal via PerformanceObserver quando existe; sem suporte,
// devolve contador zerado e supported=false. Só números, sem texto.
export function createLongTaskWatch({ Observer = globalThis.PerformanceObserver,
  onLong = null } = {}) {
  let count = 0, totalMs = 0, maxMs = 0, observer = null;
  try {
    observer = new Observer(list => {
      for (const e of list.getEntries()) {
        if (e.duration > 50) { count++; totalMs += e.duration;
          maxMs = Math.max(maxMs, e.duration); onLong?.(e.duration); }
      }
    });
    observer.observe({ entryTypes: ['longtask'] });
  } catch { observer = null; }
  return { get supported() { return !!observer; },
    stats: () => ({ count, totalMs: Math.round(totalMs), maxMs: Math.round(maxMs) }),
    stop: () => { try { observer?.disconnect(); } catch {} observer = null; } };
}
