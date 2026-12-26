// Mangá híbrido — detector sem modelo + roteamento por dificuldade.
//
// Origem da ideia geral: mirzemehdi/mangit-web (Apache-2.0), lido em
// 17/12/2026 no commit 5ce895f: encontrar regiões claras cercadas com
// tinta dentro, forma e direção do texto, rotear vertical CJK para a
// nuvem, segunda opinião com teto por página e contagem do que ficou
// no aparelho. NENHUM código, prompt ou texto do Mangit foi copiado;
// esta é reimplementação original para o caminho do Tradutor, onde a
// visão da IA da pessoa continua sendo a leitora principal e o OCR
// local é reserva. O detector roda em SOMBRA: mede cobertura e nomeia
// candidato que visão/OCR não pegaram; nunca pinta, nunca traduz e
// nunca declara página sem texto. Restrito/local nunca vai à nuvem.

const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

// Regiões claras cercadas (não tocam a margem) com tinta dentro.
// Grade reduzida com teto de células: celular fraco não paga a
// página inteira em resolução cheia por uma medição de sombra.
function* detectMangaBubbleCandidatesCore(data, W, H, {
  maxCells = 360000, minWidthRatio = 0.055, minHeightRatio = 0.035,
  opsPerChunk = 30000,
} = {}) {
  // Print 18:12: 200 tarefas longas, max 3710ms. Detector de
  // pagina inteira sincrono emenda na thread principal; nucleo
  // gerador cede a cada opsPerChunk operacoes, mesmo resultado.
  let ops = 0; const chunk = Math.max(1000, opsPerChunk | 0);
  if (!data || !(W > 0) || !(H > 0) || data.length < W * H * 4) return [];
  const step = Math.max(1, Math.ceil(Math.sqrt((W * H) / maxCells)));
  const gw = Math.ceil(W / step), gh = Math.ceil(H / step);
  const light = new Uint8Array(gw * gh), ink = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) { if ((ops += gw) >= chunk) { ops = 0; yield; } for (let gx = 0; gx < gw; gx++) {
    const x = Math.min(W - 1, gx * step), y = Math.min(H - 1, gy * step);
    const l = lum(data, (y * W + x) * 4), k = gy * gw + gx;
    if (l >= 185) light[k] = 1;
    else if (l <= 115) ink[k] = 1;
  } }
  // compId por componente + limites por linha/coluna (auditoria
  // Google SWARM-29): a tinta contada é só a envolvida pelo branco
  // do componente; canto do retângulo fora do oval (borda/arte)
  // não é letreiro e inflava inkRatio/orientação.
  const compId = new Uint32Array(gw * gh), out = [];
  const rowMinX = new Int32Array(gh), rowMaxX = new Int32Array(gh);
  const colMinY = new Int32Array(gw), colMaxY = new Int32Array(gw);
  let cid = 0;
  const stack = [];
  for (let start = 0; start < gw * gh; start++) {
    if (!light[start] || compId[start]) continue;
    cid++;
    let area = 0, x0 = gw, y0 = gh, x1 = -1, y1 = -1, touches = false;
    stack.length = 0; stack.push(start); compId[start] = cid;
    while (stack.length) {
      if (++ops >= chunk) { ops = 0; yield; }
      const k = stack.pop(), x = k % gw, y = (k / gw) | 0;
      area++; if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) touches = true;
      if (x > 0 && light[k - 1] && !compId[k - 1]) { compId[k - 1] = cid; stack.push(k - 1); }
      if (x < gw - 1 && light[k + 1] && !compId[k + 1]) { compId[k + 1] = cid; stack.push(k + 1); }
      if (y > 0 && light[k - gw] && !compId[k - gw]) { compId[k - gw] = cid; stack.push(k - gw); }
      if (y < gh - 1 && light[k + gw] && !compId[k + gw]) { compId[k + gw] = cid; stack.push(k + gw); }
    }
    if (touches) continue; // fundo/painel aberto, não balão cercado
    const bw = (x1 - x0 + 1) * step, bh = (y1 - y0 + 1) * step;
    if (bw < W * minWidthRatio || bh < H * minHeightRatio) continue;
    if (bw * bh > W * H * 0.38) continue;
    const fill = area / Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1));
    if (fill < 0.42) continue;
    for (let y = y0; y <= y1; y++) { rowMinX[y] = gw; rowMaxX[y] = -1; }
    for (let x = x0; x <= x1; x++) { colMinY[x] = gh; colMaxY[x] = -1; }
    for (let y = y0; y <= y1; y++) { if ((ops += x1 - x0 + 1) >= chunk) { ops = 0; yield; } for (let x = x0; x <= x1; x++) {
      if (compId[y * gw + x] !== cid) continue;
      if (x < rowMinX[y]) rowMinX[y] = x;
      if (x > rowMaxX[y]) rowMaxX[y] = x;
      if (y < colMinY[x]) colMinY[x] = y;
      if (y > colMaxY[x]) colMaxY[x] = y;
    } }
    // Tinta só dentro do contorno real do componente (letreiro) e
    // projeções p/ direção; a força usa a tinta do MIOLO (recuo de
    // 10% em cada lado), não a tinta total da caixa.
    let inkCells = 0, coreInkCells = 0;
    const colInk = new Map(), rowInk = new Map();
    const insetX = Math.max(1, Math.round((x1 - x0 + 1) * 0.1));
    const insetY = Math.max(1, Math.round((y1 - y0 + 1) * 0.1));
    for (let y = y0; y <= y1; y++) { if ((ops += x1 - x0 + 1) >= chunk) { ops = 0; yield; } for (let x = x0; x <= x1; x++) {
      if (x <= rowMinX[y] || x >= rowMaxX[y] ||
          y <= colMinY[x] || y >= colMaxY[x]) continue;
      if (ink[y * gw + x]) { inkCells++;
        if (x >= x0 + insetX && x <= x1 - insetX &&
            y >= y0 + insetY && y <= y1 - insetY) coreInkCells++;
        colInk.set(x, (colInk.get(x) || 0) + 1);
        rowInk.set(y, (rowInk.get(y) || 0) + 1); }
    } }
    const interiorArea = Math.max(1, area);
    const inkRatio = inkCells / interiorArea;
    const coreInkRatio = coreInkCells / interiorArea;
    if (inkRatio < 0.004 || inkRatio > 0.42) continue;
    const runs = map => { let n = 0, prev = -9;
      for (const k of [...map.keys()].sort((a, b) => a - b))
        { if (k > prev + 1) n++; prev = k; } return n; };
    const colRuns = runs(colInk), rowRuns = runs(rowInk);
    const orientation = bh > bw * 1.12 && colRuns <= Math.max(3, rowRuns)
      ? 'vertical' : 'horizontal';
    out.push({ bbox: { x0: x0 * step, y0: y0 * step,
        x1: Math.min(W, (x1 + 1) * step), y1: Math.min(H, (y1 + 1) * step) },
      shape: fill >= 0.9 ? 'retangular' : fill >= 0.6 ? 'oval' : 'irregular',
      orientation, fill: Number(fill.toFixed(3)),
      inkRatio: Number(inkRatio.toFixed(4)), inkRuns: { col: colRuns, row: rowRuns },
      coreInkRatio: Number(coreInkRatio.toFixed(4)),
      pageWidth: W, pageHeight: H,
      detector: 'sem-modelo-sombra' });
  }
  // Contido em candidato maior = mesmo balão (interior partido pela
  // tinta); fica o maior, sem contar duas vezes.
  return out.filter((c, i) => !out.some((o, j) => j !== i &&
    o.bbox.x0 <= c.bbox.x0 && o.bbox.y0 <= c.bbox.y0 &&
    o.bbox.x1 >= c.bbox.x1 && o.bbox.y1 >= c.bbox.y1 &&
    (o.bbox.x1 - o.bbox.x0) * (o.bbox.y1 - o.bbox.y0) >
    (c.bbox.x1 - c.bbox.x0) * (c.bbox.y1 - c.bbox.y0)))
    .sort((a, b) => a.bbox.y0 - b.bbox.y0 || b.bbox.x0 - a.bbox.x0);
}

export function detectMangaBubbleCandidates(data, W, H, opts = {}) {
  const gen = detectMangaBubbleCandidatesCore(data, W, H, opts);
  let r = gen.next(); while (!r.done) r = gen.next(); return r.value;
}
export async function detectMangaBubbleCandidatesChunked(data, W, H,
  { yieldFn = () => new Promise(r => setTimeout(r, 0)), signal = null, ...opts } = {}) {
  const gen = detectMangaBubbleCandidatesCore(data, W, H, opts);
  let r = gen.next();
  while (!r.done) {
    if (signal?.aborted) throw Object.assign(new Error('Chamada cancelada.'), { code: 'aborted' });
    await yieldFn(); r = gen.next();
  }
  return r.value;
}

const iou = (a, b) => {
  const x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const y = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const inter = x * y;
  const union = (a.x1 - a.x0) * (a.y1 - a.y0) +
    (b.x1 - b.x0) * (b.y1 - b.y0) - inter;
  return union > 0 ? inter / union : 0;
};

const boxArea = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const overlapArea = (a, b) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) *
  Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const centerInside = (a, b) =>
  (a.x0 + a.x1) / 2 >= b.x0 && (a.x0 + a.x1) / 2 <= b.x1 &&
  (a.y0 + a.y1) / 2 >= b.y0 && (a.y0 + a.y1) / 2 <= b.y1;

// Força do alerta sombra: região clara gigante, muito irregular ou
// com tinta só na borda costuma ser painel/vapor/arte, não fala.
// Ela não some da medição: sai como fraca nomeada, fora do alerta
// forte que pede revisão. Limiares são de triagem em sombra, nunca
// prova de que não há texto ali.
export function shadowCandidateWeakness(candidate = {}) {
  const b = candidate.bbox || {};
  const w = Math.max(0, b.x1 - b.x0), h = Math.max(0, b.y1 - b.y0);
  const reasons = [];
  const pageArea = candidate.pageWidth > 0 && candidate.pageHeight > 0
    ? candidate.pageWidth * candidate.pageHeight : 0;
  if (pageArea && w * h / pageArea > 0.22) reasons.push('regiao-grande-da-pagina');
  if (h > 0 && (w / h > 7 || w / h < 1 / 7)) reasons.push('proporcao-extrema');
  if (candidate.fill != null && candidate.fill < 0.52)
    reasons.push('forma-irregular');
  if (candidate.coreInkRatio != null && candidate.coreInkRatio < 0.004)
    reasons.push('tinta-so-na-borda');
  if (candidate.inkRatio != null &&
      (candidate.inkRatio < 0.008 || candidate.inkRatio > 0.42))
    reasons.push('tinta-fora-da-faixa-de-letreiro');
  // ZIP91: 87 regioes sombra em 49 paginas — janela/roupa/painel
  // claro cercado tem tinta sem padrao de letreiro (poucas faixas
  // de tinta). Fala japonesa tem varias colunas/linhas de glifo.
  // Fraca sai nomeada para revisao, nunca some nem libera forte.
  const runs = candidate.inkRuns;
  if (runs && (runs.col || 0) + (runs.row || 0) < 3)
    reasons.push('tinta-sem-padrao-de-letreiro');
  if (candidate.coreInkRatio != null && candidate.coreInkRatio > 0.3)
    reasons.push('tinta-densa-de-arte');
  // ZIP93: regiao 837,783 inkRatio 0.0165 era arte esparsa cercada
  // barrando Pronto; letreiro de fala e denso. Fraca nomeada, nunca
  // some; fala densa continua forte pedindo revisao humana.
  if (candidate.inkRatio != null && candidate.inkRatio < 0.025 &&
      (candidate.coreInkRatio == null || candidate.coreInkRatio < 0.025))
    reasons.push('tinta-esparsa-sem-letreiro');
  return reasons;
}

// Sombra de cobertura: candidato cercado sem item correspondente é
// sinal para revisar/reler a página, nunca prova de fala perdida —
// janela, placa e painel claro também cercam região com tinta.
// O casamento vale para TODO item detectado (fala, legenda/placa,
// manuscrito, título, onomatopeia, invariante): a caixa da visão é
// só o letreiro, bem menor que o interior claro do candidato, então
// IoU sozinho não casa — sobreposição sobre a menor caixa e centro
// do letreiro dentro do candidato também casam.
export function compareDetectorCoverage(candidates = [], bubbles = [], { zones = [] } = {}) {
  const boxes = (bubbles || []).map(b => b?.bbox).filter(Boolean);
  const zoneBoxes = (zones || []).filter(Boolean).map(z =>
    z.x0 != null ? z : { x0: z.x, y0: z.y, x1: z.x + z.width, y1: z.y + z.height });
  const matchedCandidate = c => [...boxes, ...zoneBoxes].some(b =>
    iou(c.bbox, b) >= 0.12 ||
    overlapArea(c.bbox, b) >= Math.min(boxArea(c.bbox), boxArea(b)) * 0.25 ||
    centerInside(b, c.bbox) || centerInside(c.bbox, b));
  const missed = [], weakMissed = [];
  let matched = 0;
  for (const c of candidates || []) {
    if (matchedCandidate(c)) { matched++; continue; }
    const shadowReasons = shadowCandidateWeakness(c);
    if (shadowReasons.length) weakMissed.push({ ...c, shadowReasons });
    else missed.push({ ...c, revisao: 'revisar-ou-reler-regiao', acaoSugerida: 'reler-regiao-e-traduzir-ou-confirmar-arte' });
  }
  return { shadow: true, candidates: (candidates || []).length,
    matched, missed, weakMissed };
}

// Diagramação: identificar TODOS os quadradinhos da página
// (Gustavo 21/12 urgente). Inventário determinístico do módulo
// que já funciona (detector sem modelo + itens lidos): cada
// candidato cercado e cada item lido entra uma vez, com caixa,
// classe e estado — nenhum quadradinho some calado. Classe:
// painel (região grande), balao/legenda/titulo/onomatopeia
// (item lido casado), sem-item (cercado forte sem leitura =
// reler), fraco-arte-provavel (nomeado, nunca escondido).
// Inventário não pinta nem traduz: quem decide é a leitura/QC.
export function identificarQuadradinhos(candidates = [], bubbles = [],
  { pageWidth = 0, pageHeight = 0, page = 1 } = {}) {
  const cov = compareDetectorCoverage(candidates, bubbles);
  // ZIP104: compareDetectorCoverage devolve copias {...c}; Set por
  // identidade nunca casava e todo estado saia casado-com-item,
  // mesmo com semItem=1/fracos=2 no resumo. Chave pela caixa.
  const chaveCaixa = c => { const b = c?.bbox || c || {};
    return [b.x0, b.y0, b.x1, b.y1].join(','); };
  const fracos = new Set(cov.weakMissed.map(chaveCaixa));
  const semItem = new Set(cov.missed.map(chaveCaixa));
  const areaPagina = pageWidth > 0 && pageHeight > 0
    ? pageWidth * pageHeight : 0;
  const quadradinhos = (candidates || []).map((c, i) => {
    const b = c.bbox || {};
    const area = Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
    const estado = semItem.has(chaveCaixa(c)) ? 'sem-item-reler'
      : fracos.has(chaveCaixa(c)) ? 'fraco-arte-provavel' : 'casado-com-item';
    return { indice: i, page, bbox: b, estado,
      classe: areaPagina && area / areaPagina > 0.22 ? 'painel'
        : estado === 'casado-com-item' ? 'balao-ou-legenda'
        : 'regiao-cercada',
      motivos: c.shadowReasons || shadowCandidateWeakness(c) };
  });
  const itens = (bubbles || []).filter(b => b?.bbox).map((b, i) => ({
    indice: i, page, bbox: b.bbox, classe: b.type || 'fala',
    estado: b.translation ? 'lido-e-traduzido' : 'lido-sem-traducao' }));
  return { page, total: quadradinhos.length, itens: itens.length,
    casados: cov.matched, semItem: cov.missed.length,
    fracos: cov.weakMissed.length, quadradinhos, itensLidos: itens,
    completo: quadradinhos.length === (candidates || []).length };
}

// ZIP108 balao 2: bbox da visao cortou a coluna vertical da
// direita (coluna japonesa viva ao lado do portugues); o
// candidato cercado do detector era o balao inteiro casado.
// Caixa do detector so para limpar/cobrir o letreiro que o bbox
// cortou: candidata forte (sem fraqueza sombra), forma de balao,
// centro do letreiro dentro, area 1,15-4x o bbox e passando
// >=24px de algum lado. Fraca/gigante/onomatopeia nao entra —
// detector segue sem pintar nem traduzir sozinho, quem limpa e
// a mascara de tinta e quem cobre e a decisao de cobertura.
// Parcial41: detectorBox null em 22/23 sem motivo — null mudo nao
// distingue nao-chamado, refinado, tipo fora e sem candidato forte.
export function mangaDetectorBoxDecision(candidates = [], bubble = {}) {
  const b = bubble?.bbox;
  if (!b || !['fala', 'legenda', 'manuscrito'].includes(bubble.type))
    return { box: null, motivo: 'sem-bbox-ou-tipo-fora' };
  if (bubble.refinedBox)
    return { box: null, motivo: 'interior-refinado-sem-detector' };
  if (bubble.untranslated || bubble.invariant)
    return { box: null, motivo: 'nao-traduzido-ou-invariante' };
  const areaB = boxArea(b);
  if (!(areaB > 0)) return { box: null, motivo: 'area-invalida' };
  let melhor = null;
  for (const c of candidates || []) {
    const cb = c?.bbox;
    if (!cb || shadowCandidateWeakness(c).length) continue;
    if (c.fill != null && c.fill < 0.6) continue;
    if (c.shape === 'irregular') continue;
    if (!centerInside(b, cb)) continue;
    const ratio = boxArea(cb) / areaB;
    if (ratio < 1.15 || ratio > 4) continue;
    const passa = Math.max(b.x0 - cb.x0, cb.x1 - b.x1,
      b.y0 - cb.y0, cb.y1 - b.y1);
    if (passa < 24) continue;
    if (!melhor || boxArea(cb) < boxArea(melhor)) melhor = cb;
  }
  return melhor ? { box: { ...melhor }, motivo: 'candidato-forte' }
    : { box: null, motivo: 'sem-candidato-forte' };
}
export function mangaDetectorBoxDoBalao(candidates = [], bubble = {}) {
  return mangaDetectorBoxDecision(candidates, bubble).box;
}

// Camada diplomatica Austen (v454, estudo 21/12): restaurar nao e
// apagar a evidencia. Cada balao lido ganha registro de prova na
// auditoria: pagina, caixa, texto original lido, traducao, tipo,
// quem trabalhou (source/vision/segunda leitura) e marcas de duvida
// (sem traducao, residuo CJK na traducao, preservado, invariante).
// Nao pinta, nao traduz, nao declara pronto: e a camada de prova ao
// lado da pagina recompilada (fac-simile + transcricao diplomatica).
// v455 residuo CJK respeita a lingua de destino: traducao para
// japones com kana/kanji, chines com han, coreano com hangul NAO e
// residuo; escrita de outra lingua CJK na traducao e residuo
// (hangul em destino japones, kana em destino chines/coreano).
// Han sozinho vale japones/chines; destino vazio/desconhecido
// mantem a marca antiga (qualquer CJK = residuo nomeado).
export function residuoCjkNaTraducao(texto = '', targetLanguage = '') {
  const t = String(texto || '');
  // v483 faixas completas: kana meia-largura/fonetico e kanji
  // extensao B+ tambem sao residuo (catalogo escritas-unicode).
  const kana = /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9d]/.test(t);
  const han = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u.test(t);
  const hangul = /[\u1100-\u11ff\uac00-\ud7af]/.test(t);
  if (!kana && !han && !hangul) return false;
  // NFC no fim: NFD decompõe hangul (한국 vira jamo) e o nome nativo
  // não casava — pego pelo teste residuo-cjk-456.
  const alvo = String(targetLanguage || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').trim();
  const destino = /japones|japanese|nihongo|日本|(^|[^a-z])(jpn|ja)([^a-z]|$)/.test(alvo) ? 'japones'
    : /chines|chinese|mandarim|mandarin|cantones|cantonese|中文|汉语|漢語|中国語|(^|[^a-z])(zho|cmn|yue|chi|zh)([^a-z]|$)/.test(alvo) ? 'chines'
    : /coreano|korean|hangul|한국|(^|[^a-z])(kor|ko)([^a-z]|$)/.test(alvo) ? 'coreano' : '';
  if (kana && destino !== 'japones') return true;
  if (hangul && destino !== 'coreano') return true;
  // v456 hanja: han sozinho em destino coreano nao e residuo (decisao
  // registrada no pacote v456); kana em coreano segue residuo acima.
  if (han && destino !== 'japones' && destino !== 'chines' && destino !== 'coreano') return true;
  return false;
}
// v458 paginas 001-010 + ZIP102: traco de prolongamento colado em
// letra latina e sobra do japones na traducao ("Uouー!"); kana fica.
export function limparProlongamento(texto = '') {
  // Auditoria v467: traducao vinha com hifen+quebra no meio da
  // palavra. Composto conhecido mantem hifen sem quebra; silaba
  // quebrada junta. QC renderizado segue barrando o que sobrar.
  return String(texto ?? '')
    .replace(/(\p{L})-\s*\n\s*-?(chave|chuva|vindo|vinda|flor|feira)(?=\b)/giu, '$1-$2')
    .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')
    .replace(/(\p{Script=Latin})[\u30fc\uff70]+/gu, '$1');
}
// ZIP111 campo v475: traducao de onomatopeia vinha com CJK e
// caixa de desenho (Zu|||ーーm) e o QC renderizado barrava.
// SFX em lingua latina: tira CJK/caixa, colapsa repeticao.
export function limparTraducaoOnomatopeia(texto = '') {
  // Campo 25/12: metadado interno do prompt (kind/weak/continuity)
  // e prefixo SFX vazaram para a nota; so o som fica, vazio reprova.
  return String(texto ?? '')
    .replace(/^\s*(?:sfx|onomatopeia)\s*[:\-]?\s*/i, '')
    .replace(/\b(?:dialogue|caption|sfx|sign|editorial|title)\b\s*(?:weak=1\s*)?(?:continuity=1\s*)?/gi, '')
    .replace(/\b(?:weak|continuity)=1\b\s*/gi, '')
    .replace(/[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9d\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}\u2500-\u257f\uff70]+/gu, '')
    .replace(/(\p{L})\1{2,}/gu, '$1$1')
    .replace(/\s{2,}/g, ' ').trim();
}
export function camadaDiplomatica(bubbles = [], { targetLanguage = '' } = {}) {
  // mesmo original na mesma pagina: marca, nunca remove (fala repete)
  const chave = b => {
    const t = String(b?.text || '').replace(/[^\p{L}\p{N}]/gu, '');
    return t.length >= 4 ? `${b?.page || 1}|${t}` : '';
  };
  const vezes = new Map();
  for (const b of bubbles || []) {
    const k = chave(b);
    if (k) vezes.set(k, (vezes.get(k) || 0) + 1);
  }
  const registros = (bubbles || []).map((b, i) => {
    const marcas = [];
    if (!String(b?.translation || '').trim() && !b?.invariant) marcas.push('sem-traducao');
    if (residuoCjkNaTraducao(b?.translation, targetLanguage)) marcas.push('residuo-cjk-na-traducao');
    if (b?.segundaLeitura) marcas.push('segunda-leitura');
    if (b?.redraw === 'preserve') marcas.push('preservado-na-arte');
    if (b?.redraw === 'note') marcas.push('em-nota');
    if (vezes.get(chave(b)) > 1) marcas.push('possivel-repetido');
    if (b?.invariant) marcas.push('invariante');
    if (b?.untranslated) marcas.push('nao-traduzido-nomeado');
    return { indice: i, pagina: b?.page || 1,
      balao: b?.localIndex || i + 1, bbox: b?.bbox || null,
      tipo: b?.type || 'fala',
      textoOriginal: String(b?.text || ''),
      traducao: String(b?.translation || ''),
      quemTrabalhou: b?.source || (b?.vision ? 'visao-ia' : 'nao-nomeado'),
      marcas };
  });
  return { linguaDestino: String(targetLanguage || '') || 'nao-nomeada',
    total: registros.length,
    comMarca: registros.filter(r => r.marcas.length).length,
    semTraducao: registros.filter(r => r.marcas.includes('sem-traducao')).length,
    registros };
}

// v468 logs separados por balao (Gustavo 22/12 09:54, apos
// consolidado externo): um registro por balao com ramo, bbox,
// detector, fonte/linhas/clip do render medido, cobertura e
// marcas de QC. Campo nao medido sai nomeado nao-medido, nunca
// inventado; memoria e por pagina/processo, nao por balao.
export function logsPorBalao(bubbles = [],
    { versao = 'nao-nomeada', targetLanguage = '' } = {}) {
  const registros = (bubbles || []).map((b, i) => {
    const pagina = b?.page || 1;
    const balao = b?.localIndex || i + 1;
    const marcas = [];
    if (!String(b?.translation || '').trim() && !b?.invariant)
      marcas.push('sem-traducao');
    if (residuoCjkNaTraducao(b?.translation, targetLanguage))
      marcas.push('residuo-cjk-na-traducao');
    if (b?.segundaLeitura) marcas.push('segunda-leitura');
    if (b?.redraw === 'preserve') marcas.push('preservado-na-arte');
    if (b?.redraw === 'note') marcas.push('em-nota');
    if (b?.invariant) marcas.push('invariante');
    if (b?.untranslated) marcas.push('nao-traduzido-nomeado');
    if (b?.residuoAposLimpeza && b.residuoAposLimpeza.ok === false)
      marcas.push('residuo-pixel-apos-limpeza');
    if (b?.semCoberturaArteVariada)
      marcas.push('sem-cobertura-sobre-arte-variada');
    const estadoFinal = marcas.includes('sem-traducao') ? 'sem-traducao'
      : b?.redraw === 'paint' ? 'pintado'
      : b?.redraw === 'espelho' ? 'espelho'
      : b?.redraw === 'note' ? 'em-nota'
      : b?.redraw === 'preserve' ? 'preservado'
      : 'nao-nomeado';
    return {
      id: `pagina-${String(pagina).padStart(3, '0')}-balao-${String(balao).padStart(3, '0')}`,
      pagina, balao, tipo: b?.type || 'fala',
      bbox: b?.bbox || null,
      formatoCaixa: b?.formatoCaixa || null,
      caixaBruta: b?.caixaBruta || null,
      centroDetectado: b?.centroDetectado || null,
      bboxOriginal: b?.bboxOriginal || null,
      detectorBox: b?.detectorBox || null,
      detectorNullMotivo: b?.detectorBox ? null
        : (b?.detectorNullMotivo || 'nao-registrado'),
      lineBoxes: b?.lineBoxes || [],
      interiorBox: b?.interiorBox || null,
      refinedBox: !!b?.refinedBox,
      refinamentoRecusado: b?.refinamentoRecusado || null,
      textoOriginal: String(b?.text || ''),
      traducao: String(b?.translation || ''),
      quemTrabalhou: b?.source || (b?.vision ? 'visao-ia' : 'nao-nomeado'),
      confianca: b?.confidence ?? null,
      segundaLeitura: !!b?.segundaLeitura,
      redesenho: b?.redraw || null,
      motivoRedesenho: b?.redrawReason || null,
      motivoRejeicaoPintura: b?.paintRejectReason || null,
      render: b?.renderLog || { estado: 'nao-medido' },
      cobertura: {
        coverRects: b?.coverRects || [],
        maskRects: b?.maskRects || [],
        residuoAposLimpeza: b?.residuoAposLimpeza ?? null,
        residuoCoberto: !!b?.residuoCoberto,
        residuoApagadoPorTraco: b?.residuoApagadoPorTraco ?? null,
        semCoberturaArteVariada: !!b?.semCoberturaArteVariada,
        letteringCleaned: b?.letteringCleaned || 0,
        limpezaErro: b?.limpezaErro || null,
        reconstrucaoArte: b?.reconstrucaoArte || null,
      },
      qc: { marcas },
      estadoFinal,
    };
  });
  return { schema: 1, versao: String(versao || 'nao-nomeada'),
    linguaDestino: String(targetLanguage || '') || 'nao-nomeada',
    total: registros.length,
    comProblema: registros.filter(r =>
      r.qc.marcas.some(m => !['segunda-leitura', 'invariante'].includes(m))).length,
    registros };
}
// Uma linha JSON por balao: arquivo logs-por-balao.jsonl da saida,
// separavel balao a balao sem abrir a auditoria inteira.
export function logsPorBalaoJsonl(logs = {}) {
  const registros = Array.isArray(logs) ? logs : logs.registros || [];
  return registros.map(r => JSON.stringify(r)).join('\n') +
    (registros.length ? '\n' : '');
}

// Roteamento por dificuldade (plano em sombra, não gasto): a
// auditoria chama isto DEPOIS da leitura, então ele não economizou
// chamada nenhuma — economia é NÃO MEDIDA até um caminho pré-leitura
// executar o plano e medir. A origem manda: item que a visão já leu
// (ou veio guardado) não vira "local" na contagem; vertical CJK é o
// ponto fraco do OCR local; horizontal com confiança MEDIDA fica
// local; vazio/incerto/sem confiança pede segunda opinião dentro
// do teto por página; teto estourado ou restrito vira revisão local
// nomeada, nunca nuvem silenciosa e nunca sucesso fingido.
export function planMangaHybridRouting(bubbles = [], {
  restricted = false, localOnly = false, secondOpinionBudget = 4,
  confidentAt = 75,
} = {}) {
  const noCloud = restricted || localOnly;
  const usedByPage = new Map(); let secondOpinionsUsed = 0;
  const routes = (bubbles || []).map((b, index) => {
    const page = b?.page || 1;
    const vertical = b?.orientation === 'vertical';
    const unsure = !String(b?.text || '').trim() ||
      b?.confidence == null || b.confidence < confidentAt;
    let route, reason;
    if (b?.vision || b?.source === 'visao-ia' || b?.source === 'visao-guardada') {
      route = 'ja-lido-visao'; reason = 'visao-ja-leu-sem-economia-medida';
    } else if (vertical && !noCloud) {
      route = 'visao-nuvem'; reason = 'vertical-cjk-ocr-local-fraco';
    } else if (vertical && noCloud) {
      route = 'local-revisar'; reason = 'vertical-restrito-ocr-local-fraco';
    } else if (!unsure) {
      route = 'local'; reason = 'horizontal-confianca-medida';
    } else if (!noCloud &&
        (usedByPage.get(page) || 0) < Math.max(0, secondOpinionBudget)) {
      route = 'segunda-opiniao'; reason = 'vazio-incerto-ou-sem-confianca';
      usedByPage.set(page, (usedByPage.get(page) || 0) + 1);
      secondOpinionsUsed++;
    } else {
      route = 'local-revisar';
      reason = noCloud ? 'restrito-nunca-nuvem' : 'teto-segunda-opiniao-pagina';
    }
    return { index, page, route, reason,
      orientation: b?.orientation || 'horizontal' };
  });
  const counts = {};
  for (const r of routes) counts[r.route] = (counts[r.route] || 0) + 1;
  return { routes, counts, secondOpinionsUsed,
    secondOpinionBudget: Math.max(0, secondOpinionBudget),
    cloudAllowed: !noCloud, executed: false, executado: false,
    momento: 'pos-leitura-auditoria', economiaChamadas: 'nao-medida' };
}

// Webtoon/manhwa longo: tira de 14.000+ px num canvas só estoura o
// teto de textura e a memória do celular fraco (canvas em branco ou
// aba morta). Ideia geral de fatiamento 1D conferida no Unheat/Kites
// (GPL-3.0, auditoria Swarm 17/12/2026); reimplementação original,
// nenhum código copiado. Fatias de até maxTileHeight com sobreposição
// para o balão da costura não se perder; com rowInk medido, o corte
// procura a linha de pouca tinta perto do alvo.
export function planWebtoonTiles(width, height, {
  maxTileHeight = 4096, overlap = 160, rowInk = null,
} = {}) {
  const H = Math.floor(height);
  if (!(width > 0) || !(H > 0)) return [];
  if (H <= maxTileHeight) return [{ y0: 0, y1: H }];
  const tiles = [];
  let start = 0;
  while (H - start > maxTileHeight) {
    const target = start + maxTileHeight - overlap;
    let cut = target;
    if (rowInk?.length) {
      const from = Math.max(start + 512, target - 640);
      let best = Infinity;
      for (let y = from; y <= target && y < rowInk.length; y++) {
        const ink = (rowInk[y - 1] || 0) + (rowInk[y] || 0) + (rowInk[y + 1] || 0);
        if (ink < best) { best = ink; cut = y; }
      }
    }
    tiles.push({ y0: start, y1: Math.min(H, cut + overlap) });
    start = cut;
  }
  tiles.push({ y0: start, y1: H });
  return tiles;
}

// Dimensões pelo cabeçalho (PNG/JPEG/GIF/WebP), sem decodificar a
// imagem inteira só para saber se é tira longa.
export function imageDimensionsFromHeader(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const u32be = i => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const u16be = i => (b[i] << 8) | b[i + 1];
  const u16le = i => b[i] | (b[i + 1] << 8);
  const u24le = i => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    return { width: u32be(16), height: u32be(20) };
  if (b.length >= 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46)
    return { width: u16le(6), height: u16le(8) };
  if (b.length >= 30 && b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) {
    const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (kind === 'VP8X') return { width: u24le(24) + 1, height: u24le(27) + 1 };
    if (kind === 'VP8L' && b.length >= 25) {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8 ' && b.length >= 30)
      return { width: u16le(26) & 0x3fff, height: u16le(28) & 0x3fff };
    return null;
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
        return { width: u16be(i + 7), height: u16be(i + 5) };
      const len = u16be(i + 2);
      if (len < 2) break;
      i += 2 + len;
    }
  }
  return null;
}
