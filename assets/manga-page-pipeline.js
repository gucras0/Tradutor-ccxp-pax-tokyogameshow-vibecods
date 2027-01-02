// SPDX-License-Identifier: AGPL-3.0-only
import { normalizarPropostaLatexIA } from './latex-ir.js?v=1.2.174';
export const ESTADOS_REGIAO_V6 = ['detectado','traduzido','sem-traducao','limpo','reconstruido','lettering','qc'];
// Pipeline de pagina #183: pagina e cena inteira, nao balao solto.
// Visao/OCR le todas regioes, plano fecha antes, lote traduz,
// retry so invalido, uma composicao (limpeza/reconstrucao/
// lettering/QC/checkpoint) por pagina. G0-G3 e qualidade intactos.
// Transformacao fonte->trabalho (upscale/rotacao): sem dimensoes
// reais escala e null nomeado, nunca 1 chutado. bbox localiza;
// glyphMask (caixa dos glifos) e a area autorizada a apagar.
export function transformacaoPagina(t = null) {
  const n = v => Number.isFinite(v) && v > 0 ? v : null;
  const sw=n(t?.sourceWidth), sh=n(t?.sourceHeight), ww=n(t?.workingWidth), wh=n(t?.workingHeight);
  const ok = !!(sw && sh && ww && wh);
  return Object.freeze({ ok, sourceWidth:sw, sourceHeight:sh,
    workingWidth:ww, workingHeight:wh,
    scaleX: ok ? ww/sw : null, scaleY: ok ? wh/sh : null,
    rotation: Number.isFinite(t?.rotation) ? t.rotation : null,
    motivo: ok ? null : 'transformacao-nao-medida' });
}
export function mapearCaixaTransform(box, t) {
  if (!box || !t?.ok) return null;
  return { x0:Math.round(box.x0*t.scaleX), y0:Math.round(box.y0*t.scaleY),
    x1:Math.round(box.x1*t.scaleX), y1:Math.round(box.y1*t.scaleY) };
}
export function planoPaginaManga(bubbles = [], pagina = 1, { capaEditorial = false, transform = null } = {}) {
  const regioes = (bubbles || []).map((b, i) => ({
    id_regiao: b.id_regiao || `p${pagina}-r${i + 1}`,
    pagina, ordem: b.order ?? i + 1, tipo: b.type || 'fala',
    bbox: b.bbox ? { ...b.bbox } : null,
    lineBoxes: (b.lineBoxes || []).map(l => ({ ...l })),
    mascara: (b.maskRects || []).map(m => ({ ...m })),
    glyphMask: (Array.isArray(b.glyphMask) ? b.glyphMask
      : b.caixaGlifos ? [b.caixaGlifos] : []).map(m => ({ ...m })),
    qc: { beforeJapanese: b.qc?.beforeJapanese ?? null,
      afterJapanese: b.qc?.afterJapanese ?? null,
      outsideMaskChanged: b.qc?.outsideMaskChanged ?? null,
      contourChanged: b.qc?.contourChanged ?? null,
      denominator: b.qc?.denominator ?? null },
    temTraducao: !!String(b.translation || '').trim(),
    visaoValida: !!(b.vision && String(b.translation || '').trim() && !b.untranslated),
    blocoId: `p${pagina}-b${i + 1}`,
    fontes: b.fontes || (b.vision ? ['visao'] : ['ocr']),
    estado: b.untranslated ? 'sem-traducao' : (String(b.translation || '').trim() ? 'traduzido' : 'detectado'),
  }));
  return { pagina, regioes, totalRegioes: regioes.length,
    transform: transformacaoPagina(transform),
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
    const latexRuim = (d.latex || d.mathKind) &&
      !normalizarPropostaLatexIA(d, { original: b.text || b.sourceText || '' }).valid;
    const incerto = contratoRuim || latexRuim || d.status === 'uncertain' || d.uncertain === true || classificacaoRuim ||
      (d.confidence !== undefined && d.confidence !== null && d.confidence < 0.5);
    const kind = TIPOS_CONTEXTO_QWEN.includes(d.kind) ? d.kind : (b.contextoQwen?.kind || null);
    if (incerto) needsReview++;
    const latexIR = (d.latex || d.mathKind) ? normalizarPropostaLatexIA(d, { original: b.text || b.sourceText || '' }) : (b.latexIR || null);
    return { ...b, ...geo, detected: true, kind, latexIR,
      status: incerto ? 'needs_review' : (b.status || b.estado || 'detectado'),
      needsReview: incerto || !!b.needsReview,
      qwenContexto: { confidence: d.confidence ?? null, reason: d.reason || null,
        suggestedAction: d.suggestedAction || (classificacaoRuim ? 'revisar-classificacao' : incerto ? 'revisar-regiao-fraca' : null),
        prefillMs: null, decodeMs: null, tokensIn: null, tokensOut: null } };
  });
  return { regioes: out, needsReview, totalRegioes: out.length,
    qcReady: needsReview === 0, pronto: needsReview === 0 };
}
// Otimizacao Qwen0.6: glossario inteiro em toda chamada gasta
// prefill/calor. So termo cujo original aparece na fonte entra;
// termo ausente nao ajuda esta pagina e fica fora do prompt.
export function filtrarGlossarioRelevante(textos = [], glossario = '') {
  const fonte = (textos || []).join('\n').toLowerCase();
  // Swarm14e C: substring latina nao e ocorrencia (Kirukolandia nao
  // chama Kiruko, heroes nao chama hero); CJK sem fronteira de
  // palavra segue por sequencia, como no termo travado.
  const ocorre = original => {
    if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(original))
      return fonte.includes(original);
    const esc = original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?<![\\p{L}\\p{N}_])' + esc + '(?![\\p{L}\\p{N}_])', 'iu').test(fonte);
  };
  return String(glossario || '').split(';').map(s => s.trim()).filter(Boolean)
    .filter(entrada => { const original = entrada.split('=')[0]?.trim().toLowerCase();
      return original && ocorre(original); }).join('; ');
}
// Balao repetido (SFX/eco) nao chama o motor de novo: dedupe por
// texto+tipo+fraqueza+continuidade, identidade da regiao preservada
// pelo mapa de volta. Geometria nunca entra na chave nem no prompt.
export function planoDedupeLoteQwen(textos = [], contextos = []) {
  const vistos = new Map(), unicos = [], contextosUnicos = [], mapa = [];
  (textos || []).forEach((t, i) => { const c = contextos[i] || {};
    const chave = [String(t || '').replace(/\s+/g, ' ').trim(),
      c.kind || '', c.fraca ? 1 : 0, c.continuidade ? 1 : 0].join('|');
    if (!vistos.has(chave)) { vistos.set(chave, unicos.length);
      unicos.push(t); contextosUnicos.push(contextos[i]); }
    mapa.push(vistos.get(chave)); });
  return Object.freeze({ unicos, contextosUnicos, mapa,
    evitadas: (textos || []).length - unicos.length });
}
export function promptLotePagina(textos = [], { origem = 'Japanese', destino = 'Brazilian Portuguese', glossario = '', contextos = [] } = {}) {
  // Prefixo estavel primeiro (reuso de prefixo/KV quando o runtime
  // tiver); bbox e IDs prev/next sairam: geometria e deterministica
  // fora do Qwen e numero de caixa nao traduz palavra nenhuma.
  const itens = textos.map((t, i) => { const c = contextos[i];
    const ctx = c ? ` ${c.kind || 'dialogue'}` : ''; // weak/continuity fora da origem: modelo copiava etiqueta interna
    return `[${i + 1}]${ctx} ${String(t || '').replace(/\s+/g, ' ').trim()}`; }).join('\n');
  const glossarioUtil = filtrarGlossarioRelevante(textos, glossario);
  return `/no_think\nTranslate each numbered manga region from ${origem} to ${destino} as one page: use kind context, do not break a sentence across regions, uncertain regions stay uncertain rather than invented. Keep order and region identity. Reply ONLY numbered lines "1: translation".${glossarioUtil ? ' Glossary: ' + glossarioUtil : ''}\n${itens}`;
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
// Nota SFX tem que falar a lingua destino: campo 21:32 trouxe
// Caw/Clack em ingles com destino portugues, defeito nomeado.
const SFX_INGLES = new Set(['caw', 'clack', 'crash', 'craash', 'creck',
  'clon', 'tchop', 'bang', 'boom', 'thud', 'wham', 'smash', 'splash',
  'rustle', 'creak', 'slam', 'knock', 'tap', 'thump', 'whoosh']);
// ZIP 15:29: Qwen 0.6B traduziu 10 onomatopeias e varias
// sairam palavra comum sem sentido de som (GOSTA, Gasserão,
// GÁS GÁS, GAGA SIA). Nota SFX que e so palavra comum do
// portugues nao e som: rejeita e a traducao da visao fica.
const SFX_LIXO_PT = new Set(['gosta','gas','gaga','sia','dadau']);
export function sfxNotaLixoPt(texto = '', destino = '') {
  if (!/portugu|pt[-_ ]?br/i.test(String(destino))) return false;
  const palavras = String(texto).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z]+/).filter(Boolean);
  if (!palavras.length) return false;
  if (palavras.every(p => SFX_LIXO_PT.has(p))) return true;
  return palavras.some(p => p.length > 6 && /(ao|oes)$/.test(p) &&
    !/(balao|trovao|explosao|colisao)$/.test(p));
}
export function sfxNotaForaDaLinguaDestino(texto = '', destino = '') {
  if (!/portugu|pt[-_ ]?br/i.test(String(destino))) return false;
  const palavras = String(texto).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/).filter(Boolean);
  return palavras.length > 0 && palavras.every(p => SFX_INGLES.has(p));
}
// Uma chamada de lote; invalido ganha retry individual cirurgico.
export async function traduzirPaginaEmLote(regioes = [], { traduzirLote, traduzirUm, validar = () => true } = {}) {
  const stats = { chamadasLote: 0, retriesIndividuais: 0, regioes: regioes.length };
  let textos = [];
  if (regioes.length && traduzirLote) {
    stats.chamadasLote++;
    const contextos = contextoQwenPagina(regioes);
    regioes.forEach((b,i)=>{ b.contextoQwen = contextos.find(c=>c.id_regiao===b.id_regiao) || contextos[i]; });
    // Tempo proprio por grupo de 3, sem renovar teto infinito.
    const r = await traduzirLote(regioes.map(b => b.text),
      { contextos, timeoutMs: 75000 }); // campo 19:08 v1.2.96: 45s matava 1 SFX e o motor inteiro; sequencia ja era 75s
    textos = Array.isArray(r) ? r : (r?.textos || parseLoteNumerado(r?.texto || '', regioes.length));
    stats.motorId = r?.motorId || null; stats.medicao = r?.medicao || null;
    // Campo 21:32: motor morto nao ganha retry individual fantasma
    // balao a balao; erro nomeado sobe para relatorio/ZIP.
    if (r?.morto) { stats.motorMorto = true;
      stats.erroMotor = String(r.erro || 'motor-morto'); }
    if (r?.recuperacao) { stats.recuperacao = r.recuperacao;
      stats.erroMotor = String(r.erro || 'timeout-lote'); }
  }
  const items = [];
  for (let i = 0; i < regioes.length; i++) {
    let t = String(textos[i] || '').trim();
    if ((!t || !validar(regioes[i], t)) && traduzirUm && !stats.motorMorto) {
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
// Aulas professor v1.2.60: contexto Qwen 512 e orcamento fechado.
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
  glossarioChars = 0, glossario = '', contextos = [] } = {}) {
  const lista = textos || [];
  const glossarioTokens = estimarTokensTexto(
    filtrarGlossarioRelevante(lista, glossario)) +
    Math.ceil((Number(glossarioChars) || 0) * 0.28);
  const contextosTokens = (contextos || []).reduce((s, c) => s + (c ?
    8 + estimarTokensTexto(c.kind || '') : 0), 0);
  const promptTokensEstimados = 64 + glossarioTokens + contextosTokens +
    lista.reduce((s, t) => s + 18 + estimarTokensTexto(t), 0);
  const saidaDesejada = lista.reduce((s, t) =>
    s + Math.max(24, Math.min(96, 16 + Math.ceil(String(t || '').length * 1.1))), 0);
  const maxTokensSaida = Math.max(32, Math.min(saidaDesejada || 32,
    contextoTokens - promptTokensEstimados - 8));
  return { contextoTokens, promptTokensEstimados, maxTokensSaida,
    cabe: promptTokensEstimados + maxTokensSaida <= contextoTokens,
    estimativa: 'conservadora-nao-tokenizer-real', tokensMedidos: null,
    glossarioTokensEstimados: glossarioTokens,
    contextosTokensEstimados: contextosTokens };
}
// Observadora 13/integradora: contexto e tokens estimados, nunca
// corte cego por caracteres. Lote reparte; regiao unica grande
// nao chama Qwen nem perde fonte: needs_review/fallback nomeado.
export function planoContextoQwen(textos = [], opts = {}) {
  const orcamento = orcamentoContextoLote(textos, opts);
  const acao = orcamento.cabe ? 'chamar'
    : (textos || []).length > 1 ? 'repartir' : 'needs_review-sem-corte';
  return Object.freeze({ ...orcamento, acao,
    motivo: orcamento.cabe ? null : 'contexto-estourado-sem-corte' });
}
// Campo 21:32 + proposta Claude Code 21:38: Qwen de 3 em 3
// falas, tempo proprio por grupo; grupo que saiu fica guardado.
export function agruparLotesPagina(bubbles = [], { maxItens = 3, maxChars = 1200,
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

// Orcamento termico Qwen (fontes oficiais Android/Chrome/wllama):
// navegador NAO le temperatura nem thermal status do Android;
// DVFS/throttling e do SoC. Sinais reais: tempo de lote, long
// tasks, heap JS (nao RAM) e bateria quando API existir. Pressao
// reduz lote/pool/batch e pausa APOS checkpoint; GPU parcial no
// fraco continua 0 camadas (GPU util NAO MEDIDA, memoria
// compartilhada CPU/GPU), um motor residente, descarregar troca.
export function planoTermicoQwen({ userAgent = '', deviceMemoryGB = null,
  heapMB = null, longTasks = 0, loteMs = 0, battery = null } = {}) {
  const android = /android/i.test(String(userAgent || ''));
  const fraco = android || (deviceMemoryGB > 0 && deviceMemoryGB <= 4);
  const nivel = Number(battery?.level);
  const bateriaNivel = Number.isFinite(nivel) && nivel >= 0 && nivel <= 1
    ? nivel : null;
  const bateriaCarregando = typeof battery?.charging === 'boolean'
    ? battery.charging : null;
  const bateriaBaixa = bateriaNivel != null && bateriaNivel <= 0.15
    && bateriaCarregando === false;
  const pressao = (heapMB >= 64 ? 2 : 0)
    + (longTasks >= 200 ? 2 : longTasks >= 60 ? 1 : 0)
    + (loteMs >= 45000 ? 2 : loteMs >= 15000 ? 1 : 0)
    + (bateriaBaixa ? 2 : 0);
  const pausar = pressao >= 4;
  return { estado: pausar ? 'pausar-apos-checkpoint'
      : pressao >= 2 || fraco ? 'respiro-termico' : 'ritmo-normal',
    pressao, temperatura: null, gpuUtil: null,
    calorEstado: 'sem-api-web-nao-medido',
    bateriaNivel, bateriaCarregando,
    bateriaEstado: bateriaNivel == null ? 'battery-nao-disponivel'
      : 'battery-disponivel',
    nGpuLayers: 0, nThreads: 1, nCtx: 512,
    nBatch: pausar ? 32 : 64, maxItensLote: pausar ? 4 : 8,
    poolRegioes: Math.max(8, Math.min(12, (fraco ? 10 : 12) - pressao)),
    pausaMs: pausar ? 5000 : pressao >= 3 ? 4000 : fraco ? 2500 : 250,
    checkpointAntesDaPausa: true, umMotorResidente: true,
    descarregarNaTroca: true, pararCancelaEDescarrega: true };
}
export function planoExecucaoProfessor({ regioes = 0, paginas = 0,
  deviceMemoryGB = null, cores = null, userAgent = '', heapMB = null,
  longTasks = 0, loteMs = 0, battery = null } = {}) {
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
    temperatura: null,
    termico: planoTermicoQwen({ userAgent, deviceMemoryGB, heapMB,
      longTasks, loteMs, battery }) };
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
// Memoria JS (externa 26/12 auditada): heap da aba nao e RAM do
// aparelho nem pesos WASM/OPFS. Invalido vira null, nunca numero;
// temperatura/GPU util seguem sem API web, null nomeado.
export function snapshotHeapJs(memory = globalThis.performance?.memory) {
  const n = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
  const used = n(memory?.usedJSHeapSize), total = n(memory?.totalJSHeapSize),
    limit = n(memory?.jsHeapSizeLimit);
  if (used == null || total == null || limit == null)
    return Object.freeze({ disponivel: false, usedMB: null, totalMB: null,
      limitMB: null, estado: 'heap-nao-medido', temperatura: null, gpuUtil: null });
  const mb = v => Math.round(v / 104857.6) / 10;
  return Object.freeze({ disponivel: true, usedMB: mb(used), totalMB: mb(total),
    limitMB: mb(limit), estado: 'heap-js-medido-nao-ram-total',
    temperatura: null, gpuUtil: null });
}
// Libera referencias visuais da pagina; conta so sucesso real.
// Erro ao fechar nao vira "liberada", mas a referencia sai igual.
export function liberarPaginaVisual(pagina = {}, { revokeObjectURL = null } = {}) {
  const refs = []; let erros = 0;
  for (const chave of ['originalBitmap', 'processadaBitmap', 'bitmap']) {
    const bmp = pagina?.[chave]; if (!bmp) continue;
    try { bmp.close?.(); refs.push(chave); } catch { erros++; }
    pagina[chave] = null;
  }
  if (pagina?.canvas) {
    try { pagina.canvas.width = 0; pagina.canvas.height = 0; refs.push('canvas'); }
    catch { erros++; }
    pagina.canvas = null;
  }
  if (pagina?.imageData) { pagina.imageData = null; refs.push('imageData'); }
  if (Array.isArray(pagina?.objectUrls) && pagina.objectUrls.length) {
    const revogar = revokeObjectURL || globalThis.URL?.revokeObjectURL?.bind(globalThis.URL);
    for (const u of pagina.objectUrls) {
      try { revogar?.(u); refs.push('objectUrl'); } catch { erros++; }
    }
    pagina.objectUrls = [];
  }
  return Object.freeze({ liberadas: refs.length, refs: Object.freeze(refs), erros,
    memoriaLiberadaMB: null });
}
// Resumo leve de checkpoint: sem texto, bbox, mascara ou lineBoxes.
export function resumoCheckpointMemoria(regioes = []) {
  return (regioes || []).map(r => Object.freeze({
    id: r?.id_regiao || r?.id || null, tipo: r?.tipo || r?.kind || null,
    temTraducao: !!String(r?.translation || r?.traducao || '').trim(),
    needsReview: !!r?.needsReview }));
}
// Pool observavel (patch externo v1.2.164 auditado): medir chunk/
// regiao/yield sem mudar resultado nem ordem. Correcoes sobre o
// patch colado: abort conferido DEPOIS de cada regiao e do yield
// (abort na ultima regiao nao promove resultado), erro carrega os
// eventos como evidencia, observador quebrado nao derruba o pool,
// ceder sem via nomeada vira 'desconhecida' (nunca via inventada).
// Passar signal nao aborta sozinho: fn precisa cooperar.
export async function processarPoolRegioes(itens = [], fn,
  { tamanho = 8, nome = 'pool-regioes', ceder = null, signal = null,
    onChunk = null, onEvento = null,
    agora = () => globalThis.performance?.now?.() ?? Date.now() } = {}) {
  const lista = itens || [], cap = Math.max(1, Math.min(12, Math.floor(tamanho) || 8));
  const resultados = new Array(lista.length), eventos = [];
  let chunks = 0, cedidas = 0, regioesFeitas = 0;
  const registrar = evento => { eventos.push(evento);
    try { onEvento?.(evento); } catch { /* observador nao derruba pool */ } };
  const abortar = onde => { registrar({ tipo: 'pool-abort', nome, onde,
      regioesFeitas, total: lista.length });
    throw Object.assign(new Error('Chamada cancelada.'),
      { code: 'aborted', nome, eventos }); };
  try {
    for (let i = 0; i < lista.length; i += cap) {
      if (signal?.aborted) abortar('antes-chunk');
      const inicioChunk = agora(), chunkNumero = chunks + 1;
      let chunk = lista.slice(i, i + cap); chunks++;
      registrar({ tipo: 'pool-chunk-start', nome, chunk: chunkNumero,
        indiceInicial: i, quantidade: chunk.length });
      try {
        for (let j = 0; j < chunk.length; j++) {
          if (signal?.aborted) abortar('antes-regiao');
          const indice = i + j, inicioRegiao = agora();
          resultados[indice] = await fn(chunk[j], indice,
            { signal, nome, chunk: chunkNumero });
          if (signal?.aborted) abortar('depois-regiao');
          regioesFeitas++;
          registrar({ tipo: 'pool-regiao', nome, chunk: chunkNumero, indice,
            duracaoMs: Math.max(0, agora() - inicioRegiao),
            regioesFeitas, total: lista.length });
        }
      } finally { chunk = null; } // descarte imediato das referencias
      const duracaoChunkMs = Math.max(0, agora() - inicioChunk);
      registrar({ tipo: 'pool-chunk-end', nome, chunk: chunkNumero,
        duracaoMs: duracaoChunkMs,
        feitos: Math.min(lista.length, i + cap), total: lista.length });
      onChunk?.({ nome, chunk: chunkNumero,
        feitos: Math.min(lista.length, i + cap), total: lista.length,
        duracaoMs: duracaoChunkMs });
      if (i + cap < lista.length) {
        if (signal?.aborted) abortar('antes-yield');
        const inicioYield = agora();
        const via = (await (ceder ? ceder(nome)
          : cederThreadPrincipal(nome)))?.via || 'desconhecida';
        cedidas++;
        registrar({ tipo: 'pool-yield', nome, chunk: chunkNumero, via,
          duracaoMs: Math.max(0, agora() - inicioYield), cedidas });
        if (signal?.aborted) abortar('depois-yield');
      }
    }
  } catch (e) {
    if (e && typeof e === 'object' && !e.eventos) e.eventos = eventos;
    throw e;
  }
  return { resultados, chunks, cedidas, nome, tamanho: cap,
    total: lista.length, eventos };
}
// Resumo do pool para Forja/relatorio: so observa, nao decide.
// Sem chunk medido, maior/media sao null e medido=false.
export function resumirEventosPool(eventos = []) {
  const lista = eventos || [];
  const chunks = lista.filter(e => e?.tipo === 'pool-chunk-end');
  const yields = lista.filter(e => e?.tipo === 'pool-yield');
  const duracoes = chunks.map(e => e.duracaoMs).filter(Number.isFinite);
  return { chunks: chunks.length, yields: yields.length,
    regioes: lista.filter(e => e?.tipo === 'pool-regiao').length,
    maiorChunkMs: duracoes.length ? Math.max(...duracoes) : null,
    mediaChunkMs: duracoes.length
      ? duracoes.reduce((a, b) => a + b, 0) / duracoes.length : null,
    viasYield: [...new Set(yields.map(e => e.via).filter(Boolean))],
    medido: chunks.length > 0 };
}
// Checklist P0 deterministico: mascara/destino/fonte/vazio/corte +
// glossario checkpoint + painel/spread. Motivo nomeado por regiao;
// Pronto continua decisao do Gustavo, isto so barra defeito medido.
export function checklistP0Pagina(regioes = [], { glossarioCheckpoint = false,
  painelSpreadRtl = false, pisoFonte = 10, foraMascaraAlterados = null,
  qcFinalResiduo = null, detectorPosRemocao = null, detectados = null, manual = null,
  residuoJapones = null, traducaoCobriuLetra = null, contornoAlterado = null,
  coberturaMascara = null, denominador = null } = {}) {
  const motivos = [];
  const dentro = (box, dest) => box && dest &&
    box.x >= dest.x0 && box.y >= dest.y0 &&
    box.x + box.width <= dest.x1 && box.y + box.height <= dest.y1;
  for (const r of regioes || []) {
    const id = r.id_regiao || r.id || 'sem-id';
    const destino = r.destino?.tipo || r.destino || null;
    const traducao = String(r.translation || r.traducao || '').trim();
    if (destino === 'balao' && !traducao) motivos.push(id + ':balao-vazio');
    // Campo 21:32: preservado sem traducao virava destino nota com
    // eco da fonte e checklist dizia pronto nas 36 paginas.
    if (r.untranslated || r.semTraducao) motivos.push(id + ':sem-traducao');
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
  // Japones zero: null nunca vira zero (fora/contorno/cobertura).
  if (foraMascaraAlterados == null) motivos.push('pagina:pixel-fora-mascara-nao-medido');
  else if (foraMascaraAlterados !== 0) motivos.push('pagina:pixel-fora-mascara');
  if (contornoAlterado == null) motivos.push('pagina:contorno-nao-medido');
  else if (contornoAlterado !== 0) motivos.push('pagina:contorno-alterado');
  if (coberturaMascara == null) motivos.push('pagina:cobertura-mascara-nao-medida');
  else if (coberturaMascara === false) motivos.push('pagina:mascara-incompleta');
  if (!(Number.isInteger(denominador) && denominador >= 5))
    motivos.push('pagina:amostragem-nao-medida');
  // Campo 25/12: QC pixel final e detector pos-remocao barravam
  // no texto mas checklist/resumo diziam pronto=true na mesma pagina.
  // Japones zero 26/12: medicao ausente nao vira zero; sem QC
  // pos-limpeza medido, checklist nao fica pronto.
  if (qcFinalResiduo == null) motivos.push('pagina:qc-final-nao-medido');
  else if (qcFinalResiduo > 0) motivos.push('pagina:qc-final-japones-vivo');
  if (detectorPosRemocao == null) motivos.push('pagina:detector-pos-remocao-nao-medido');
  else if (detectorPosRemocao > 0) motivos.push('pagina:detector-pos-remocao');
  // Feedback externo 25/12 10:41: tres numeros fortes alem do centro.
  if (detectados != null && manual != null && detectados < manual)
    motivos.push('pagina:cobertura-detectados-menor-manual');
  if (residuoJapones > 0) motivos.push('pagina:japones-residual-apagamento');
  if (traducaoCobriuLetra === false) motivos.push('pagina:traducao-nao-cobriu-letra');
  const itens = { fonteMinima: !motivos.some(m => m.includes('fonte-abaixo')),
    glossarioCheckpoint: !!glossarioCheckpoint,
    painelSpreadRtl: !!painelSpreadRtl,
    mascaraDestino: !motivos.some(m => /fora-(destino|mascara)|pixel-fora/.test(m)),
    qcResiduoVazioCorte: !motivos.some(m => /balao-vazio|lettering-cortado|:residuo|sem-traducao|qc-final|detector-pos/.test(m)) };
  return { pronto: motivos.length === 0 && glossarioCheckpoint && painelSpreadRtl,
    motivos, itens, total: (regioes || []).length,
    tresNumeros: { detectados, manual, residuoJapones, traducaoCobriuLetra } };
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
// v1.2.164: trace descreve so o passado real. Etapa so entra em
// `etapas` se estiver em fasesConcluidas; pronto exige QC1
// concluido + checkpoint gravado + zero falhas. Nada de anunciar
// clean/QC/checkpoint antes de terminarem (auditoria externa v162).
export const ETAPAS_V6 = ['detect', 'merge', 'plan', 'translate', 'retry', 'freeze', 'clean1', 'reconstruct1', 'letter1', 'QC1', 'checkpoint'];
// Instrumentacao minima antes/depois de cada estagio: se a pagina
// travar, o ultimo evento diz onde parou (antes sem depois = hang
// naquele estagio). Evento nao carrega texto da obra nem segredo.
export function criarInstrumentacaoV6({ pagina = 1, runId = null, agora = () => Date.now() } = {}) {
  const eventos = [], concluidas = [], inicio = {}, abertos = new Set();
  let ultimo = null;
  const registrar = (estagio, momento, extra = {}) => {
    if (!ETAPAS_V6.includes(estagio)) return null;
    const ts = agora();
    // Causal (externa espinha v167): depois sem antes nao conclui
    // e depois duplicado nao conclui de novo; erro nomeado.
    let erroCausal = null;
    if (momento === 'antes') {
      if (concluidas.includes(estagio)) erroCausal = 'antes-apos-concluido';
      else { inicio[estagio] = ts; abertos.add(estagio); }
    } else if (concluidas.includes(estagio)) erroCausal = 'depois-duplicado';
    else if (!abertos.has(estagio)) erroCausal = 'depois-sem-antes';
    else abertos.delete(estagio);
    const evento = { pagina, runId, estagio, momento, timestamp: ts,
      duracaoMs: momento === 'depois' && inicio[estagio] != null
        ? Math.max(0, ts - inicio[estagio]) : null,
      erro: extra.erro ? String(extra.erro).slice(0, 160) : erroCausal,
      aborted: extra.aborted === true };
    eventos.push(evento); ultimo = estagio;
    if (momento === 'depois' && !evento.erro && !evento.aborted)
      concluidas.push(estagio);
    return evento;
  };
  return {
    antes: (estagio, extra) => registrar(estagio, 'antes', extra),
    depois: (estagio, extra) => registrar(estagio, 'depois', extra),
    fasesConcluidas: () => ETAPAS_V6.filter(e => concluidas.includes(e)),
    ultimoEstagio: () => ultimo,
    eventos: () => eventos.map(e => ({ ...e })),
  };
}
export function tracePaginaV6({ pagina = 1, detectadas = 0, aposMerge = 0, lotes = 0, retries = 0, falhas = 0, ms = {},
  fasesConcluidas = [], ultimoEstagio = null, checkpointConcluido = false, eventos = [] } = {}) {
  const concluidas = ETAPAS_V6.filter(e => (fasesConcluidas || []).includes(e));
  const checkpointOk = checkpointConcluido === true;
  const etapas = concluidas.filter(e => e !== 'checkpoint' || checkpointOk);
  const qcConcluido = etapas.includes('QC1');
  // Pronto exige a cadeia inteira, nao QC+checkpoint sozinhos.
  const etapasFaltantes = ETAPAS_V6.filter(e => !etapas.includes(e));
  return { pagina, etapas, etapasPrevistas: [...ETAPAS_V6], etapasFaltantes,
    fasesConcluidas: etapas,
    ultimoEstagio: ultimoEstagio ?? etapas[etapas.length - 1] ?? null,
    checkpointConcluido: checkpointOk,
    eventos: (eventos || []).map(e => ({ ...e })),
    detectadas, aposMerge, batches: lotes, retriesSoInvalidos: retries,
    regioesFalha: falhas, mascaraMantidaEmFalha: true,
    pronto: falhas === 0 && qcConcluido && checkpointOk &&
      etapasFaltantes.length === 0,
    qcBarrandoPronto: falhas > 0 || !qcConcluido || !checkpointOk ||
      etapasFaltantes.length > 0,
    msPagina: ms.total ?? null,
    msEtapa: Object.fromEntries(ETAPAS_V6.map(e =>
      [e, etapas.includes(e) ? (ms[e] ?? null) : null])) };
}

// Firewall Qwen p012/#183: allowlist semantica, geometria nunca
// vem do modelo; id novo/duplicado/ausente e pronto=true nao
// fecham nada. Regiao preservada, needs_review, ticket aberto.
export const ALLOWLIST_QWEN = ['id_regiao','id','texto','traducao','kind','status','uncertain','confidence','reason','suggestedAction','notas','latex','mathKind','latexConfidence','source','provenance'];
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
  if (item?.mathKind != null && !['math','text','incerto'].includes(item.mathKind)) motivos.push('mathkind-fora-allowlist');
  if (item?.latexConfidence != null && !(item.latexConfidence >= 0 && item.latexConfidence <= 1)) motivos.push('latexconfianca-fora-faixa');
  if (item?.latex != null && (typeof item.latex !== 'string' || item.latex.length > 4000)) motivos.push('latex-fora-contrato');
  if ((item?.source != null && typeof item.source !== 'string') || (item?.provenance != null && typeof item.provenance !== 'string')) motivos.push('proveniencia-fora-contrato');
  const valorRuim = motivos.some(m => m.endsWith('fora-allowlist') || m.endsWith('fora-faixa') || m.endsWith('fora-contrato'));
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
    const residuo = r.residuo === true || r.qc?.residuo === true || (typeof r.qc?.residuo === 'number' && r.qc.residuo > 0) || r.qc?.residuo_origem?.ok === false;
    // Onomatopeia/capa preservada por decisao (SFX manter/anotar ou
    // legenda de rodape) e aviso, nunca falha: Pronto nao pode ser
    // impossivel em pagina com SFX. Sem decisao, barra igual.
    const preservado = (tipo === 'onomatopeia' || tipo === 'sfx' || tipo === 'capa' || tipo === 'titulo') &&
      (['manter','anotar'].includes(r.sfxPolicy) || r.legendaRodape === true || r.preservadoPorDecisao === true);
    // Swarm14e B: onomatopeia sem politica registrada nao e Pronto
    // (balao != onomatopeia; manter/legenda/substituir e decisao).
    if (tipo === 'onomatopeia' || tipo === 'sfx') {
      const politicas = ['manter','anotar','traduzir','legenda','substituir','desenhada-legenda-rodape','legenda-rodape'];
      const decidida = politicas.includes(r.sfxPolicy) || politicas.includes(r.politicaSfx) ||
        r.legendaRodape === true || r.preservadoPorDecisao === true;
      if (!decidida) motivos.add(tipo + ':sfx-sem-politica');
    }
    if (residuo && preservado) { t.residuo++; avisos.add(tipo + ':preservado-aviso'); }
    else if (residuo) { t.residuo++; motivos.add(tipo + ':residuo'); }
    if (r.needsReview || r.status === 'needs_review') { t.needsReview++; motivos.add(tipo + ':needs_review'); }
    // Swarm14 B: balao pintado vazio/cortado/fora nunca pronto
    const txtQc = r.translation ?? r.traducao ?? r.textoTraduzido ?? r.textoFinal;
    if (destino === 'balao' && ((txtQc != null && !String(txtQc).trim()) || r.qc?.vazio === true || (typeof r.qc?.vazio === 'number' && r.qc.vazio > 0))) motivos.add(tipo + ':vazio');
    // Swarm14d B: contagem numerica >0 vale igual ao true aninhado.
    const positivo = v => v === true || (typeof v === 'number' && v > 0);
    if (positivo(r.falsoNegativo) || positivo(r.qc?.falsoNegativo)) motivos.add(tipo + ':falso-negativo');
    if (positivo(r.corte) || positivo(r.qc?.corte)) motivos.add(tipo + ':corte');
    const foraPx = r.foraMascaraAlterados ?? r.qc?.foraMascaraAlterados ?? r.qc?.provaPixel?.foraMascaraAlterados;
    if (positivo(r.fora) || positivo(r.qc?.fora) || (typeof foraPx === 'number' && foraPx > 0)) motivos.add(tipo + ':fora');
    // Swarm14e B: glifo cruzando o contorno barra, mesmo com texto.
    if (positivo(r.glifoCruzaContorno) || positivo(r.qc?.glifoCruzaContorno) ||
        positivo(r.letraForaContorno) || positivo(r.qc?.letraForaContorno))
      motivos.add(tipo + ':letra-fora-contorno');
  }
  // Swarm14e: categoria com menos de 5 itens e nao-medido na
  // amostragem (honesto), sem virar aprovacao nem falha da pagina.
  for (const t of Object.values(porTipo)) t.amostragem = t.total >= 5 ? 'medido' : 'nao-medido';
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
  piso = 10, teto = 24, padding = 4, tipo = 'fala', linhaAltura = 1.15 } = {}) {
  const alinhamento = tipo === 'fala' ? 'centro' : (tipo === 'titulo' || tipo === 'capa') ? 'centro' : 'esquerda';
  // Swarm14e A: onomatopeia e parte do desenho, nao dialogo; o
  // lettering dela e legenda numerada de rodape, nunca dentro do
  // balao misturada com a fala (instrucao central balao != SFX).
  if (tipo === 'onomatopeia' || tipo === 'sfx')
    return { linhas: [], cabe: false, needsReview: false, alinhamento,
      fontSize: null, modo: 'legenda-rodape', motivo: 'onomatopeia-legenda-rodape' };
  if (!bbox) return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null };
  const largura = Math.max(0, (bbox.x1 - bbox.x0) - padding * 2);
  const altura = Math.max(0, (bbox.y1 - bbox.y0) - padding * 2);
  if (!String(texto).trim()) return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null, motivo: 'vazio' };
  // Swarm14c A: metrica NaN/infinita e fonte nao medida; nunca cabe.
  // Swarm14d A: largura negativa e linhaAltura invalida idem.
  if (!Number.isFinite(linhaAltura) || linhaAltura <= 0)
    return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null, motivo: 'linha-altura-invalida' };
  const medirSeguro = (t, fs) => { const v = medir(t, fs); return Number.isFinite(v) && v >= 0 ? v : Infinity; };
  const paragrafos = String(texto).split(/\r?\n/);
  const quebrar = fs => {
    const linhas = [];
    for (const par of paragrafos) {
    const palavras = par.split(/\s+/).filter(Boolean);
    if (!palavras.length) { linhas.push(''); continue; }
    let atual = '';
    for (const w of palavras) {
      if (medirSeguro(w, fs) > largura) return null; // sem hifenizar em balao
      const tent = atual ? atual + ' ' + w : w;
      if (medirSeguro(tent, fs) <= largura) atual = tent;
      else { linhas.push(atual); atual = w; }
    }
    if (atual) linhas.push(atual);
    }
    // orfa: ultima linha de uma palavra curta, rebalanceia se der
    if (linhas.length > 1 && linhas[linhas.length-1].split(/\s+/).length === 1) {
      const prev = linhas[linhas.length-2].split(/\s+/);
      if (prev.length > 2) {
        const cand = prev[prev.length-1] + ' ' + linhas[linhas.length-1];
        if (medirSeguro(cand, fs) <= largura) { linhas[linhas.length-2] = prev.slice(0,-1).join(' '); linhas[linhas.length-1] = cand; }
      }
    }
    return linhas;
  };
  for (let fs = teto; fs >= piso; fs--) {
    const linhas = quebrar(fs);
    if (linhas && linhas.length * fs * linhaAltura <= altura &&
        linhas.every(l => !/^[.,!?;:]/.test(l)))
      return { linhas, cabe: true, needsReview: false, alinhamento, fontSize: fs };
  }
  return { linhas: [], cabe: false, needsReview: true, alinhamento, fontSize: null,
    motivo: 'nao-cabe-no-piso' };
}
const termoInteiro = (texto, termo) => {
  const esc = String(termo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![\\p{L}\\p{N}_])' + esc + '(?![\\p{L}\\p{N}_])', 'iu').test(String(texto));
};
export function validarGlossarioTravado(texto = '', glossario = []) {
  const violacoes = [];
  for (const g of glossario || []) {
    if (!g?.destino && !g?.proibido) continue;
    // Swarm14 C: destino inteiro obrigatorio; origem no lugar nao
    // satisfaz, substring dentro de outra palavra nao conta.
    if (g.politica === 'preservar' && g.destino && !termoInteiro(texto, g.destino))
      violacoes.push('termo-preservado-ausente:' + g.destino);
    if (g.proibido && termoInteiro(texto, g.proibido))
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
export function provaPixelPagina({ antes, depois, largura = 0, mascara = [], canais: canaisOpt = null } = {}) {
  // ZIP prova: fora da mascara pixel igual; dentro pode mudar.
  // Swarm14d QC: largura negativa/fracionaria aprovaria sem comparar.
  if (!antes || !depois || antes.length !== depois.length || !Number.isInteger(largura) || largura < 1)
    return { foraMascaraAlterados: null, ok: false, motivo: 'sem-pixel-comparavel' };
  const canais = canaisOpt || (antes.length % (largura) === 0 && antes.length / largura % 4 === 0 ? 4 : 1);
  // Swarm14c QC: rabo parcial ignorado aprovaria pixel nao comparado.
  if (!Number.isInteger(canais) || canais < 1 || antes.length % (largura * canais) !== 0)
    return { foraMascaraAlterados: null, ok: false, motivo: 'sem-pixel-comparavel' };
  const altura = Math.floor(antes.length / (largura * canais));
  let fora = 0;
  for (let y = 0; y < altura; y++) {
    const intervalos = (mascara || []).filter(m => y >= m.y0 && y < m.y1)
      .map(m => [Math.max(0, m.x0), Math.min(largura, m.x1)]).sort((a,b)=>a[0]-b[0]);
    for (let x = 0; x < largura; x++) {
    const dentro = intervalos.some(([x0,x1]) => x >= x0 && x < x1);
    if (dentro) continue;
    const base = (y * largura + x) * canais;
    for (let c = 0; c < canais; c++) if (antes[base+c] !== depois[base+c]) { fora++; break; }
    }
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
    const latino = v => /^[A-Za-zÀ-ÿ0-9' -]+$/.test(String(v));
    const tem = (txt, v) => latino(v) ? termoInteiro(txt, v) : txt.includes(v);
    if (termo && alvo && tem(orig, termo) && !tem(t, alvo))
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
export function resumoCampoPagina(bubbles = [], { qcFinalResiduo = null, detectorPosRemocao = null, detectados = null, manual = null,
  residuoJapones = null, traducaoCobriuLetra = null } = {}) {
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
  out.qcFinalResiduo = qcFinalResiduo; out.detectorPosRemocao = detectorPosRemocao;
  out.pronto = out.residuoBarrando === 0 && qcFinalResiduo === 0 && detectorPosRemocao === 0; // null nao-medido barra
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

// v1.2.60 medidas aparelho real + prova pixel completa (diario):
// objeto null honesto, nunca 0 inventado; calor sem sensor = null.
export function medidasAparelhoReal(m = {}) {
  // Ms/memoria negativos ou infinitos nao sao medicao; calor so
  // com fonte externa nomeada (navegador nao le temperatura).
  const num = v => Number.isFinite(v) && v >= 0 ? v : null;
  const calorFonte = typeof m.calorFonte === 'string' && m.calorFonte.trim()
    ? m.calorFonte.trim() : null;
  return { frioMs: num(m.frioMs), aquecidoMs: num(m.aquecidoMs),
    paginaMs: num(m.paginaMs), loteMs: num(m.loteMs), filaMs: num(m.filaMs),
    leituraMs: num(m.leituraMs), geracaoMs: num(m.geracaoMs),
    validacaoMs: num(m.validacaoMs), retryMs: num(m.retryMs),
    carregamentoModeloMs: num(m.carregamentoModeloMs),
    memoriaMB: num(m.memoriaMB), longTasks: num(m.longTasks),
    calorC: calorFonte && Number.isFinite(m.calorC) ? m.calorC : null,
    calorFonte: calorFonte && Number.isFinite(m.calorC) ? calorFonte : null,
    piorPagina: m.piorPagina ?? null };
}
export function provaPixelCompleta({ antes, depois, largura = 0, mascara = [], regioes = [] } = {}) {
  const motivos = [];
  const base = provaPixelPagina({ antes, depois, largura, mascara });
  // Japones zero 26/12: sem pixel comparavel a prova nao existe;
  // antes ok=true sem antes/depois (falso verde).
  if (base.foraMascaraAlterados == null) motivos.push('pagina:pixel-qc-nao-medido');
  else if (base.foraMascaraAlterados > 0) motivos.push('pagina:pixel-fora-mascara');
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

// Japones zero 26/12 (analise externa auditada): OCR e testemunha,
// nao prova. Kana condena; Han sozinho pode ser chines/coreano e
// exige evidencia de regiao japonesa; SFX so preserva com politica
// registrada (manter/legenda); sem prova pixel nao passa.
export function validarJaponesZeroBalao({ tipo = 'fala', politicaSfx = null,
  ocrDepois = '', pixel = null, regiaoJaponesa = false, origemCjk = null } = {}) {
  const t = String(ocrDepois || '');
  const kana = /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9d]/.test(t);
  const han = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(t);
  if (/onomatopeia|sfx/i.test(String(tipo))) {
    if (!/manter|legenda/.test(String(politicaSfx || '')))
      return { ok: false, pronto: false, motivo: 'balao:sfx-sem-politica' };
    return { ok: true, pronto: true, preservada: true, motivo: null };
  }
  // Han e compartilhado (japones/chines/coreano): origem nomeada
  // condena com nome certo; sem evidencia, needsReview, nao zero.
  if (kana || (han && (regiaoJaponesa || origemCjk === 'ja')))
    return { ok: false, pronto: false, motivo: 'balao:japones-residual', kana, han };
  if (han && /^(zh|ko)/.test(String(origemCjk || '')))
    return { ok: false, pronto: false, motivo: 'balao:cjk-residual', kana, han };
  if (han) return { ok: false, pronto: false, needsReview: true,
    motivo: 'balao:han-sem-evidencia-japonesa', kana, han };
  if (!pixel || pixel.ok !== true || pixel.foraMascaraAlterados !== 0)
    return { ok: false, pronto: false, motivo: 'balao:pixel-qc-nao-medido' };
  return { ok: true, pronto: true, motivo: null, kana, han };
}

// Contorno protegido: conta pixel alterado DENTRO da faixa
// protegida (externa sugeria reusar provaPixelPagina com a faixa
// como mascara, o que contaria o fora dela: semantica invertida).
export function provaContornoProtegido({ antes, depois, largura = 0,
  mascaraProtegida = [], canais: canaisOpt = null } = {}) {
  if (!antes || !depois || antes.length !== depois.length ||
      !Number.isInteger(largura) || largura < 1)
    return { contornoAlterado: null, ok: false, motivo: 'sem-pixel-comparavel' };
  const canais = canaisOpt || (antes.length % largura === 0 &&
    antes.length / largura % 4 === 0 ? 4 : 1);
  if (!Number.isInteger(canais) || canais < 1 ||
      antes.length % (largura * canais) !== 0)
    return { contornoAlterado: null, ok: false, motivo: 'sem-pixel-comparavel' };
  const altura = antes.length / (largura * canais); let alterados = 0;
  for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) {
    if (!(mascaraProtegida || []).some(m => x >= m.x0 && x < m.x1 &&
        y >= m.y0 && y < m.y1)) continue;
    const base = (y * largura + x) * canais;
    for (let c = 0; c < canais; c++)
      if (antes[base+c] !== depois[base+c]) { alterados++; break; }
  }
  return { contornoAlterado: alterados, ok: alterados === 0 };
}
// Gate unico japones/chines zero: OCR pos + detector pos + fora da
// mascara + contorno protegido + cobertura + denominador >=5.
// Qualquer null barra nomeado; amostragem menor nao vira 100%.
export function provaZeroJapones({ ocrDepois = null, detectorDepois = null,
  foraMascaraAlterados = null, contornoAlterado = null,
  coberturaMascara = null, denominador = null } = {}) {
  const motivos = [];
  if (ocrDepois == null || detectorDepois == null)
    motivos.push('pagina:qc-final-nao-medido');
  else if (ocrDepois > 0 || detectorDepois > 0)
    motivos.push('pagina:japones-residual');
  if (foraMascaraAlterados == null) motivos.push('pagina:pixel-fora-mascara-nao-medido');
  else if (foraMascaraAlterados !== 0) motivos.push('pagina:pixel-fora-mascara');
  if (contornoAlterado == null) motivos.push('pagina:contorno-nao-medido');
  else if (contornoAlterado !== 0) motivos.push('pagina:contorno-alterado');
  if (coberturaMascara == null) motivos.push('pagina:cobertura-mascara-nao-medida');
  else if (coberturaMascara === false) motivos.push('pagina:mascara-incompleta');
  const amostragem = Number.isInteger(denominador) && denominador >= 5
    ? 'medido' : 'nao-medido';
  if (amostragem !== 'medido') motivos.push('pagina:amostragem-nao-medida');
  const ok = motivos.length === 0;
  return { ok, pronto: ok, amostragem, denominador, motivos };
}

// v1.2.60 bibliotecaria 12-14 auditada (externa Nemotron):
// src/leitor/* citado NAO existe no repo; nada de arquitetura
// falsa. Util adaptado aqui, no pipeline real: geometria
// congelada sem tamanho inventado (externo chutava 360x640),
// regiao nunca some (fraca fica needsReview, nao descartada),
// prova de pixel em ponto com medido null sem instrumento
// (externo usava undefined; aqui null honesto, como medidas).
export function geometriaCongeladaRegiao({ largura, altura, regioes = [] } = {}) {
  if (!Number.isFinite(largura) || !Number.isFinite(altura) || largura <= 0 || altura <= 0)
    return Object.freeze({ ok: false, motivo: 'geometria-invalida-sem-tamanho-inventado',
      largura: null, altura: null, regioes: Object.freeze([]) });
  const congeladas = (regioes || []).map(r => {
    const b = r?.bbox;
    const valida = b && [b.x0, b.y0, b.x1, b.y1].every(Number.isFinite) && b.x1 > b.x0 && b.y1 > b.y0;
    return Object.freeze({ ...r, bbox: valida ? Object.freeze({ ...b }) : null,
      visivel: true, needsReview: !valida || !!r?.needsReview });
  });
  return Object.freeze({ ok: true, motivo: null, largura, altura,
    regioes: Object.freeze(congeladas) });
}
export function provaPixelPonto({ x, y, regiao, instrumento = null } = {}) {
  if (!regiao || ![regiao.x0, regiao.y0, regiao.x1, regiao.y1].every(Number.isFinite))
    return { dentro: false, medido: null, instrumento: instrumento ?? null, motivo: 'regiao-ausente' };
  const dentro = Number.isFinite(x) && Number.isFinite(y) &&
    x >= regiao.x0 && x < regiao.x1 && y >= regiao.y0 && y < regiao.y1;
  return { dentro, medido: instrumento ? dentro : null, instrumento: instrumento ?? null };
}

// Guardia niveis 1-3 auditada (externa Nemotron 24/12 18:53):
// geometria ja congelava aqui (bibliotecaria) e autoridadeDecisao
// ja barrava IA fechando ticket; externo punha em idb-checkpoint/
// app e inventava aceite AGPL bloqueando uso -- AGPL e licenca de
// distribuicao, nao portao de aceite para usar. Util: um guardiao
// declarativo juntando geometria congelada + matriz de licencas
// real (THIRD-PARTY-LICENSES.md) + decisao so do Gustavo, sem
// bloquear uso e sem fechar nada.
export function guardiaoGeometriaLicencaDecisao({ largura, altura, regioes = [],
  ator = 'ia', comando = 'executar', ticketAberto = true } = {}) {
  const aut = autoridadeDecisao(ator, comando);
  return Object.freeze({
    geometria: geometriaCongeladaRegiao({ largura, altura, regioes }),
    licenca: Object.freeze({ codigo: 'AGPL-3.0-only', qwen: 'Apache-2.0',
      wllama: 'MIT', nllb: 'CC-BY-NC 4.0 opt-in nao comercial',
      aceiteExigidoParaUsar: false, usoBloqueadoPorAceite: false }),
    decisao: Object.freeze({ permitido: aut.permitido,
      motivo: aut.motivo ?? null, ticketAberto: ticketAberto !== false,
      fechamentoBloqueado: !aut.permitido }),
  });
}

// Guardia niveis 4-6 auditada (externa Nemotron 24/12 18:54):
// (4) fio nao se declara: vem do planoThreadsMotorLocal real
// (worker-pool.js; Pages sem COOP/COEP = 1 honesto, isolado fraco
// = 2 nucleos grandes, pressao = 1) -- externo aceitava qualquer
// numero e devolvia isolado/execucaoUnica true, e cpu-worker nao
// e o motor Qwen. (5) temperatura: navegador nao expoe sensor,
// valor e medido sao null honesto (externo devolvia medido
// undefined e confiava em leitura fingida); leitura recebida e
// descartada e nomeada. (6) pausa externa era podeProsseguir
// false para sempre (fluxo morto) e checkpoint era booleano solto:
// aqui pausa so sob pressao medida do planoTermicoQwen e com
// checkpoint confirmado (pontoDeRetorno), respira cedendo a
// thread e RETOMA com lote reduzido; sem checkpoint nao prossegue
// nem respira, motivo nomeado, guardado intacto.
export async function guardiaoFioTemperaturaPausa({ planoThreads = null,
  termico = {}, checkpoint = null, leituraTemperatura = null,
  yieldFn = null } = {}) {
  const n = planoThreads?.nThreads;
  const fiosOk = Number.isInteger(n) && n >= 1;
  const fios = Object.freeze(fiosOk
    ? { fiosUsados: n, execucaoUnica: n === 1,
        motivo: planoThreads.motivo ?? null }
    : { fiosUsados: null, execucaoUnica: null,
        motivo: 'plano-fios-ausente' });
  const temperatura = Object.freeze({ valor: null, medido: null,
    sensorValido: false, motivo: 'sem-api-web-nao-medido',
    leituraDescartada: leituraTemperatura !== null &&
      leituraTemperatura !== undefined });
  const plano = planoTermicoQwen(termico || {});
  const confirmado = checkpoint?.ok === true &&
    checkpoint.pontoDeRetorno === true;
  let pausa;
  if (!confirmado) {
    pausa = { pausou: false, podeProsseguir: false,
      motivo: 'pausa-sem-checkpoint-confirmado', pausaMs: null,
      maxItensLote: plano.maxItensLote, pressao: plano.pressao };
  } else if (plano.estado === 'pausar-apos-checkpoint') {
    if (typeof yieldFn === 'function') await yieldFn();
    else await new Promise(r => setTimeout(r, plano.pausaMs));
    pausa = { pausou: true, podeProsseguir: true,
      motivo: 'pressao-medida-respiro-apos-checkpoint',
      pausaMs: plano.pausaMs, maxItensLote: plano.maxItensLote,
      pressao: plano.pressao };
  } else {
    pausa = { pausou: false, podeProsseguir: true, motivo: null,
      pausaMs: null, maxItensLote: plano.maxItensLote,
      pressao: plano.pressao };
  }
  return Object.freeze({ ok: fiosOk && pausa.podeProsseguir,
    fios, temperatura, pausa: Object.freeze(pausa) });
}

// Guardia niveis 7-9 auditada (externa Nemotron 24/12 18:54):
// (7) array vazio nao prova liberado -- externo esvaziava janela,
// marcava contexto inativo e declarava motor desligado sem
// descarregar nada. Ordem real: checkpoint confirmado -> unload
// aguardado e confirmado (descarregarQwenGgufConfirmado/
// descarregarMotorLocalProduto devolvem confirmado; ausencia ou
// confirmado:false nao libera, guardado intacto) -> janela
// close/release contando erros -> contexto. Memoria: null.
// (8) fechar: autoridadeDecisao real, so Gustavo, ticket aberto e
// decisao 'fechar'; IA nunca fecha. (9) parada segura exige
// liberado+checkpoint+motor+janela+geometria congelada ok e
// licenca declarativa (sem aceite bloqueando uso); parar nao e
// fechar ticket. Medido: null, nunca inventado.
export async function guardiaoLiberarFecharParada({ comando = '',
    janela = null, contexto = null, checkpoint = null,
    descarregarMotor = null, largura, altura, regioes = [],
    ator = 'ia', decisao = '', ticketAberto = true } = {}) {
  const guardiao = guardiaoGeometriaLicencaDecisao({ largura, altura,
    regioes, ator, comando: 'fechar-ticket', ticketAberto });
  const fechamentoPermitido = comando === 'fechar' &&
    ator === 'gustavo' && decisao === 'fechar' &&
    ticketAberto === true && guardiao.decisao.permitido === true;
  const base = { liberado: false, motorDesligado: false,
    janelaVazia: false, contextoLimpo: false, paradaSegura: false,
    fechamentoPermitido, decisaoRespeitada: true,
    ticketAberto: ticketAberto === true,
    geometriaIntacta: guardiao.geometria.ok === true,
    licenca: guardiao.licenca, memoriaLiberadaMB: null, medido: null };
  if (comando !== 'liberar' && comando !== 'fechar')
    return Object.freeze({ ok: false, motivo: 'comando-ausente', ...base });
  if (!checkpoint?.ok || checkpoint.pontoDeRetorno !== true)
    return Object.freeze({ ok: false,
      motivo: 'liberar-sem-checkpoint-confirmado', ...base });
  if (typeof descarregarMotor !== 'function')
    return Object.freeze({ ok: false,
      motivo: 'descarregar-motor-ausente', ...base });
  let descarga;
  try { descarga = await descarregarMotor(); }
  catch (e) { descarga = { confirmado: false,
    erro: String(e?.message || e).slice(0, 160) }; }
  if (descarga?.confirmado === false)
    return Object.freeze({ ok: false,
      motivo: 'descarregar-motor-nao-confirmado',
      erro: descarga.erro || null, ...base });
  const janelaDescarga = descarregarJanelaLote({ janela, checkpoint });
  if (!janelaDescarga.ok)
    return Object.freeze({ ok: false, motivo: janelaDescarga.motivo,
      referenciasLiberadas: janelaDescarga.referenciasLiberadas,
      ...base, motorDesligado: true });
  if (contexto && typeof contexto === 'object') contexto.ativo = false;
  const liberado = true;
  const paradaSegura = liberado && base.geometriaIntacta &&
    guardiao.licenca.usoBloqueadoPorAceite === false;
  return Object.freeze({ ok: true, motivo: null, liberado,
    motorDesligado: true, janelaVazia: janela.imagens.length === 0,
    contextoLimpo: !contexto || contexto.ativo === false,
    referenciasLiberadas: janelaDescarga.referenciasLiberadas,
    paradaSegura, fechamentoPermitido, decisaoRespeitada: true,
    ticketAberto: ticketAberto === true,
    geometriaIntacta: base.geometriaIntacta, licenca: guardiao.licenca,
    memoriaLiberadaMB: null, medido: null });
}

// Guardia niveis 10-12 auditada (externa Nemotron 24/12 18:57,
// swarmy): Python externo nao vira arquitetura falsa do site
// JavaScript, classe vazia nao protege nada e parar na fatia nao
// substitui analise institucional e externa completa. Util real:
// vocabulario fechado dos estados de auditoria e decisao pendente
// explicita. Estado desconhecido/faltante e nomeado; auditoria
// completa nao decide, IA nunca encerra pendencia nem fecha
// ticket; so decisao expressa do Gustavo encerra a pendencia, e
// mesmo 'fechar' aqui so registra permissao, nao fecha nada.
export const ESTADOS_GUARDIAO_AUDITORIA = Object.freeze(['certo',
  'errado', 'falta', 'arquivo-real', 'entrada', 'saida',
  'erro-nomeado', 'teste-sintetico', 'conta-nao-medida',
  'codigo-corrigido']);
export function guardiaoEstadosDecisaoPendente({ estados = [],
    ator = 'ia', decisao = '', ticketAberto = true,
    geometria = null, licenca = null } = {}) {
  const recebidos = [...new Set((Array.isArray(estados) ? estados : [])
    .map(e => String(e)))];
  const conhecidos = recebidos.filter(e =>
    ESTADOS_GUARDIAO_AUDITORIA.includes(e));
  const desconhecidos = recebidos.filter(e =>
    !ESTADOS_GUARDIAO_AUDITORIA.includes(e));
  const faltantes = ESTADOS_GUARDIAO_AUDITORIA.filter(e =>
    !conhecidos.includes(e));
  const decisaoTexto = typeof decisao === 'string' ? decisao.trim() : '';
  const decisaoPendente = !(ator === 'gustavo' && decisaoTexto);
  const fechamentoBloqueado = decisaoPendente ||
    decisaoTexto !== 'fechar' || ticketAberto !== true;
  const copiaCongelada = v => v && typeof v === 'object'
    ? Object.freeze({ ...v }) : null;
  return Object.freeze({
    ok: faltantes.length === 0 && desconhecidos.length === 0,
    estados: Object.freeze(conhecidos),
    faltantes: Object.freeze(faltantes),
    desconhecidos: Object.freeze(desconhecidos),
    geometria: copiaCongelada(geometria),
    licenca: copiaCongelada(licenca),
    decisaoPendente, fechamentoBloqueado,
    ticketAberto: ticketAberto === true, medido: null,
  });
}

// Swarm institucional/externa auditada (externa Nemotron 24/12
// 18:58, swarmy): Python com matriz 7x14, guardias 13-15, tradutor
// placeholder '[pt->en]texto[/]' e cache 48 com clear() nao vira
// arquitetura do site JavaScript. Placeholder nao traduz nada e
// cache 48 inventado e recusado: cache real e o exato validado
// teto 128 de modelo-local.js (chave modelo/linguas/glossario/
// texto). Util real: matriz de estados das sete vozes (nomes da
// Forja) nos catorze niveis, cobertura nomeada celula a celula --
// faltante/invalida nunca vira cobertura, nivel 15 nao existe, e
// matriz completa nao decide: decisao pendente so o Gustavo
// encerra, IA nunca fecha ticket. Medido: null.
export const VOZES_SWARMY = Object.freeze(['guardiao',
  'trabalhadora', 'revisora', 'adversaria', 'bibliotecaria',
  'observador', 'integradora']);
// Nomes reais dos catorze niveis (capsula superego/Forja);
// externa 20:08 renomeou vozes e niveis e trouxe Python
// conceitual: nome trocado nao vira arquitetura nem cobertura.
export const NIVEIS_SWARMY = Object.freeze(['entrada',
  'deteccao', 'ordem', 'plano', 'rascunho-sai-residencia',
  'residente-contexto-fechado', 'barreira-geometria',
  'teto-cancelamento', 'mascara', 'reconstrucao', 'letra',
  'controle-tipo', 'medicao-honesta', 'licenca-campo']);
export function matrizSwarmyInstitucionalExterna({ celulas = [],
    ator = 'ia', decisao = '', ticketAberto = true } = {}) {
  const preenchidas = new Set(), invalidas = [];
  for (const c of Array.isArray(celulas) ? celulas : []) {
    const voz = String(c?.voz ?? ''), nivel = c?.nivel;
    const chave = voz + ':' + String(nivel);
    const valida = VOZES_SWARMY.includes(voz) &&
      Number.isInteger(nivel) && nivel >= 1 && nivel <= 14 &&
      guardiaoEstadosDecisaoPendente({ estados: c?.estados }).ok;
    if (valida) preenchidas.add(chave); else invalidas.push(chave);
  }
  const faltantes = VOZES_SWARMY.flatMap(voz =>
    Array.from({ length: 14 }, (_, i) => voz + ':' + (i + 1)))
    .filter(chave => !preenchidas.has(chave));
  const decisaoTexto = typeof decisao === 'string' ? decisao.trim() : '';
  const decisaoPendente = !(ator === 'gustavo' && decisaoTexto);
  return Object.freeze({
    ok: faltantes.length === 0 && invalidas.length === 0,
    completa: faltantes.length === 0,
    totalCelulas: 98, preenchidas: preenchidas.size,
    faltantes: Object.freeze(faltantes),
    invalidas: Object.freeze([...new Set(invalidas)]),
    decisaoPendente,
    fechamentoBloqueado: decisaoPendente ||
      decisaoTexto !== 'fechar' || ticketAberto !== true,
    ticketAberto: ticketAberto === true, medido: null,
    traducaoPlaceholder: false, cacheInventado: false,
  });
}

// Observadora niveis 1-3 auditada (externa Nemotron 24/12 18:33):
// snapshot congelado da cena, rastreio de ponto nas regioes reais
// (bbox x0/y0/x1/y1 do pipeline, nao x/y/w/h inventado) e
// conclusao honesta. Correcoes: sem instrumento medido e null
// (padrao do projeto), nao undefined; tamanho ausente e null
// nomeado, nao 0; relogio entra por parametro (agora) para o
// teste ser deterministico, sem Date.now escondido.
export function observacaoCena({ largura, altura, regioes = [], instrumento = null, agora = null } = {}) {
  const base = { instrumento: instrumento ?? null, medido: null,
    observadaEm: Number.isFinite(agora) ? agora : null };
  if (!Number.isFinite(largura) || !Number.isFinite(altura) || largura <= 0 || altura <= 0)
    return Object.freeze({ ok: false, motivo: 'cena-invalida-sem-tamanho-inventado',
      largura: null, altura: null, regiaoPresente: false, ...base });
  const regiaoPresente = (regioes || []).some(r => r?.bbox &&
    [r.bbox.x0, r.bbox.y0, r.bbox.x1, r.bbox.y1].every(Number.isFinite));
  return Object.freeze({ ok: true, motivo: null, largura, altura,
    regiaoPresente, ...base });
}
export function rastrearPontoCena({ x, y, regioes = [], instrumento = null } = {}) {
  const validas = (regioes || []).map(r => r?.bbox).filter(b => b &&
    [b.x0, b.y0, b.x1, b.y1].every(Number.isFinite));
  const ponto = Object.freeze({ x: Number.isFinite(x) ? x : null,
    y: Number.isFinite(y) ? y : null });
  if (!validas.length)
    return Object.freeze({ ponto, dentro: false, medido: null,
      instrumento: instrumento ?? null, observacaoConcluida: true,
      motivo: 'regiao-ausente' });
  const dentro = validas.some(regiao =>
    provaPixelPonto({ x, y, regiao, instrumento }).dentro);
  return Object.freeze({ ponto, dentro,
    medido: instrumento ? dentro : null,
    instrumento: instrumento ?? null, observacaoConcluida: true, motivo: null });
}

// Observadora niveis 4-6 auditada (externa Nemotron 24/12 18:34,
// lote logico de 512 imagens como na IBM): 512 e capacidade da
// fila, nunca simultaneidade/residencia no Moto G15 (mesma regra
// de orcamentoTermico em manga-reconstrucao-geometrica.js: 1 por
// vez). Correcoes ao externo: (1) checkpoint solto nao e ponto de
// retorno -- so vale com escopo (checkpoint real do projeto exige
// escopo, senao id de uma obra pula outra) e confirmacao de quem
// persiste (IndexedDB); sem confirmar, ok=false nomeado. (2)
// descarregar nao prova memoria liberada: fecha/libera referencias
// (close/release de bitmap) e memoriaLiberadaMB fica null honesto.
// (3) respiro externo nao respirava (pronto=false para sempre):
// aqui cede a thread de verdade (yieldFn injetavel p/ teste) e so
// libera o proximo lote com lote concluido + checkpoint confirmado.
// Fios/memoria/calor/tempo: null, nao medido, nunca inventado.
export function checkpointLote512({ escopo = '', total = 512, indice = 0,
    janelaResidente = 1, confirmado = false } = {}) {
  const medidas = Object.freeze({ fios: null, memoriaMB: null, calorC: null, loteMs: null });
  const base = { filaLogica: 512, medidas, pontoDeRetorno: false };
  if (!String(escopo).trim())
    return Object.freeze({ ok: false, motivo: 'checkpoint-sem-escopo', ...base });
  if (!Number.isInteger(total) || total <= 0 || total > 512 ||
      !Number.isInteger(indice) || indice < 0 || indice > total)
    return Object.freeze({ ok: false, motivo: 'indice-fora-do-lote', ...base });
  if (!Number.isInteger(janelaResidente) || janelaResidente < 1 || janelaResidente > 6)
    return Object.freeze({ ok: false, motivo: 'janela-residente-invalida', ...base });
  if (confirmado !== true)
    return Object.freeze({ ok: false, motivo: 'checkpoint-nao-confirmado',
      escopo: String(escopo), total, indice, janelaResidente,
      restantes: total - indice, ...base });
  return Object.freeze({ ok: true, motivo: null, escopo: String(escopo),
    total, indice, janelaResidente, restantes: total - indice,
    filaLogica: 512, medidas, pontoDeRetorno: true });
}
export function descarregarJanelaLote({ janela = null, checkpoint = null } = {}) {
  if (!janela || !Array.isArray(janela.imagens))
    return Object.freeze({ ok: false, motivo: 'janela-ausente',
      referenciasLiberadas: 0, memoriaLiberadaMB: null });
  if (!checkpoint?.ok || checkpoint.pontoDeRetorno !== true)
    return Object.freeze({ ok: false, motivo: 'descarregar-sem-checkpoint-confirmado',
      referenciasLiberadas: 0, memoriaLiberadaMB: null });
  let liberadas = 0, erros = 0;
  for (const img of janela.imagens) {
    if (!img) continue;
    try { if (typeof img.close === 'function') img.close();
      else if (typeof img.release === 'function') img.release();
      liberadas++; } catch { erros++; }
  }
  janela.imagens = [];
  janela.carregada = false;
  return Object.freeze({ ok: erros === 0, motivo: erros ? 'erro-ao-fechar-referencia' : null,
    referenciasLiberadas: liberadas, erros, memoriaLiberadaMB: null });
}
export async function respiroEntreLotes({ loteConcluido = false, checkpoint = null,
    yieldFn = null, pausaMs = null } = {}) {
  if (loteConcluido !== true || !checkpoint?.ok || checkpoint.pontoDeRetorno !== true)
    return Object.freeze({ ok: false, motivo: 'respiro-sem-lote-concluido-e-checkpoint',
      prontoParaProximoLote: false, pausaMs: null });
  const pausa = Number.isFinite(pausaMs) && pausaMs > 0 ? pausaMs : null;
  if (typeof yieldFn === 'function') await yieldFn();
  else await new Promise(r => setTimeout(r, pausa ?? 0));
  return Object.freeze({ ok: true, motivo: null, respirando: true,
    prontoParaProximoLote: true, pausaMs: pausa });
}

// Observadora niveis 10-12 auditada (externa 24/12 18:40):
// cpu-worker nao e motor Qwen e hy-mt3-worker nao governa Qwen.
// Temperatura/limite 42 externos recusados: navegador nao mede
// calor aqui. Orcamento usa sinais reais ja medidos (tempo lote,
// long tasks, heap JS, bateria quando API existe; ausente=null).
export function orcamentoCalorObservadora(opts = {}) {
  const plano = planoTermicoQwen(opts);
  const pausar = plano.estado === 'pausar-apos-checkpoint';
  return Object.freeze({ ...plano, processar: !pausar, pausar,
    limiteTemperatura: null });
}
export function planoReducaoQwenObservadora(opts = {}) {
  const plano = planoTermicoQwen(opts);
  return Object.freeze({ motor: 'qwen3-0.6b-gguf',
    nGpuLayers: plano.nGpuLayers, nThreads: plano.nThreads,
    nCtx: plano.nCtx, nBatch: plano.nBatch,
    maxItensLote: plano.maxItensLote, poolRegioes: plano.poolRegioes,
    pausaMs: plano.pausaMs, temperatura: null, gpuUtil: null,
    umMotorResidente: true, descarregarNaTroca: true,
    motivo: 'gpu-util-nao-medida-memoria-compartilhada' });
}
// Parar seguro: gravar e CONFIRMAR checkpoint (tx.oncomplete via
// chamador) antes de fechar referencias da janela ou descarregar
// motor. Sem confirmacao, nada descarrega e guardado fica intacto.
export async function pararSeguroObservadora({ comando = '', janela = null,
    escopo = '', total = 512, indice = 0, janelaResidente = 1,
    gravarCheckpoint = null, descarregarMotor = null } = {}) {
  const base = { parado: false, checkpointConfirmado: false,
    janelaDescarregada: false, motorDescarregado: false,
    temperatura: null, memoriaLiberadaMB: null };
  if (comando !== 'parar')
    return Object.freeze({ ok: false, motivo: 'comando-parar-ausente', ...base });
  if (typeof gravarCheckpoint !== 'function')
    return Object.freeze({ ok: false,
      motivo: 'parar-sem-gravador-checkpoint', ...base });
  let confirmado = false;
  try { confirmado = await gravarCheckpoint() === true; } catch { confirmado = false; }
  const checkpoint = checkpointLote512({ escopo, total, indice,
    janelaResidente, confirmado });
  if (!checkpoint.ok)
    return Object.freeze({ ok: false,
      motivo: 'parar-sem-checkpoint-confirmado', checkpoint, ...base });
  const descarga = descarregarJanelaLote({ janela, checkpoint });
  if (!descarga.ok)
    return Object.freeze({ ok: false, motivo: descarga.motivo,
      checkpoint, ...base, checkpointConfirmado: true });
  let motorDescarregado = false;
  if (typeof descarregarMotor === 'function') {
    let motorDescarga;
    try { motorDescarga = await descarregarMotor(); }
    catch (e) { motorDescarga = { confirmado: false,
      erro: String(e?.message || e).slice(0, 160) }; }
    if (motorDescarga?.confirmado === false)
      return Object.freeze({ ok: false,
        motivo: 'descarregar-motor-nao-confirmado',
        erro: motorDescarga.erro || null, checkpoint, ...base,
        checkpointConfirmado: true, janelaDescarregada: true,
        referenciasLiberadas: descarga.referenciasLiberadas });
    motorDescarregado = true;
  }
  return Object.freeze({ ok: true, motivo: null, parado: true,
    checkpoint, checkpointConfirmado: true, janelaDescarregada: true,
    motorDescarregado, referenciasLiberadas: descarga.referenciasLiberadas,
    temperatura: null, memoriaLiberadaMB: null });
}

// Correcao Gustavo 24/12 19:10: o final externo estava errado
// porque a Nemotron nao foi alimentada com todas as informacoes
// para fazer o codigo direito como superego. Adaptar todas as
// coisas: ROT13 e troca de caixa nao traduzem, placeholder e
// esqueleto com reticencias nao implementam, checkpoint em
// memoria nao confirma nada, capacidade de cache inventada nao
// substitui o cache exato real teto 128, e NLLB/Qwen locais no
// navegador nao pedem endpoint nem credencial. Auditoria nomeia
// defeito a defeito; passar aqui nao decide nem fecha ticket.
export function auditoriaCodigoExternoSuperego({ codigo = '',
    arquivoReal = '', estados = [] } = {}) {
  const texto = String(codigo || '');
  const defeitos = [];
  const marca = (cond, nome) => { if (cond) defeitos.push(nome); };
  marca(/rot13|\+ ?13\) ?% ?26/i.test(texto), 'rot13-nao-traduz');
  marca(/\^ ?0x20|toggle bit 6|case flip/i.test(texto),
    'troca-caixa-nao-traduz');
  marca(/\[["'] ?\+[^;\n]*->|placeholder|QWEN_STRUCTURE/i.test(texto),
    'placeholder-nao-traduz');
  marca(/\{\s*\.\.\.\s*\}|STATE_\.\.\./.test(texto),
    'esqueleto-reticencias');
  marca(/missingTranslatorImplementation[\s\S]{0,200}return STATE_MISSING/
    .test(texto), 'funcao-vazia-nao-implementa');
  marca(/(nllb|qwen)[^\n]{0,80}(endpoint|credencia|api ?key|token de inferencia)/i
    .test(texto), 'credencial-motor-local-falso');
  marca(/checkpoint[^\n]{0,160}(em memoria|confirmed: ?true)/i.test(texto),
    'checkpoint-memoria-fingido');
  marca(/key ?= ?\w+ ?\+ ?["']\|["'] ?\+ ?(i|pos|index)/.test(texto),
    'cache-chave-posicao-inutil');
  marca(/qwenReview|reviewer: ?["']QWEN["']/i.test(texto) &&
    !/qwen-gguf|modelo-local|nllb-qwen-cascata/i.test(texto),
    'revisao-qwen-estrutura');
  marca(/ExactCache\((48|64)\)|maxCache ?= ?(48|64)/.test(texto),
    'cache-capacidade-inventada');
  // Externo 19:11: draft igual a fonte e reviewed igual ao draft
  // e eco, nao rascunho nem revisao; autorizacao a cada etapa e
  // binario/pasta instalados nao existem no navegador (peso baixa
  // pro OPFS com tamanho na tela e confirmacao de download);
  // contar operacoes nao e medicao de conta/calor.
  marca(/draft: ?(text|texto|fonte|inputText)\b|reviewed: ?draft\b/
    .test(texto), 'draft-fonte-eco-nao-traduz');
  marca(/autoriza[cç][aã]o (expl[ií]cita|a cada etapa|de Gustavo a cada)/
    .test(texto), 'autorizacao-por-etapa-inventada');
  marca(/permiss[aã]o de execu[cç][aã]o na pasta|bin[aá]rios? (de modelo )?j[aá] instalados/
    .test(texto), 'binario-pasta-inventado');
  marca(/accountMeasured ?= ?[^\n]*ops ?> ?0|load: ?this\.ops ?\/ ?this\.max/
    .test(texto), 'medicao-ops-fingida');
  // Relatorio swarmy externo 24/12 20:06 (CI v1.2.60): campo
  // novo e teste de campo no Moto G15, nao campo de dados/API;
  // [skip ci] so na parte intermediaria de arvore incompleta
  // substituida, parte final roda CI inteiro verde; IA nunca
  // fecha ticket por decisao/prova do Gustavo, nao e backlog;
  // qualidade.js intocado e arquivo nao editado, nao ausencia
  // de melhoria. Permissao workflows pendente e decisao dele.
  marca(/campo novo[^\n]{0,80}(integra|api|formul|contrato de dados)/i
    .test(texto), 'campo-novo-como-campo-dados');
  marca(/skip ci[^\n]{0,80}ponto cego|reexecutar ci da parte/i
    .test(texto), 'skip-ci-intermediario-ponto-cego');
  marca(/fechar tickets da rodada|backlog parado/i
    .test(texto), 'ia-fechar-ticket-backlog');
  marca(/qualidade intocada[^\n]{0,80}sem melhoria/i
    .test(texto), 'qualidade-intocada-sem-melhoria');
  // Correcao externa 20:08: vozes/niveis renomeados (tecnica/
  // operacional/auditoria, sintaxe/ecossistema) e Python
  // conceitual sem arquivo real nao substituem os nomes da
  // capsula nem implementam o site JavaScript.
  marca(/voz (t[eé]cnica|operacional|de auditoria|do usu[aá]rio|institucional)/i
    .test(texto), 'vozes-swarmy-renomeadas');
  marca(/n[ií]vel (1 sintaxe|14 ecossistema|12 [eé]tica)/i
    .test(texto), 'niveis-swarmy-renomeados');
  marca(/class (Campo|PipelineCI|Ticket):|exemplo ilustrativo|refer[eê]ncia conceitual/i
    .test(texto), 'python-conceitual-sem-arquivo-real');
  marca(/campo (gravado|persistente)[^\n]{0,60}campo de dados/i
    .test(texto), 'campo-novo-como-campo-dados');
  marca(!String(arquivoReal || '').trim(), 'arquivo-real-ausente');
  const contrato = guardiaoEstadosDecisaoPendente({ estados });
  return Object.freeze({
    ok: defeitos.length === 0 && contrato.ok,
    defeitos: Object.freeze(defeitos),
    faltantes: contrato.faltantes,
    desconhecidos: contrato.desconhecidos,
    arquivoReal: String(arquivoReal || '') || null,
    motorLocalSemCredencial: true,
    decisaoPendente: true, fechamentoBloqueado: true,
    ticketAberto: true, medido: null,
  });
}

// Instrucao central Gustavo 25/12 10:55 baloes/onomatopeias:
// sugestao externa nao passa decisao dele. Padrao JBC dele:
// onomatopeia desenhada intacta + legenda rodape so para ela.
export function politicaOnomatopeia(regiao = {}) {
  if (regiao.tipo === 'onomatopeia' || regiao.tipo === 'sfx')
    return { politica: 'desenhada-legenda-rodape', arteIntacta: true,
      contornoDiffEsperado: 0, origem: 'decisao-gustavo' };
  return { politica: 'interior-balao', arteIntacta: false,
    contornoDiffEsperado: 0, origem: 'decisao-gustavo' };
}

// Revisao externa 25/12 10:58: legenda de rodape numerada e ligada
// a regiao da onomatopeia, para leitor e teste conferirem a ligacao.
export function numerarLegendasSfx(regioes = []) {
  let n = 0;
  return (regioes || []).map(r => ['onomatopeia', 'sfx'].includes(r.tipo)
    ? { ...r, numeroLegenda: ++n, legendaLigacao: r.id_regiao || null }
    : { ...r });
}
