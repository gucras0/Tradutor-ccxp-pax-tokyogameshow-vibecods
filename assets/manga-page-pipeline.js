// SPDX-License-Identifier: AGPL-3.0-only
export const ESTADOS_REGIAO_V6 = ['detectado','traduzido','sem-traducao','limpo','reconstruido','lettering','qc'];
// Pipeline de pagina #183: pagina e cena inteira, nao balao solto.
// Visao/OCR le todas regioes, plano fecha antes, lote traduz,
// retry so invalido, uma composicao (limpeza/reconstrucao/
// lettering/QC/checkpoint) por pagina. G0-G3 e qualidade intactos.
export function planoPaginaManga(bubbles = [], pagina = 1, { capaEditorial = false } = {}) {
  const regioes = (bubbles || []).map((b, i) => ({
    id_regiao: b.id_regiao || `p${pagina}-r${i + 1}`,
    pagina, ordem: b.order ?? i + 1, tipo: b.type || 'fala',
    bbox: b.bbox ? { ...b.bbox } : null,
    lineBoxes: (b.lineBoxes || []).map(l => ({ ...l })),
    mascara: (b.maskRects || []).map(m => ({ ...m })),
    temTraducao: !!String(b.translation || '').trim(),
    visaoValida: !!(b.vision && String(b.translation || '').trim() && !b.untranslated),
    blocoId: `p${pagina}-b${i + 1}`,
    fontes: b.fontes || (b.vision ? ['visao'] : ['ocr']),
    estado: b.untranslated ? 'sem-traducao' : (String(b.translation || '').trim() ? 'traduzido' : 'detectado'),
  }));
  return { pagina, regioes, totalRegioes: regioes.length,
    fases: ['limpeza', 'reconstrucao', 'lettering', 'qc', 'checkpoint'],
    ciclosComposicao: 1, unidade: 'pagina-cena-inteira', capaEditorial: !!capaEditorial, estados: ESTADOS_REGIAO_V6 };
}
export const TIPOS_CONTEXTO_QWEN = ['dialogue','narration','caption','SFX','editorial','cover','vertical_text'];
const TIPO_QWEN = { fala:'dialogue', manuscrito:'dialogue', legenda:'caption', narracao:'narration', onomatopeia:'SFX', titulo:'editorial', capa:'cover', vertical:'vertical_text' };
// Camada contextual Qwen0.6 apos pagePlan, antes lettering:
// Qwen ve contexto/continuidade/tipo/regiao fraca e traduz por ID;
// geometria (bbox/lineBoxes/mascara) e deterministica e congelada,
// Qwen nunca move nem remove regiao. uncertain -> needs_review.
export function contextoQwenPagina(regioes = [], { capaEditorial = false } = {}) {
  const ordenadas = [...(regioes || [])].sort((a,b)=>(a.order??a.ordem??0)-(b.order??b.ordem??0));
  return ordenadas.map((b, i) => {
    const texto = String(b.text || b.sourceText || '').trim();
    const conf = b.confidence ?? b.confianca ?? null;
    const fraca = !texto || (conf !== null && conf < 0.6) || !!b.untranslatedReason ||
      ((b.fontes || []).length === 1 && !b.vision && conf === null && texto.length <= 2);
    const prev = ordenadas[i-1], next = ordenadas[i+1];
    const prevTrad = String(prev?.translation || '').trim();
    const continuidade = !!(prev && (prevTrad && !/[.!?…。！？]$/.test(prevTrad) || /[,、…]$/.test(String(prev.text||'').trim())));
    return { id_regiao: b.id_regiao || `r${i+1}`, ordem: b.order ?? b.ordem ?? i+1,
      kind: capaEditorial && i === 0 ? 'cover' : (TIPO_QWEN[b.type || b.tipo] || 'dialogue'),
      previousRegion: prev?.id_regiao || null, nextRegion: next?.id_regiao || null,
      fraca, continuidade, confidence: conf, detected: true,
      bbox: b.bbox ? { x0: Math.round(b.bbox.x0), y0: Math.round(b.bbox.y0), x1: Math.round(b.bbox.x1), y1: Math.round(b.bbox.y1) } : null };
  });
}
export function aplicarDecisaoContextualQwen(regioes = [], decisoes = []) {
  const porId = new Map((decisoes || []).map(d => [d.id_regiao || d.id, d]));
  let needsReview = 0;
  const out = (regioes || []).map(b => {
    const d = porId.get(b.id_regiao) || {};
    const geo = { bbox: b.bbox ? {...b.bbox} : null,
      lineBoxes: (b.lineBoxes||[]).map(l=>({...l})),
      maskRects: (b.maskRects||b.mascara||[]).map(m=>({...m})) };
    const contratoRuim = validarContratoQwen(d, [b]).needsReview;
    const classificacaoRuim = d.kind !== undefined && d.kind !== null && !TIPOS_CONTEXTO_QWEN.includes(d.kind);
    const incerto = contratoRuim || d.status === 'uncertain' || d.uncertain === true || classificacaoRuim ||
      (d.confidence !== undefined && d.confidence !== null && d.confidence < 0.5);
    const kind = TIPOS_CONTEXTO_QWEN.includes(d.kind) ? d.kind : (b.contextoQwen?.kind || null);
    if (incerto) needsReview++;
    return { ...b, ...geo, detected: true, kind,
      status: incerto ? 'needs_review' : (b.status || b.estado || 'detectado'),
      needsReview: incerto || !!b.needsReview,
      qwenContexto: { confidence: d.confidence ?? null, reason: d.reason || null,
        suggestedAction: d.suggestedAction || (classificacaoRuim ? 'revisar-classificacao' : incerto ? 'revisar-regiao-fraca' : null),
        prefillMs: null, decodeMs: null, tokensIn: null, tokensOut: null } };
  });
  return { regioes: out, needsReview, totalRegioes: out.length,
    qcReady: needsReview === 0, pronto: needsReview === 0 };
}
export function promptLotePagina(textos = [], { origem = 'Japanese', destino = 'Brazilian Portuguese', glossario = '', contextos = [] } = {}) {
  const itens = textos.map((t, i) => { const c = contextos[i];
    const ctx = c ? ` order=${c.ordem} kind=${c.kind} bbox=${c.bbox ? [c.bbox.x0,c.bbox.y0,c.bbox.x1,c.bbox.y1].join(',') : '-'} prev=${c.previousRegion||'-'} next=${c.nextRegion||'-'} weak=${c.fraca?1:0} continuity=${c.continuidade?1:0}` : '';
    return `[${i + 1}]${ctx} ${String(t || '').replace(/\s+/g, ' ').trim()}`; }).join('\n');
  return `/no_think\nTranslate each numbered manga region from ${origem} to ${destino} as one page: use kind/prev/next/continuity context, do not break a sentence across regions, weak regions stay uncertain rather than invented. Keep order and region identity. Reply ONLY numbered lines "1: translation".${glossario ? ' Glossary: ' + glossario : ''}\n${itens}`;
}
export function parseLoteNumerado(texto = '', total = 0) {
  const out = Array.from({ length: total }, () => '');
  for (const linha of String(texto || '').split(/\r?\n/)) {
    const m = linha.match(/^\s*\[?(\d+)\]?\s*[:.)-]?\s+(.+)$|^\s*\[?(\d+)\]?\s*[:.)-]\s*(.+)$/);
    if (m) { const i = Number(m[1] || m[3]) - 1; if (i >= 0 && i < total) out[i] = (m[2] || m[4]).trim(); }
  }
  if (total === 1 && !out[0]) out[0] = String(texto || '').trim();
  return out;
}
// Uma chamada de lote; invalido ganha retry individual cirurgico.
export async function traduzirPaginaEmLote(regioes = [], { traduzirLote, traduzirUm, validar = () => true } = {}) {
  const stats = { chamadasLote: 0, retriesIndividuais: 0, regioes: regioes.length };
  let textos = [];
  if (regioes.length && traduzirLote) {
    stats.chamadasLote++;
    const contextos = contextoQwenPagina(regioes);
    regioes.forEach((b,i)=>{ b.contextoQwen = contextos.find(c=>c.id_regiao===b.id_regiao) || contextos[i]; });
    const r = await traduzirLote(regioes.map(b => b.text), { contextos });
    textos = Array.isArray(r) ? r : (r?.textos || parseLoteNumerado(r?.texto || '', regioes.length));
    stats.motorId = r?.motorId || null; stats.medicao = r?.medicao || null;
  }
  const items = [];
  for (let i = 0; i < regioes.length; i++) {
    let t = String(textos[i] || '').trim();
    if ((!t || !validar(regioes[i], t)) && traduzirUm) {
      stats.retriesIndividuais++;
      const r = await traduzirUm(regioes[i].text);
      const t2 = String(r?.texto ?? r ?? '').trim();
      if (t2 && validar(regioes[i], t2)) { t = t2; stats.motorId = r?.motorId || stats.motorId; if (r?.medicao) stats.medicaoRetry = r.medicao; }
    }
    const valido = validar(regioes[i], t);
    const decisao = aplicarDecisaoContextualQwen([regioes[i]],
      [{ id_regiao: regioes[i].id_regiao, status: valido ? 'ok' : 'uncertain',
         kind: regioes[i].contextoQwen?.kind,
         reason: valido ? null : 'qwen-saida-invalida-ou-fraca' }]).regioes[0];
    regioes[i].status = decisao.status; regioes[i].needsReview = decisao.needsReview;
    regioes[i].qwenContexto = decisao.qwenContexto; regioes[i].kind = decisao.kind;
    if (decisao.needsReview) stats.needsReview = (stats.needsReview || 0) + 1;
    items.push({ text: valido ? t : '', type: regioes[i].type || 'fala' });
  }
  return { items, stats };
}
// Aulas professor v1.2.53: contexto Qwen 512 e orcamento fechado.
// Prompt estimado + saida reservada cabem no contexto; estimativa
// conservadora (CJK ~1 token/caractere) so reparte lote, nunca
// inventa medicao do tokenizer real (tokens seguem null no trace).
export function estimarTokensTexto(texto = '') {
  let tokens = 0;
  for (const c of String(texto || ''))
    tokens += /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c) ? 1 : 0.28;
  return Math.ceil(tokens);
}
export function orcamentoContextoLote(textos = [], { contextoTokens = 512,
  glossarioChars = 0 } = {}) {
  const lista = textos || [];
  const promptTokensEstimados = 64 + Math.ceil(glossarioChars * 0.28) +
    lista.reduce((s, t) => s + 18 + estimarTokensTexto(t), 0);
  const saidaDesejada = lista.reduce((s, t) =>
    s + Math.max(24, Math.min(96, 16 + Math.ceil(String(t || '').length * 1.1))), 0);
  const maxTokensSaida = Math.max(32, Math.min(saidaDesejada || 32,
    contextoTokens - promptTokensEstimados - 8));
  return { contextoTokens, promptTokensEstimados, maxTokensSaida,
    cabe: promptTokensEstimados + maxTokensSaida <= contextoTokens,
    estimativa: 'conservadora-nao-tokenizer-real' };
}
export function agruparLotesPagina(bubbles = [], { maxItens = 8, maxChars = 1200,
  contextoTokens = 512 } = {}) {
  const lotes = []; let atual = [], chars = 0, pagina = null;
  for (const b of bubbles || []) {
    const size = String(b.text || '').length;
    const candidato = [...atual, b];
    const estouraContexto = atual.length &&
      !orcamentoContextoLote(candidato.map(x => x.text), { contextoTokens }).cabe;
    if (atual.length && (b.page !== pagina || atual.length >= maxItens ||
        chars + size > maxChars || estouraContexto)) {
      lotes.push(atual); atual = []; chars = 0;
    }
    pagina = b.page; atual.push(b); chars += size;
  }
  if (atual.length) lotes.push(atual);
  return lotes;
}
// Pool de regioes 8-12: pagina por vez, chunk libera referencias e
// cede a thread principal entre chunks (long tasks campo 420).
// Lanes sao logicas; Android cap 2 workers pesados (Qwen residente
// ja ocupa um), nunca 3 workers + modelo estourando 4 GB.
export function planoExecucaoProfessor({ regioes = 0, paginas = 0,
  deviceMemoryGB = null, cores = null, userAgent = '', heapMB = null,
  longTasks = 0, loteMs = 0 } = {}) {
  const android = /android/i.test(String(userAgent || ''));
  const fraco = android || (deviceMemoryGB > 0 && deviceMemoryGB <= 4);
  const pressao = (heapMB >= 64 ? 2 : 0) + (longTasks >= 200 ? 2 : longTasks >= 60 ? 1 : 0) +
    (loteMs >= 45000 ? 2 : loteMs >= 15000 ? 1 : 0);
  return { regioes, paginas, paginasSimultaneas: 1,
    poolRegioes: Math.max(8, Math.min(12, (fraco ? 10 : 12) - pressao)),
    maxWorkers: android ? 2 : Math.max(1, Math.min(4, Math.floor(cores || 2))),
    lanes: ['deteccao-ocr', 'mascara-reconstrucao', 'lettering-qc'],
    contextoTokens: 512, pausaMs: pressao >= 3 ? 4000 : fraco ? 2500 : 250,
    estado: pressao >= 2 || fraco ? 'respiro-termico' : 'ritmo-normal',
    temperatura: null };
}
export async function cederThreadPrincipal(nome = 'pool-regioes') {
  const g = globalThis;
  if (typeof g.scheduler?.yield === 'function') { await g.scheduler.yield(); return { nome, via: 'scheduler-yield' }; }
  if (typeof g.requestIdleCallback === 'function')
    return new Promise(resolve => g.requestIdleCallback(
      () => resolve({ nome, via: 'request-idle-callback' }), { timeout: 50 }));
  await new Promise(r => setTimeout(r, 0));
  return { nome, via: 'set-timeout-0' };
}
export async function processarPoolRegioes(itens = [], fn,
  { tamanho = 8, nome = 'pool-regioes', ceder = null, signal = null,
    onChunk = null } = {}) {
  const lista = itens || [], cap = Math.max(1, Math.min(12, Math.floor(tamanho) || 8));
  const resultados = new Array(lista.length); let chunks = 0, cedidas = 0;
  for (let i = 0; i < lista.length; i += cap) {
    if (signal?.aborted) throw Object.assign(new Error('Chamada cancelada.'), { code: 'aborted' });
    let chunk = lista.slice(i, i + cap); chunks++;
    for (let j = 0; j < chunk.length; j++)
      resultados[i + j] = await fn(chunk[j], i + j);
    onChunk?.({ nome, chunk: chunks, feitos: Math.min(lista.length, i + cap), total: lista.length });
    chunk = null; // descarte imediato das referencias do chunk
    if (i + cap < lista.length) { await (ceder ? ceder(nome) : cederThreadPrincipal(nome)); cedidas++; }
  }
  return { resultados, chunks, cedidas, nome, tamanho: cap, total: lista.length };
}
// Checklist P0 deterministico: mascara/destino/fonte/vazio/corte +
// glossario checkpoint + painel/spread. Motivo nomeado por regiao;
// Pronto continua decisao do Gustavo, isto so barra defeito medido.
export function checklistP0Pagina(regioes = [], { glossarioCheckpoint = false,
  painelSpreadRtl = false, pisoFonte = 10, foraMascaraAlterados = null } = {}) {
  const motivos = [];
  const dentro = (box, dest) => box && dest &&
    box.x >= dest.x0 && box.y >= dest.y0 &&
    box.x + box.width <= dest.x1 && box.y + box.height <= dest.y1;
  for (const r of regioes || []) {
    const id = r.id_regiao || r.id || 'sem-id';
    const destino = r.destino?.tipo || r.destino || null;
    const traducao = String(r.translation || r.traducao || '').trim();
    if (destino === 'balao' && !traducao) motivos.push(id + ':balao-vazio');
    if (!destino && String(r.text || r.texto || '').trim()) motivos.push(id + ':texto-sem-destino');
    if (r.caixaBranca) motivos.push(id + ':caixa-branca-reconstrucao');
    if (r.fontSize != null && !fonteMinimaLegivel({ tamanho: r.fontSize, piso: pisoFonte }).cabe)
      motivos.push(id + ':fonte-abaixo-do-piso-legivel');
    const destinoBox = r.destinoBox || r.bbox;
    if (r.letterBox && destinoBox && !dentro(r.letterBox, destinoBox))
      motivos.push(id + ':lettering-fora-destino');
    // Mascara e limpeza do original; lettering mora no destino
    // (balao), maior que a mascara. So barra se nem encosta nela.
    if (r.letterBox && (r.maskRects || []).length &&
        !(r.maskRects || []).some(m => r.letterBox.x < m.x + m.width &&
          r.letterBox.x + r.letterBox.width > m.x &&
          r.letterBox.y < m.y + m.height &&
          r.letterBox.y + r.letterBox.height > m.y))
      motivos.push(id + ':lettering-fora-mascara');
    if (r.cortado || r.letteringCortado) motivos.push(id + ':lettering-cortado');
    if (r.residuo === true || r.qc?.residuo_origem?.ok === false)
      motivos.push(id + ':residuo');
  }
  if (foraMascaraAlterados !== null && foraMascaraAlterados !== 0)
    motivos.push('pagina:pixel-fora-mascara');
  const itens = { fonteMinima: !motivos.some(m => m.includes('fonte-abaixo')),
    glossarioCheckpoint: !!glossarioCheckpoint,
    painelSpreadRtl: !!painelSpreadRtl,
    mascaraDestino: !motivos.some(m => /fora-(destino|mascara)|pixel-fora/.test(m)),
    qcResiduoVazioCorte: !motivos.some(m => /balao-vazio|lettering-cortado|:residuo/.test(m)) };
  return { pronto: motivos.length === 0 && glossarioCheckpoint && painelSpreadRtl,
    motivos, itens, total: (regioes || []).length };
}
// V6 deteccao ampla: uniao OCR atual + PP-OCR + visao, dedup
// geometrica IoU>=0.5 mantendo texto mais rico e fontes nomeadas.
// Regiao nunca some: sem traducao fica estado nomeado no plano.
export function iouCaixa(a, b) {
  if (!a || !b) return 0;
  const x0 = Math.max(a.x0, b.x0), y0 = Math.max(a.y0, b.y0);
  const x1 = Math.min(a.x1, b.x1), y1 = Math.min(a.y1, b.y1);
  const inter = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  const area = c => Math.max(0, c.x1 - c.x0) * Math.max(0, c.y1 - c.y0);
  const uniao = area(a) + area(b) - inter;
  return uniao ? inter / uniao : 0;
}
export function unirDeteccoesPagina(fontes = {}) {
  const todas = [];
  for (const [fonte, lista] of Object.entries(fontes))
    for (const r of lista || []) todas.push({ ...r, fontes: [fonte] });
  const unidas = [];
  for (const r of todas) {
    const gemea = unidas.find(u => iouCaixa(u.bbox, r.bbox) >= 0.5);
    if (!gemea) { unidas.push(r); continue; }
    gemea.fontes = [...new Set([...gemea.fontes, ...r.fontes])];
    if (String(r.text || '').length > String(gemea.text || '').length) gemea.text = r.text;
    if (r.translation && !gemea.translation) gemea.translation = r.translation;
    gemea.lineBoxes = (gemea.lineBoxes?.length || 0) >= (r.lineBoxes?.length || 0) ? gemea.lineBoxes : r.lineBoxes;
  }
  return unidas;
}
export const ESTADOS_REGIAO = ['detectado', 'traduzido', 'sem-traducao', 'limpo', 'reconstruido', 'lettering', 'qc'];
// Trace V6 obrigatorio: detect/merge/plan/translate/retry/freeze/
// clean1/reconstruct1/letter1/QC1/checkpoint, ms pagina/etapa.
export function tracePaginaV6({ pagina = 1, detectadas = 0, aposMerge = 0, lotes = 0, retries = 0, falhas = 0, ms = {} } = {}) {
  const etapas = ['detect', 'merge', 'plan', 'translate', 'retry', 'freeze', 'clean1', 'reconstruct1', 'letter1', 'QC1', 'checkpoint'];
  return { pagina, etapas, detectadas, aposMerge, batches: lotes, retriesSoInvalidos: retries,
    regioesFalha: falhas, mascaraMantidaEmFalha: true,
    pronto: falhas === 0, qcBarrandoPronto: falhas > 0,
    msPagina: ms.total ?? null,
    msEtapa: Object.fromEntries(etapas.map(e => [e, ms[e] ?? null])) };
}

// Firewall Qwen p012/#183: allowlist semantica, geometria nunca
// vem do modelo; id novo/duplicado/ausente e pronto=true nao
// fecham nada. Regiao preservada, needs_review, ticket aberto.
export const ALLOWLIST_QWEN = ['id_regiao','id','texto','traducao','kind','status','uncertain','confidence','reason','suggestedAction','notas'];
export function validarContratoQwen(item = {}, regioes = []) {
  const ilegais = Object.keys(item || {}).filter(k => !ALLOWLIST_QWEN.includes(k));
  const ids = new Set((regioes || []).map(r => r.id_regiao));
  const id = item?.id_regiao || item?.id || null;
  const motivos = [];
  if (ilegais.length) motivos.push('chaves-ilegais:' + ilegais.join(','));
  if (ids.size && id && !ids.has(id)) motivos.push('id-novo');
  if (item?.uncertain === true || item?.status === 'uncertain') motivos.push('uncertain');
  if (item?.confidence != null && item.confidence < 0.5) motivos.push('confianca-baixa');
  // Allowlist de VALORES (externa 14 niveis): kind/status/confidence
  // fora do contrato nao passa, mesmo com chave permitida.
  if (item?.kind != null && !TIPOS_CONTEXTO_QWEN.includes(item.kind)) motivos.push('kind-fora-allowlist');
  if (item?.status != null && !['ok','uncertain','needs_review'].includes(item.status)) motivos.push('status-fora-allowlist');
  if (item?.confidence != null && !(item.confidence >= 0 && item.confidence <= 1)) motivos.push('confianca-fora-faixa');
  const valorRuim = motivos.some(m => m.endsWith('fora-allowlist') || m === 'confianca-fora-faixa');
  return { aceito: ilegais.length === 0 && !motivos.includes('id-novo') && !valorRuim,
    needsReview: motivos.length > 0, chavesIlegais: ilegais, motivos };
}
export function validarLoteQwen(decisoes = [], regioes = []) {
  const vistos = new Set(), motivos = [];
  for (const d of decisoes || []) { const id = d.id_regiao || d.id;
    if (vistos.has(id)) motivos.push('id-duplicado:' + id); vistos.add(id);
    motivos.push(...validarContratoQwen(d, regioes).motivos); }
  for (const r of regioes || []) if (!vistos.has(r.id_regiao)) motivos.push('id-ausente:' + r.id_regiao);
  return { ok: motivos.length === 0, needsReview: motivos.length > 0, motivos,
    retryIds: [...new Set(motivos.map(m => m.split(':')[1]).filter(Boolean))] };
}
export function snapshotGeometria(regioes = []) {
  return JSON.stringify((regioes || []).map(r => [r.id_regiao, r.pagina ?? null,
    r.ordem ?? r.order ?? null, r.bbox || null, r.lineBoxes || [],
    r.maskRects || r.mascara || [], r.blocoId || null]));
}
export function qcPaginaPronto({ foraMascaraAlterados = null, residuo = 0, vazios = 0,
  duplicados = 0, foraBbox = 0, sobreposicoes = 0, needsReview = 0,
  cobertas = null, total = null } = {}) {
  const motivos = [];
  if (foraMascaraAlterados !== 0) motivos.push('fora-mascara');
  // Cobertura QC (ZIP: 72/204): Pronto so com todas regioes checadas.
  if (total != null && (cobertas == null || cobertas < total)) motivos.push('qc-cobertura');
  if (residuo) motivos.push('residuo'); if (vazios) motivos.push('vazio');
  if (duplicados) motivos.push('duplicado'); if (foraBbox) motivos.push('fora-bbox');
  if (sobreposicoes) motivos.push('sobreposicao'); if (needsReview) motivos.push('needs_review');
  return { pronto: motivos.length === 0, motivos };
}
export function letteringClamp(texto = '', bbox, medir = t => String(t).length * 8, alturaLinha = 16) {
  if (!bbox) return { linhas: [], cabe: false };
  const largura = Math.max(0, bbox.x1 - bbox.x0), maxLinhas = Math.max(0, Math.floor((bbox.y1 - bbox.y0) / alturaLinha));
  const linhas = []; let atual = '';
  for (const palavra of String(texto).split(/\s+/).filter(Boolean)) {
    const tentativa = atual ? atual + ' ' + palavra : palavra;
    if (medir(tentativa) <= largura) atual = tentativa;
    else { if (atual) linhas.push(atual); atual = palavra; if (medir(atual) > largura) return { linhas, cabe: false }; }
  }
  if (atual) linhas.push(atual);
  return { linhas, cabe: linhas.length <= maxLinhas };
}

// Externa 14 niveis v1.2.41 (sugestao auditada no codigo real):
// ID estavel por geometria, freeze de texto, SFX com decisao,
// trace em cadeia com null honesto, autoridade humana.
export function idRegiaoEstavel(pagina = 1, bbox) {
  if (!bbox) return `p${pagina}-sem-geometria`;
  const g = [bbox.x0, bbox.y0, bbox.x1, bbox.y1].map(v => Math.round(v)).join('-');
  let h = 0x811c9dc5;
  for (const c of `${pagina}:${g}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return `p${pagina}-g${h.toString(36)}`;
}
export function hashTextoFreeze(texto = '') {
  let h = 0x811c9dc5;
  for (const c of String(texto)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export function conferirFreeze(hash, texto = '') { return !!hash && hash === hashTextoFreeze(texto); }
export const POLITICAS_SFX = ['traduzir', 'manter', 'anotar'];
export function resolverSfx(regiao = {}, decisoes = {}) {
  const politica = decisoes[regiao.id_regiao];
  if (!POLITICAS_SFX.includes(politica))
    return { ...regiao, needsReview: true, status: 'needs_review', reason: 'sfx-sem-decisao' };
  return { ...regiao, sfxPolicy: politica };
}
export const CADEIA_TRACE = ['deteccao', 'pageplan', 'qwen', 'decisao', 'render'];
export function verificarTraceRegiao(regiao = {}) {
  const trace = regiao.trace || {};
  return { id: regiao.id_regiao || null,
    missing: CADEIA_TRACE.filter(e => !(e in trace)),
    qwenState: trace.qwen?.state ?? null,
    temperatura: null, shaModelo: null }; // nao medido/nao fixado, nunca inventado
}
export function autoridadeDecisao(ator, acao) {
  const soGustavo = ['fechar-ticket', 'liberar-pronto', 'decidir'];
  if (soGustavo.includes(acao) && ator !== 'gustavo')
    return { permitido: false, motivo: 'IA sugere; Gustavo decide' };
  return { permitido: true };
}

// v1.2.41 QC por tipo + allowlist positiva + lote ctx + trace regressao.
// ZIP mesmo reprocessado: fala 78 legenda 82 titulo 31 onomatopeia 13;
// destino balao 120 nota 46 nao-pintado 38 (legenda 29 nao-pintado).
export function qcPorTipo(regioes = []) {
  const porTipo = {}, motivos = new Set(), avisos = new Set();
  for (const r of regioes || []) {
    const tipo = r.tipo || r.type || 'fala';
    const destino = r.destino?.tipo || r.destino || 'nao-pintado';
    const t = porTipo[tipo] ||= { total: 0, balao: 0, nota: 0, naoPintado: 0, residuo: 0, needsReview: 0 };
    t.total++;
    if (destino === 'balao') t.balao++; else if (destino === 'nota') t.nota++;
    else { t.naoPintado++; motivos.add(tipo + ':nao-pintado'); }
    const residuo = r.residuo === true || r.qc?.residuo_origem?.ok === false;
    // Onomatopeia/capa preservada por decisao (SFX manter/anotar ou
    // legenda de rodape) e aviso, nunca falha: Pronto nao pode ser
    // impossivel em pagina com SFX. Sem decisao, barra igual.
    const preservado = (tipo === 'onomatopeia' || tipo === 'capa' || tipo === 'titulo') &&
      (['manter','anotar'].includes(r.sfxPolicy) || r.legendaRodape === true || r.preservadoPorDecisao === true);
    if (residuo && preservado) { t.residuo++; avisos.add(tipo + ':preservado-aviso'); }
    else if (residuo) { t.residuo++; motivos.add(tipo + ':residuo'); }
    if (r.needsReview || r.status === 'needs_review') { t.needsReview++; motivos.add(tipo + ':needs_review'); }
  }
  return { porTipo, motivos: [...motivos], avisos: [...avisos], pronto: motivos.size === 0,
    total: (regioes || []).length };
}
export function filtrarAllowlistQwen(item = {}) {
  const out = {};
  for (const k of ALLOWLIST_QWEN) if (k in (item || {})) out[k] = item[k];
  return out;
}
export function montarLoteContexto(regioes = [], opts = {}) {
  const contextos = contextoQwenPagina(regioes, opts);
  const itens = (regioes || []).map((r, i) => ({ id_regiao: r.id_regiao, text: r.text,
    page: r.page, ctx: contextos.find(c => c.id_regiao === r.id_regiao) || contextos[i] }));
  return agruparLotesPagina(itens, opts);
}
export const ETAPAS_TRACE_V6 = ['detect','merge','plan','translate','retry','freeze','clean1','reconstruct1','letter1','QC1','checkpoint'];
export function compararTraceV6(trace = {}) {
  const motivos = [];
  if (!trace.translate_batches && trace.qwen_contexto) motivos.push('qwen-contexto-sem-lote');
  if ((trace.needs_review ?? 0) < (trace.falhas ?? 0)) motivos.push('needs-review-menor-que-falhas');
  if (trace.etapas && ETAPAS_TRACE_V6.some(e => !trace.etapas.includes(e))) motivos.push('etapas-faltando');
  return { ok: motivos.length === 0, motivos };
}

// v1.2.41 A lettering / C glossario / B costura (ordem A->C->B,
// adversaria auditada). Qwen so texto; fitting/costura/QC sao
// deterministicos. Piso e parametro pre-registrado, nao exemplo.
export function letteringFit(texto = '', bbox, { medir = (t, fs) => String(t).length * fs * 0.5,
  piso = 10, teto = 24, padding = 4, tipo = 'fala' } = {}) {
  const alinhamento = tipo === 'fala' ? 'centro' : (tipo === 'titulo' || tipo === 'capa') ? 'centro' : 'esquerda';
  if (!bbox) return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null };
  const largura = Math.max(0, (bbox.x1 - bbox.x0) - padding * 2);
  const altura = Math.max(0, (bbox.y1 - bbox.y0) - padding * 2);
  const palavras = String(texto).split(/\s+/).filter(Boolean);
  const quebrar = fs => {
    const linhas = []; let atual = '';
    for (const w of palavras) {
      if (medir(w, fs) > largura) return null; // sem hifenizar em balao
      const tent = atual ? atual + ' ' + w : w;
      if (medir(tent, fs) <= largura) atual = tent;
      else { linhas.push(atual); atual = w; }
    }
    if (atual) linhas.push(atual);
    // orfa: ultima linha de uma palavra curta, rebalanceia se der
    if (linhas.length > 1 && linhas[linhas.length-1].split(/\s+/).length === 1) {
      const prev = linhas[linhas.length-2].split(/\s+/);
      if (prev.length > 2) {
        const cand = prev[prev.length-1] + ' ' + linhas[linhas.length-1];
        if (medir(cand, fs) <= largura) { linhas[linhas.length-2] = prev.slice(0,-1).join(' '); linhas[linhas.length-1] = cand; }
      }
    }
    return linhas;
  };
  for (let fs = teto; fs >= piso; fs--) {
    const linhas = quebrar(fs);
    if (linhas && linhas.length * fs * 1.15 <= altura &&
        linhas.every(l => !/^[.,!?;:]/.test(l)))
      return { linhas, cabe: true, needsReview: false, alinhamento, fontSize: fs };
  }
  return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null,
    motivo: 'nao-cabe-no-piso' };
}
export function validarGlossarioTravado(texto = '', glossario = []) {
  const violacoes = [];
  for (const g of glossario || []) {
    if (!g?.destino) continue;
    // termo travado ausente no destino = Qwen substituiu: rejeita
    const presenteOrigem = g.origem && String(texto).includes(g.origem);
    if (g.politica === 'preservar' && !String(texto).includes(g.destino) && !presenteOrigem)
      violacoes.push('termo-preservado-ausente:' + g.destino);
    if (g.proibido && String(texto).includes(g.proibido))
      violacoes.push('termo-proibido:' + g.proibido);
  }
  return { ok: violacoes.length === 0, needsReview: violacoes.length > 0, violacoes };
}
export function chaveCachePagina({ pagina = '', prompt = '', modelo = '', glossario = '', lettering = '' } = {}) {
  // glossario+lettering na chave: cache velho nao serve termo velho
  return hashTextoFreeze([pagina, prompt, modelo, glossario, lettering].join('|'));
}
export function detectarCosturas(regioes = []) {
  const ord = [...(regioes || [])].sort((a,b)=>(a.ordem??a.order??0)-(b.ordem??b.order??0));
  const costuras = [];
  for (let i = 0; i + 1 < ord.length; i++) {
    const a = ord[i], b = ord[i+1];
    const ta = String(a.translation || a.text || '').trim();
    const tb = String(b.translation || b.text || '').trim();
    const semTerminal = ta && !/[.!?…。！？]["')\]]?$/.test(ta);
    const continua = /^[a-zà-ÿ]/.test(tb) || /^(e|mas|que|de|para|com)\b/i.test(tb);
    const mesmoFalante = !a.falante || !b.falante || a.falante === b.falante;
    // negativo: frase fechada + maiuscula nao e continuacao, mesmo falante
    if (semTerminal && continua && mesmoFalante)
      costuras.push({ ids: [a.id_regiao, b.id_regiao], motivo: 'frase-sem-terminal-continua' });
    else if (a.ordemIncerta || b.ordemIncerta)
      costuras.push({ ids: [a.id_regiao, b.id_regiao], motivo: 'ordem-incerta', needsReview: true });
  }
  return costuras;
}
export function redistribuirCostura(texto = '', partes = []) {
  const palavras = String(texto).split(/\s+/).filter(Boolean);
  const totalCap = (partes || []).reduce((s,p)=>s+(p.capacidade||0),0);
  if (!partes.length || !totalCap) return { ok: false, needsReview: true, partes: [] };
  const out = []; let idx = 0;
  partes.forEach((p, i) => {
    const qtd = i === partes.length - 1 ? palavras.length - idx
      : Math.max(1, Math.round(palavras.length * (p.capacidade||0) / totalCap));
    out.push({ id_regiao: p.id_regiao, texto: palavras.slice(idx, idx+qtd).join(' ') });
    idx += qtd;
  });
  const ok = out.every(p => p.texto.length > 0) && idx >= palavras.length;
  return { ok, needsReview: !ok, partes: out };
}
export function provaPixelPagina({ antes, depois, largura = 0, mascara = [] } = {}) {
  // ZIP prova: fora da mascara pixel igual; dentro pode mudar.
  if (!antes || !depois || antes.length !== depois.length || !largura)
    return { foraMascaraAlterados: null, ok: false, motivo: 'sem-pixel-comparavel' };
  const canais = antes.length % (largura) === 0 && antes.length / largura % 4 === 0 ? 4 : 1;
  const altura = Math.floor(antes.length / (largura * canais));
  let fora = 0;
  for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) {
    const dentro = (mascara || []).some(m => x >= m.x0 && x < m.x1 && y >= m.y0 && y < m.y1);
    if (dentro) continue;
    const base = (y * largura + x) * canais;
    for (let c = 0; c < canais; c++) if (antes[base+c] !== depois[base+c]) { fora++; break; }
  }
  return { foraMascaraAlterados: fora, ok: fora === 0 };
}

// v1.2.41 externa linhas reais: fonte real, term locking, matriz SFX,
// motivo nomeado nao-pintado (29 legenda), medicao canal null honesto.
export function medirComFonte(ctx, familia = 'sans-serif') {
  // A1: injeta measureText real; sem ctx devolve null (nao inventa metrica)
  if (!ctx?.measureText) return null;
  return (t, fs) => { ctx.font = `${fs}px ${familia}`; return ctx.measureText(String(t)).width; };
}
export function alturaLinhaFonte(ctx, familia = 'sans-serif', fs = 16) {
  if (!ctx?.measureText) return null;
  ctx.font = `${fs}px ${familia}`;
  const m = ctx.measureText('Mg');
  const a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  return Number.isFinite(a) && Number.isFinite(d) ? Math.ceil(a + d) : null;
}
export function validarTermosTravados(regiao = {}, glossario = []) {
  // C2: termo travado trocado pelo Qwen rejeita -> needs_review, nao pinta
  const t = String(regiao.translation || regiao.traducao || '');
  const orig = String(regiao.text || regiao.texto || '');
  const motivos = [];
  for (const g of glossario || []) {
    const termo = g.termo || g.origem, alvo = g.alvo || g.destino;
    if (termo && alvo && orig.includes(termo) && !t.includes(alvo))
      motivos.push('termo-travado-ausente:' + termo);
  }
  return { ok: motivos.length === 0, needsReview: motivos.length > 0, motivos };
}
export function matrizSfx(regiao = {}) {
  // D: so-kana estilizado manter=aviso; diegetico/significado traduzir;
  // incerto needs_review (nunca decide sozinho)
  const txt = String(regiao.text || regiao.texto || '');
  if (regiao.diegetico || regiao.tipo === 'placa') return { politica: 'traduzir', aviso: false };
  if (regiao.significado) return { politica: 'anotar', aviso: true };
  if (/^[ァ-ヶー・…!！?？]+$/.test(txt) && txt) return { politica: 'manter', aviso: true };
  return { politica: null, needsReview: true, motivo: 'sfx-incerto' };
}
export function motivoNaoPintado(regiao = {}) {
  // ZIP v1.2.41: motivo medido da pintura vence generico.
  const tipo = regiao.tipo || regiao.type || regiao.kind || 'desconhecido';
  const medido = regiao.paintRejectReason || regiao.motivoRejeicaoPintura || regiao.redrawReason || regiao.motivoRedesenho;
  if (medido) return tipo + ':' + medido;
  if (regiao.needsReview || regiao.needs_review) return tipo + ':needs-review';
  if (!String(regiao.translation || regiao.traducao || '').trim()) return tipo + ':sem-traducao';
  if (regiao.cabe === false) return tipo + ':nao-cabe-no-piso';
  if (tipo === 'legenda' || tipo === 'caption') return 'legenda:caiu-em-nota-ou-encaixe-rejeitou';
  return tipo + ':nao-pintado-sem-motivo-nomeado';
}
export function normalizarMedicao(m) {
  // 9: canal existe; sem medicao real null fica null, nunca 0 chutado
  const num = v => Number.isFinite(v) ? v : null;
  return { tokensIn: num(m?.tokensIn), tokensOut: num(m?.tokensOut),
    prefillMs: num(m?.prefillMs), decodeMs: num(m?.decodeMs) };
}

// ZIP campo v1.2.41 (16p/195 regioes): resumo antes/depois por pagina
// ligado ao relatorio; preservado por decisao nao vira residuo falho,
// nota/preserve com CJK barra Pronto nomeado por motivo medido.
export function resumoCampoPagina(bubbles = []) {
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/;
  const out = { total: bubbles.length, pintados: 0, nota: 0, preservados: 0,
    residuoBarrando: 0, motivos: {} };
  for (const b of bubbles || []) {
    const acao = b.redraw || b.redesenho || b.estadoFinal || '';
    if (acao === 'paint' || acao === 'pintado' || acao === 'espelho') out.pintados++;
    else if (acao === 'note' || acao === 'em-nota') out.nota++;
    else if (acao === 'preserve' || acao === 'preservado') out.preservados++;
    const preservadoDecisao = /invariante|onomatopeia-asterisco|titulo-invariante/.test(b.redrawReason || b.motivoRedesenho || '');
    if (acao !== 'paint' && acao !== 'pintado' && cjk.test(String(b.text || b.textoOriginal || '')) && !preservadoDecisao) {
      out.residuoBarrando++;
      const m = motivoNaoPintado(b); out.motivos[m] = (out.motivos[m] || 0) + 1;
    }
  }
  out.pronto = out.residuoBarrando === 0;
  return out;
}

// P0 checklist v1.2.47 (externa auditada, Gustavo decide):
// painel/spread RTL, glossario da obra no checkpoint, piso de
// fonte legivel. Deterministico, sem IA decidindo geometria.
export function ordenarLeituraPainelSpread(regioes = [], { largura = 0, altura = 0, direcao = 'rtl' } = {}) {
  const spread = largura > 0 && altura > 0 && largura / altura > 1.2;
  const meio = largura / 2;
  const lado = r => !spread ? 0 : ((r.bbox?.x0 ?? 0) + (r.bbox?.x1 ?? 0)) / 2 >= meio ? 0 : 1;
  const ordenadas = [...(regioes || [])].sort((a, b) => {
    if (direcao === 'rtl' && spread && lado(a) !== lado(b)) return lado(a) - lado(b);
    const dy = (a.bbox?.y0 ?? 0) - (b.bbox?.y0 ?? 0);
    if (Math.abs(dy) > 24) return dy;
    return direcao === 'rtl' ? (b.bbox?.x0 ?? 0) - (a.bbox?.x0 ?? 0)
      : (a.bbox?.x0 ?? 0) - (b.bbox?.x0 ?? 0);
  }).map((r, i) => ({ ...r, ordemLeitura: i + 1, spread, painel: spread ? (lado(r) === 0 ? 'direita' : 'esquerda') : 'pagina' }));
  return { spread, regioes: ordenadas };
}
export function glossarioObraCheckpoint(guardado = [], novos = []) {
  const porOriginal = new Map();
  for (const t of guardado || []) if (t?.original) porOriginal.set(String(t.original), { ...t });
  for (const t of novos || []) {
    if (!t?.original || porOriginal.has(String(t.original))) continue;
    porOriginal.set(String(t.original), { ...t, fonte: t.fonte || 'glossario-obra-checkpoint' });
  }
  return [...porOriginal.values()];
}
export function fonteMinimaLegivel({ tamanho = null, piso = 10 } = {}) {
  const ok = Number.isFinite(tamanho) && tamanho >= piso;
  return { cabe: ok, tamanho, piso, needsReview: !ok,
    motivo: ok ? null : 'fonte-abaixo-do-piso-legivel' };
}

// v1.2.53 medidas aparelho real + prova pixel completa (diario):
// objeto null honesto, nunca 0 inventado; calor sem sensor = null.
export function medidasAparelhoReal(m = {}) {
  const num = v => Number.isFinite(v) ? v : null;
  return { frioMs: num(m.frioMs), aquecidoMs: num(m.aquecidoMs),
    paginaMs: num(m.paginaMs), loteMs: num(m.loteMs), filaMs: num(m.filaMs),
    leituraMs: num(m.leituraMs), geracaoMs: num(m.geracaoMs),
    validacaoMs: num(m.validacaoMs), retryMs: num(m.retryMs),
    carregamentoModeloMs: num(m.carregamentoModeloMs),
    memoriaMB: num(m.memoriaMB), longTasks: num(m.longTasks),
    calorC: num(m.calorC), piorPagina: m.piorPagina ?? null };
}
export function provaPixelCompleta({ antes, depois, largura = 0, mascara = [], regioes = [] } = {}) {
  const motivos = [];
  const base = provaPixelPagina({ antes, depois, largura, mascara });
  if (antes && depois && base.foraMascaraAlterados > 0) motivos.push('pagina:pixel-fora-mascara');
  // Caixa branca: dentro da mascara virou branco uniforme onde
  // antes havia variacao (textura/arte) = reconstrucao apagou.
  if (antes && depois && largura && (mascara || []).length) {
    const canais = 4, altura = Math.floor(antes.length / (largura * canais));
    let dentro = 0, brancos = 0; const tons = new Set();
    for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) {
      if (!(mascara || []).some(m => x >= m.x0 && x < m.x1 && y >= m.y0 && y < m.y1)) continue;
      const b = (y * largura + x) * canais; dentro++;
      tons.add(antes[b] + ',' + antes[b+1] + ',' + antes[b+2]);
      if (depois[b] > 250 && depois[b+1] > 250 && depois[b+2] > 250) brancos++;
    }
    if (dentro >= 4 && tons.size > 2 && brancos / dentro > 0.95)
      motivos.push('pagina:caixa-branca-reconstrucao');
  }
  for (const r of regioes || []) {
    const id = r.id_regiao || r.id || 'sem-id';
    const destino = r.destino?.tipo || r.destino || null;
    if (!destino && String(r.text || r.texto || '').trim())
      motivos.push(id + ':texto-sem-destino');
    const db = r.destinoBox || r.bbox;
    if (r.letterBox && db && !(r.letterBox.x >= db.x0 && r.letterBox.y >= db.y0 &&
        r.letterBox.x + r.letterBox.width <= db.x1 &&
        r.letterBox.y + r.letterBox.height <= db.y1))
      motivos.push(id + ':lettering-fora-destino');
  }
  return { ok: motivos.length === 0, motivos,
    foraMascaraAlterados: base.foraMascaraAlterados };
}
