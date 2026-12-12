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
// 1.1.200 Frente 1 tickets #68/#59/#57/#58: progresso nunca regride.
export function mergePartsMonotonic(oldParts=[],newParts=[]){
  const merged=oldParts.map((x,i)=>String(newParts[i]||'').trim()?newParts[i]:(x||'')).concat(newParts.slice(oldParts.length));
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
export function resumePlan({totalPages=0,totalParts=0,saved=[],expectedPages=0,expectedParts=0}={}){
  const info={parts:countParts(saved),pages:saved.reduce((n,t)=>n+(String(t||'').trim()?Math.max(1,(String(t).match(/<!-- página \d+ -->/g)||[]).length):0),0)}; const prontas=info.parts;
  const faltam=Math.max(0,(totalParts||saved.length)-prontas);
  const incomplete=!!((expectedParts&&totalParts&&expectedParts!==totalParts)||
    (expectedPages&&totalPages&&expectedPages!==totalPages));
  return {prontas,faltam,pages:info.pages,totalPages,totalParts,incomplete,
    message:`Guardado: ${info.pages} página(s), ${prontas} parte(s) prontas; faltam ${faltam} parte(s) de ${totalParts||saved.length}. Baixe a Cópia progresso antes de confirmar.`};
}
