// Motor de diagramação único do Tradutor.
//
// Documento unificado: páginas com tamanho original, blocos de texto
// (título/parágrafo/lista/tabela/caixa/balão/legenda) com caixa e estilo,
// imagens/arte com posição. O mesmo motor diagrama livro (colunas no
// tamanho original, arte recolocada, fonte ajustada por página),
// mangá/quadrinhos (balão) e legendas (2 linhas, tempos fora daqui).
// Renderizadores: PDF via pdf-lib; CBZ/Markdown/SRT/VTT/ASS nos módulos
// de cada fluxo, todos a partir deste documento.

// ---------- modelo ----------
export function createDocument({ kind = 'livro', title = '', pages = [] } = {}) {
  return { kind, title, pages: pages.map(normalizePage) };
}
export function normalizePage(page = {}) {
  return {
    width: page.width || 595.28, height: page.height || 841.89,
    columns: page.columns || null, // null = detectar/declarar no layout
    blocks: page.blocks || [], images: page.images || [], boxes: page.boxes || [],
    fonts: page.fonts || [], fontFiles: page.fontFiles || [], language: page.language || '',
    originalItems: page.originalItems || [], marginX: page.marginX || null,
    marginY: page.marginY || null, headingColor: page.headingColor || null,
    footerNotes: page.footerNotes || [], number: page.number || null,
    originalText: page.originalText || '', originalLanguage: page.originalLanguage || '',
    // LIC-279: reconstrução escaneada + geometria declarada sobrevivem
    // à normalização (antes sumiam e o validador nunca via).
    background: page.background || null, covers: page.covers || [],
    ocrLines: page.ocrLines || [], figures: page.figures || [],
    originalArtCount: page.originalArtCount || 0,
    originalColumns: page.originalColumns || 0
  };
}
export const textBlock = (type, text, extra = {}) => ({ type, text: String(text || ''), ...extra });

// Licença de embutimento da fonte (OpenType OS/2 fsType).
// fsType não é a licença inteira, mas é a trava legível por
// máquina: restricted não embute; preview/print só em documento
// read-only (o PDF traduzido é editável, então não reembute);
// no-subsetting proíbe o subset que o render faz; bitmap-only
// não serve para fonte de texto. Sem OS/2 legível: unknown,
// nunca permissão inventada.
export function fontEmbeddingPermission(input) {
  const unknown = { fsType: null, level: 'unknown',
    subsetAllowed: false, embedAllowed: false, reason: 'fsType-desconhecido' };
  let bytes;
  try {
    bytes = input instanceof Uint8Array ? input : new Uint8Array(input || []);
  } catch { return unknown; }
  if (bytes.length < 12) return unknown;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = offset => String.fromCharCode(...bytes.slice(offset, offset + 4));
  let base = 0;
  if (tag(0) === 'ttcf') { // TrueType Collection: primeira fonte
    if (bytes.length < 16) return unknown;
    base = view.getUint32(12);
    if (base + 12 > bytes.length) return unknown;
  }
  const numTables = view.getUint16(base + 4);
  if (!numTables || numTables > 512) return unknown;
  for (let i = 0; i < numTables; i++) {
    const record = base + 12 + i * 16;
    if (record + 16 > bytes.length) return unknown;
    if (tag(record) !== 'OS/2') continue;
    const offset = view.getUint32(record + 8);
    const length = view.getUint32(record + 12);
    if (length < 10 || offset + 10 > bytes.length) return unknown;
    const fsType = view.getUint16(offset + 8);
    const levelBits = fsType & 0x000E;
    const level = levelBits === 0 ? 'installable'
      : levelBits === 0x0002 ? 'restricted'
      : levelBits === 0x0004 ? 'preview-print'
      : levelBits === 0x0008 ? 'editable' : 'unknown';
    const noSubsetting = !!(fsType & 0x0100);
    const bitmapOnly = !!(fsType & 0x0200);
    const subsetAllowed = !noSubsetting && !bitmapOnly &&
      (level === 'installable' || level === 'editable');
    const embedAllowed = subsetAllowed;
    return { fsType, level, subsetAllowed, embedAllowed,
      reason: embedAllowed ? `fsType-${level}`
        : bitmapOnly ? 'fsType-bitmap-only'
        : noSubsetting ? 'fsType-no-subsetting'
        : `fsType-${level}` };
  }
  return unknown;
}

// 1.1.175 campo contracapa/título (PDF 408p): código de barras da
// contracapa virava texto OCR ("~I I II 1 1 1 111...") colado no fim
// do parágrafo, título-slug em caixa alta com hífens imprimia como
// slug e autor repetia na página de título. Ruído de barras é
// sequência longa só de traços/1/I/| sem palavra — número de página,
// ISBN e tabela com algarismos de verdade não casam (têm dígitos
// variados/palavra). Limpeza é conservadora: linha inteira de ruído
// sai; ruído colado no fim de frase sai só o rabo.
const BARCODE_CHARS = /^[~|Il1!¡\s]+$/;
export function isBarcodeNoise(text = '') {
  const t = String(text || '').trim();
  if (t.length < 9 || t.startsWith('|') || !BARCODE_CHARS.test(t)) return false;
  // 1.1.176/1.1.177 auditoria: tabela pipe sem borda externa é
  // dado estruturado, não barras — inclusive pipe assimétrico de
  // OCR compacto ("I |1| I |1| I", que a régua \s\|\s apagava).
  // 1.1.178: tabela de 2 colunas tem UM pipe central
  // ("IIII 1111 | IIII 1111") e também é dado. Sem ~, pipe é
  // separador de célula; ruído de barras de campo traz ~.
  if (!t.includes('~') && t.includes('|')) return false;
  const tokens = t.split(/\s+/).filter(Boolean);
  return tokens.length >= 5 && /[~|]/.test(t)
    && tokens.every(tok => /^[~|Il1!¡]+$/.test(tok));
}
export function cleanOcrNoiseText(text = '') {
  return String(text || '').split('\n').map(line => {
    const t = line.trim();
    if (isBarcodeNoise(t)) return '';
    // Rabo de barras colado depois de frase: "...múmias. ~I I II 1..."
    return line.replace(/\s+~[\s~|Il1!¡]{8,}$/, '').trimEnd();
  }).filter((line, i, arr) => line.trim() || (i && arr[i - 1].trim()))
    .join('\n').trim();
}
// Título-slug de capa/filename: "TRILOGIA-DO-ANO-DO-ESCARAVELHO" é
// título com hífen de slug, não palavra composta — só linha inteira
// em caixa alta com 3+ segmentos vira espaços. Hífen legítimo em
// frase/caixa mista fica intacto.
export function deslugTitleLine(line = '') {
  const t = String(line || '').trim();
  if (!/^[\p{Lu}0-9]+(?:-[\p{Lu}0-9]+){2,}$/u.test(t)) return line;
  // 1.1.176/1.1.177 auditoria: identificador técnico/sigla
  // (ISO-IEC-IEEE-29119, PCI-SIG-PCIE-6/REV) não é slug de título,
  // mas palavra curta (BAR/FIM) e número curto de volume
  // (VOLUME-1-..., HOMEM-ARANHA-ANO-1) são. Régua por segmento:
  // conectivo, número de até 2 dígitos ou palavra de 3+ letras com
  // vogal; 2+ palavras naturais; número longo no fim = norma.
  const segments = t.split('-');
  // 1.1.178: ano no fim é título (HISTORIA-DO-BRASIL-1500,
  // GEORGE-ORWELL-1984); norma é número longo fora de ano
  // (ISO-IEC-IEEE-29119). Ano só entra com palavra natural antes.
  const last = segments[segments.length - 1];
  const isYear = /^(1\d{3}|20\d{2})$/.test(last);
  if (/^\d{3,}$/.test(last) && !isYear) return line;
  const connectives = new Set(['DO', 'DA', 'DE', 'E', 'A', 'O', 'OS',
    'AS', 'UM', 'UMA', 'EM', 'NO', 'NA', 'AO', 'À', 'DOS', 'DAS',
    'COM', 'POR', 'SEM', 'OF', 'THE', 'AND', 'TO', 'IN', 'ON']);
  const vowel = /[AEIOUÁÉÍÓÚÂÊÎÔÛÃÕÀ]/u;
  const natural = s => s.length >= 3 && !/\d/.test(s) && vowel.test(s);
  if (segments.filter(natural).length < 2) return line;
  // Sigla curta com vogal (PCI-SIG-PCIE) não é título: sem
  // conectivo, exige 2+ palavras de 5+ letras (HOMEM-ARANHA).
  if (!segments.some(s => connectives.has(s)) &&
      segments.filter(s => natural(s) && s.length >= 5).length < 2)
    return line;
  const ok = segments.every((s, i) => connectives.has(s) ||
    /^\d{1,2}$/.test(s) || natural(s) ||
    (i === segments.length - 1 && isYear));
  return ok ? t.replace(/-/g, ' ') : line;
}

// ---------- opções de impressão (PDF) ----------
// API p/ integração (app.js/api.js só repassam; padrão = saída atual,
// exceto fonte mínima legível + reflow e margem espelhada, que são a
// regra de impressão):
//   minFontSize 8.5   fonte do corpo nunca encolhe abaixo disso;
//                     excedente refluí p/ páginas de continuação.
//   reflow true       false = excedente só relatado, sem continuação.
//   mirroredMargins true + spineGutter 18pt: margem interna (lombada)
//                     maior que a externa, espelhada par/ímpar como o
//                     printHtml duplex; a mancha mantém a largura
//                     (redistribui a margem), então o que cabia cabe.
//   bleedMm 0         sangria em mm (3 = gráfica); bleed:true = 3mm.
//   cropMarks false   marcas de corte; printMarks:true liga sangria
//                     3mm + marcas + TrimBox/BleedBox de uma vez.
//   trimBox/bleedBox  padrão: ligados quando há sangria/marcas.
//   pureBlack true    miolo em grayscale(0) (preto puro, sem rich black).
//   creditFooterMode  'credits-page' (padrão atual: só na página de
//                     créditos, creditsPage = índice 0-based, 1 = pág. 2),
//                     'none' (ou showCreditFooter:false) ou 'all'.
//   profile           preset opcional (sem perfil = padrão seguro
//                     acima); opção explícita sempre vence o preset:
//                     'digital'  tela: sem margem espelhada/sangria.
//                     'caseira'  frente-verso em casa: margem
//                                espelhada, sem sangria/marcas.
//                     'grafica'  sangria 3mm + marcas + Trim/BleedBox.
//                     'booklet'  livrinho grampeado: margem espelhada
//                                + imposição frente-verso (ordem de
//                                caderno, completa múltiplo de 4 com
//                                brancas no fim; fólio continua lógico).
export const MM_PT = 72 / 25.4;
export const PRINT_OPTION_DEFAULTS = Object.freeze({
  minFontSize: 8.5, reflow: true, mirroredMargins: true, spineGutter: 18,
  bleedMm: 0, cropMarks: false, trimBox: false, bleedBox: false,
  pureBlack: true, creditFooterMode: 'none', creditsPage: -1
});
export const PDF_PROFILES = Object.freeze({
  digital: { label: 'Digital (tela)', mirroredMargins: false, spineGutter: 0,
    bleedMm: 0, cropMarks: false, pureBlack: false, imposition: null },
  caseira: { label: 'Caseira (frente e verso)', mirroredMargins: true, spineGutter: 18,
    bleedMm: 0, cropMarks: false, pureBlack: true, imposition: null },
  grafica: { label: 'Gráfica (sangria e marcas)', mirroredMargins: true, spineGutter: 18,
    bleedMm: 3, cropMarks: true, trimBox: true, bleedBox: true, pureBlack: true, imposition: null },
  booklet: { label: 'Booklet (livrinho grampeado)', mirroredMargins: true, spineGutter: 18,
    bleedMm: 0, cropMarks: false, pureBlack: true, imposition: 'booklet' }
});
export function normalizeProfileName(profile) {
  const name = String(profile || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/digital|tela|screen/.test(name)) return 'digital';
  if (/caseira|home|duplex/.test(name)) return 'caseira';
  if (/grafica|print|offset/.test(name)) return 'grafica';
  if (/booklet|livrinho|caderno|saddle/.test(name)) return 'booklet';
  return null;
}
export function normalizePrintOptions(options = {}) {
  const profile = normalizeProfileName(options.profile ?? options.pdfProfile);
  const preset = profile ? PDF_PROFILES[profile] : {};
  const bleedMm = options.bleedMm ?? (options.bleed === true ? 3
    : typeof options.bleed === 'number' ? options.bleed
    : options.printMarks ? 3 : preset.bleedMm ?? 0);
  const cropMarks = options.cropMarks ?? (options.printMarks ? true : preset.cropMarks ?? false);
  const hasPrintArea = Number(bleedMm) > 0 || cropMarks;
  return {
    profile,
    imposition: options.imposition ?? (options.booklet ? 'booklet' : preset.imposition ?? null),
    minFontSize: Math.max(5, options.minFontSize ?? options.minFont ?? PRINT_OPTION_DEFAULTS.minFontSize),
    reflow: options.reflow !== false,
    mirroredMargins: (options.mirroredMargins ?? options.duplex ?? preset.mirroredMargins ?? true) !== false,
    spineGutter: Math.max(0, options.spineGutter
      ?? ((options.spineGutterMm ?? options.gutterMm) != null ? (options.spineGutterMm ?? options.gutterMm) * MM_PT
        : preset.spineGutter ?? PRINT_OPTION_DEFAULTS.spineGutter)),
    bleedMm: Math.max(0, Number(bleedMm) || 0),
    cropMarks: !!cropMarks,
    cropMarkLength: Math.max(6, options.cropMarkLength ?? 18),
    trimBox: options.trimBox ?? preset.trimBox ?? hasPrintArea,
    bleedBox: options.bleedBox ?? preset.bleedBox ?? hasPrintArea,
    pureBlack: (options.pureBlack ?? preset.pureBlack ?? true) !== false,
    creditFooterMode: (options.showCreditFooter === false || options.creditFooter === false)
      ? 'none' : 'none', // 1.1.110: crédito fora, opção antiga ignorada
    creditsPage: options.creditsPage ?? options.creditFooterPageIndex ?? 1
  };
}
// Ordem de imposição booklet (grampeado): frente/verso de cada folha
// do caderno. totalPages já múltiplo de 4; devolve índices 0-based das
// páginas lógicas na ordem de saída. Ex.: 8 -> 8,1,2,7,6,3,4,5.
export function bookletImpositionOrder(totalPages) {
  const n = Math.ceil(Math.max(0, totalPages) / 4) * 4;
  const order = [];
  for (let i = 0; i < n / 4; i++) order.push(n - 1 - 2 * i, 2 * i, 2 * i + 1, n - 2 - 2 * i);
  return order;
}
// Margens espelhadas: página ímpar (recto) lombada à esquerda, par
// (verso) à direita; livro RTL inverte. inner+outer = 2×margem base.
export function mirroredPageMargins({ width = 595, margin, pageIndex = 0, spineGutter = 18, mirrored = true, rtl = false } = {}) {
  const base = margin ?? Math.max(30, width * 0.07);
  const innerSide = rtl ? (pageIndex % 2 === 0 ? 'right' : 'left') : (pageIndex % 2 === 0 ? 'left' : 'right');
  const side = pageIndex % 2 === 0 ? 'recto' : 'verso';
  if (!mirrored || !spineGutter) return { left: base, right: base, inner: base, outer: base, side, innerSide };
  const delta = Math.min(spineGutter / 2, Math.max(0, base - 18)); // externa nunca < 18pt
  const inner = base + delta, outer = base - delta;
  return { left: innerSide === 'left' ? inner : outer, right: innerSide === 'right' ? inner : outer, inner, outer, side, innerSide };
}
// Geometria física da folha: MediaBox = trim + sangria (+ área das
// marcas); TrimBox/BleedBox nos lugares certos p/ a gráfica cortar.
export function printPageGeometry(page = {}, options = {}) {
  const o = normalizePrintOptions(options);
  const trimWidth = page.width || 595.28, trimHeight = page.height || 841.89;
  const bleedPt = o.bleedMm * MM_PT;
  const markArea = o.cropMarks ? bleedPt + o.cropMarkLength + 6 : bleedPt;
  const mediaWidth = trimWidth + markArea * 2, mediaHeight = trimHeight + markArea * 2;
  return {
    trimWidth, trimHeight, bleedMm: o.bleedMm, bleedPt, cropMarks: o.cropMarks,
    cropMarkLength: o.cropMarkLength, markArea, offset: markArea, mediaWidth, mediaHeight,
    mediaBox: [0, 0, mediaWidth, mediaHeight],
    bleedBox: [markArea - bleedPt, markArea - bleedPt, markArea + trimWidth + bleedPt, markArea + trimHeight + bleedPt],
    trimBox: [markArea, markArea, markArea + trimWidth, markArea + trimHeight]
  };
}

// ---------- texto: quebra, hifenização e ajuste ----------
// Hifenização por padrões silábicos pt/en/es (vogais/ditongos/grupos
// consonantais): quebra só com >=2 letras antes e >=3 depois do hífen.
export function isRtlLanguage(language = '') {
  return /^(ar|fa|he|iw|ur|ps|sd|ug|yi|dv|ckb)([-_]|$)/i.test(String(language).trim())||/hebra|עברית|hebrew|árabe|arab|persa|farsi|urdu|pashto|curdo/i.test(String(language));
}
// Ordem visual p/ desenhar RTL no PDF (pdf-lib desenha na ordem dada):
// segmentos por direção invertidos, caracteres RTL invertidos.
export function toVisualOrder(text = '') {
  const str = String(text);
  if (!/[\u0590-\u05ff\u0600-\u06ff\u0700-\u074f\u0750-\u077f\u0780-\u07bf\u08a0-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(str)) return str;
  const tokens = str.split(/(\s+)/).filter(t => t !== '');
  const isRtl = t => /[\u0590-\u05ff\u0600-\u06ff\u0700-\u074f\u0750-\u077f\u0780-\u07bf\u08a0-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(t);
  const segments = [];
  for (const token of tokens) {
    const rtl = isRtl(token);
    if (segments.length && segments[segments.length - 1].rtl === rtl) segments[segments.length - 1].text += token;
    else segments.push({ rtl, text: token });
  }
  const graphemes = s => { try {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(x => x.segment);
  } catch { return [...s]; } };
  return segments.reverse().map(seg => seg.rtl ? graphemes(seg.text).reverse().join('') : seg.text).join('');
}
// Só os idiomas com regra de hifenização conhecida; desconhecido
// (fr/de/tupi/ja/...) devolve null e a hifenização é pulada — nunca
// aplicar padrão de português a outra língua.
export function langCode(language = '') {
  const l = String(language ?? '').toLowerCase();
  if (/hebra|עברית|hebrew|^he\b/.test(l)) return 'he';
  if (/portug|pt\b|brasil/.test(l)) return 'pt';
  if (/espa|spanish|castel|es\b/.test(l)) return 'es';
  if (/guarani|avañe|avañe'ẽ|^gn\b/.test(l)) return 'gn';
  if (/ingl|english|en\b/.test(l)) return 'en';
  return null;
}
const VOWELS = 'aeiouáéíóúâêôãõàèìòùäëïöüæœ';
// Guarani: só hifeniza onde é seguro — nunca parte dígrafo (ch, mb,
// nd, ng, nt, rr, g̃), vogal nasal (ã ẽ ĩ õ ũ ỹ) nem o puso (glotal ').
// Grafemas primeiro; quebra só em vogal|consoante simples+vogal, com
// >=2 letras antes e >=3 depois. Na dúvida (caractere fora do alfabeto
// guarani, dígrafo como ataque, glotal vizinha), não hifeniza.
const GUARANI_DIGRAPHS = ['ch', 'mb', 'nd', 'ng', 'nt', 'rr'];
const GUARANI_VOWELS = 'aeiouyáéíóúýãẽĩõũỹàèìòùỳ';
function guaraniHyphenationPoints(word) {
  const raw = String(word);
  if (raw.length < 6) return [];
  // Grafemas com índices na palavra original (marca combinante fica
  // colada na letra dela: g̃, vogal nasal decomposta).
  const graphemes = [];
  for (let i = 0; i < raw.length;) {
    const two = raw.slice(i, i + 2).toLowerCase();
    let len = GUARANI_DIGRAPHS.includes(two) ? 2 : 1;
    while (i + len < raw.length && /[\u0300-\u036f]/.test(raw[i + len])) len++;
    graphemes.push({ text: raw.slice(i, i + len), start: i, end: i + len });
    i += len;
  }
  const kind = g => {
    const base = g.text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (g.text === "'" || g.text === '’' || g.text === 'ʼ' || g.text === '\uA78C') return 'glotal';
    if (GUARANI_DIGRAPHS.includes(g.text.toLowerCase()) || base === 'g' && g.text.length > 1) return 'digrafo';
    if (GUARANI_VOWELS.includes(base)) return 'vogal'; // nasal decomposta (e+til) e vogal, marca colada
    if (/^[bcdfghjklmnpqrstvñ]$/i.test(g.text)) return 'consoante';
    return 'outro';
  };
  if (graphemes.some(g => kind(g) === 'outro')) return [];
  const points = [];
  for (let i = 1; i < graphemes.length - 1; i++) {
    const before = graphemes[i - 1], at = graphemes[i], after = graphemes[i + 1];
    if (kind(before) !== 'vogal' || kind(at) !== 'consoante' || kind(after) !== 'vogal') continue;
    if (at.start >= 2 && raw.length - at.start >= 3) points.push(at.start);
  }
  return points;
}
const hyphenCache = new Map();
export function hyphenationPoints(word, language = 'pt') {
  const code = langCode(language);
  const cacheKey = code + '\0' + word;
  if (hyphenCache.has(cacheKey)) return hyphenCache.get(cacheKey);
  const points = hyphenationPointsUncached(word, code);
  if (hyphenCache.size > 4000) hyphenCache.clear();
  hyphenCache.set(cacheKey, points);
  return points;
}
function hyphenationPointsUncached(word, code) {
  if (!code || code === 'he') return []; // desconhecido/hebraico: não hifeniza
  if (code === 'gn') return guaraniHyphenationPoints(word);
  const w = String(word).toLowerCase().replace(/[^a-záéíóúâêôãõàèìòùäëïöüçñ]/gi, '');
  if (w.length < 6 || /[\u0590-\u05ff]/.test(word)) return []; // hebraico não hifeniza assim
  const points = [];
  const isV = c => VOWELS.includes(c);
  for (let i = 2; i <= w.length - 3; i++) {
    const before = w[i - 1], at = w[i], after = w[i + 1] || '';
    // vogal|consoante+vogal (ca-sa), consoante|consoante+vogal em grupo
    // inseparável (li-vro, a-brir), vogal+vogal hiato (sa-úde) em pt/es.
    if (isV(before) && !isV(at) && isV(after)) points.push(i);
    else if (!isV(before) && 'lr'.includes(at) && isV(after) && 'bcdfgptv'.includes(before)) points.push(i - 1 >= 2 ? i - 1 : i);
    else if (code !== 'en' && isV(before) && isV(at) && !'iu'.includes(at)) points.push(i);
    else if (!isV(before) && !isV(at) && isV(after) && before !== at) points.push(i);
  }
  return [...new Set(points)].filter(i => i >= 2 && i <= w.length - 3).sort((a, b) => a - b);
}
export function wrapLines(text, maxWidth, measure, options = {}) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    const words = paragraph.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) { lines.push(''); continue; }
    let line = '';
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (measure(trial) <= maxWidth) { line = trial; continue; }
      if (!line && measure(word) > maxWidth) {
        // Língua sem espaço (tailandês/CJK): segmenta, não vaza.
        let segs; try { segs = [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(word)].map(x => x.segment); }
        catch { segs = [...word]; }
        if (segs.length < 2) segs = [...word];
        for (const seg of segs) {
          if (line && measure(line + seg) > maxWidth) { lines.push(line); line = ''; }
          if (measure(seg) > maxWidth) {
            for (const g of seg) {
              if (line && measure(line + g) > maxWidth) { lines.push(line); line = ''; }
              line += g;
            }
          } else line += seg;
        }
        continue;
      }
      if (!line) { line = trial; continue; }
      // Não coube: tenta hifenizar a palavra no fim da linha (livro real
      // hifeniza; sem isso a coluna justificada abre buracos).
      let placedWord = false;
      const code = langCode(options.language);
      if (options.hyphenate !== false && code) {
        const points = hyphenationPoints(word, code);
        for (const point of [...points].reverse()) {
          const head = `${line} ${word.slice(0, point)}-`;
          if (measure(head) <= maxWidth) {
            lines.push(head);
            line = word.slice(point);
            placedWord = true;
            break;
          }
        }
      }
      if (!placedWord) { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
  }
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}
// Maior fonte (entre min e max) cujas linhas cabem em maxLines.
export function fitFontSize(text, { maxWidth, maxLines, measure, max = 11, min = 8.5, step = 0.5 }) {
  for (let size = max; size >= min; size -= step) {
    const lines = wrapLines(text, maxWidth, t => measure(t, size));
    if (lines.length <= maxLines) return { size, lines, fits: true };
  }
  const lines = wrapLines(text, maxWidth, t => measure(t, min));
  return { size: min, lines, fits: lines.length <= maxLines };
}

// ---------- Markdown -> blocos ----------
// Negrito/itálico inline (**forte**, *leve*, ***ambos***) FICAM no
// texto do bloco: layout/PDF e exportadores interpretam via
// parseInlineRuns. stripInline só p/ texto puro (TXT, cabeçalho).
// Marcador de caixa lateral da IA/original -> linhas '>' (bloco box).
// 1.1.151: [Início/Fim da Caixa de Texto] imprimia. 1.1.172:
// [Begin/End Sidebar] imprimia. 1.1.174 (Anthropic): marcador
// traduzido [Início/Fim da Barra Lateral] e [Caixa de Texto
// Lateral] imprimia, **[Begin Sidebar]** deixava '**' lixo,
// [Begin Sidebar: Tip] e [Sidebar Begin] não casavam, e início
// sem fim na fronteira de página/parte deixava as linhas soltas
// (o regex antigo só convertia par fechado e apagava o órfão).
// Regra de fronteira: trecho antes de um fim órfão é continuação
// da caixa da página/parte anterior; trecho depois de um início
// órfão é caixa até o fim deste trecho. Título após ':'/'-'
// vira 1ª linha da caixa, nunca some nem imprime como marcador.
export function normalizeSidebarMarkers(markdown = '') {
  const NOUN = String.raw`(?:barra\s+lateral|caixa(?:\s+de\s+texto(?:\s+lateral)?|\s+lateral(?:\s+de\s+texto)?)?|side[\s-]*bar|text[\s-]*box)`;
  const START = String.raw`(?:in[íi]cio|inicia|come[çc]o|come[çc]a|abertura|starts|start|beginning|begins|begin)`;
  const END = String.raw`(?:fim|final|fechamento|termina|encerra|ending|ends|end|close)`;
  const PREP = String.raw`(?:\s+(?:da|de|do|das|dos|of(?:\s+the)?))?`;
  const marker = new RegExp(
    String.raw`(?:^[ \t]{0,3}(?:#{1,6}[ \t]+|>[ \t]*))?` +
    String.raw`(?:\*\*|__|\*|_)?[ \t]*\[[ \t]*(?:\*\*|__)?[ \t]*(?:` +
    String.raw`(?<startVerb>${START})(?:${PREP}\s+)?${NOUN}|` +
    String.raw`(?<endVerb>${END})(?:${PREP}\s+)?${NOUN}|` +
    String.raw`${NOUN}(?:[ \t]*[:\-–—][ \t]*(?<nounVerb>${START}|${END})|\s+(?<nounVerb2>${START}|${END}))?` +
    String.raw`)(?:[ \t]*[:\-–—][ \t]*(?<title>[^\]\n]+?))?[ \t]*(?:\*\*|__)?[ \t]*\][ \t]*(?:\*\*|__|\*|_)?`,
    'gim');
  const src = String(markdown ?? '');
  const matches = [...src.matchAll(marker)];
  if (!matches.length) return src;
  const kindOf = m => {
    const g = m.groups || {};
    if (g.startVerb) return 'start';
    if (g.endVerb) return 'end';
    const verb = g.nounVerb || g.nounVerb2 || '';
    return new RegExp('^' + END + '$', 'i').test(verb) ? 'end' : 'start';
  };
  const parts = [];
  let closedSinceEmit = false;
  const emit = (segment, boxed) => {
    const text = String(segment || '').trim();
    if (!text) return;
    // Caixa fechada e outra aberta sem texto entre = duas caixas;
    // início repetido sem fim entre = continuação, uma caixa só.
    parts.push({ boxed, separate: closedSinceEmit, text: boxed
      ? text.split('\n').map(l => {
          const t = l.trim();
          return t ? (/^>/.test(t) ? t : '> ' + t) : '>';
        }).join('\n')
      : text });
    closedSinceEmit = false;
  };
  // 1º marcador é fim => este trecho já abre dentro da caixa.
  let inBox = kindOf(matches[0]) === 'end';
  let last = 0, pendingTitle = '';
  for (const m of matches) {
    const segment = src.slice(last, m.index);
    emit(pendingTitle ? '**' + pendingTitle + '**' + (segment.trim() ? '\n' + segment.trim() : '') : segment, inBox);
    pendingTitle = '';
    if (kindOf(m) === 'start') {
      inBox = true;
      pendingTitle = String(m.groups?.title || '')
        .replace(/\*\*|__/g, '').trim();
    } else { inBox = false; closedSinceEmit = true; }
    last = m.index + m[0].length;
  }
  const tail = src.slice(last);
  emit(pendingTitle ? '**' + pendingTitle + '**' + (tail.trim() ? '\n' + tail.trim() : '') : tail, inBox);
  return parts.reduce((out, part, i) =>
    i === 0 ? part.text
      : out + (part.boxed && parts[i - 1].boxed && !part.separate ? '\n' : '\n\n') + part.text, '');
}
export function parseMarkdownBlocks(markdown = '') {
  const blocks = [];
  const boxed = normalizeSidebarMarkers(markdown);
  const lines = cleanOcrNoiseText(boxed.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<<<\s*\/?\s*(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)\s*>>>/gi, '')
    .replace(/[‹<]\/?(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)[›>]/gi, ''))
    .split('\n').map(deslugTitleLine);
  let paragraph = [], table = [], list = [], boxLines = [], noteCount = 0;
  // 1.1.132 campo (print 2D20 SRD): mobília da página original vinha
  // traduzida dentro do corpo ("1 22 Page of" no fim) e nota
  // [N. do T.: ...] ficava no meio do parágrafo. Mobília sai (o
  // rodapé do PDF é "Página X de Y"); nota vira nota de rodapé da
  // página com marcador sobrescrito no lugar — nada some, nada
  // inventado fica no corpo.
  const FURNITURE = /^(?:page|p[áa]gina)\s+\d+\s+(?:of|de)\s+\d+$|^\d+\s+\d+\s+page\s+of$|^\d+\s*\/\s*\d+$/i;
  const stripRunningHeader = text => {
    // Cabeçalho corrido colado no 1º parágrafo (autor título data):
    // só no começo, prefixo curto sem frase, terminando em data.
    const m = String(text).match(/^([^.!?]{0,90}?\b(?:\d{1,2}\s+de\s+\p{L}+\s+de\s+\d{4}|\d{1,2}\s+\p{L}+\s+\d{4}|\p{L}+\s+\d{1,2},?\s+\d{4}))\s+(?=\p{Lu})/u);
    return m && !blocks.length ? String(text).slice(m[0].length).trim() : text;
  };
  const stripFurniture = text => stripRunningHeader(String(text))
    .replace(/\s+\d+\s+\d+\s+page\s+of\s*$/i, '')
    .replace(/\s+(?:page|p[áa]gina)\s+\d+\s+(?:of|de)\s+\d+\s*$/i, '')
    .trim();
  const extractNotes = text => {
    // D2 auditoria: colchete aninhado não quebra; espaço antes de
    // ! ? : ; fica (francês) — só colapsa espaço duplo.
    const src = String(text), notes = []; let clean = '', i = 0;
    const open = /\[N\.\s*do\s*T\.:\s*/gi; let m;
    while ((m = open.exec(src))) {
      let depth = 1, j = open.lastIndex;
      for (; j < src.length && depth; j++) { if (src[j] === '[') depth++; else if (src[j] === ']') depth--; }
      if (depth) break;
      clean += src.slice(i, m.index);
      notes.push(src.slice(open.lastIndex, j - 1).trim());
      clean += [...String(noteCount + notes.length)].map(d => SUPERSCRIPT[d]).join('');
      i = j; open.lastIndex = j;
    }
    clean += src.slice(i);
    return { clean: clean.replace(/ {2,}/g, ' ').trim(), notes };
  };
  const pushWithNotes = (type, text, extra = {}) => {
    const { clean, notes } = extractNotes(text);
    if (clean) blocks.push(textBlock(type, clean, extra));
    for (const note of notes) blocks.push(textBlock('footnote', `[N. do T.: ${note}]`, { note: String(++noteCount) }));
  };
  const flush = () => {
    if (paragraph.length) {
      const { clean, notes } = extractNotes(stripFurniture(paragraph.join(' ')));
      if (clean) blocks.push(textBlock('paragraph', clean));
      for (const note of notes) blocks.push(textBlock('footnote', `[N. do T.: ${note}]`, { note: String(++noteCount) }));
    }
    if (table.length) {
      const notes = [];
      const rows = table.map(cells => cells.map(c => { const r = extractNotes(c); notes.push(...r.notes); return r.clean; }));
      blocks.push(textBlock('table', rows.map(r => r.join('   ')).join('\n'), { rows }));
      for (const note of notes) blocks.push(textBlock('footnote', `[N. do T.: ${note}]`, { note: String(++noteCount) }));
    }
    if (list.length) pushWithNotes('list', list.join('\n'));
    if (boxLines.length) pushWithNotes('box', boxLines.join('\n'));
    paragraph = []; table = []; list = []; boxLines = [];
  };
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li];
    const line = raw.trim().replace(/\[\^(\d+)\](?!:)/g,
      (_, n) => [...n].map(d => SUPERSCRIPT[d]).join(''));
    if (FURNITURE.test(line)) { flush(); continue; }
    // Título sem #: linha curta sozinha (antes/depois em branco ou
    // título), sem ponto final, caixa de título — vira título, não
    // parágrafo colado no texto seguinte.
    const prevTrim = li > 0 ? lines[li - 1].trim() : '';
    const prevBlank = li === 0 || !prevTrim || /^#{1,6}\s/.test(prevTrim) || /[.!?"”]$/.test(prevTrim);
    const nextLine = (lines[li + 1] || '').trim();
    const nextBlank = li === lines.length - 1 || !nextLine;
    // 1.1.135: subtítulo colado logo antes de parágrafo longo (sem
    // linha vazia) também é título; caixa Unicode (cirílico etc.).
    const nextIsLongPara = nextLine.length >= 60 && !/^(?:[-*]|\d+[.)]|>|#{1,6}\s|\|)/.test(nextLine);
    const titleWords = line.split(/\s+/);
    const titleCase = titleWords.length >= 1 && titleWords.length <= 7 && line.length <= 64
      && !/[.!?;:,]$/.test(line) && /\p{L}/u.test(line)
      && titleWords.every(w => /^[\p{Lu}0-9]/u.test(w)
        || /^(de|da|do|das|dos|e|em|a|o|as|os|um|uma|uns|umas|para|com|por|sem|sobre|entre|no|na|nos|nas|ao|aos|à|às|the|of|and|in|on|for|та|і|й|в|у|з|із|до|для|про|або|що|и|в|на|с|к|о)$/iu.test(w));
    if (!table.length && !list.length && prevBlank && (nextIsLongPara || (nextBlank && !prevTrim)) && titleCase
        && (blocks.length || paragraph.length) && !/^(cap[íi]tulo|chapter|розділ)(?![\p{L}])/iu.test(line)) {
      flush(); pushWithNotes('heading', line, { level: 2 }); continue;
    }
    // Cerca de código/markdown (```markdown da IA) não é texto do
    // livro: linha só de cerca nunca imprime (ticket #33); o
    // conteúdo entre cercas segue como parágrafo.
    if (/^(```|~~~)[\w-]*$/.test(line)) { flush(); continue; }
    const heading = line.match(/^(#{1,6})\s+(.+)/);
    if (heading) { flush(); pushWithNotes('heading', heading[2].trim(), { level: heading[1].length }); continue; }
    if (/^\|.*\|$/.test(line)) {
      const cells = line.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      // D3: separador só depois do cabeçalho; | - | - | sozinho é dado.
      if (table.length && cells.every(c => /^:?-{1,}:?$/.test(c))) continue;
      if (paragraph.length || list.length) flush();
      table.push(cells); // célula vazia preservada (coluna não desloca)
      continue;
    }
    const footnote = line.match(/^\[\^(\d+)\]:\s*(.+)/);
    if (footnote) { flush(); blocks.push(textBlock('footnote', footnote[2].trim(), { note: footnote[1] })); continue; }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      if (paragraph.length || table.length || list.length) flush();
      // Linhas > seguidas = UMA caixa (parágrafo interno em branco);
      // antes cada linha era bloco box com respiro e borda própria.
      boxLines.push(quote[1].trim());
      continue;
    }
    const item = line.match(/^[-*]\s+(.+)/) || line.match(/^\d+[.)]\s+(.+)/);
    if (item) {
      if (paragraph.length || table.length) flush();
      list.push(`• ${item[1].trim()}`);
      continue;
    }
    if (!line) { flush(); continue; }
    if (table.length || list.length || boxLines.length) flush();
    paragraph.push(line);
  }
  flush();
  // 1.1.175 página de título: autor/título curto repetido nos
  // primeiros blocos (topo pequeno + título + autor grande) é
  // duplicata de extração/tradução, não refrão do livro. Só bloco
  // curto sem frase, perto do início e perto do gêmeo; fica o
  // título (heading) quando um dos dois é heading, senão o 1º.
  const normShort = b => String(b.text || '').replace(/\*\*|\*/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const drop = new Set();
  for (let i = 0; i < Math.min(blocks.length, 4); i++) {
    if (drop.has(i)) continue;
    const a = blocks[i], ka = normShort(a);
    if (!ka || ka.length > 48 || ka.split(' ').length > 6
      || /[.!?;:]/.test(a.text) || a.type === 'table' || a.type === 'box') continue;
    for (let j = i + 1; j < Math.min(blocks.length, 4); j++) {
      if (normShort(blocks[j]) !== ka) continue;
      drop.add(blocks[j].type === 'heading' && a.type !== 'heading' ? i : j);
      break;
    }
  }
  return blocks.filter((_, i) => !drop.has(i));
}
const SUPERSCRIPT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
// **forte**, *leve*, ***ambos*** (aninhado incluso), `código`, link e
// nota [^n] -> trechos {text, bold, italic, code}. Marcador solto ou
// com espaço na borda (2 * 3) fica literal, não vira estilo.
export function parseInlineRuns(text = '', base = {}) {
  const src = String(text)
    .replace(/\[\^(\d+)\]/g, (_, n) => [...n].map(d => SUPERSCRIPT[d]).join(''))
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  const runs = [];
  const push = (txt, style = {}) => {
    if (!txt) return;
    const run = { text: txt, bold: !!(base.bold || style.bold),
      italic: !!(base.italic || style.italic), code: !!(base.code || style.code) };
    const last = runs[runs.length - 1];
    if (last && last.bold === run.bold && last.italic === run.italic && last.code === run.code) last.text += txt;
    else runs.push(run);
  };
  const pattern = /\\\*|\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*|\*\*(?=\S)(.+?)(?<=\S)\*\*|\*(?=\S)([^*\n]+?)(?<=\S)\*|`([^`\n]+)`/gs;
  let lastIndex = 0, match;
  while ((match = pattern.exec(src))) {
    push(src.slice(lastIndex, match.index));
    if (match[0] === '\\*') push('*');
    else if (match[1] != null) runs.push(...parseInlineRuns(match[1], { ...base, bold: true, italic: true }));
    else if (match[2] != null) runs.push(...parseInlineRuns(match[2], { ...base, bold: true }));
    else if (match[3] != null) runs.push(...parseInlineRuns(match[3], { ...base, italic: true }));
    else if (match[4] != null) push(match[4], { code: true });
    lastIndex = match.index + match[0].length;
  }
  push(src.slice(lastIndex));
  // Re-mescla vizinhos iguais vindos da recursão.
  return runs.reduce((out, run) => {
    const last = out[out.length - 1];
    if (last && last.bold === run.bold && last.italic === run.italic && last.code === run.code) last.text += run.text;
    else out.push({ ...run });
    return out;
  }, []);
}
export const inlinePlainText = (text = '') => parseInlineRuns(text).map(r => r.text).join('');
export function stripInline(text = '') {
  return inlinePlainText(text).trim();
}
// Quebra trechos estilizados em linhas medindo cada trecho na sua fonte
// (negrito é mais largo: medir no regular estouraria a coluna).
// measureRun(text, run) -> largura. widthForLine(i) permite capitular.
export function wrapInlineRuns(runs, widthForLine, measureRun, options = {}) {
  const widthOf = typeof widthForLine === 'function' ? widthForLine : () => widthForLine;
  // Palavras = fragmentos estilizados sem espaço entre si.
  const paragraphs = [[]];
  let word = null, pendingSpace = null;
  const flushWord = () => { if (word) { paragraphs[paragraphs.length - 1].push(word); word = null; } };
  for (const run of runs) {
    for (const part of run.text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        flushWord();
        if (part.includes('\n')) { paragraphs.push([]); pendingSpace = null; }
        else pendingSpace = { bold: run.bold, italic: run.italic, code: run.code };
      } else {
        if (!word) word = { fragments: [], spaceBefore: pendingSpace };
        word.fragments.push({ text: part, bold: run.bold, italic: run.italic, code: run.code });
        pendingSpace = null;
      }
    }
  }
  flushWord();
  const wordPlain = w => w.fragments.map(f => f.text).join('');
  // Largura da palavra/espaço não muda dentro da quebra: sem cache,
  // palavra que não coube era medida 2-3x (extra, hifenização, nova
  // linha) e o espaço era medido por palavra do livro inteiro.
  const wordWidth = w => w._width ??= w.fragments.reduce((n, f) => n + measureRun(f.text, f), 0);
  const spaceCache = new Map();
  const spaceWidth = style => {
    const key = `${style?.bold ? 1 : 0}${style?.italic ? 1 : 0}${style?.code ? 1 : 0}`;
    if (!spaceCache.has(key)) spaceCache.set(key, measureRun(' ', style || { bold: false, italic: false }));
    return spaceCache.get(key);
  };
  const hyphenCode = langCode(options.language);
  const lineRuns = words => {
    const out = [];
    words.forEach((w, i) => {
      if (i) out.push({ text: ' ', ...(w.spaceBefore || { bold: false, italic: false, code: false }) });
      out.push(...w.fragments.map(f => ({ ...f })));
    });
    return out.reduce((acc, run) => {
      const last = acc[acc.length - 1];
      if (last && last.bold === run.bold && last.italic === run.italic && last.code === run.code) last.text += run.text;
      else acc.push({ ...run });
      return acc;
    }, []);
  };
  const splitWord = (w, point) => {
    const head = [], tail = []; let seen = 0;
    for (const f of w.fragments) {
      if (seen + f.text.length <= point) head.push({ ...f });
      else if (seen >= point) tail.push({ ...f });
      else {
        head.push({ ...f, text: f.text.slice(0, point - seen) });
        tail.push({ ...f, text: f.text.slice(point - seen) });
      }
      seen += f.text.length;
    }
    return [{ fragments: head, spaceBefore: w.spaceBefore }, { fragments: tail, spaceBefore: null }];
  };
  const lines = [];
  for (const words of paragraphs) {
    if (!words.length) continue;
    let current = [], currentWidth = 0;
    const pushLine = ws => {
      const rs = lineRuns(ws);
      lines.push({ text: rs.map(r => r.text).join(''), runs: rs });
    };
    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi];
      const extra = current.length ? spaceWidth(w.spaceBefore) + wordWidth(w) : wordWidth(w);
      if (!current.length || currentWidth + extra <= widthOf(lines.length)) {
        current.push(w); currentWidth += extra; continue;
      }
      // Não coube: hifeniza a palavra no fim da linha, como wrapLines.
      let placed = false;
      const code = hyphenCode;
      if (options.hyphenate !== false && code) {
        const points = hyphenationPoints(wordPlain(w), code);
        for (const point of [...points].reverse()) {
          const [head, tail] = splitWord(w, point);
          const headWidth = wordWidth(head) + measureRun('-', head.fragments[head.fragments.length - 1] || {});
          if (currentWidth + spaceWidth(w.spaceBefore) + headWidth <= widthOf(lines.length)) {
            head.fragments.push({ ...(head.fragments[head.fragments.length - 1] || { bold: false, italic: false }), text: '-' });
            pushLine([...current, head]);
            current = [tail]; currentWidth = wordWidth(tail);
            placed = true; break;
          }
        }
      }
      if (!placed) { pushLine(current); current = [w]; currentWidth = wordWidth(w); }
    }
    if (current.length) pushLine(current);
  }
  return lines;
}

// ---------- colunas a partir da geometria original ----------
// items: [{x, y, width, height, text}] em pontos, origem canto superior.
// Detecta 1/2/3 colunas pelo vão vertical mais vazio no meio da página.
export function detectColumns(items = [], pageWidth = 595, pageHeight = 842) {
  const usable = items.filter(i => i.text?.trim() && i.width > 0 && !isBarcodeNoise(i.text));
  if (usable.length < 8) return 1;
  // 1.1.175 contracapa: texto largo de orelha/contracapa + código de
  // barras/preço à direita fingia 2 colunas e a leitura por coluna
  // embaralhava as frases. Maioria de linhas largas = 1 coluna.
  if (usable.filter(i => i.width > pageWidth * 0.58).length > usable.length * 0.55) return 1;
  // 1.1.134: cabeçalho/rodapé extremos fora da conta — título largo ou
  // número da folha cruzando o meio não derruba página de 2 colunas.
  const body = usable.filter(i => !Number.isFinite(i.y)
    || (i.y > pageHeight * 0.06 && i.y < pageHeight * 0.93));
  const pool = body.length >= 8 ? body : usable;
  const mid = pageWidth / 2;
  const crossing = pool.filter(i =>
    i.x < mid - 12 && i.x + i.width > mid + 12 && i.width < pageWidth * 0.65).length;
  const left = pool.filter(i => i.x + i.width <= mid + 12).length;
  const right = pool.filter(i => i.x >= mid - 12).length;
  // 1.1.151 campo 2D20: item largo cruzando o meio derrubava a
  // detecção p/ 1 coluna; início de linha agrupado à esquerda e
  // logo após o meio prova 2 colunas mesmo com width exagerado.
  const leftStarts = pool.filter(i => i.x < mid - 40).length;
  const rightStarts = pool.filter(i => i.x >= mid - 20 && i.x < mid + pageWidth * 0.14).length;
  const twoColStarts = leftStarts >= pool.length * 0.25 && rightStarts >= pool.length * 0.2;
  if ((left >= 4 && right >= 4 && crossing / pool.length < 0.25) || twoColStarts) {
    const thirds = [pageWidth / 3, (2 * pageWidth) / 3];
    const crossThird = thirds.map(t =>
      pool.filter(i => i.x < t - 10 && i.x + i.width > t + 10 && i.width < pageWidth * 0.65).length);
    const bands = [0, 1, 2].map(b => pool.filter(i => {
      const cx = i.x + i.width / 2;
      return cx >= (b * pageWidth) / 3 && cx < ((b + 1) * pageWidth) / 3;
    }).length);
    if (bands.every(n => n >= 4) && crossThird.every(n => n / pool.length < 0.2)) return 3;
    return 2;
  }
  return 1;
}
// Agrupa itens de texto do PDF em linhas na ordem de leitura por coluna.
// Item largo (título de capítulo) vem primeiro, antes das colunas.
export function itemsToText(items = [], pageWidth = 595, pageHeight = 842) {
  // Mobília (cabeçalho corrido/rodapé) fora do corpo: faixa extrema
  // só sai se há corpo fora dela — título de capítulo no topo fica
  // quando é o conteúdo da página. Antes o cabeçalho traduzia
  // colado no 1º parágrafo (campo 2D20 p.5-6).
  const withText = items.filter(i => i.text?.trim() && !isBarcodeNoise(i.text));
  const heights = withText.map(i => i.height || i.fontSize || 0).filter(Boolean).sort((a, b) => a - b);
  const medianH = heights.length ? heights[Math.floor(heights.length / 2)] : 0;
  const isBody = i => !Number.isFinite(i.y)
    || (i.y >= pageHeight * 0.055 && i.y <= pageHeight * 0.93)
    // Título de capítulo no topo (fonte maior que o corpo) fica.
    || (medianH && (i.height || i.fontSize || 0) > medianH * 1.25);
  const bodyItems = withText.filter(isBody);
  const bandItems = withText.filter(i => !isBody(i));
  // Só é mobília se separada do corpo por vão: texto corrido que
  // começa no topo da folha não perde as primeiras linhas.
  const topBand = bandItems.filter(i => i.y < pageHeight * 0.055);
  const bottomBand = bandItems.filter(i => i.y > pageHeight * 0.93);
  const bodyTop = bodyItems.length ? Math.min(...bodyItems.map(i => i.y || 0)) : 0;
  const bodyBottom = bodyItems.length ? Math.max(...bodyItems.map(i => (i.y || 0) + (i.height || 0))) : pageHeight;
  const dropTop = topBand.length && Math.max(...topBand.map(i => i.y + (i.height || 0))) < bodyTop - 14;
  const dropBottom = bottomBand.length && Math.min(...bottomBand.map(i => i.y)) > bodyBottom + 14;
  if (bodyItems.length >= 4 && (dropTop || dropBottom))
    items = withText.filter(i => !(dropTop && topBand.includes(i)) && !(dropBottom && bottomBand.includes(i)));
  const columns = detectColumns(items, pageWidth, pageHeight);
  const isWide = item => columns > 1 && item.width > pageWidth * 0.58;
  const colOf = item => isWide(item) ? -1
    : Math.min(columns - 1, Math.max(0, Math.floor(((item.x + item.width / 2) / pageWidth) * columns)));
  // 1.1.175: item largo entra na posição vertical dele (segmento
  // entre colunas), não sempre primeiro — autor/título largo no pé
  // da página não pula pra frente do corpo nem embaralha blocos.
  const pool = [...items].filter(i => i.text?.trim() && !isBarcodeNoise(i.text));
  const wideYs = pool.filter(isWide).map(i => i.y).sort((a, b) => a - b);
  const segmentOf = item => isWide(item)
    ? wideYs.indexOf(item.y) + 0.5
    : wideYs.filter(y => y < item.y - Math.max(3, (item.height || 10) * 0.6)).length;
  const sorted = pool.sort((a, b) =>
    segmentOf(a) - segmentOf(b) || colOf(a) - colOf(b) || a.y - b.y || a.x - b.x);
  const lines = [];
  for (const item of sorted) {
    const col = colOf(item);
    const last = lines[lines.length - 1];
    // Mesmo y mas longe em x = outro bloco (preço/autor ao lado),
    // não continua a linha do corpo.
    if (last && last.column === col && Math.abs(last.y - item.y) < Math.max(3, item.height * 0.6)
      && item.x <= last.xEnd + 48) {
      last.text += ` ${item.text.trim()}`;
      last.xEnd = Math.max(last.xEnd, item.x + (item.width || 0));
    } else lines.push({ column: col, y: item.y, xEnd: item.x + (item.width || 0), text: item.text.trim() });
  }
  // NFC na extração: PDF tonal (iorubá) vem decomposto (e + ponto
  // subscrito + acento) e sem compor o glossário não casa.
  return { columns, text: lines.map(l => l.text).join('\n').replace(/[ \t]+/g, ' ').trim().normalize('NFC') };
}

// ---------- layout de página de livro ----------
// measure(text, size, bold, italic) -> largura. Retorna linhas
// posicionadas (x, y a partir do topo), fonte usada, se coube na
// página original e o excedente (overflow) p/ refluir p/ continuação
// sem encolher abaixo da fonte mínima. Arte vira exclusão: linhas não
// são desenhadas por cima das imagens recolocadas.
const BLOCK_STYLE = {
  heading: { scale: 1.45, bold: true, spaceBefore: 0.9, spaceAfter: 0.45 },
  paragraph: { scale: 1, bold: false, spaceBefore: 0, spaceAfter: 0.55 },
  list: { scale: 1, bold: false, spaceBefore: 0, spaceAfter: 0.4 },
  table: { scale: 0.88, bold: false, spaceBefore: 0.3, spaceAfter: 0.6 },
  box: { scale: 0.95, bold: false, spaceBefore: 0.4, spaceAfter: 0.6 }
};
const size0 = page => page.maxFont ?? 10.5;
export function layoutBookPage(page, measure, options = {}) {
  const print = normalizePrintOptions(options);
  // Ticket #32: geometria guardada de scan/OCR pode vir em outra
  // escala (margem maior que a página) — margem/top/colunas fora do
  // são caíam com o texto fora da folha e o PDF saía em branco.
  // Margem detectada é dica, nunca verdade acima da página.
  const sane = (v, lo, hi, fallback) => Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, v)) : fallback;
  const margin = sane(options.margin ?? page.margin ?? page.marginX,
    24, Math.max(24, page.width * 0.16), Math.max(30, page.width * 0.07));
  const gutter = sane(options.gutter ?? 20, 0, 60, 20);
  const columns = Math.min(3, Math.max(1,
    Math.round(page.columns || options.columns || 2) || 2));
  const language0 = options.language || page.language || 'português';
  const pageIndex = options.pageIndex ?? (options.pageNumber ? options.pageNumber - 1
    : page.number ? page.number - 1 : 0);
  const margins = mirroredPageMargins({ width: page.width, margin, pageIndex,
    spineGutter: print.spineGutter, mirrored: print.mirroredMargins, rtl: isRtlLanguage(language0) });
  const marginLeft = margins.left, marginRight = margins.right;
  const columnWidth = Math.max(60,
    (page.width - marginLeft - marginRight - gutter * (columns - 1)) / columns);
  // Topo detectado do scan pode vir gigante (18% da folha) e a
  // primeira página parece branca na tela: teto de 72pt/12%.
  const top = sane(page.marginY ?? margin, 24,
    Math.min(72, Math.max(24, page.height * 0.12)), margin);
  const keepTranslatorNotes = !!(options.swornPageNumbers || options.includeTranslatorNotes);
  const footnotes = page.blocks.filter(b => b.type === 'footnote'
    && (keepTranslatorNotes || !/^\[N\. do T\.:/.test(String(b.text || ''))));
  const footnoteSpace = footnotes.length ? 16 + footnotes.reduce((n,f)=>n+Math.min(3,Math.max(1,Math.ceil(String(f.text||'').length/95)))*size0(page)*1.5,0) : 0;
  const bottom = page.height - margin - 14 - footnoteSpace;
  const language = options.language || page.language || 'português';
  const rtl = isRtlLanguage(language);
  // Arte de fundo (capa/contracapa/ilustração de página inteira) NÃO exclui
  // texto: livro real escreve sobre ela. Só arte parcial desvia a coluna.
  // 1.1.138 encaixe por caixa: só bloco de texto com retângulo
  // original explícito (block.box/rect, futuro VLM); sem caixa
  // mantém fluxo atual, nunca inventa retângulo (scan/D6).
  const boxOf = b => {
    const r = b?.box || b?.rect;
    return r && r.width > 20 && r.height > 12 && Number.isFinite(r.x) && Number.isFinite(r.y)
      && b.type !== 'table' && String(b.text || '').trim() ? r : null;
  };
  const boxedBlocks = page.blocks.filter(b => b.type !== 'footnote' && boxOf(b));
  const flowBlocks = page.blocks.filter(b => b.type !== 'footnote' && !boxOf(b));
  const fitBoxBlock = (block, box) => {
    const style = BLOCK_STYLE[block.type] || BLOCK_STYLE.paragraph;
    // LIC-281: caixa reconstruída manda no teto da fonte — título
    // não infla 1.45x nem corpo passa da altura da linha original.
    // LIC-295 (ZIP49): com box.fontSize o teto é a linha original,
    // não o corpo (10.5) — título de faixa saía miúdo no remendo.
    const startFont = Math.min(
      box.fontSize ? box.fontSize / style.scale
        : (options.maxFont ?? page.maxFont ?? 10.5),
      block.fontSize || Infinity) * style.scale;
    const minBoxFont = print.minFontSize; // LIC-273: caixa não vira papinha (fonte miúda); excedente reflui
    const runs = parseInlineRuns(block.text || '');
    const innerW = Math.max(24, box.width - 6);
    let chosen = null;
    for (let s = Math.max(minBoxFont, startFont); s >= minBoxFont - 0.01; s = Math.round((s - 0.5) * 10) / 10) {
      const sz = Math.max(minBoxFont, s);
      // LIC-281: caixa reconstruída não hifeniza palavra comum
      // (print: fec-hada/ta-manho) — quebra na palavra, encolhe a
      // fonte ou reflui o excedente, nunca parte a palavra.
      const lines = wrapInlineRuns(runs, innerW,
        (t, run) => measure(t, sz, style.bold || run.bold, style.italic || run.italic || block.type === 'box'),
        { language, hyphenate: false });
      for (const lead of [1.28, 1.18, 1.12]) {
        if (lines.length * sz * lead <= box.height - 2) { chosen = { size: sz, lead, lines, fits: true }; break; }
      }
      if (chosen) break;
      if (sz <= minBoxFont) {
        const lead = 1.12, cap = Math.max(1, Math.floor((box.height - 2) / (sz * lead)));
        chosen = { size: sz, lead, lines: lines.slice(0, cap), fits: false,
          overflowLines: lines.slice(cap) };
        break;
      }
    }
    const toLine = (line, i) => ({
      text: line.text,
      runs: line.runs.map(r => ({ ...r, bold: r.bold || style.bold, italic: r.italic || block.type === 'box' })),
      size: chosen.size, bold: style.bold, wide: false, type: block.type, level: block.level,
      width: innerW, x: box.x + 3, y: box.y + 2 + i * chosen.size * chosen.lead,
      justify: false, indent: 0, dropCap: null, rtl, boxFitted: true,
      color: box.textColor || null // LIC-281: título branco na faixa
    });
    const placedBox = (chosen?.lines || []).map(toLine);
    // LIC-227: excedente da caixa nunca é cortado em silêncio — as
    // linhas voltam p/ o overflow da página e refluem p/ a
    // continuação (ou o preflight barra como erro sem reflow).
    const overflowBox = (chosen?.overflowLines || []).map(toLine);
    return { placedBox, overflowBox, fits: !!chosen?.fits, size: chosen?.size || minBoxFont,
      overflowCount: overflowBox.length };
  };
  const boxedPlaced = [];
  const boxOverflowLines = [];
  const boxStats = { boxed: boxedBlocks.length, fitted: 0, overflowed: 0, overflowLines: 0, minFontUsed: null };
  const boxExclusions = [];
  for (const bb of boxedBlocks) {
    const r = boxOf(bb), res = fitBoxBlock(bb, r);
    boxedPlaced.push(...res.placedBox);
    boxOverflowLines.push(...res.overflowBox);
    if (res.fits) boxStats.fitted++;
    else { boxStats.overflowed++; boxStats.overflowLines += res.overflowCount; }
    boxStats.minFontUsed = boxStats.minFontUsed == null ? res.size : Math.min(boxStats.minFontUsed, res.size);
    boxExclusions.push({ x: r.x, y: r.y, width: r.width, height: r.height });
  }
  const isBackground = img => img.width * img.height > page.width * page.height * 0.55;
  const exclusions = [...(page.images || []).filter(img => img.width > 40 && img.height > 40 && !isBackground(img)), ...(page.figures || []).filter(f => f.width > 40 && f.height > 40), ...boxExclusions];
  // Fundo de página inteira em miolo (textura) não é capa: capa é arte
  // grande com pouco texto original (ou declarada).
  const cover = (page.images || []).some(isBackground)
    && (page.cover || (page.originalItems || []).length < 25);
  const blocked = (x, y, w, h) => exclusions.some(img =>
    x < img.x + img.width && x + w > img.x && y < img.y + img.height && y + h > img.y);
  // 1.1.134: colocação por coluna com altura real da linha (título
  // 1.45x não usa o passo do corpo) e título largo sincronizado:
  // ocupa a largura toda e as colunas recomeçam abaixo dele, sem
  // colidir com a coluna 2 nem com arte dela. Título largo no meio
  // da página (coluna 2 já começada) reflui p/ continuação.
  const placeInColumns = (lines, baseSize) => {
    const colY = Array(columns).fill(top);
    const out = [];
    let colIdx = 0;
    const stepOf = line => !line.text
      ? Math.max(2, line.size)
      : Math.max(baseSize * 1.38, line.size * 1.28);
    const skipBlocked = (x, y, w, h) => {
      let cur = y;
      while (cur + h <= bottom && blocked(x, cur, w, h)) cur += Math.max(6, baseSize * 0.7);
      return cur;
    };
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const step = stepOf(line);
      if (!line.text && line.type !== 'rule' && colY[colIdx] <= top + 0.5 && colIdx === 0) continue;
      if (line.wide && columns > 1) {
        if (colIdx > 0) return { fits: false, placed: out, cutIndex: idx };
        const y = skipBlocked(marginLeft, Math.max(...colY), line.width, step);
        if (y + step > bottom) return { fits: false, placed: out, cutIndex: idx };
        out.push({ ...line, x: marginLeft, y });
        colY.fill(y + step);
        colIdx = 0;
        continue;
      }
      let ok = false;
      while (colIdx < columns) {
        const col = rtl ? columns - 1 - colIdx : colIdx;
        const x = marginLeft + col * (columnWidth + gutter);
        const y = skipBlocked(x, colY[colIdx], columnWidth, step);
        if (y + step <= bottom) {
          out.push({ ...line, x, y });
          colY[colIdx] = y + step;
          ok = true;
          break;
        }
        colIdx++;
      }
      if (!ok) return { fits: false, placed: out, cutIndex: idx };
    }
    return { fits: true, placed: out, cutIndex: lines.length };
  };
  // Larguras de coluna da tabela: as do original quando detectadas
  // (block.columnWidths, frações), senão proporcionais ao conteúdo.
  const tableWidths = (block, totalWidth) => {
    const cols = Math.max(1, ...block.rows.map(r => r.length));
    let fractions = block.columnWidths?.length === cols ? block.columnWidths : null;
    if (!fractions) {
      const weights = Array.from({ length: cols }, (_, c) =>
        Math.max(3, ...block.rows.map(r => Math.min(28, (r[c] || '').length))));
      const sum = weights.reduce((a, b) => a + b, 0);
      fractions = weights.map(w => w / sum);
    }
    const sum = fractions.reduce((a, b) => a + b, 0);
    return fractions.map(f => Math.max(24, (f / sum) * totalWidth));
  };
  const expand = size => {
    const out = [];
    let afterHeading = false;
    for (const block of flowBlocks) {
      const style = BLOCK_STYLE[block.type] || BLOCK_STYLE.paragraph;
      // Escala de bloco (tabela/caixa) também respeita o mínimo legível.
      const blockSize = Math.max(print.minFontSize,
        size * style.scale * (block.type === 'heading' && block.level > 1 ? 0.85 : 1));
      if (style.spaceBefore && out.length) out.push({ text: '', size: blockSize * style.spaceBefore, bold: false });
      const width = block.type === 'heading' && columns > 1 && block.level === 1
        ? page.width - marginLeft - marginRight : columnWidth;
      if (block.type === 'table' && block.rows?.length) {
        const widths = tableWidths(block, width);
        for (const row of block.rows) {
          const wrappedCells = row.map((cell, c) => wrapInlineRuns(parseInlineRuns(cell),
            widths[c] - 6, (t, run) => measure(t, blockSize, run.bold, run.italic) * 1.18, { language }));
          const height = Math.max(1, ...wrappedCells.map(l => l.length));
          for (let k = 0; k < height; k++) {
            out.push({ text: wrappedCells.map(l => l[k]?.text || '').join('   '), cells: row,
              cellLines: wrappedCells.map(l => l[k]?.text || ''),
              cellRuns: wrappedCells.map(l => l[k]?.runs || []), columnWidths: widths,
              size: blockSize, bold: false, type: 'table', width, rtl });
          }
        }
      } else {
        // Capitular: primeiro parágrafo após título (ou da página) abre com
        // letra grande de 3 linhas, como livro impresso.
        const runs = parseInlineRuns(block.text);
        const visible = runs.map(r => r.text).join('');
        const capCluster = visible.match(/^\p{L}\p{M}*/u)?.[0] || '';
        const dropCap = !rtl && block.type === 'paragraph' && afterHeading
          && !!capCluster && visible.length > 120;
        const capGlyphW = dropCap ? measure(capCluster, blockSize * 3.1, true, false) : 0;
        const capWidth = dropCap ? Math.max(blockSize * 2.3, capGlyphW + blockSize * 0.45) : 0;
        // Capitular sai dos trechos (1ª letra), o resto mantém o estilo.
        const bodyRuns = dropCap
          ? runs.map((r, i) => i === 0 ? { ...r, text: r.text.slice(capCluster.length) } : r).filter(r => r.text)
          : runs;
        const lines = wrapInlineRuns(bodyRuns,
          i => (dropCap && i < 3 ? width - capWidth : width),
          (t, run) => measure(t, blockSize, style.bold || run.bold, run.italic || block.type === 'box'),
          { language });
        lines.forEach((line, i) => out.push({
          text: line.text,
          runs: line.runs.map(r => ({ ...r, bold: r.bold || style.bold, italic: r.italic || block.type === 'box' })),
          size: blockSize, bold: style.bold, wide: width > columnWidth,
          type: block.type, level: block.level, width,
          justify: block.type === 'paragraph' && i < lines.length - 1,
          indent: (dropCap && i < 3 ? capWidth : 0)
            + (block.type === 'paragraph' && i === 0 && !dropCap && !afterHeading && out.some(l => l.text) ? blockSize * 1.2 : 0),
          dropCap: dropCap && i === 0 ? capCluster : null, rtl
        }));
        if (block.type === 'heading' && block.level === 1) {
          // Filete sob o título de capítulo, no estilo de livro.
          out.push({ text: '', size: blockSize * 0.35, bold: false, type: 'rule', width, wide: width > columnWidth });
        }
      }
      afterHeading = block.type === 'heading';
      if (style.spaceAfter) out.push({ text: '', size: blockSize * style.spaceAfter, bold: false });
    }
    return out;
  };
  // Capa/contracapa: texto sobre a arte nas posições dos blocos originais.
  const overlaySlots = () => {
    const items = [...(page.originalItems || [])].filter(i => i.text?.trim())
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const bands = [];
    for (const item of items) {
      const band = bands.find(b => Math.abs(b.y - item.y) < Math.max(4, item.height * 0.7));
      if (band) { band.x = Math.min(band.x, item.x); band.width = Math.max(band.width, item.x + item.width - band.x); }
      else bands.push({ x: item.x, y: item.y, width: item.width });
    }
    return bands.length >= 2 ? bands : null;
  };
  const maxSize = options.maxFont ?? page.maxFont ?? 10.5;
  const sizes = [];
  for (let s = maxSize; s > print.minFontSize; s -= 0.5) sizes.push(Math.round(s * 10) / 10);
  sizes.push(Math.min(maxSize, print.minFontSize) === maxSize && maxSize < print.minFontSize
    ? maxSize : print.minFontSize);
  let size = sizes[sizes.length - 1], placed = [], overflow = [], fits = false;
  for (const [attempt, candidate] of sizes.entries()) {
    size = candidate;
    const last = attempt === sizes.length - 1;
    const lines = expand(size);
    if (cover) {
      const bands = overlaySlots();
      if (bands) {
        // Linhas de texto nas faixas originais; excedentes descem em
        // sequência a partir da última faixa, ainda sobre a arte.
        let bandIndex = 0, extraY = bands[bands.length - 1].y + size * 1.4;
        const all = lines.map(line => {
          if (!line.text) return { ...line, x: marginLeft, y: extraY };
          const band = bands[Math.min(bandIndex++, bands.length - 1)];
          const y = bandIndex <= bands.length ? band.y : (extraY += size * 1.35);
          return { ...line, x: band.x, y, width: Math.max(band.width, columnWidth), overlay: true };
        });
        fits = all.every(l => !l.text || l.y < page.height - margin) && !boxOverflowLines.length;
        if (all.every(l => !l.text || l.y < page.height - margin)) {
          placed = [...boxedPlaced, ...all]; overflow = [...boxOverflowLines]; break;
        }
        if (last) {
          placed = [...boxedPlaced, ...all.filter(l => !l.text || l.y < page.height - margin)];
          overflow = [...all.filter(l => l.text && l.y >= page.height - margin)
            .map(({ x, y, overlay, ...line }) => line), ...boxOverflowLines];
        }
        continue;
      }
    }
    const res = placeInColumns(lines, size);
    if (res.fits) {
      // Corpo coube; excedente só de caixa não encolhe o corpo —
      // reflui p/ a continuação e a página não declara fits.
      placed = [...boxedPlaced, ...res.placed];
      overflow = [...boxOverflowLines]; fits = !boxOverflowLines.length;
      break;
    }
    if (last) {
      let cut = res.cutIndex;
      // Título órfão: título no pé da página com o texto na
      // continuação vai junto p/ a continuação (com filete/espaço).
      while (cut > 0 && lines.slice(cut).some(l => l.text)) {
        let i = cut - 1;
        while (i >= 0 && !lines[i].text) i--;
        if (i < 0 || lines[i].type !== 'heading') break;
        cut = i;
        while (cut > 0 && !lines[cut - 1].text) cut--;
        break;
      }
      placed = [...boxedPlaced, ...(cut < res.cutIndex ? placeInColumns(lines.slice(0, cut), size).placed : res.placed)];
      overflow = [...lines.slice(cut), ...boxOverflowLines];
    }
  }
  const overflowLines = overflow.filter(l => l.text).length;
  // Guarda anti-sobreposição: linha idêntica na mesma posição
  // (caixa encaixada + fluxo) desenha uma vez só.
  const seenPlaced = new Set();
  placed = placed.filter(l => {
    if (!l.text) return true;
    const key = `${Math.round(l.x)}:${Math.round(l.y)}:${l.text}`;
    if (seenPlaced.has(key)) return false;
    seenPlaced.add(key); return true;
  });
  return { placed, overflow, overflowLines, reflowLines: overflowLines,
    fontSize: size, minFontSize: print.minFontSize, columns, columnWidth,
    margin, marginLeft, marginRight, innerMargin: margins.inner, outerMargin: margins.outer,
    side: margins.side, innerSide: margins.innerSide, pageIndex, fits, cover, footnotes, rtl, boxStats };
}

// Página de continuação do reflow: mesmo tamanho/colunas/margens
// espelhadas da página física dela, sem arte/caixas/notas repetidas.
// Recebe as linhas excedentes já quebradas na fonte mínima e devolve
// as que couberam + o resto (nunca descarta linha).
export function layoutContinuationPage(page, overflowLines = [], measure, options = {}) {
  const print = normalizePrintOptions(options);
  const sane = (v, lo, hi, fallback) => Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, v)) : fallback;
  const margin = sane(options.margin ?? page.margin ?? page.marginX,
    24, Math.max(24, page.width * 0.16), Math.max(30, page.width * 0.07));
  const gutter = sane(options.gutter ?? 20, 0, 60, 20);
  const columns = Math.min(3, Math.max(1,
    Math.round(page.columns || options.columns || 2) || 2));
  const language = options.language || page.language || 'português';
  const rtl = isRtlLanguage(language);
  const pageIndex = options.pageIndex ?? 0;
  const margins = mirroredPageMargins({ width: page.width, margin, pageIndex,
    spineGutter: print.spineGutter, mirrored: print.mirroredMargins, rtl });
  const columnWidth = Math.max(60,
    (page.width - margins.left - margins.right - gutter * (columns - 1)) / columns);
  const size = Math.max(print.minFontSize, overflowLines.find(l => l.text)?.size || print.minFontSize);
  // Topo detectado do scan pode vir gigante (18% da folha) e a
  // primeira página parece branca na tela: teto de 72pt/12%.
  const top = sane(page.marginY ?? margin, 24,
    Math.min(72, Math.max(24, page.height * 0.12)), margin);
  const bottom = page.height - margin - 14;
  const lineH = print.minFontSize * 1.38, slots = [];
  for (let c = 0; c < columns; c++) {
    const col = rtl ? columns - 1 - c : c;
    const x = margins.left + col * (columnWidth + gutter);
    for (let y = top; y + lineH <= bottom; y += lineH) slots.push({ x, y, column: c });
  }
  if (!slots.length) {
    // Página minúscula/margem impossível: desenha em sequência mesmo
    // assim — perder linha é pior que vazar da mancha.
    return { placed: overflowLines.map((line, i) => ({ ...line, x: margins.left, y: top + i * lineH })),
      overflow: [], fits: false, marginLeft: margins.left, marginRight: margins.right,
      innerMargin: margins.inner, outerMargin: margins.outer, side: margins.side,
      columnWidth, columns, fontSize: size, pageIndex };
  }
  let cut = Math.min(slots.length, overflowLines.length);
  while (cut > 0 && overflowLines.slice(cut).some(l => l.text)) {
    let i = cut - 1;
    while (i >= 0 && !overflowLines[i].text) i--;
    if (i < 0 || overflowLines[i].type !== 'heading') break;
    cut = i;
    while (cut > 0 && !overflowLines[cut - 1].text) cut--;
    break;
  }
  if (!cut) cut = Math.min(slots.length, overflowLines.length); // nunca trava
  const placed = overflowLines.slice(0, cut)
    .map((line, i) => ({ ...line, x: line.wide ? margins.left : slots[i].x, y: slots[i].y }));
  const overflow = overflowLines.slice(cut);
  return { placed, overflow, fits: !overflow.length, marginLeft: margins.left,
    marginRight: margins.right, innerMargin: margins.inner, outerMargin: margins.outer,
    side: margins.side, columnWidth, columns, fontSize: size, pageIndex };
}

// Margens/sangria detectadas da mancha de texto original (percentis,
// robusto a cabeçalho/número fora da mancha).
export function detectMargins(items = [], pageWidth = 595, pageHeight = 842) {
  const usable = items.filter(i => i.text?.trim() && i.width > 0);
  if (usable.length < 12) return null;
  const pct = (values, q) => values.sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * q))];
  const marginX = Math.max(24, Math.min(pageWidth * 0.16, pct(usable.map(i => i.x), 0.05)));
  const right = pct(usable.map(i => i.x + i.width), 0.95);
  const marginY = Math.max(28, Math.min(pageHeight * 0.14, pct(usable.map(i => i.y), 0.05)));
  return { marginX: Math.round(Math.min(marginX, pageWidth - right || marginX)), marginY: Math.round(marginY) };
}
// Cor exata dominante dos títulos originais (itens grandes com cor).
export function detectHeadingColor(items = []) {
  const colored = items.filter(i => i.color && i.height >= 13);
  if (!colored.length) return null;
  const counts = new Map();
  for (const item of colored) {
    const key = item.color.map(c => Math.round((c > 1 ? c / 255 : c) * 20) / 20).join(',');
    counts.set(key, (counts.get(key) || 0) + item.text.length);
  }
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return best ? best[0].split(',').map(Number) : null;
}

// Larguras de coluna de tabela do original: inícios x repetidos em
// linhas com 3+ células na mesma faixa y viram frações da mancha.
export function detectTableWidths(items = [], pageWidth = 595) {
  const bands = new Map();
  for (const item of items.filter(i => i.text?.trim())) {
    const key = Math.round(item.y / 6);
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push(item);
  }
  const starts = [];
  for (const band of bands.values()) {
    if (band.length < 3) continue;
    for (const item of band) starts.push(item.x);
  }
  if (starts.length < 9) return null;
  const clusters = [];
  for (const x of starts.sort((a, b) => a - b)) {
    const cluster = clusters.find(c => Math.abs(c.x - x) < 14);
    if (cluster) cluster.count++;
    else clusters.push({ x, count: 1 });
  }
  const cols = clusters.filter(c => c.count >= 3).sort((a, b) => a.x - b.x);
  if (cols.length < 2 || cols.length > 8) return null;
  const widths = cols.map((c, i) => (cols[i + 1]?.x ?? pageWidth * 0.93) - c.x);
  const sum = widths.reduce((a, b) => a + b, 0);
  return sum > 0 ? widths.map(w => w / sum) : null;
}

// Cabeçalho/número de página no estilo detectado do original: posição e
// tamanho dos itens fora da mancha de texto (topo/rodapé).
export function detectFurniture(page = {}) {
  const margin = Math.max(30, (page.width || 595) * 0.07);
  const items = (page.originalItems || []).filter(i => i.text?.trim());
  const header = items.filter(i => i.y < margin).sort((a, b) => a.x - b.x);
  const footer = items.filter(i => i.y > (page.height || 842) - margin * 1.15);
  const numberItem = footer.find(i => /^\d{1,4}$/.test(i.text.trim()))
    || header.find(i => /^\d{1,4}$/.test(i.text.trim()));
  return {
    headerText: header.filter(i => i !== numberItem).map(i => i.text.trim()).join(' '),
    headerY: header[0]?.y ?? null, headerSize: header[0]?.height || 8,
    numberX: numberItem ? numberItem.x + numberItem.width / 2 : null,
    numberY: numberItem?.y ?? null, numberSize: numberItem?.height || 9
  };
}

// Conferência visual automática página a página vs original: métricas e
// divergências marcadas (não é olho humano, é medição declarada).
export function comparePageVisual(page, layout, imagesPlaced = 0) {
  const orig = page.originalItems || [];
  const origChars = orig.reduce((n, i) => n + (i.text?.length || 0), 0);
  const placedChars = [...layout.placed, ...(layout.overflow || [])].reduce((n, l) => n + (l.text?.length || 0), 0);
  const origSizes = orig.map(i => i.height).filter(h => h > 4 && h < 30).sort((a, b) => a - b);
  const origFont = origSizes.length ? origSizes[Math.floor(origSizes.length / 2)] : null;
  const imagesTotal = (page.images || []).length;
  const divergences = [];
  if (!layout.fits) divergences.push(`excedente de ${layout.overflowLines} linhas refluído p/ página de continuação na fonte mínima`);
  if (imagesTotal && imagesPlaced < imagesTotal) divergences.push(`arte ${imagesPlaced}/${imagesTotal} recolocada`);
  if (origFont && Math.abs(layout.fontSize - origFont) > 2.5)
    divergences.push(`fonte ${layout.fontSize}pt vs ~${origFont.toFixed(1)}pt do original`);
  if (origChars > 200 && placedChars < origChars * 0.55)
    divergences.push(`texto colocado ${placedChars}/${origChars} caracteres do original (tradução curta ou perda)`);
  if (layout.cover && !orig.length) divergences.push('capa sem posições originais: texto sobre arte em posição aproximada');
  // 1.1.134: colunas perdidas, colisão texto×arte e marcador vazado
  // também são divergência medida, não só olho humano.
  if (layout.boxStats?.overflowed)
    divergences.push(`${layout.boxStats.overflowed} caixa(s) originais com excedente (${layout.boxStats.overflowLines} linhas na fonte mínima ${layout.boxStats.minFontUsed}pt)`);
  if ((page.columns || 1) >= 2 && layout.columns < page.columns)
    divergences.push(`colunas reduzidas: ${layout.columns} vs ${page.columns} do original`);
  const exclusions = (page.images || []).filter(img =>
    img.width > 40 && img.height > 40 && img.width * img.height <= page.width * page.height * 0.55);
  const collisions = (layout.placed || []).filter(l => l.text && exclusions.some(img =>
    l.x < img.x + img.width && l.x + (l.width || layout.columnWidth || 0) > img.x
    && l.y < img.y + img.height && l.y + (l.size || 10) > img.y)).length;
  if (collisions) divergences.push(`${collisions} linhas colidindo com arte da página`);
  const placedText = [...layout.placed, ...(layout.overflow || [])].map(l => l.text || '').join(' ');
  if (/\[N\.?\s*do\s*T\.|<!--/.test(placedText))
    divergences.push('marcador interno ou nota vazou no corpo');
  // 1.1.135: trecho original em inglês repetido na saída quando a
  // língua-alvo não é inglês = divergência medida (anti-inglês).
  const targetLang = String(page.language || '').toLowerCase();
  if (targetLang && !/ingl|english|^en\b/.test(targetLang) && orig.length) {
    const leakedEn = [...new Set(orig.map(i => String(i.text || '').trim())
      .filter(t => t.length >= 12 && /^[A-Za-z0-9 ,.:;'"()-]+$/.test(t) && t.split(/\s+/).length >= 2)
      .filter(t => placedText.includes(t)))].slice(0, 3);
    if (leakedEn.length) divergences.push(`possível trecho original vazado (${leakedEn.join(' | ')})`);
  }
  return { origChars, placedChars, origFont, imagesPlaced, imagesTotal, collisions, divergences };
}


// LIC-292 (campo ZIP46, livro com foto): o texto cru do Tesseract
// intercala as duas colunas linha a linha ("Maria abriu a azul A
// vila dormia porta..."). Ordem de leitura sai da geometria:
// linhas agrupadas em blocos por sobreposição em x + proximidade
// vertical, blocos por topo (tolerância p/ colunas que nascem na
// mesma altura) e depois x, linhas do bloco em ordem y. Linha que
// atravessa a folha (faixa do título) é bloco selado: não puxa a
// coluna vizinha p/ dentro dele. Função pura, frações da página.
export function ocrReadingOrderBlocks(lines = []) {
  const clean = (lines || []).filter(l => l
    && String(l.text || '').trim()
    && [l.x, l.y, l.width, l.height].every(Number.isFinite)
    && l.width > 0 && l.height > 0)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const blocks = [];
  for (const line of clean) {
    let best = null, bestGap = Infinity;
    if (line.width <= 0.7) for (const block of blocks) {
      if (block.sealed) continue;
      const overlap = Math.min(line.x + line.width, block.right)
        - Math.max(line.x, block.x);
      if (overlap < Math.min(line.width, block.right - block.x) * 0.25)
        continue;
      const gap = line.y - block.bottom;
      // LIC-298 (ZIP53): teto 0,055 fundia legenda com a coluna
      // abaixo (gap ~0,05 = 2,4 passos de linha). Dentro do
      // parágrafo o gap é passo-altura (~0,5x altura); bloco novo
      // nasce depois de ~1,6x altura de respiro.
      if (gap < -0.01 || gap > Math.max(0.02, line.height * 1.6)) continue;
      if (gap < bestGap) { best = block; bestGap = gap; }
    }
    if (best) {
      best.lines.push(line);
      best.x = Math.min(best.x, line.x);
      best.right = Math.max(best.right, line.x + line.width);
      best.bottom = Math.max(best.bottom, line.y + line.height);
    } else blocks.push({ lines: [line], x: line.x, y: line.y,
      right: line.x + line.width, bottom: line.y + line.height,
      sealed: line.width > 0.7 });
  }
  for (const block of blocks)
    block.lines.sort((a, b) =>
      Math.abs(a.y - b.y) > 0.005 ? a.y - b.y : a.x - b.x);
  return blocks.sort((a, b) =>
    Math.abs(a.y - b.y) > 0.02 ? a.y - b.y : a.x - b.x);
}
export function ocrReadingOrderLines(lines = []) {
  return ocrReadingOrderBlocks(lines).flatMap(b => b.lines);
}
// LIC-300 (ZIP54): parte guardada de versão antiga traz blocos
// fundidos num segmento só (legenda+coluna, fetches=0 na retomada).
// Segmentos a menos que blocos OCR: parte o segmento fundido pelas
// frases até um trecho por bloco, escolhendo o corte cuja proporção
// de tamanho bate com a dos blocos originais ("Figura 1." não vira
// bloco sozinho). Sem alinhamento possível, devolve null e nada muda.
function alignSegmentsCore(texts = [], ocrLines = []) {
  const blocks = ocrReadingOrderBlocks(ocrLines);
  const segs = (texts || []).map(t => String(t || '').trim()).filter(Boolean);
  if (!segs.length || segs.length >= blocks.length) return null;
  const orig = blocks.map(b =>
    b.lines.map(l => String(l.text).trim()).join(' ').length);
  const ratio = segs.join(' ').length / Math.max(1, orig.reduce((a, b) => a + b, 0));
  const sents = segs.map(t =>
    (t.match(/[^.!?…]+[.!?…]+["')\]]*\s*/g) || [t]).map(s => s.trim()));
  // Melhor partição das frases de um segmento em k grupos casando
  // com os blocos originais a partir de j (custo = desvio relativo).
  const partition = (list, k, j) => {
    const memo = new Map();
    const go = (i, g) => {
      if (g === k) return i === list.length ? { cost: 0, groups: [] } : null;
      if (list.length - i < k - g) return null;
      const key = i + ':' + g;
      if (memo.has(key)) return memo.get(key);
      let best = null;
      for (let e = i + 1; e <= list.length - (k - g - 1); e++) {
        const rest = go(e, g + 1);
        if (!rest) continue;
        const text = list.slice(i, e).join(' ');
        const expected = Math.max(1, orig[j + g] * ratio);
        const cost = Math.abs(text.length - expected) / expected + rest.cost;
        if (!best || cost < best.cost)
          best = { cost, groups: [text, ...rest.groups] };
      }
      memo.set(key, best);
      return best;
    };
    return go(0, 0);
  };
  const memo = new Map();
  const solve = (s, j) => {
    if (s === segs.length)
      return j === blocks.length ? { cost: 0, groups: [], counts: [] } : null;
    const key = s + ':' + j;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    const maxK = Math.min(sents[s].length,
      blocks.length - j - (segs.length - s - 1));
    for (let k = 1; k <= maxK; k++) {
      const part = partition(sents[s], k, j);
      const rest = part && solve(s + 1, j + k);
      if (part && rest && (!best || part.cost + rest.cost < best.cost))
        best = { cost: part.cost + rest.cost,
          groups: [...part.groups, ...rest.groups],
          counts: [k, ...rest.counts] };
    }
    memo.set(key, best);
    return best;
  };
  const aligned = solve(0, 0);
  if (aligned?.groups.length !== blocks.length) return null;
  return { groups: aligned.groups, counts: aligned.counts };
}
export function alignSegmentsToOcrBlocks(texts = [], ocrLines = []) {
  return alignSegmentsCore(texts, ocrLines)?.groups || null;
}
// LIC-307 (Google 16): N:N misto. Traducao com lista/tabela/
// citacao nao pode pular o alinhamento: o bloco misto consumia
// a caixa errada e deslocava legenda/coluna. Alinha pelos
// textos e preserva o tipo do segmento em cada grupo gerado.
export function alignMixedBlocksToOcr(blocksIn = [], ocrLines = []) {
  const blocks = (blocksIn || []).filter(b =>
    String(b?.text || '').trim());
  if (!blocks.length) return null;
  const core = alignSegmentsCore(blocks.map(b => b.text), ocrLines);
  if (!core) return null;
  const out = [];
  blocks.forEach((block, i) => {
    for (let k = 0; k < core.counts[i]; k++)
      out.push({ ...block, text: core.groups[out.length] });
  });
  return out.length === core.groups.length ? out : null;
}
// Texto OCR na ordem de leitura; sem linhas (motor sem caixas),
// cai p/ o texto cru — nunca inventa ordem sem geometria.
export function ocrTextFromLines(lines = [], fallback = '') {
  const blocks = ocrReadingOrderBlocks(lines);
  if (!blocks.length) return fallback || '';
  return blocks.map(b => b.lines
    .map(l => String(l.text).trim()).join('\n')).join('\n\n');
}

// LIC-279: reconstruir, não só reprovar. Página escaneada volta como
// fundo original; cada linha antiga (OCR local, frações da página)
// ganha retângulo opaco por cima e a tradução encaixa no retângulo
// do texto antigo. Geometria determinística; VLM só opt-in propõe.
export function ocrCoverRects(ocrLines = [], pageWidth = 595, pageHeight = 842) {
  return (ocrLines || []).filter(l => l && l.width > 0 && l.height > 0).map(l => {
    const padX = Math.max(3, pageWidth * 0.006), padY = Math.max(2, pageHeight * 0.004);
    // LIC-281: cobertura na cor do fundo da linha (faixa azul do
    // título não vira remendo branco) e fonte nasce da altura da
    // linha original, não do padrão maior do corpo.
    return { x: Math.max(0, l.x * pageWidth - padX),
      y: Math.max(0, l.y * pageHeight - padY),
      width: Math.min(pageWidth, l.width * pageWidth + padX * 2),
      height: l.height * pageHeight + padY * 2, text: l.text || '',
      color: l.bgColor || null, textColor: l.color || null,
      // LIC-298 (ZIP53): altura da linha OCR é a banda dos glifos
      // (ascendente-descendente ~1,0x fonte; caixa alta ~0,72x).
      // O fator 0,78 encolhia tudo: título 11,5pt e corpo 9,1pt
      // contra ~20/14pt do original no render de campo.
      fontSize: Math.max(6, Math.min(32, l.height * pageHeight *
        (/^[^a-zà-ÿ]*[A-ZÀ-Þ][^a-zà-ÿ]*$/.test(String(l.text || ''))
          ? 1 / 0.72 : 1))) };
  });
}
// LIC-281: rodapé só existe se o original tinha fólio ou se a
// juramentada pede conferência folha a folha. Sem isso, nenhum
// "Página X de Y" inventado na diagramação igual.
export function folioForPage(page = {}, options = {}, physicalIndex = 0, planLength = 1) {
  if (options.imposition === 'booklet' || options.booklet) return String(physicalIndex + 1);
  const furniture = detectFurniture(page);
  if (options.swornPageNumbers || furniture.numberY != null || page.originalFolio)
    return `Página ${physicalIndex + 1} de ${planLength}`;
  // Página reconstruída sobre o fundo original é diagramação
  // igual: sem fólio no original, sem rodapé inventado. Livro em
  // fluxo normal mantém fólio físico p/ sumário/reflow.
  if (page.background?.bytes?.length) return '';
  return `Página ${physicalIndex + 1} de ${planLength}`;
}
export function reconstructBoxes(ocrLines = [], pageWidth = 595, pageHeight = 842, blockCount = 0, obstacles = []) {
  // LIC-292: caixa segue a ordem de leitura dos blocos, não y cru —
  // y cru intercalava as colunas e a tradução (já em ordem de
  // leitura) caía alternando de coluna. Coberturas seguem todas.
  const ordered = ocrReadingOrderLines(ocrLines);
  let rects = ocrCoverRects(ordered.length ? ordered : ocrLines,
    pageWidth, pageHeight);
  if (!rects.length || !blockCount) return [];
  // LIC-281: título curto em caixa alta na arte (faixa do G0) não é
  // descartado nem fica sem cobertura: caixa própria marcada na
  // frente, p/ virar heading redesenhado na posição. Antes ele
  // sumia da reconstrução e o original aparecia sem traduzir.
  let titleBox = null;
  if (rects.length === blockCount + 1) {
    const t = String(rects[0].text || '');
    const letters = t.replace(/[^\p{L}]/gu, '');
    if (letters && letters === letters.toUpperCase() && t.length <= 40) {
      titleBox = { ...rects[0], title: true, originalText: t };
      rects = rects.slice(1);
    }
  }
  // Agrupa linhas vizinhas da mesma coluna; depois funde/parte até
  // um retângulo por bloco, na ordem de leitura.
  let clusters = rects.map(r => ({ lines: [r] }));
  const union = c => { const ls = c.lines;
    const x = Math.min(...ls.map(l => l.x)), y = Math.min(...ls.map(l => l.y));
    return { x, y, width: Math.max(...ls.map(l => l.x + l.width)) - x,
      height: Math.max(...ls.map(l => l.y + l.height)) - y }; };
  if (clusters.length > blockCount) {
    const merged = [];
    for (const c of clusters) {
      const prev = merged[merged.length - 1], r = c.lines[0];
      if (prev) { const pu = union(prev);
        const gap = r.y - (pu.y + pu.height);
        if (Math.abs(r.x - pu.x) < 48 && gap >= -4 && gap < Math.max(18, r.height * 1.4)) {
          prev.lines.push(r); continue; } }
      merged.push(c);
    }
    clusters = merged;
  }
  while (clusters.length > blockCount) {
    let best = 0, bestGap = Infinity;
    for (let i = 0; i + 1 < clusters.length; i++) {
      const a = union(clusters[i]), b = union(clusters[i + 1]);
      const gap = Math.abs(b.y - (a.y + a.height)) + Math.abs(b.x - a.x) * 0.5;
      if (gap < bestGap) { bestGap = gap; best = i; }
    }
    clusters[best].lines.push(...clusters[best + 1].lines);
    clusters.splice(best + 1, 1);
  }
  while (clusters.length < blockCount) {
    const idx = clusters.findIndex(c => c.lines.length > 1);
    if (idx < 0) break;
    const lines = clusters[idx].lines, half = Math.ceil(lines.length / 2);
    clusters.splice(idx, 1, { lines: lines.slice(0, half) }, { lines: lines.slice(half) });
  }
  // Blocos a mais que linhas: subdivide o último retângulo na vertical.
  const boxes = clusters.map(union);
  while (boxes.length < blockCount) {
    const last = boxes[boxes.length - 1], h = Math.max(14, last.height / 2);
    boxes[boxes.length - 1] = { ...last, height: h };
    boxes.push({ ...last, y: last.y + h, height: h });
  }
  // LIC-281: caixa é o retângulo original, sem inflar p/ 120x30
  // (isso fazia a fonte sair maior que a do original). Fonte nasce
  // da altura da linha OCR; excedente reflui, nunca cresce a caixa.
  // LIC-285: cor/fundo da linha original acompanha a caixa (título
  // trazido pela tradução não perde a faixa azul nem o branco).
  const withFont = clusters.map((c, i) => {
    // LIC-298 (ZIP53): fonte do bloco nasce do passo entre linhas
    // (passo ~1,22x fonte) ou da maior banda de glifo — nunca do
    // mínimo x 0,78, que encolhia o bloco pela linha mais baixa.
    const ys = c.lines.map(l => l.y).sort((a, b) => a - b);
    const pitches = ys.slice(1).map((y, k) => y - ys[k])
      .filter(p => p > 4 && p < 60).sort((a, b) => a - b);
    const pitchRaw = pitches.length
      ? pitches[Math.floor(pitches.length / 2)] : 0;
    const pitch = pitchRaw ? pitchRaw / 1.22 : 0;
    const band = Math.max(...c.lines.map(l => l.fontSize || 10.5));
    // LIC-302 (campo ZIP57): entrelinha apertada do original
    // (passo ~17,7pt, banda de glifo ~14,9pt) — passo/1,22 dava
    // 14,5pt e a caixa alta saía ~19px contra ~25px do original.
    // Banda alta em relação ao passo manda: fonte ~banda x1,08,
    // teto passo/1,05. Entrelinha normal não infla.
    const tight = pitchRaw && band >= pitchRaw * 0.78
      ? Math.min(band * 1.08, pitchRaw / 1.05) : 0;
    return { ...boxes[i],
      color: c.lines.find(l => l.color)?.color || null,
      textColor: c.lines.find(l => l.textColor)?.textColor || null,
      singleLine: c.lines.length === 1,
      fontSize: Math.max(6, Math.min(32, Math.max(pitch, tight) || band)) };
  });
  // LIC-283 (ZIP43): frase traduzida mais longa que a linha OCR
  // estourava a caixa de uma linha e o gate barrava o PDF inteiro,
  // mesmo com a página vazia embaixo. A caixa cresce só no espaço
  // livre abaixo dela (até a próxima caixa da mesma coluna ou a
  // margem), no máximo duas linhas; sem espaço, excedente segue
  // reprovando nomeando. Fonte continua a da linha original.
  const out = withFont.map((b, i) => {
    const below = withFont.filter((o, j) => j !== i && o.y >= b.y + b.height - 1
      && o.x < b.x + b.width && o.x + o.width > b.x)
      .sort((a, c) => a.y - c.y)[0];
    // foto/quadro abaixo também limita o crescimento vertical
    let limit = below ? below.y - 2 : pageHeight - 42;
    for (const img of obstacles || []) {
      const ix=(img.x||0)*pageWidth, iy=(img.y||0)*pageHeight;
      const iw=(img.width||0)*pageWidth, ih=(img.height||0)*pageHeight;
      if (iw<=0||ih<=0||iw*ih>pageWidth*pageHeight*0.55) continue;
      if (iy >= b.y + b.height - 1 && ix < b.x + b.width && ix + iw > b.x)
        limit = Math.min(limit, iy - 2);
    }
    const grown = Math.min(b.height + (b.fontSize || 10.5) * 2.6,
      Math.max(b.height, limit - b.y));
    // LIC-284 (ZIP45): caixa era só a largura da linha OCR em
    // inglês — frase traduzida quebrava em duas linhas onde o
    // original tinha uma (caixas da direita estreitas). A caixa
    // alarga até a margem da coluna dela: direita até a margem
    // da página, esquerda até o meio (calha), sem invadir a
    // outra coluna nem a arte vizinha na mesma faixa de y.
    const margin = Math.max(36, pageWidth * 0.07);
    let rightEdge = b.x > pageWidth * 0.35
      ? pageWidth - margin : pageWidth * 0.50;
    for (const o of withFont) {
      if (o === b) continue;
      const sameBand = o.y < b.y + b.height && o.y + o.height > b.y;
      if (sameBand && o.x > b.x + b.width)
        rightEdge = Math.min(rightEdge, o.x - 12);
    }
    // LIC-285 (livro com foto/mangá): alargar não invade foto nem
    // quadro vizinho na mesma faixa — legenda/balão param antes
    // da arte, igual ao original.
    for (const img of obstacles || []) {
      const ix = (img.x || 0) * pageWidth, iy = (img.y || 0) * pageHeight;
      const iw = (img.width || 0) * pageWidth, ih = (img.height || 0) * pageHeight;
      if (iw <= 0 || ih <= 0 || iw * ih > pageWidth * pageHeight * 0.55) continue;
      const sameBand = iy < b.y + b.height && iy + ih > b.y;
      if (sameBand && ix > b.x + b.width)
        rightEdge = Math.min(rightEdge, ix - 12);
    }
    // LIC-298 (ZIP53): alargar até a margem é p/ caixa de UMA
    // linha (frase traduzida mais longa); parágrafo de várias
    // linhas mantém a largura da coluna original, senão a coluna
    // direita vira bloco largo até a margem e deixa de ser igual.
    const width = b.singleLine
      ? Math.max(b.width, Math.min(rightEdge - b.x,
        pageWidth - margin - b.x))
      : b.width;
    return { ...b, width: Math.min(pageWidth - b.x, width),
      height: Math.min(pageHeight - b.y, grown) };
  });
  return titleBox ? [titleBox, ...out] : out;
}

// LIC-276: validador determinístico da diagramação vs original.
// Geometria manda; VLM só propõe regiões. Arte/coluna declarada do
// original que some = divergência nomeada, PDF não sai conferido.
export function diagramacaoOriginalCheck(page = {}, layout = {}, imagesPlaced = 0) {
  const divergences = [];
  const figures = (page.figures || []).length;
  const artExpected = Number(page.originalArtCount) || 0;
  const background = page.background?.bytes?.length ? 1 : 0;
  if (artExpected && imagesPlaced + figures + background < artExpected)
    divergences.push(`arte perdida (fundo/arte do original sem reconstrução): ${imagesPlaced + figures + background}/${artExpected} recolocada ou marcada na posição`);
  if (background && !(page.covers || []).length)
    divergences.push('fundo original sem cobertura opaca: inglês impresso apareceria');
  const colsExpected = Number(page.originalColumns) || 0;
  if (colsExpected >= 2 && (layout.columns || 1) < colsExpected)
    divergences.push(`colunas perdidas: ${layout.columns || 1} vs ${colsExpected} do original`);
  if (layout.boxStats?.overflowed)
    divergences.push(`${layout.boxStats.overflowed} caixa(s) com excedente na fonte mínima`);
  if (layout.overflowLines)
    divergences.push(`${layout.overflowLines} linha(s) excedente(s): não coube na página original`);
  const solids = [...(page.images || []), ...(page.figures || [])]
    .filter(img => img.width > 40 && img.height > 40
      && img.width * img.height <= page.width * page.height * 0.55);
  const collisions = (layout.placed || []).filter(l => l.text
    && solids.some(img => l.x < img.x + img.width
      && l.x + (l.width || layout.columnWidth || 0) > img.x
      && l.y < img.y + img.height && l.y + (l.size || 10) > img.y)).length;
  if (collisions) divergences.push(`${collisions} linha(s) colidindo com arte/figura`);
  // LIC-282 (ZIP41): corpo inteiro concentrado no topo enquanto
  // as coberturas OCR descem pela página = mapeamento caixa→
  // tradução quebrado (tudo dentro da faixa do título). Reprova
  // nomeando, nunca sai conferido.
  const covers = page.covers || [];
  const placedLines = (layout.placed || []).filter(l => l.text);
  if (background && covers.length >= 3 && placedLines.length >= 2
    && Math.max(...covers.map(c => c.y + c.height)) > page.height * 0.4
    && Math.max(...placedLines.map(l => l.y)) < page.height * 0.22)
    divergences.push('corpo concentrado na faixa do título: mapeamento caixa OCR→tradução quebrado');
  const placedText = [...(layout.placed || []), ...(layout.overflow || [])]
    .map(l => l.text || '').join(' ');
  if (/\[N\.?\s*do\s*T\.|<!--/.test(placedText))
    divergences.push('marcador interno ou nota vazou no corpo');
  return { ok: !divergences.length, divergences, figures,
    artExpected, colsExpected };
}

// ---------- balão (mangá/quadrinhos) e legenda ----------
export function layoutBubble(text, box, measure, options = {}) {
  // Campo 22:28: palavra quebrada em sílabas empilhadas e texto
  // vazando do balão. Palavra latina nunca quebra: encolhe a fonte
  // até caber inteira (largura E altura); se nem na mínima legível
  // couber, fits=false e quem desenha vira notinha, sem pintar lixo.
  const pad = options.pad ?? Math.max(6, box.width * 0.08);
  const innerW = Math.max(20, box.width - pad * 2);
  const innerH = Math.max(16, box.height - pad * 2);
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const wrapWhole = size => {
    const lines = []; let line = '';
    for (const word of words) {
      if (measure(word, size) > innerW) return null;
      const trial = line ? `${line} ${word}` : word;
      if (measure(trial, size) <= innerW) line = trial;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    return lines;
  };
  const min = options.minFont ?? 12;
  const max = options.maxFont ?? Math.max(min, Math.min(40, box.height / 2.2, box.width / 3));
  // "Cabe" é monótono no tamanho (fonte menor nunca piora largura
  // nem altura): busca binária acha o mesmo maior tamanho da
  // varredura 40→12 com ~5 quebras em vez de até 29 (campo 23:34,
  // desenhando lento no celular).
  const fitsAt = size => {
    const lines = wrapWhole(size);
    return lines && lines.length * size * 1.25 <= innerH ? lines : null;
  };
  let lo = min, hi = Math.floor(max), best = null;
  while (lo <= hi) {
    const size = (lo + hi) >> 1;
    const lines = fitsAt(size);
    if (lines) { best = { size, lines }; lo = size + 1; }
    else hi = size - 1;
  }
  if (best) {
    const lineH = best.size * 1.25;
    return { size: best.size, lines: best.lines, fits: true, lineH,
      startY: box.y + box.height / 2 - ((best.lines.length - 1) * lineH) / 2,
      centerX: box.x + box.width / 2 };
  }
  const lines = wrapWhole(min) || words;
  return { size: min, lines, fits: false, lineH: min * 1.25,
    startY: box.y + box.height / 2 - ((lines.length - 1) * min * 1.25) / 2,
    centerX: box.x + box.width / 2 };
}
export function visibleLength(text = '') {
  return String(text).replace(/\{[^}]*\}/g, '').replace(/<[^>]+>/g, '').length;
}
// Legenda: até 2 linhas de ~42 caracteres visíveis, rebalanceada.
export function layoutSubtitle(text = '', maxChars = 42, maxLines = 2, options = {}) {
  const out = layoutSubtitleInner(text, maxChars, maxLines);
  // Destino RTL (hebraico): marca de incorporação p/ player alinhar à direita.
  return options.rtl && out ? out.split('\n').map(l => `\u202B${l}\u202C`).join('\n') : out;
}
function layoutSubtitleInner(text = '', maxChars = 42, maxLines = 2) {
  const flat = String(text).replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!flat) return '';
  if (visibleLength(flat) <= maxChars) return flat;
  const words = flat.split(' ');
  const lines = []; let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (visibleLength(candidate) <= maxChars || !line) line = candidate;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines.join('\n');
  if (maxLines === 2) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const score = Math.max(visibleLength(a), visibleLength(b));
      if (!best || score < best.score) best = { score, lines: [a, b] };
    }
    return best.lines.join('\n');
  }
  const perLine = Math.ceil(words.length / maxLines);
  return Array.from({ length: maxLines }, (_, i) =>
    words.slice(i * perLine, (i + 1) * perLine).join(' ')).filter(Boolean).join('\n');
}

// ---------- templates de layout reutilizáveis ----------
// Peças do motor (referência Canva/Gamma), não código solto por fluxo:
// cada template declara colunas/margem/fonte e estilos de bloco.
export const TEMPLATES = {
  'livro-1-coluna': { columns: 1, marginRatio: 0.1, maxFont: 11 },
  'livro-2-colunas': { columns: 2, marginRatio: 0.07, maxFont: 10.5 },
  'livro-3-colunas': { columns: 3, marginRatio: 0.06, maxFont: 9.5 },
  'caixa': { columns: 1, marginRatio: 0.08, maxFont: 10, blockScale: { box: 1.05 } },
  'tabela': { columns: 1, marginRatio: 0.06, maxFont: 10, blockScale: { table: 1 } },
  'balao': { kind: 'balao' },
  'legenda': { kind: 'legenda', maxChars: 42, maxLines: 2 }
};
export function applyTemplate(page, templateName) {
  const template = TEMPLATES[templateName];
  if (!template) throw new Error(`Template desconhecido: ${templateName}`);
  return { ...page, template: templateName,
    columns: template.columns || page.columns,
    margin: template.marginRatio ? Math.max(24, page.width * template.marginRatio) : page.margin,
    maxFont: template.maxFont || page.maxFont };
}

// ---------- layout diplomático espelhado (ONU) ----------
// Original à esquerda, tradução à direita, mesma linha de base por
// parágrafo, calha central com filete — conferência visual termo a
// termo (certidão, contrato, documento trabalhista). A4 sempre: a
// página do livro em 2 colunas espelhadas ficaria ilegível. Arte/caixa
// do original NÃO entra (é folha de conferência, não o livro); o que
// não cabe reflui pra folha espelhada seguinte, sem perder linha.
export const DIPLOMATIC_PAGE = Object.freeze({ width: 595.28, height: 841.89, margin: 40, gutter: 20, fontSize: 8.5 });
export function diplomaticRows(originalText = '', translatedText = '') {
  const blocks = text => parseMarkdownBlocks(String(text || ''))
    .map(b => stripInline(b.text)).filter(Boolean);
  const orig = blocks(originalText), trad = blocks(translatedText);
  const n = Math.max(orig.length, trad.length);
  return Array.from({ length: n }, (_, i) => ({ original: orig[i] || '', translation: trad[i] || '' }));
}
// Devolve 1+ layouts (folhas A4) p/ UMA página-fonte. measure igual
// ao layoutBookPage. Linha colocada: {text,x,y,size,width,type,side}.
export function layoutDiplomaticPages(page, measure, options = {}) {
  const { width, height, margin, gutter } = DIPLOMATIC_PAGE;
  const size = Math.max(8, options.diplomaticFontSize || DIPLOMATIC_PAGE.fontSize);
  const lineH = size * 1.3, colW = (width - margin * 2 - gutter) / 2;
  const leftX = margin, rightX = margin + colW + gutter;
  const top = margin + 26, bottom = height - margin - 18;
  const rows = diplomaticRows(page.originalText || '', (page.blocks || []).map(b => b.text).join('\n\n'));
  const wrapped = rows.map(row => ({
    left: row.original ? wrapLines(row.original, colW, t => measure(t, size, false, false),
      { language: page.originalLanguage || options.sourceLanguage }) : [],
    right: row.translation ? wrapLines(row.translation, colW, t => measure(t, size, false, false),
      { language: options.language || page.language }) : []
  }));
  const layouts = [];
  let placed = [], y = top;
  const header = () => {
    placed.push({ text: options.originalLabel || 'Original', x: leftX, y: margin, size: 9, width: colW, type: 'diplomatic-header', bold: true, side: 'original' });
    placed.push({ text: options.translationLabel || 'Tradução', x: rightX, y: margin, size: 9, width: colW, type: 'diplomatic-header', bold: true, side: 'translation' });
    placed.push({ text: '', x: margin + colW + gutter / 2, y: margin + 14, y2: height - margin - 8, size, type: 'vrule' });
  };
  const flush = () => { layouts.push({ placed, overflow: [], overflowLines: 0, fits: true, cover: false,
    footnotes: [], columns: 2, columnWidth: colW, margin, marginLeft: margin, marginRight: margin,
    innerMargin: margin, outerMargin: margin, side: 'recto', fontSize: size, rtl: false, diplomatic: true });
    placed = []; y = top; header(); };
  header();
  for (const row of wrapped) {
    let li = 0, ri = 0;
    while (li < row.left.length || ri < row.right.length) {
      const room = Math.floor((bottom - y) / lineH);
      if (room < 1) { flush(); continue; }
      const take = Math.min(room, Math.max(row.left.length - li, row.right.length - ri));
      for (let k = 0; k < take; k++) {
        if (row.left[li]) placed.push({ text: row.left[li], x: leftX, y: y + k * lineH, size, width: colW, type: 'paragraph', side: 'original' });
        if (row.right[ri]) placed.push({ text: row.right[ri], x: rightX, y: y + k * lineH, size, width: colW, type: 'paragraph', side: 'translation' });
        li++; ri++;
      }
      y += take * lineH;
    }
    y += lineH * 0.55; // respiro entre parágrafos, dos dois lados juntos
    if (y > bottom) flush();
  }
  if (placed.some(l => l.type === 'paragraph') || !layouts.length) flush();
  else layouts.push(...[]); // última folha só com cabeçalho não sai
  return layouts;
}


// ---------- plano físico + preflight ----------
// Plano físico ANTES de desenhar/conferir: página original que não cabe
// na fonte mínima ganha continuação(ões); booklet completa múltiplo de
// 4 com brancas e impõe a ordem do caderno (outputIndex), mantendo
// physicalIndex/fólio lógicos. Quando cabe e sem imposição, plano =
// página por página do original, sem mudança.
// measureForPage(page, index) -> {measure, ...extra} (fontes no render).
export function buildPhysicalPlan(doc, options = {}, measureForPage) {
  const print = normalizePrintOptions(options);
  const fallbackMeasure = (text, size, bold) => String(text).length * size * (bold ? 0.55 : 0.5);
  const plan = [], sourceFirstPhysical = new Map(), warnings = [];
  let continuations = 0, lastHeading = ''; // 1.1.151: título do doc é nome do arquivo, nunca cabeçalho corrido
  doc.pages.forEach((page, index) => {
    const extra = measureForPage ? measureForPage(page, index) : {};
    const measure = extra.measure || options.measure || fallbackMeasure;
    const language = options.language || page.language;
    if (options.diplomatic) {
      // Folha espelhada A4 por página-fonte (1+ físicas): página do
      // plano é a folha diplomática, sem arte/caixa do original.
      const sheet = { ...page, width: DIPLOMATIC_PAGE.width, height: DIPLOMATIC_PAGE.height,
        images: [], boxes: [], originalItems: [], columns: 2 };
      sourceFirstPhysical.set(index, plan.length);
      layoutDiplomaticPages(page, measure, { ...options, language }).forEach((layout, k) => {
        const entry = { page: sheet, index, physicalIndex: plan.length,
          kind: k ? 'continuation' : 'original', chunk: k || undefined, layout, measure, ...extra,
          headerHeading: options.translationLabel || 'Tradução' };
        if (k) continuations++;
        plan.push(entry);
      });
      return;
    }
    const layout = layoutBookPage(page, measure, { ...options, pageIndex: plan.length, language });
    sourceFirstPhysical.set(index, plan.length);
    const entries = [{ page, index, physicalIndex: plan.length, kind: 'original', layout, measure, ...extra }];
    let overflow = layout.overflow || [], chunk = 0;
    while (print.reflow && overflow.length) {
      const cont = layoutContinuationPage(page, overflow, measure,
        { ...options, pageIndex: plan.length + entries.length, language });
      entries.push({ page, index, physicalIndex: plan.length + entries.length,
        kind: 'continuation', chunk: ++chunk, measure, ...extra,
        layout: { ...layout, placed: cont.placed, overflow: cont.overflow,
          overflowLines: cont.overflow.filter(l => l.text).length, fits: cont.fits, cover: false,
          footnotes: [], marginLeft: cont.marginLeft, marginRight: cont.marginRight,
          innerMargin: cont.innerMargin, outerMargin: cont.outerMargin, side: cont.side,
          columnWidth: cont.columnWidth } });
      continuations++;
      overflow = cont.overflow;
      if (!cont.placed.length) break; // segurança: nunca laço infinito
    }
    if (overflow.length && print.reflow)
      warnings.push(`Página ${index + 1}: ${overflow.filter(l => l.text).length} linhas não couberam nem na continuação (página sem mancha útil).`);
    // Cabeçalho corrido pré-calculado na ordem lógica: a imposição
    // booklet desenha fora de ordem e não pode herdar título errado.
    for (const entry of entries) {
      for (const line of entry.layout.placed)
        if (line.type === 'heading' && line.text) lastHeading = line.text;
      entry.headerHeading = lastHeading;
      plan.push(entry);
    }
  });
  let blankPages = 0;
  if (print.imposition === 'booklet' && plan.length) {
    const template = plan[plan.length - 1].page;
    while (plan.length % 4) {
      const page = { ...template, blocks: [], images: [], boxes: [], originalItems: [], cover: false };
      const margins = mirroredPageMargins({ width: page.width,
        margin: options.margin ?? page.margin ?? page.marginX ?? Math.max(30, page.width * 0.07),
        pageIndex: plan.length, spineGutter: print.spineGutter, mirrored: print.mirroredMargins,
        rtl: isRtlLanguage(options.language || page.language || '') });
      plan.push({ page, index: doc.pages.length, physicalIndex: plan.length, kind: 'blank',
        measure: fallbackMeasure, headerHeading: '',
        layout: { placed: [], overflow: [], overflowLines: 0, fits: true, cover: false, footnotes: [],
          columns: page.columns || 2, columnWidth: 0, margin: margins.inner,
          marginLeft: margins.left, marginRight: margins.right, innerMargin: margins.inner,
          outerMargin: margins.outer, side: margins.side, fontSize: print.minFontSize, rtl: false } });
      blankPages++;
    }
    bookletImpositionOrder(plan.length).forEach((logical, output) => { plan[logical].outputIndex = output; });
  } else plan.forEach(entry => { entry.outputIndex = entry.physicalIndex; });
  return { plan, continuations, blankPages, sourceFirstPhysical, print, warnings };
}

// LIC-304: "igualzinho" com metrica contavel (Perplexity): paginas,
// caixas de texto, imagens, colunas, tamanho da pagina, caixa e
// fonte. Tolerancia de geometria 2pt (render comparado ZIP57);
// fonte 1pt. Sem caixa/fonte declarada no original, nao inventa.
export function exactPageMetrics(expectedPages = [], candidatePages = []) {
  // LIC-305 (Google 14): pareamento pagina a pagina. Totais iguais
  // com arte/caixa trocada de pagina NAO e igual: pageMismatches
  // nomeia a troca que a soma global mascarava.
  const boxesOf = pg => (pg?.blocks || []).filter(b => b?.box);
  const imagesOf = pg => (pg?.images || []).length + (pg?.figures || []).length;
  const colsOf = pg => Number(pg?.originalColumns || pg?.columns) || 0;
  let maxPageSizeDeltaPt = 0, maxBoxDeltaPt = 0, maxFontDeltaPt = 0;
  let textBoxesExpected = 0, textBoxesCandidate = 0;
  let imagesExpected = 0, imagesCandidate = 0;
  let columnsExpected = 0, columnsCandidate = 0, pageMismatches = 0;
  const total = Math.max(expectedPages.length, candidatePages.length);
  for (let i = 0; i < total; i++) {
    const e = expectedPages[i], c = candidatePages[i];
    const eb = boxesOf(e), cb = boxesOf(c);
    textBoxesExpected += eb.length; textBoxesCandidate += cb.length;
    const ie = imagesOf(e), ic = imagesOf(c);
    imagesExpected += ie; imagesCandidate += ic;
    const ce = colsOf(e), cc = colsOf(c);
    columnsExpected = Math.max(columnsExpected, ce);
    columnsCandidate = Math.max(columnsCandidate, cc);
    if (!e || !c || eb.length !== cb.length || ie !== ic
      || (ce >= 2 && cc < ce)) pageMismatches++;
    if (!e || !c) continue;
    maxPageSizeDeltaPt = Math.max(maxPageSizeDeltaPt,
      Math.abs((Number(e.width) || 0) - (Number(c.width) || 0)),
      Math.abs((Number(e.height) || 0) - (Number(c.height) || 0)));
    eb.forEach((b, j) => {
      const cj = cb[j]; if (!cj) return;
      for (const k of ['x', 'y', 'width', 'height'])
        maxBoxDeltaPt = Math.max(maxBoxDeltaPt,
          Math.abs((Number(b.box[k]) || 0) - (Number(cj.box[k]) || 0)));
      const ef = Number(b.box.fontSize || b.fontSize) || 0;
      const cf = Number(cj.box.fontSize || cj.fontSize) || 0;
      if (ef && cf) maxFontDeltaPt = Math.max(maxFontDeltaPt,
        Math.abs(ef - cf));
    });
  }
  return { pagesExpected: expectedPages.length,
    pagesCandidate: candidatePages.length,
    textBoxesExpected, textBoxesCandidate,
    imagesExpected, imagesCandidate,
    columnsExpected, columnsCandidate, pageMismatches,
    maxPageSizeDeltaPt, maxBoxDeltaPt, maxFontDeltaPt };
}

// LIC-297: visao/OCR propoem geometria; este validador deterministico
// decide. Score menor = mais igual. Expectativa vem da pagina-base,
// nunca do candidato (visao nao infla a propria cobranca p/ passar).
export function exactLayoutDocumentScore(doc = {}, options = {},
  expectedPages = null) {
  const built = buildPhysicalPlan(doc, options);
  const divergences = [];
  let overflowLines = 0, placedChars = 0, blankPages = 0;
  for (const entry of built.plan) {
    if (entry.kind !== 'original') continue;
    const expected = expectedPages?.[entry.index] || entry.page;
    const page = { ...entry.page,
      originalArtCount: expected.originalArtCount,
      originalColumns: expected.originalColumns,
      background: expected.background, covers: expected.covers,
      images: expected.images, figures: expected.figures };
    const chk = diagramacaoOriginalCheck(page, entry.layout,
      (entry.page.images || []).filter(i => i.bytes?.length).length);
    divergences.push(...chk.divergences.map(d =>
      `página ${entry.index + 1}: ${d}`));
    overflowLines += entry.layout.overflowLines || 0;
    const chars = (entry.layout.placed || []).filter(l => l.text)
      .reduce((n, l) => n + String(l.text).length, 0);
    placedChars += chars;
    const wanted = (entry.page.blocks || [])
      .some(b => String(b.text || '').trim());
    if (wanted && !chars) blankPages++;
  }
  if (built.continuations)
    divergences.push(built.continuations === 1 ? '1 página de continuação: não bate página por página' : `${built.continuations} páginas de continuação: não bate página por página`);
  if (blankPages)
    divergences.push(blankPages === 1 ? '1 página com texto saiu em branco' : `${blankPages} páginas com texto saíram em branco`);
  const metrics = exactPageMetrics(expectedPages || doc.pages || [],
    doc.pages || []);
  if (expectedPages) {
    const m = metrics;
    if (m.pagesExpected !== m.pagesCandidate
      || m.textBoxesExpected !== m.textBoxesCandidate
      || m.imagesExpected !== m.imagesCandidate
      || m.columnsCandidate < m.columnsExpected || m.pageMismatches > 0
      || m.maxPageSizeDeltaPt > 2 || m.maxBoxDeltaPt > 2
      || m.maxFontDeltaPt > 1)
      divergences.push(`metrica igual divergente: paginas ${m.pagesCandidate}/${m.pagesExpected}, caixas ${m.textBoxesCandidate}/${m.textBoxesExpected}, imagens ${m.imagesCandidate}/${m.imagesExpected}, colunas ${m.columnsCandidate}/${m.columnsExpected}, paginasDivergentes=${m.pageMismatches}, deltaPagina=${m.maxPageSizeDeltaPt}pt, deltaCaixa=${m.maxBoxDeltaPt}pt, deltaFonte=${m.maxFontDeltaPt}pt`);
  }
  const score = divergences.length * 1000 + overflowLines * 25
    + built.continuations * 500 + blankPages * 500;
  return { exact: score === 0, score, divergences, overflowLines,
    continuations: built.continuations, blankPages, placedChars, metrics };
}
export function chooseExactLayoutCandidate(candidates = []) {
  return [...candidates].sort((a, b) =>
    (a.score?.score ?? Infinity) - (b.score?.score ?? Infinity))[0] || null;
}

// Dimensões em pixels da arte a partir dos bytes (PNG IHDR / JPEG SOF),
// p/ o preflight calcular o DPI efetivo no tamanho colocado.
export function imagePixelSize(image = {}) {
  if (image.pixelWidth && image.pixelHeight)
    return { width: image.pixelWidth, height: image.pixelHeight };
  if (image.naturalWidth && image.naturalHeight)
    return { width: image.naturalWidth, height: image.naturalHeight };
  const b = image.bytes;
  if (!b?.length) return null;
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (b.length > 4 && b[0] === 0xFF && b[1] === 0xD8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const marker = b[i + 1];
      const length = (b[i + 2] << 8) | b[i + 3];
      if ([0xC0, 0xC1, 0xC2].includes(marker))
        return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
      i += 2 + length;
    }
  }
  return null;
}

// Preflight visual: checagens de impressão sobre o plano físico real
// (mesmo plano do render). Devolve {ok, checks, summary, report};
// level: 'ok' | 'aviso' | 'erro'. Não altera o documento.
export function preflightFromPlan(doc, built, options = {}) {
  const { plan, continuations, blankPages, print } = built;
  const checks = [];
  const add = (id, level, message, page) => checks.push({ id, level, message, ...(page ? { page } : {}) });
  const textLines = plan.flatMap(e => e.layout.placed.filter(l => l.text));
  const bodyLines = textLines.filter(l => !l.boxFitted);
  const minFontUsed = (bodyLines.length ? bodyLines : textLines).length
    ? Math.min(...(bodyLines.length ? bodyLines : textLines).map(l => l.size)) : null;
  const overflowLines = plan.filter(e => e.kind === 'original')
    .reduce((n, e) => n + (e.layout.overflowLines || 0), 0);
  // Fonte mínima
  if (minFontUsed != null && minFontUsed < print.minFontSize - 0.01)
    add('fonte-minima', 'erro', `Fonte de ${minFontUsed}pt abaixo do mínimo legível de ${print.minFontSize}pt.`);
  else add('fonte-minima', 'ok', `Fonte mínima usada ${minFontUsed ?? print.minFontSize}pt (mínimo ${print.minFontSize}pt).`);
  // Overflow / páginas extras
  if (overflowLines && !print.reflow)
    add('overflow', 'erro', `${overflowLines} linhas excedentes sem reflow: seriam cortadas.`);
  else if (overflowLines)
    // LIC-274: continuação muda contagem/mapeamento página por
    // página — reprova honesto, não sai como conferido.
    add('overflow', 'erro', `${overflowLines} ${overflowLines === 1 ? 'linha excedente refluída' : 'linhas excedentes refluídas'} p/ ${continuations} ${continuations === 1 ? 'página' : 'páginas'} de continuação; nenhuma linha perdida, mas não bate página por página com o original.`);
  else add('overflow', 'ok', 'Nenhum excedente: página por página como o original.');
  if (continuations || blankPages)
    add('paginas-extras', continuations ? 'erro' : 'aviso', `Total físico ${plan.length} páginas (original ${doc.pages.length}` +
      `${continuations ? `, +${continuations} ${continuations === 1 ? 'continuação' : 'continuações'}` : ''}${blankPages ? `, +${blankPages} ${blankPages === 1 ? 'branca' : 'brancas'} p/ fechar o booklet` : ''}); numeração/sumário recalculados.`);
  else add('paginas-extras', 'ok', `Total físico ${plan.length} páginas, igual ao original.`);
  // Sangria / trim
  const geo = plan.length ? printPageGeometry(plan[0].page, options) : null;
  if (print.profile === 'grafica' && print.bleedMm < 3)
    add('sangria', 'erro', `Perfil gráfica com sangria de ${print.bleedMm}mm (esperado 3mm).`);
  else if (print.bleedMm > 0 && !print.trimBox)
    add('sangria', 'aviso', `Sangria de ${print.bleedMm}mm sem TrimBox: a gráfica pode cortar no lugar errado.`);
  else if (print.cropMarks && !print.bleedMm)
    add('sangria', 'aviso', 'Marcas de corte sem sangria: arte encostada na borda pode deixar filete branco.');
  else add('sangria', 'ok', print.bleedMm
    ? `Sangria ${print.bleedMm}mm${print.cropMarks ? ' + marcas de corte' : ''}, TrimBox ${print.trimBox ? 'presente' : 'ausente'}, BleedBox ${print.bleedBox ? 'presente' : 'ausente'} (folha ${Math.round(geo.mediaWidth)}x${Math.round(geo.mediaHeight)}pt, trim ${Math.round(geo.trimWidth)}x${Math.round(geo.trimHeight)}pt).`
    : 'Sem sangria/marcas (perfil digital/caseira/booklet).');
  // Tofu: caractere fora do WinAnsi precisa da fonte Unicode embutida
  const tofu = [...new Set(textLines.flatMap(l => tofuChars(l.text)))];
  if (tofu.length)
    add('tofu', 'aviso', `Caracteres fora da fonte padrão (${tofu.slice(0, 20).join(' ')}${tofu.length > 20 ? '…' : ''}): saem na fonte Unicode embutida (Noto); sem ela virariam '?' no papel. Confira a prévia antes de imprimir.`);
  else add('tofu', 'ok', 'Nenhum caractere fora da fonte padrão (sem risco de tofu).');
  // Preto puro
  add('preto', print.pureBlack ? 'ok' : 'aviso', print.pureBlack
    ? 'Miolo em preto puro grayscale(0).'
    : 'Miolo fora do preto puro (rich black): pode sair borrado/quadricromia na gráfica.');
  // Margens
  let marginProblem = false;
  for (const entry of plan) {
    if (entry.kind === 'blank') continue;
    const { innerMargin, outerMargin } = entry.layout;
    if (print.mirroredMargins && innerMargin < outerMargin - 0.01) {
      add('margens', 'erro', `Página física ${entry.physicalIndex + 1}: margem interna ${Math.round(innerMargin)}pt menor que a externa ${Math.round(outerMargin)}pt (espelhamento invertido).`, entry.physicalIndex + 1);
      marginProblem = true;
    }
    if (outerMargin < 18) {
      add('margens', 'aviso', `Página física ${entry.physicalIndex + 1}: margem externa de só ${Math.round(outerMargin)}pt.`, entry.physicalIndex + 1);
      marginProblem = true;
    }
    const outside = entry.layout.placed.filter(l => l.text
      && (l.x < -0.5 || l.x + (l.width || 0) > entry.page.width + 0.5
        || l.y + (l.size || 0) > entry.page.height + 0.5));
    if (outside.length) {
      add('margens', 'erro', `Página física ${entry.physicalIndex + 1}: ${outside.length} ${outside.length === 1 ? 'linha' : 'linhas'} fora do trim.`, entry.physicalIndex + 1);
      marginProblem = true;
    }
  }
  if (!marginProblem) add('margens', 'ok', print.mirroredMargins
    ? 'Margem interna espelhada (lombada) maior que a externa em todas as páginas.'
    : 'Margens simétricas (sem espelhamento).');
  // Imagens: ausentes e resolução efetiva
  let images = 0, imagesMissing = 0, lowResImages = 0;
  const dpiFloor = print.profile === 'digital' ? 72 : 150;
  doc.pages.forEach((page, index) => {
    for (const image of page.images || []) {
      images++;
      if (!image.bytes?.length) {
        imagesMissing++;
        add('imagens', 'aviso', `Página ${index + 1}: arte ${image.name || 'imagem'} sem bytes, não será recolocada.`, index + 1);
        continue;
      }
      const px = imagePixelSize(image);
      if (!px) {
        add('imagens', 'aviso', `Página ${index + 1}: resolução da arte ${image.name || 'imagem'} desconhecida (bytes sem cabeçalho PNG/JPEG legível).`, index + 1);
        continue;
      }
      const dpi = Math.min(px.width / ((image.width || 1) / 72), px.height / ((image.height || 1) / 72));
      if (dpi < dpiFloor) {
        lowResImages++;
        add('imagens', 'aviso', `Página ${index + 1}: arte ${image.name || 'imagem'} a ${Math.round(dpi)} DPI efetivos (${px.width}x${px.height}px em ${Math.round(image.width)}x${Math.round(image.height)}pt), abaixo de ${dpiFloor} DPI p/ este perfil.`, index + 1);
      }
      const touchesEdge = image.x <= 2 || image.y <= 2
        || image.x + image.width >= page.width - 2 || image.y + image.height >= page.height - 2;
      if (touchesEdge && (print.profile === 'grafica') && !print.bleedMm)
        add('imagens', 'aviso', `Página ${index + 1}: arte encostada na borda sem sangria.`, index + 1);
    }
  });
  if (images && !imagesMissing && !lowResImages)
    add('imagens', 'ok', `${images} ${images === 1 ? 'arte' : 'artes'} com bytes e resolução >= ${dpiFloor} DPI efetivos.`);
  if (!images) add('imagens', 'ok', 'Sem arte embutida nas páginas.');
  // Tamanho de página inconsistente
  const sizes = new Set(doc.pages.map(pg => `${Math.round(pg.width)}x${Math.round(pg.height)}`));
  if (sizes.size > 1)
    add('tamanho-pagina', 'aviso', `Tamanhos de página variados no original: ${[...sizes].join(', ')}pt.`);
  const boxedTotal = plan.reduce((n, e) => n + (e.layout.boxStats?.boxed || 0), 0);
  const boxedOver = plan.reduce((n, e) => n + (e.layout.boxStats?.overflowed || 0), 0);
  const boxedOverflowLines = plan.reduce((n, e) => n + (e.layout.boxStats?.overflowLines || 0), 0);
  if (!boxedTotal) add('encaixe-caixa', 'ok', 'Sem caixas originais por bloco: mantido fluxo padrão por página.');
  else if (boxedOver && !print.reflow)
    add('encaixe-caixa', 'erro', `${boxedOver}/${boxedTotal} caixa(s) não couberam mesmo na fonte mínima declarada e o reflow está desligado: ${boxedOverflowLines} linha(s) seriam cortadas.`);
  else if (boxedOver)
    add('encaixe-caixa', 'erro', `${boxedOver}/${boxedTotal} caixa(s) não couberam mesmo na fonte mínima declarada: ${boxedOverflowLines} linha(s) excedentes refluídas p/ a página de continuação, nenhuma linha perdida, mas não bate página por página com o original.`);
  else add('encaixe-caixa', 'ok', `${boxedTotal} caixa(s) encaixadas bloco a bloco no retângulo original.`);
  // LIC-276: diagramação vs original entra no preflight como erro
  // nomeado quando geometria declarada se perde (arte/colunas/caixa).
  let diagramacaoOk = true;
  for (const entry of plan) {
    if (entry.kind !== 'original') continue;
    const chk = diagramacaoOriginalCheck(entry.page, entry.layout,
      (entry.page.images || []).filter(i => i.bytes?.length).length);
    if (!chk.ok) { diagramacaoOk = false;
      add('diagramacao-original', 'erro',
        `Página ${entry.index + 1}: ${chk.divergences.join('; ')} — não sai como conferida.`,
        entry.index + 1); }
    else if (chk.artExpected || chk.colsExpected >= 2 || chk.figures)
      add('diagramacao-original', 'ok',
        `Página ${entry.index + 1}: arte/colunas/caixas batem com o original declarado.`,
        entry.index + 1);
  }
  const summary = { profile: print.profile, sourcePages: doc.pages.length, physicalPages: plan.length,
    continuations, blankPages, overflowLines, minFontUsed, minFontSize: print.minFontSize,
    bleedMm: print.bleedMm, cropMarks: print.cropMarks, trimBox: print.trimBox, bleedBox: print.bleedBox,
    pureBlack: print.pureBlack, mirroredMargins: print.mirroredMargins, imposition: print.imposition,
    images, imagesMissing, lowResImages, diagramacaoOk,
    errors: checks.filter(c => c.level === 'erro').length,
    warnings: checks.filter(c => c.level === 'aviso').length };
  const report = checks.map(c => `Preflight ${c.level === 'ok' ? '✓' : c.level === 'aviso' ? '⚠' : '✗'} [${c.id}] ${c.message}`);
  return { ok: summary.errors === 0, profile: print.profile, checks, summary, report };
}
export function preflightDocument(doc, options = {}) {
  return preflightFromPlan(doc, buildPhysicalPlan(doc, options), options);
}

// ---------- renderizador PDF a partir do documento ----------
export async function renderPdfDocument(doc, pdfLib, options = {}) {
  const { PDFDocument, StandardFonts, rgb, grayscale, PDFName, PDFString, PDFHexString, PDFArray, PDFDict, PDFNumber } = pdfLib;
  const print = normalizePrintOptions(options);
  // Miolo em preto puro (grayscale 0), sem rich black de 4 chapas.
  // Vale p/ tudo que o motor desenha: corpo, título, capitular, filete
  // e grade de tabela. Não há opção explícita de cor em options; a
  // page.headingColor é detectada do original, então o pureBlack vence
  // ela (com pureBlack:false ela volta a ser respeitada).
  const pureBlackColor = grayscale ? grayscale(0) : rgb(0, 0, 0);
  const bodyColor = print.pureBlack ? pureBlackColor : rgb(0.08, 0.06, 0.04);
  const accentColor = print.pureBlack ? pureBlackColor : rgb(0.45, 0.08, 0.08);
  const pdf = await PDFDocument.create();
  // Metadados de livro de verdade (título/autor/assunto/língua).
  try {
    pdf.setTitle(doc.title || 'Livro traduzido');
    pdf.setAuthor(options.author || "Rubik's Cube Human Rights");
    pdf.setSubject(options.subject || 'Livro traduzido página por página com o Tradutor de Livros RPG');
    pdf.setKeywords(options.keywords || ['tradução', 'RPG', 'livro']);
    pdf.setProducer('Tradutor de Livros RPG');
    pdf.setCreator('Tradutor de Livros RPG');
    const docLang = langCode(options.language || doc.pages[0]?.language);
    if (docLang) pdf.setLanguage(docLang);
  } catch { /* metadado é bônus */ }
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  const monoBold = await pdf.embedFont(StandardFonts.CourierBold);
  const monoOblique = await pdf.embedFont(StandardFonts.CourierOblique);
  const monoBoldOblique = await pdf.embedFont(StandardFonts.CourierBoldOblique);
  const oblique = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const boldOblique = await pdf.embedFont(StandardFonts.HelveticaBoldOblique);
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const serifBoldItalic = await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  // Unicode: Noto Sans lazy (options.unicodeFonts) p/ o que sai do
  // WinAnsi — guarani/tupi/grego/cirílico não viram '?' no PDF.
  let unicode = null, unicodeBold = null;
  // 1.1.246 G0: fallback de fonte OBSERVÁVEL (fb= no log), nunca
  // silencioso: motivo enum, sem texto/chave.
  const fontReport = { solicitado: !!options.unicodeFonts,
    fontkit: !!(options.fontkit?.default || options.fontkit),
    embutido: false, motivo: options.unicodeFonts ? 'pendente' : 'nao_solicitado',
    originaisBloqueadasLicenca: 0, originaisLicencaDesconhecida: 0,
    baixadasBloqueadasLicenca: 0, baixadasLicencaDesconhecida: 0 };
  // fsType também nas fontes BAIXADAS (Noto e afins), não só nas
  // originais reembutidas: licença conhecida que proíbe subset/
  // embutir barra antes do embedFont, com motivo nomeado.
  // Desconhecido não é permissão nem proibição provada: conta no
  // relatório e mantém o caminho (a fonte baixada é a declarada
  // OFL no NOTICE; o fsType real dela é conferido aqui em runtime).
  const embedDownloaded = async fonts => {
    const regular = fonts?.regular, bold = fonts?.bold || regular;
    for (const bytes of [regular, bold]) {
      if (!bytes?.length) continue;
      const permission = fontEmbeddingPermission(bytes);
      if (permission.level === 'unknown') fontReport.baixadasLicencaDesconhecida++;
      else if (!permission.embedAllowed) {
        fontReport.baixadasBloqueadasLicenca++;
        return { regular: null, bold: null, motivo: permission.reason };
      }
    }
    pdf.registerFontkit(options.fontkit.default || options.fontkit);
    return { regular: await pdf.embedFont(regular, { subset: true }),
      bold: await pdf.embedFont(bold, { subset: true }), motivo: 'ok' };
  };
  if (options.unicodeFonts && (options.fontkit?.default || options.fontkit)) {
    try {
      const embedded = await embedDownloaded(options.unicodeFonts);
      unicode = embedded.regular; unicodeBold = embedded.bold;
      fontReport.embutido = !!unicode;
      fontReport.motivo = unicode ? 'ok' : embedded.motivo;
    } catch { unicode = unicodeBold = null; fontReport.motivo = 'embed_falhou'; }
  } else if (options.unicodeFonts) fontReport.motivo = 'sem_fontkit';
  // Hebraico: fonte padrão não tem glifo; Noto Sans Hebrew lazy (options).
  let hebrew = null, hebrewBold = null;
  if (options.hebrewFonts && (options.fontkit?.default || options.fontkit)) {
    try {
      const embedded = await embedDownloaded(options.hebrewFonts);
      hebrew = embedded.regular; hebrewBold = embedded.bold;
      if (!hebrew) fontReport.hebrewMotivo = embedded.motivo;
    } catch { hebrew = hebrewBold = null; }
  }
  // 1) Fonte original extraída do PDF e reembutida (fontkit lazy via
  // options.fontkit). Teste com PDF real (Handbook Rifts) mostrou:
  // subset de livro em inglês NÃO tem glifo de ã/ç/é, e encodeText do
  // pdf-lib nunca lança — desenharia o .notdef (enfeite) no lugar.
  // Então a cobertura é conferida de verdade (characterSet do fontkit)
  // e o caractere faltante sai na fonte mapeada próxima, só ele;
  // o resto da linha fica na fonte original. Relatório lista os faltantes.
  const embeddedFonts = new Map();
  const fontkitLib = options.fontkit?.default || options.fontkit;
  if (fontkitLib) {
    try { pdf.registerFontkit(fontkitLib); } catch { /* segue sem */ }
    const seen = new Set();
    for (const page of doc.pages) for (const file of page.fontFiles || []) {
      if (!file?.data?.length || seen.has(file.name)) continue;
      seen.add(file.name);
      try {
        const bytes = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
        // Licença legível por máquina antes de reembutir subset:
        // restricted/preview-print/no-subsetting/bitmap-only não
        // entra; cai na fonte mapeada e o relatório conta.
        const permission = fontEmbeddingPermission(bytes);
        if (permission.level === 'unknown') {
          // Desconhecido não é permissão nem proibição provada:
          // conta no relatório e mantém o caminho atual da fonte
          // já embutida no livro da pessoa, sem fingir licença.
          fontReport.originaisLicencaDesconhecida++;
        } else if (!permission.embedAllowed) {
          fontReport.originaisBloqueadasLicenca++;
          continue;
        }
        // CFF/OpenType (OTTO): subset do pdf-lib gera fonte inválida
        // (conferido no BureauAgency do Handbook) — cai no mapeamento.
        if (String.fromCharCode(...bytes.slice(0, 4)) === 'OTTO') continue;
        const fkFont = fontkitLib.create(bytes);
        // Cobertura de verdade: glifo com desenho. (No subset do
        // Handbook o espaço mapeia p/ um ornamento © — bbox vazio/errado
        // não conta, e espaço sempre sai na fonte mapeada.)
        const coverage = new Set((fkFont.characterSet || []).filter(cp => {
          if (cp === 32) return false;
          try { const g = fkFont.glyphForCodePoint(cp); return g && g.bbox && g.bbox.maxX > g.bbox.minX; }
          catch { return false; }
        }));
        if (coverage.size < 30) continue; // subset miúdo demais p/ corpo
        // Subset small-caps (título) tem 'a' quase da altura do 'A' e
        // ligaduras tt/ff mapeadas na letra simples — não serve p/ corpo.
        const bboxOf = cp => { try { return fkFont.glyphForCodePoint(cp)?.bbox || null; } catch { return null; } };
        const heightOf = cp => { const b = bboxOf(cp); return b ? b.maxY - b.minY : 0; };
        const widthOf = cp => { const b = bboxOf(cp); return b ? b.maxX - b.minX : 0; };
        // Subset de título/ligadura: 'a' da altura do 'A', ou 't'/'f'
        // largo demais (glifo tt/ffi mapeado na letra simples, conferido
        // no Handbook), ou letras distintas com bbox idêntico (.notdef).
        const sample = [97, 101, 105, 111, 115, 116].map(cp => bboxOf(cp))
          .filter(Boolean).map(b => `${Math.round(b.maxX - b.minX)}x${Math.round(b.maxY - b.minY)}`);
        const smallCaps = (heightOf(65) > 0 && heightOf(97) > heightOf(65) * 0.78)
          || (widthOf(105) > 0 && (widthOf(116) > widthOf(105) * 1.7 || widthOf(102) > widthOf(105) * 2.2))
          || (sample.length >= 4 && new Set(sample).size <= 2);
        embeddedFonts.set(file.name, {
          font: await pdf.embedFont(bytes, { subset: true }), coverage, name: file.name, smallCaps,
          bold: /bold|black|heavy/i.test(file.name), italic: /italic|oblique/i.test(file.name)
        });
      } catch { /* fonte não embutível: fallback mapeado */ }
    }
  }
  const mappedFont = page => {
    const names = (page.fonts || []).join(' ').toLowerCase();
    if (/courier|mono|consol/.test(names)) return { regular: mono, bold: monoBold, italic: monoOblique, boldItalic: monoBoldOblique, source: 'mapeada mono' };
    if (/times|serif|garamond|georgia|book|roman|palatino/.test(names)) return { regular: serif, bold: serifBold, italic: serifItalic, boldItalic: serifBoldItalic, source: 'mapeada serifada' };
    return { regular: font, bold, italic: oblique, boldItalic: boldOblique, source: 'mapeada sem serifa' };
  };
  const pageFonts = page => {
    const mapped = mappedFont(page);
    const files = (page.fontFiles || []).map(f => embeddedFonts.get(f.name)).filter(Boolean);
    if (files.length) {
      // Regular = maior cobertura com minúsculas (fonte de título tipo
      // Broad/Impact tem subset miúdo e sem caixa baixa de verdade).
      const score = f => f.coverage.size + (f.coverage.has(97) && f.coverage.has(101) ? 500 : 0) - (f.smallCaps ? 1000 : 0)
        + (/roman|regular|book|text/i.test(f.name) ? 200 : 0);
      const byScore = [...files].sort((a, b) => score(b) - score(a));
      const regular = byScore.find(f => !f.bold && !f.italic) || byScore[0];
      const boldFile = byScore.find(f => f.bold && !f.italic) || byScore.find(f => f.bold) || regular;
      const italicFile = byScore.find(f => f.italic && !f.bold) || regular;
      const boldItalicFile = byScore.find(f => f.bold && f.italic) || boldFile;
      return { regular, bold: boldFile, italic: italicFile, boldItalic: boldItalicFile,
        fallbackRegular: mapped.regular, fallbackBold: mapped.bold,
        fallbackItalic: mapped.italic, fallbackBoldItalic: mapped.boldItalic,
        source: `original reembutida (${files.map(f => f.name).join(', ')}) + ${mapped.source} nos glifos faltantes`,
        embedded: true, missing: new Set() };
    }
    const entry = f => ({ font: f, coverage: null });
    return { regular: entry(mapped.regular), bold: entry(mapped.bold),
      italic: entry(mapped.italic), boldItalic: entry(mapped.boldItalic),
      fallbackRegular: mapped.regular, fallbackBold: mapped.bold,
      fallbackItalic: mapped.italic, fallbackBoldItalic: mapped.boldItalic,
      source: mapped.source, embedded: false, missing: new Set() };
  };
  // Divide o texto em trechos: coberto pela fonte original x faltante
  // (vai na mapeada). coverage null = fonte padrão, texto saneado WinAnsi.
  const fontRuns = (fonts, text, isBold, isItalic) => {
    const entry = isBold && isItalic ? (fonts.boldItalic || fonts.bold)
      : isBold ? fonts.bold : isItalic ? (fonts.italic || fonts.regular) : fonts.regular;
    const fallback = isBold && isItalic ? (fonts.fallbackBoldItalic || fonts.fallbackBold)
      : isBold ? fonts.fallbackBold : isItalic ? (fonts.fallbackItalic || fonts.fallbackRegular)
      : fonts.fallbackRegular;
    if (!entry.coverage) {
      if ((hebrew && /[\u0590-\u05ff]/.test(text)) || (unicode && needsUnicodeRun(text))) {
        const runs = [];
        for (const ch of String(text)) {
          const isHeb = hebrew && /[\u0590-\u05ff]/.test(ch);
          const isUni = !isHeb && unicode && needsUnicodeRun(ch);
          const runFont = isHeb ? (isBold ? hebrewBold : hebrew)
            : isUni ? (isBold ? unicodeBold : unicode) : entry.font;
          const runText = (isHeb || isUni) ? ch : safeText(ch);
          if (runs.length && runs[runs.length - 1].font === runFont) runs[runs.length - 1].text += runText;
          else runs.push({ text: runText, font: runFont });
        }
        return runs;
      }
      return [{ text: safeText(text), font: entry.font }];
    }
    const runs = [];
    for (const ch of String(text)) {
      const covered = ch !== ' ' && entry.coverage.has(ch.codePointAt(0));
      if (!covered && ch.trim()) fonts.missing.add(ch);
      const isUni = !covered && unicode && needsUnicodeRun(ch);
      const runFont = covered ? entry.font : isUni ? (isBold ? unicodeBold : unicode) : fallback;
      const runText = (covered || isUni) ? ch : safeText(ch);
      if (runs.length && runs[runs.length - 1].font === runFont) runs[runs.length - 1].text += runText;
      else runs.push({ text: runText, font: runFont });
    }
    return runs.length ? runs : [{ text: '', font: entry.font }];
  };
  // Medição repetida (palavra/espaço/linha nos dois sentidos do
  // desenho) é o custo difuso do render: cache por fonte+tamanho+
  // texto, teto p/ não segurar o livro inteiro na memória.
  const widthCache = new WeakMap();
  const runsWidth = (runs, size) => runs.reduce((sum, r) => {
    let byKey = widthCache.get(r.font);
    if (!byKey) { byKey = new Map(); widthCache.set(r.font, byKey); }
    const key = size + '\0' + r.text;
    let w = byKey.get(key);
    if (w === undefined) {
      try { w = r.font.widthOfTextAtSize(r.text, size); } catch { w = 0; }
      if (byKey.size > 6000) byKey.clear();
      byKey.set(key, w);
    }
    return sum + w;
  }, 0);
  const report = [];
  // 1.1.121: caracteres de corpo realmente desenhados (drawText),
  // não do plano — fonte sem glifo devolve run vazio e o plano
  // contava texto que nunca saiu na folha (PDF branco com número).
  let renderedCount = 0, offBoxCount = 0;
  const renderedPages = new Set(), offBoxPages = new Set();
  const renderedPageChars = new Map(); // 1.1.126: só contagens p/ pDist do ticket
  const headingTargets = []; // {title, level, pageIndex físico, y}
  const pdfPages = [];
  const built = buildPhysicalPlan(doc, options, page => {
    const fonts = pageFonts(page);
    return { fonts, measure: (text, size, isBold, isItalic) => runsWidth(fontRuns(fonts, text, isBold, isItalic), size) };
  });
  const { plan, continuations, blankPages, sourceFirstPhysical } = built;
  report.push(...built.warnings);
  if (continuations)
    report.push(`Reflow: ${continuations} ${continuations === 1 ? 'página' : 'páginas'} de continuação ${continuations === 1 ? 'inserida' : 'inseridas'} na fonte mínima de ${print.minFontSize}pt; total físico ${plan.length} páginas (original ${doc.pages.length}), numeração e sumário recalculados p/ as páginas físicas.`);
  if (options.diplomatic)
    report.push(`Layout diplomático espelhado (ONU): original à esquerda, tradução à direita, A4, ${plan.length} folhas p/ ${doc.pages.length} páginas-fonte; arte/caixas do original fora da folha de conferência.`);
  if (print.profile)
    report.push(`Perfil PDF: ${PDF_PROFILES[print.profile].label}.`);
  if (print.imposition === 'booklet')
    report.push(`Booklet: imposição frente-verso, ordem de saída das páginas lógicas ${[...plan].sort((a, b) => a.outputIndex - b.outputIndex).map(e => e.kind === 'blank' ? 'branca' : e.physicalIndex + 1).join(', ')}${blankPages ? ` (${blankPages} ${blankPages === 1 ? 'branca' : 'brancas'} p/ fechar múltiplo de 4)` : ''}; fólio e sumário seguem a numeração lógica.`);
  if (print.bleedMm || print.cropMarks)
    report.push(`Impressão: sangria ${print.bleedMm}mm${print.cropMarks ? ' + marcas de corte' : ''}${print.trimBox ? ' + TrimBox' : ''}${print.bleedBox ? ' + BleedBox' : ''}.`);
  const preflight = preflightFromPlan(doc, built, options);
  report.push(...preflight.report);
  let lastHeading = doc.title || '';
  const continuationsByIndex = new Map();
  for (const e of plan) if (e.kind === 'continuation')
    continuationsByIndex.set(e.index, (continuationsByIndex.get(e.index) || 0) + 1);
  for (const entry of [...plan].sort((a, b) => a.outputIndex - b.outputIndex)) {
    const { page, index, physicalIndex, kind, layout, fonts, measure } = entry;
    const geo = printPageGeometry(page, options);
    entry.geo = geo;
    const pdfPage = pdf.addPage([geo.mediaWidth, geo.mediaHeight]);
    pdfPages[entry.outputIndex] = pdfPage;
    try {
      pdfPage.node.set(PDFName.of('MediaBox'), pdf.context.obj(geo.mediaBox));
      // 1.1.124: CropBox explícito = área visível no visualizador
      // (ISO 32000); sem ele, o padrão é a MediaBox, mas declarar
      // tira a dúvida e a guarda abaixo mede contra o trim visível.
      pdfPage.node.set(PDFName.of('CropBox'), pdf.context.obj(geo.mediaBox));
      if (print.trimBox) pdfPage.node.set(PDFName.of('TrimBox'), pdf.context.obj(geo.trimBox));
      if (print.bleedBox) pdfPage.node.set(PDFName.of('BleedBox'), pdf.context.obj(geo.bleedBox));
    } catch { /* caixa é p/ gráfica; não derruba a página */ }
    const ox = geo.offset, oy = geo.offset; // trim dentro da folha física
    const X = x => x + ox, Y = yTop => oy + page.height - yTop;
    // 1.1.124 limites visíveis: drawText fora do trim (CropBox da
    // página do livro) é cortado pelo visualizador — contava como
    // desenhado e o PDF saía branco com guarda verde. Só o que cai
    // dentro da caixa visível conta p/ renderedChars; o resto vai
    // p/ offBoxChars e dispara a remontagem A4 pura no api.js.
    const [vx0, vy0, vx1, vy1] = geo.trimBox;
    const countDrawn = (text, x, y, size, width) => {
      if (!text || (size || 0) < 5) return;
      const inBox = x >= vx0 - 1 && y >= vy0 - 1 &&
        x + Math.max(0, width || 0) <= vx1 + 1 && y + size <= vy1 + 1;
      if (inBox) { renderedCount += text.length; renderedPages.add(entry.outputIndex);
        renderedPageChars.set(entry.outputIndex, (renderedPageChars.get(entry.outputIndex) || 0) + text.length); }
      else { offBoxCount += text.length; offBoxPages.add(entry.outputIndex); }
    };
    // Arte/caixa encostada na borda do trim estende até a sangria.
    const bleedExtend = box => {
      if (!geo.bleedPt) return box;
      const b = { ...box }, eps = 2;
      if (b.x <= eps) { b.width += b.x + geo.bleedPt; b.x = -geo.bleedPt; }
      if (b.y <= eps) { b.height += b.y + geo.bleedPt; b.y = -geo.bleedPt; }
      if (b.x + b.width >= page.width - eps) b.width = page.width + geo.bleedPt - b.x;
      if (b.y + b.height >= page.height - eps) b.height = page.height + geo.bleedPt - b.y;
      return b;
    };
    let imagesPlacedCount = 0; // 1.1.227: só conta arte embutida de verdade
    // LIC-279: fundo original reconstruído + cobertura opaca sobre
    // cada linha antiga; tradução desenha por cima nos retângulos.
    if (kind === 'original' && page.background?.bytes?.length) {
      try {
        const bg = page.background;
        const embeddedBg = bg.format === 'png' ? await pdf.embedPng(bg.bytes) : await pdf.embedJpg(bg.bytes);
        pdfPage.drawImage(embeddedBg, { x: X(bg.x || 0), y: Y((bg.y || 0) + bg.height),
          width: bg.width, height: bg.height });
        imagesPlacedCount++;
        for (const cover of page.covers || []) {
          // LIC-281: cobertura na cor do fundo da linha quando
          // declarada (faixa azul), branco só sem cor conhecida.
          pdfPage.drawRectangle({ x: X(cover.x), y: Y(cover.y + cover.height),
            width: cover.width, height: cover.height,
            color: normalizeRgb(cover.color, rgb) || rgb(1, 1, 1) });
        }
      } catch { report.push(`Página ${index + 1}: fundo original não embutível.`); }
    }
    for (const image of kind === 'original' ? (page.images || []) : []) {
      if (!image.bytes) { report.push(`Página ${index + 1}: arte sem bytes extraídos (${image.name || 'imagem'}), não recolocada.`); continue; }
      try {
        const embedded = image.format === 'png' ? await pdf.embedPng(image.bytes) : await pdf.embedJpg(image.bytes);
        const img = bleedExtend(image);
        pdfPage.drawImage(embedded, {
          x: X(img.x), y: Y(img.y + img.height),
          width: img.width, height: img.height
        });
        imagesPlacedCount++;
      } catch { report.push(`Página ${index + 1}: arte não embutível (${image.name || 'imagem'}).`); }
    }
    // LIC-276: figura detectada (VLM opt-in) vira caixa marcada na
    // posição original — nunca a imagem do scan com inglês impresso.
    for (const fig of kind === 'original' ? (page.figures || []) : []) {
      try {
        pdfPage.drawRectangle({ x: X(fig.x), y: Y(fig.y + fig.height),
          width: fig.width, height: fig.height,
          borderColor: rgb(0.35, 0.35, 0.35), borderWidth: 0.8,
          color: rgb(0.92, 0.92, 0.92), opacity: 0.5 });
      } catch { /* figura inválida não derruba a página */ }
    }
    for (const rawBox of kind === 'original' ? (page.boxes || []) : []) {
      const box = bleedExtend(rawBox);
      const toRgb = c => normalizeRgb(c, rgb);
      try {
        pdfPage.drawRectangle({ x: X(box.x), y: Y(box.y + box.height), width: box.width, height: box.height,
          color: toRgb(box.fill) || undefined, borderColor: toRgb(box.stroke) || undefined,
          borderWidth: box.stroke ? 0.7 : 0, opacity: box.fill ? 0.55 : 1 });
      } catch { /* caixa inválida não derruba a página */ }
    }
    const imagesPlaced = imagesPlacedCount;
    const imagesTotal = (page.images || []).length;
    const contCount = continuationsByIndex.get(index) || 0;
    if (kind === 'blank') {
      report.push(`Página branca de fechamento do booklet (lógica ${physicalIndex + 1}, saída ${entry.outputIndex + 1}).`);
    } else if (kind === 'original') {
      report.push(`Página ${index + 1} (física ${physicalIndex + 1}): ${Math.round(page.width)}x${Math.round(page.height)}pt, ${layout.columns} ${layout.columns===1?'coluna':'colunas'}, fonte ${layout.fontSize}pt (${fonts.source}), margem interna ${Math.round(layout.innerMargin)}pt / externa ${Math.round(layout.outerMargin)}pt (${layout.side}), arte ${imagesPlaced}/${imagesTotal} ${imagesPlaced===1?'recolocada':'recolocadas'}${layout.cover ? ', texto sobre arte de fundo' : ''}${layout.fits ? ', coube sem vazar' : print.reflow && contCount ? `, excedente de ${layout.overflowLines} ${layout.overflowLines === 1 ? 'linha' : 'linhas'} refluído p/ ${contCount} ${contCount === 1 ? 'página' : 'páginas'} de continuação (físicas ${physicalIndex + 2}–${physicalIndex + 1 + contCount}) na fonte mínima de ${print.minFontSize}pt, nenhuma linha perdida` : `, NÃO coube (${layout.overflowLines} linhas excedentes, reflow desligado)`}.`);
    } else {
      report.push(`Página ${index + 1} continuação ${entry.chunk} (física ${physicalIndex + 1}): ${layout.placed.filter(l => l.text).length} linhas do excedente, margem interna ${Math.round(layout.innerMargin)}pt / externa ${Math.round(layout.outerMargin)}pt (${layout.side})${layout.overflowLines ? `, restam ${layout.overflowLines} linhas p/ a próxima continuação` : ''}.`);
    }
    // 1.1.135: cor do título original vale também capitular/filete/
    // caixa quando não é preto puro (digital mantém, gráfica preto).
    const headingRgb = normalizeRgb(page.headingColor, rgb) || rgb(0.45, 0.08, 0.08);
    const pageAccent = print.pureBlack ? pureBlackColor : headingRgb;
    const drawLine = line => {
      const color = normalizeRgb(line.color, rgb)
        || (line.type === 'heading' ? pageAccent : bodyColor);
      const runs = line.runs?.length ? line.runs
        : [{ text: line.text, bold: line.bold, italic: line.type === 'box' }];
      const naturalW = runs.reduce((n, r) => n + measure(r.text, line.size, r.bold, r.italic), 0);
      const x = line.rtl
        ? line.x + (line.width || layout.columnWidth) - naturalW - (line.indent || 0)
        : line.x + (line.indent || 0);
      const y = Y(line.y + line.size);
      // Ligaduras fi/fl só se a fonte original tiver o glifo.
      const ligature = (text, isBold, isItalic) => {
        const e = isBold && isItalic ? fonts.boldItalic : isBold ? fonts.bold
          : isItalic ? fonts.italic : fonts.regular;
        let t = text;
        if (e?.coverage?.has(0xFB01)) t = t.replace(/fi/g, 'ﬁ');
        if (e?.coverage?.has(0xFB02)) t = t.replace(/fl/g, 'ﬂ');
        return t;
      };
      const drawStyled = (styledRuns, startX) => {
        let cx = startX;
        for (const run of styledRuns) {
          const text = ligature(line.rtl ? toVisualOrder(run.text) : run.text, run.bold, run.italic);
          for (const sub of fontRuns(fonts, text, run.bold, run.italic)) {
            const subW = runsWidth([sub], line.size);
            if (sub.text) { pdfPage.drawText(sub.text, { x: X(cx), y, size: line.size, font: sub.font, color });
              countDrawn(sub.text, X(cx), y, line.size, subW); }
            cx += subW;
          }
        }
        return cx;
      };
      const justifyExtra = line.width && line.text.includes(' ')
        ? Math.max(0, line.width - (line.indent || 0) - naturalW)
          / Math.max(1, (line.text.match(/ /g) || []).length) : 0;
      // 1.1.132: justificar abrindo buraco entre palavras é pior que
      // alinhar à esquerda — teto de ~0,45× fonte por espaço.
      if (line.justify && line.width && line.text.includes(' ') && !line.rtl
          && justifyExtra <= line.size * 0.45) {
        const target = line.width - (line.indent || 0);
        const spaces = (line.text.match(/ /g) || []).length;
        const extra = justifyExtra;
        let cx = x;
        runs.forEach(run => {
          run.text.split(/( )/).filter(Boolean).forEach(part => {
            if (part === ' ') cx += measure(' ', line.size, run.bold, run.italic) + extra;
            else cx = drawStyled([{ ...run, text: part }], cx);
          });
        });
      } else {
        drawStyled(line.rtl ? [...runs].reverse() : runs, x);
      }
      if (line.dropCap) {
        const capSize = line.size * 3.1;
        // Capitular fora do WinAnsi (cirílico/grego) sai na fonte
        // Unicode via fontRuns, não vira '?' pelo safeText (1.1.129).
        let capX = line.x; // 1.1.227: runs de fontes distintas avançam, não sobrepõem
        for (const run of fontRuns(fonts, line.dropCap, true, false)) {
          if (!run.text) continue;
          pdfPage.drawText(run.text, { x: X(capX), y: Y(line.y + capSize - line.size * 0.55),
            size: capSize, font: run.font, color: pageAccent });
          capX += run.font.widthOfTextAtSize ? run.font.widthOfTextAtSize(run.text, capSize) : 0;
        }
      }
    };
    // 1.1.135: caixa markdown (>) ganha borda/fundo leve quando a
    // página não traz caixas vetoriais do original.
    if (!(page.boxes || []).length && !layout.cover) {
      let curBox = null;
      const boxGroups = [];
      for (const l of layout.placed) {
        if (l.type === 'box' && l.text) {
          const colX = Math.round(l.x);
          if (curBox && curBox.colX === colX && l.y - curBox.yBottom < l.size * 2.5) {
            curBox.yBottom = l.y + l.size;
            curBox.w = Math.max(curBox.w, l.width || layout.columnWidth);
          } else {
            curBox = { colX, x: l.x, yTop: l.y, yBottom: l.y + l.size, w: l.width || layout.columnWidth };
            boxGroups.push(curBox);
          }
        } else if (l.text) curBox = null; // respiro em branco não parte a caixa
      }
      for (const bg of boxGroups) {
        try {
          pdfPage.drawRectangle({
            x: X(bg.x - 3), y: Y(bg.yBottom + 3), width: bg.w + 6, height: bg.yBottom - bg.yTop + 6,
            borderColor: pageAccent, borderWidth: 0.6,
            ...(print.pureBlack ? {} : { color: pageAccent, opacity: 0.06 })
          });
        } catch { /* caixa decorativa não derruba */ }
      }
    }
    for (const line of layout.placed) {
      if (line.type === 'vrule') {
        pdfPage.drawLine({ start: { x: X(line.x), y: Y(line.y) },
          end: { x: X(line.x), y: Y(line.y2 ?? page.height - line.y) },
          color: pageAccent, thickness: 0.5, opacity: 0.35 });
        continue;
      }
      if (line.type === 'rule') {
        const w = line.width || layout.columnWidth;
        pdfPage.drawLine({ start: { x: X(line.x ?? layout.marginLeft), y: Y(line.y) },
          end: { x: X((line.x ?? layout.marginLeft) + w), y: Y(line.y) },
          color: pageAccent, thickness: 0.8 });
        continue;
      }
      if (!line.text) continue;
      if (line.type === 'heading') {
        lastHeading = line.text;
        headingTargets.push({ title: line.text, level: line.level || 1, pageIndex: entry.outputIndex, logicalIndex: physicalIndex, sourceIndex: index, y: line.y });
      }
      if (line.type === 'table' && line.cellLines && line.columnWidths) {
        let cx = line.x;
        const order = line.cellLines.map((cell, c) => c);
        if (line.rtl) order.reverse();
        for (const c of order) {
          const cell = line.cellLines[c];
          if (cell) {
            const styled = line.cellRuns?.[c]?.length ? line.cellRuns[c]
              : [{ text: cell, bold: false, italic: false }];
            const cellWidth = styled.reduce((n, r) => n + measure(r.text, line.size, r.bold, r.italic), 0);
            let rx = line.rtl ? cx + line.columnWidths[c] - 3 - cellWidth : cx + 3;
            for (const run of (line.rtl ? [...styled].reverse() : styled)) {
              const text = line.rtl ? toVisualOrder(run.text) : run.text;
              for (const sub of fontRuns(fonts, text, run.bold, run.italic)) {
                const subW = runsWidth([sub], line.size);
                if (sub.text) { pdfPage.drawText(sub.text, { x: X(rx), y: Y(line.y + line.size),
                  size: line.size, font: sub.font, color: bodyColor });
                  countDrawn(sub.text, X(rx), Y(line.y + line.size), line.size, subW); }
                rx += subW;
              }
            }
          }
          cx += line.columnWidths[c];
        }
      } else drawLine(line);
    }
    // Grade da tabela nas larguras reais das colunas.
    const tableLines = layout.placed.filter(l => l.type === 'table' && l.columnWidths);
    if (tableLines.length) {
      const x0 = Math.min(...tableLines.map(l => l.x)) - 2;
      const widths = tableLines[0].columnWidths;
      const x1 = x0 + widths.reduce((a, b) => a + b, 0);
      const yTop = Math.min(...tableLines.map(l => l.y)) - 3;
      const yBottom = Math.max(...tableLines.map(l => l.y + l.size)) + 3;
      try {
        pdfPage.drawRectangle({ x: X(x0), y: Y(yBottom), width: x1 - x0, height: yBottom - yTop,
          borderColor: print.pureBlack ? pureBlackColor : rgb(0.45, 0.35, 0.25), borderWidth: 0.7 });
        let gx = x0;
        for (const w of widths.slice(0, -1)) {
          gx += w;
          pdfPage.drawLine({ start: { x: X(gx), y: Y(yTop) }, end: { x: X(gx), y: Y(yBottom) },
            color: print.pureBlack ? pureBlackColor : rgb(0.65, 0.55, 0.45), thickness: 0.5 });
        }
        for (const l of tableLines.slice(1)) {
          const gy = Y(l.y - 2);
          pdfPage.drawLine({ start: { x: X(x0), y: gy }, end: { x: X(x1), y: gy },
            color: print.pureBlack ? pureBlackColor : rgb(0.75, 0.65, 0.55), thickness: 0.4 });
        }
      } catch { /* grade é enfeite, nunca derruba */ }
    }
    // Conferência visual automática vs original, divergências marcadas.
    const cmp = comparePageVisual(page, layout, imagesPlaced);
    if (kind === 'original' && (cmp.origChars || (page.boxes || []).length || (page.fonts || []).length)) {
      report.push(`Página ${index + 1} vs original: texto ${cmp.placedChars}/${cmp.origChars} caracteres, arte ${imagesPlaced}/${imagesTotal}, caixas vetoriais ${(page.boxes || []).length} ${(page.boxes||[]).length===1?'redesenhada':'redesenhadas'}, fonte ${fonts.source}.`);
      for (const d of cmp.divergences) report.push(`Página ${index + 1} ⚠ divergência: ${d}.`);
    }
    if (kind === 'original' && fonts.embedded && fonts.missing.size) {
      report.push(`Página ${index + 1}: glifos ausentes na fonte original (${[...fonts.missing].join(' ')}) desenhados na fonte mapeada próxima.`);
    }
    if (kind === 'original' && (options.sample || page.sample)) {
      const label = options.sampleLabel || 'SAMPLE - VOID';
      pdfPage.drawText(label, {
        x: X(page.width / 2 - bold.widthOfTextAtSize(label, 54) / 2),
        y: oy + page.height / 2, size: 54, font: bold,
        color: rgb(0.85, 0.25, 0.2), opacity: 0.28, rotate: pdfLib.degrees(35)
      });
    }
    // 1.1.110: nenhum crédito/marca d'água em página nenhuma do PDF.
    // Notas de rodapé: filete curto + notas miúdas acima do número.
    if (layout.footnotes?.length) {
      const noteSize = Math.max(8, layout.fontSize * 0.78);
      let noteY = layout.margin + 16 + (layout.footnotes.length - 1) * noteSize * 1.5;
      pdfPage.drawLine({ start: { x: X(layout.marginLeft), y: oy + noteY + noteSize * 1.6 },
        end: { x: X(layout.marginLeft + layout.columnWidth * 0.45), y: oy + noteY + noteSize * 1.6 },
        color: print.pureBlack ? pureBlackColor : rgb(0.45, 0.35, 0.25), thickness: 0.6 });
      for (const note of layout.footnotes) {
        // Nota fora do WinAnsi (cirílico/₴) sai na fonte Unicode via
        // fontRuns, como o cabeçalho — safeText virava ???? (1.1.129).
        const label = `${[...String(note.note || '')].map(d => SUPERSCRIPT[d] || d).join('')} ${stripInline(note.text)}`;
        // D4: nota inteira, quebrada na largura útil (sem corte 150).
        const noteLines = wrapLines(label, page.width - layout.marginLeft - layout.marginRight,
          t => fontRuns(fonts, t, false, true).reduce((n, r) => {
            try { return n + r.font.widthOfTextAtSize(r.text, noteSize); } catch { return n; } }, 0));
        const shownLines = noteLines.slice(0, 3);
        if (noteLines.length > 3) { shownLines[2] = shownLines[2].replace(/\s*$/, '') + '…'; report.push(`Nota de rodapé cortada na página física ${physicalIndex + 1}: ${noteLines.length} linhas, mostradas 3.`); }
        for (const noteText of shownLines) {
          let noteX = layout.marginLeft, noteW = 0;
          for (const run of fontRuns(fonts, noteText, false, true)) {
            if (!run.text) continue;
            pdfPage.drawText(run.text, { x: X(noteX), y: oy + noteY, size: noteSize,
              font: run.font, color: print.pureBlack ? bodyColor : rgb(0.25, 0.2, 0.16) });
            try { const w = run.font.widthOfTextAtSize(run.text, noteSize);
              noteX += w; noteW += w; } catch { /* segue */ }
          }
          countDrawn(noteText, X(layout.marginLeft), oy + noteY, noteSize, noteW);
          noteY -= noteSize * 1.5;
        }
      }
    }
    // Cabeçalho e número no estilo/posição detectados do original.
    // Capa (primeira página sobre arte) não leva número nem cabeçalho.
    const furniture = kind === 'original' ? detectFurniture(page) : {};
    const bodyYs = layout.placed.filter(l => l.text).map(l => l.y);
    const firstBodyY = bodyYs.length ? Math.min(...bodyYs) : layout.margin;
    const hSize = Math.min(9, Math.max(8, furniture.headerSize || 8));
    const headerTop = Math.min(furniture.headerY ?? layout.margin * 0.55,
      Math.max(14, firstBodyY - hSize - 6));
    if (kind !== 'blank' && !layout.cover && physicalIndex > 0 && (furniture.headerText || entry.headerHeading || lastHeading)
        && headerTop + hSize + 4 <= firstBodyY) {
      let header = [...stripInline(options.headerText || entry.headerHeading || lastHeading)].slice(0, 70).join('');
      while (header && fontRuns(fonts, header, false, true).reduce((n, r) => {
        try { return n + r.font.widthOfTextAtSize(r.text, hSize); } catch { return n; } }, 0)
        > page.width - layout.marginLeft - layout.marginRight) header = [...header].slice(0, -1).join('');
      // Cabeçalho com Unicode (guarani/grego) sai na fonte Unicode,
      // não vira '?' pelo safeText. Sem folga real, omite: nunca
      // atropela o título da página (campo 2D20, 1.1.152).
      let hx = layout.marginLeft;
      for (const run of fontRuns(fonts, header, false, true)) {
        if (!run.text) continue;
        pdfPage.drawText(run.text, { x: X(hx),
          y: Y(headerTop + hSize),
          size: hSize, font: run.font, color: print.pureBlack ? bodyColor : rgb(0.4, 0.3, 0.22) });
        try { hx += run.font.widthOfTextAtSize(run.text, hSize); } catch { /* segue */ }
      }
    }
    // LIC-281: diagramação igual não inventa rodapé. Número só se
    // o original tinha fólio, juramentada pede folha a folha, ou
    // booklet precisa do físico p/ montar. Capa/branca sem número.
    const number = kind === 'blank' || (layout.cover && physicalIndex === 0) ? ''
      : folioForPage(page, { ...options, imposition: print.imposition },
          physicalIndex, plan.length);
    const nSize = Math.min(11, Math.max(8, furniture.numberSize || 9));
    const nx = page.width / 2;
    // LIC-175 (inspeção de campo v1.1.257): rodapé a 24pt (8,5mm)
    // colava na borda e saía em Helvetica-Bold não embutida, outra
    // família do corpo. Agora 36pt (12,7mm, fora da faixa de corte
    // de impressora caseira) e na fonte Unicode embutida quando
    // houver — mesma família do corpo, glifo protegido.
    const ny = oy + 36;
    const numberFont = unicodeBold || bold;
    if (number) pdfPage.drawText(number, { x: X(nx - numberFont.widthOfTextAtSize(number, nSize) / 2), y: ny,
      size: nSize, font: numberFont, color: print.pureBlack ? bodyColor : rgb(0.35, 0.25, 0.18) });
    // 1.1.110: sem disclaimer de rodapé em toda página — só o número.
    // Marcas de corte nos 4 cantos do trim, fora da sangria, preto puro.
    if (geo.cropMarks) {
      const [tx0, ty0, tx1, ty1] = geo.trimBox;
      const gap = geo.bleedPt + 3, len = geo.cropMarkLength, markColor = grayscale ? grayscale(0) : rgb(0, 0, 0);
      const marks = [
        [{ x: tx0, y: ty1 + gap }, { x: tx0, y: ty1 + gap + len }],
        [{ x: tx0 - gap - len, y: ty1 }, { x: tx0 - gap, y: ty1 }],
        [{ x: tx1, y: ty1 + gap }, { x: tx1, y: ty1 + gap + len }],
        [{ x: tx1 + gap, y: ty1 }, { x: tx1 + gap + len, y: ty1 }],
        [{ x: tx0, y: ty0 - gap - len }, { x: tx0, y: ty0 - gap }],
        [{ x: tx0 - gap - len, y: ty0 }, { x: tx0 - gap, y: ty0 }],
        [{ x: tx1, y: ty0 - gap - len }, { x: tx1, y: ty0 - gap }],
        [{ x: tx1 + gap, y: ty0 }, { x: tx1 + gap + len, y: ty0 }]
      ];
      for (const [start, end] of marks)
        pdfPage.drawLine({ start, end, color: markColor, thickness: 0.25 });
    }
  }
  // 6) Sumário/índice clicáveis: linha "Título .... N" vira link p/ a
  // página real do título (número recalculado no relatório), e os
  // títulos viram marcadores (outline) do PDF.
  const normalizeTitle = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N} ]/gu, '') // 1.1.226: cirílico/CJK não viram vazio
    .replace(/\s+/g, ' ').trim();
  let tocLinks = 0;
  const addLink = (fromPhysical, rect, destPhysical, destY) => {
    const annot = pdf.context.obj({ // 1.1.226: anotação é dicionário, não stream
      Type: 'Annot', Subtype: 'Link', Rect: rect, Border: [0, 0, 0],
      Dest: [pdfPages[destPhysical].ref, 'XYZ', null, destY, null]
    });
    const annotRef = pdf.context.register(annot);
    const existing = pdfPages[fromPhysical].node.Annots();
    if (existing) existing.push(annotRef);
    else pdfPages[fromPhysical].node.set(PDFName.of('Annots'), pdf.context.obj([annotRef]));
    tocLinks++;
  };
  for (const entry of plan) {
    const { page, physicalIndex, layout, geo } = entry;
    const rectOf = line => [geo.offset + line.x, geo.offset + page.height - line.y - line.size - 2,
      geo.offset + line.x + (line.width || 200), geo.offset + page.height - line.y + 2];
    for (const line of layout.placed || []) {
      // Referência cruzada no texto: "página N" / "page N" / "pág. N".
      const crossRef = line.text?.match(/\b(?:página|pagina|pág\.|page)\s+(\d{1,4})\b/i);
      if (crossRef) {
        // "página N" do texto é a página do original: mapeia p/ a
        // física dela (continuação inserida antes desloca o destino).
        const wanted = Number(crossRef[1]);
        const sourceIndex = doc.pages.findIndex((pg, i) => (pg.number ?? i + 1) === wanted);
        const targetPhysical = sourceIndex >= 0 ? sourceFirstPhysical.get(sourceIndex)
          : (wanted >= 1 && wanted <= plan.length ? wanted - 1 : -1);
        if (targetPhysical >= 0 && targetPhysical !== physicalIndex) {
          try {
            const target = plan[targetPhysical];
            addLink(entry.outputIndex, rectOf(line), target.outputIndex,
              target.geo.offset + target.page.height);
          } catch { /* bônus */ }
        }
      }
      const match = line.text?.match(/^(.{3,}?)[\s.·…]{2,}(\d{1,4})\s*$/);
      if (!match) continue;
      const wantedTitle = normalizeTitle(match[1]);
      const target = wantedTitle && headingTargets.find(h => normalizeTitle(h.title) && (normalizeTitle(h.title) === wantedTitle
        || wantedTitle.startsWith(normalizeTitle(h.title))));
      if (!target || target.logicalIndex === physicalIndex) continue;
      try {
        const targetEntry = plan[target.logicalIndex];
        addLink(entry.outputIndex, rectOf(line), target.pageIndex,
          targetEntry.geo.offset + targetEntry.page.height - target.y);
        if (Number(match[2]) !== target.logicalIndex + 1)
          report.push(`Sumário: "${match[1].trim()}" apontava p/ ${match[2]}, recalculado p/ página física ${target.logicalIndex + 1} (link clicável).`);
      } catch { /* link é bônus, nunca derruba */ }
    }
  }
  if (headingTargets.length) {
    try {
      const outlineRef = pdf.context.nextRef();
      const itemRefs = headingTargets.map(() => pdf.context.nextRef());
      headingTargets.forEach((h, i) => {
        const dict = pdf.context.obj({
          Title: PDFHexString?.fromText ? PDFHexString.fromText([...String(h.title||'')].slice(0, 80).join('')) : PDFString.of(safeText(h.title).slice(0, 80)), // 1.1.226
          Parent: outlineRef,
          Dest: [pdfPages[h.pageIndex].ref, 'XYZ', null,
            plan[h.logicalIndex].geo.offset + plan[h.logicalIndex].page.height - h.y, null],
          ...(i > 0 ? { Prev: itemRefs[i - 1] } : {}),
          ...(i < headingTargets.length - 1 ? { Next: itemRefs[i + 1] } : {})
        });
        pdf.context.assign(itemRefs[i], dict);
      });
      pdf.context.assign(outlineRef, pdf.context.obj({
        Type: 'Outlines', First: itemRefs[0], Last: itemRefs[itemRefs.length - 1],
        Count: headingTargets.length
      }));
      pdf.catalog.set(PDFName.of('Outlines'), outlineRef);
      pdf.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
      report.push(`Marcadores do PDF: ${headingTargets.length} ${headingTargets.length===1?'título':'títulos'}; links de sumário/índice clicáveis: ${tocLinks}.`);
    } catch { report.push('Marcadores do PDF não gerados (estrutura recusada).'); }
  }
  const placedChars = plan.reduce((n, e) => n + (e.layout.placed || [])
    .filter(l => l.text && l.x >= -1 && l.y >= -1 &&
      l.x < e.page.width && l.y < e.page.height && (l.size || 0) >= 5)
    .reduce((m, l) => m + String(l.text).length, 0), 0);
  return { pdfBytes: await pdf.save(), report, placedChars,
    renderedChars: renderedCount, renderedPagesWithText: renderedPages.size,
    renderedFirstPage: renderedPages.size ? Math.min(...renderedPages) + 1 : 0,
    offBoxChars: offBoxCount, offBoxPages: offBoxPages.size,
    pageChars: plan.map(e => renderedPageChars.get(e.outputIndex) || 0),
    cropBox: plan[0]?.geo ? plan[0].geo.mediaBox.map(v => Math.round(v)) : null,
    trimBox: plan[0]?.geo ? plan[0].geo.trimBox.map(v => Math.round(v)) : null,
    pageMap: plan.map(e => ({ sourcePage: e.kind === 'blank' ? null : e.index + 1,
      physicalPage: e.physicalIndex + 1, outputPage: e.outputIndex + 1, kind: e.kind })),
    preflight, fontReport,
    print: { ...print, continuations, blankPages, totalPages: plan.length, sourcePages: doc.pages.length } };
}
// Caractere fora do WinAnsi (e fora das trocas tipográficas do
// safeText) precisa da fonte Unicode embutida, senão vira '?'.
// Cor detectada pode vir 0-1 ou 0-255: pdf-lib só aceita 0-1.
export function normalizeRgb(c, rgbFn) {
  if (typeof c === 'string') { // LIC-281: cor declarada '#1e5aa0'
    const m = c.trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return rgbFn(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
  if (!Array.isArray(c) || c.length < 3) return null;
  const ch = v => Math.min(1, Math.max(0, Number(v) > 1 ? Number(v) / 255 : Number(v) || 0));
  return rgbFn(ch(c[0]), ch(c[1]), ch(c[2]));
}
export function needsUnicodeRun(text = '') {
  // ●○◆■□▲▼ têm equivalente tipográfico WinAnsi (safeText): não
  // dependem da fonte Unicode baixar p/ não virar '?' (campo 2D20).
  return /[^\s\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u25CF\u25CB\u25C6\u25A0\u25A1\u25B2\u25BC\u2192\u00D7]/.test(String(text || ''));
}
// Tofu: caractere que a fonte padrão não desenha viraria '?' no papel.
// Lista os distintos p/ o preflight avisar (a fonte Unicode Noto cobre
// guarani/tupi/sumério; sem ela carregada, é aqui que aparece).
export function tofuChars(text = '') {
  return [...new Set([...String(text).normalize('NFC')]
    .filter(ch => /[^\s\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u25CF\u25CB\u25C6\u25A0\u25A1\u25B2\u25BC\u2192]/.test(ch)))];
}
// Helvetica padrão é WinAnsi: troca o que ela não desenha em vez de quebrar.
export function safeText(text = '') {
  const raw = String(text);
  // Caminho rápido (medição 408 págs): texto já WinAnsi não paga
  // NFC + 11 replaces por palavra/linha no render. Acento decomposto
  // (marca combinante fora da faixa) cai no caminho completo.
  if (/^[\n\x20-\x7E\xA0-\xFF]*$/.test(raw)) return raw;
  return raw.normalize('NFC')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '-').replace(/–/g, '-')
    .replace(/[•●◆■]/g, '·').replace(/[○□]/g, 'o').replace(/[▲]/g, '^').replace(/[▼]/g, 'v').replace(/→/g, '->').replace(/…/g, '...').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');
}
