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
export function agruparLotesPagina(bubbles = [], { maxItens = 8, maxChars = 1200 } = {}) {
  const lotes = []; let atual = [], chars = 0, pagina = null;
  for (const b of bubbles || []) {
    const size = String(b.text || '').length;
    if (atual.length && (b.page !== pagina || atual.length >= maxItens || chars + size > maxChars)) {
      lotes.push(atual); atual = []; chars = 0;
    }
    pagina = b.page; atual.push(b); chars += size;
  }
  if (atual.length) lotes.push(atual);
  return lotes;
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

// Externa 14 niveis v1.2.39 (sugestao auditada no codigo real):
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

// v1.2.39 QC por tipo + allowlist positiva + lote ctx + trace regressao.
// ZIP mesmo reprocessado: fala 78 legenda 82 titulo 31 onomatopeia 13;
// destino balao 120 nota 46 nao-pintado 38 (legenda 29 nao-pintado).
export function qcPorTipo(regioes = []) {
  const porTipo = {}, motivos = new Set();
  for (const r of regioes || []) {
    const tipo = r.tipo || r.type || 'fala';
    const destino = r.destino?.tipo || r.destino || 'nao-pintado';
    const t = porTipo[tipo] ||= { total: 0, balao: 0, nota: 0, naoPintado: 0, residuo: 0, needsReview: 0 };
    t.total++;
    if (destino === 'balao') t.balao++; else if (destino === 'nota') t.nota++;
    else { t.naoPintado++; motivos.add(tipo + ':nao-pintado'); }
    const residuo = r.residuo === true || r.qc?.residuo_origem?.ok === false;
    if (residuo) { t.residuo++; motivos.add(tipo + ':residuo'); }
    if (r.needsReview || r.status === 'needs_review') { t.needsReview++; motivos.add(tipo + ':needs_review'); }
  }
  return { porTipo, motivos: [...motivos], pronto: motivos.size === 0,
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
