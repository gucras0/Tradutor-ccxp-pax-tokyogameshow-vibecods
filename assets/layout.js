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
    footerNotes: page.footerNotes || [], number: page.number || null
  };
}
export const textBlock = (type, text, extra = {}) => ({ type, text: String(text || ''), ...extra });

// ---------- texto: quebra, hifenização e ajuste ----------
// Hifenização por padrões silábicos pt/en/es (vogais/ditongos/grupos
// consonantais): quebra só com >=2 letras antes e >=3 depois do hífen.
export function isRtlLanguage(language = '') {
  return /hebra|עברית|hebrew|^he\b|árabe|arab|persa|farsi|urdu/i.test(String(language));
}
// Ordem visual p/ desenhar RTL no PDF (pdf-lib desenha na ordem dada):
// segmentos por direção invertidos, caracteres RTL invertidos.
export function toVisualOrder(text = '') {
  const str = String(text);
  if (!/[\u0590-\u05ff\u0600-\u06ff]/.test(str)) return str;
  const tokens = str.split(/(\s+)/).filter(t => t !== '');
  const isRtl = t => /[\u0590-\u05ff\u0600-\u06ff]/.test(t);
  const segments = [];
  for (const token of tokens) {
    const rtl = isRtl(token);
    if (segments.length && segments[segments.length - 1].rtl === rtl) segments[segments.length - 1].text += token;
    else segments.push({ rtl, text: token });
  }
  return segments.reverse().map(seg => seg.rtl ? [...seg.text].reverse().join('') : seg.text).join('');
}
export function langCode(language = '') {
  const l = String(language).toLowerCase();
  if (/hebra|עברית|hebrew|^he\b/.test(l)) return 'he';
  if (/portug|pt\b|brasil/.test(l)) return 'pt';
  if (/espa|spanish|castel|es\b/.test(l)) return 'es';
  if (/ingl|english|en\b/.test(l)) return 'en';
  return 'pt';
}
const VOWELS = 'aeiouáéíóúâêôãõàèìòùäëïöüæœ';
export function hyphenationPoints(word, language = 'pt') {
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
    else if (language !== 'en' && isV(before) && isV(at) && !'iu'.includes(at)) points.push(i);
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
      if (measure(trial) <= maxWidth || !line) { line = trial; continue; }
      // Não coube: tenta hifenizar a palavra no fim da linha (livro real
      // hifeniza; sem isso a coluna justificada abre buracos).
      let placedWord = false;
      if (options.hyphenate !== false) {
        const points = hyphenationPoints(word, langCode(options.language));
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
export function fitFontSize(text, { maxWidth, maxLines, measure, max = 11, min = 5.5, step = 0.5 }) {
  for (let size = max; size >= min; size -= step) {
    const lines = wrapLines(text, maxWidth, t => measure(t, size));
    if (lines.length <= maxLines) return { size, lines, fits: true };
  }
  const lines = wrapLines(text, maxWidth, t => measure(t, min));
  return { size: min, lines, fits: lines.length <= maxLines };
}

// ---------- Markdown -> blocos ----------
export function parseMarkdownBlocks(markdown = '') {
  const blocks = [];
  const lines = String(markdown).replace(/<!--[\s\S]*?-->/g, '').split('\n');
  let paragraph = [], table = [], list = [];
  const flush = () => {
    if (paragraph.length) blocks.push(textBlock('paragraph', paragraph.join(' ')));
    if (table.length) blocks.push(textBlock('table', table.join('\n'), { rows: table.map(line => line.split(/\s{2,}/)) }));
    if (list.length) blocks.push(textBlock('list', list.join('\n')));
    paragraph = []; table = []; list = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.+)/);
    if (heading) { flush(); blocks.push(textBlock('heading', stripInline(heading[2]), { level: heading[1].length })); continue; }
    if (/^\|.*\|$/.test(line)) {
      if (/^\|?[\s:|-]+\|?$/.test(line)) continue; // separador
      if (paragraph.length || list.length) flush();
      table.push(line.replace(/^\||\|$/g, '').split('|').map(c => stripInline(c.trim())).join('   '));
      continue;
    }
    const footnote = line.match(/^\[\^(\d+)\]:\s*(.+)/);
    if (footnote) { flush(); blocks.push(textBlock('footnote', stripInline(footnote[2]), { note: footnote[1] })); continue; }
    const quote = line.match(/^>\s*(.+)/);
    if (quote) { flush(); blocks.push(textBlock('box', stripInline(quote[1]))); continue; }
    const item = line.match(/^[-*]\s+(.+)/) || line.match(/^\d+[.)]\s+(.+)/);
    if (item) {
      if (paragraph.length || table.length) flush();
      list.push(`• ${stripInline(item[1])}`);
      continue;
    }
    if (!line) { flush(); continue; }
    if (table.length || list.length) flush();
    paragraph.push(stripInline(line));
  }
  flush();
  return blocks;
}
const SUPERSCRIPT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function stripInline(text = '') {
  return String(text)
    .replace(/\[\^(\d+)\]/g, (_, n) => [...n].map(d => SUPERSCRIPT[d]).join(''))
    .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
}

// ---------- colunas a partir da geometria original ----------
// items: [{x, y, width, height, text}] em pontos, origem canto superior.
// Detecta 1/2/3 colunas pelo vão vertical mais vazio no meio da página.
export function detectColumns(items = [], pageWidth = 595) {
  const usable = items.filter(i => i.text?.trim() && i.width > 0);
  if (usable.length < 8) return 1;
  const mid = pageWidth / 2;
  const crossing = usable.filter(i => i.x < mid - 12 && i.x + i.width > mid + 12).length;
  const left = usable.filter(i => i.x + i.width <= mid + 12).length;
  const right = usable.filter(i => i.x >= mid - 12).length;
  if (left >= 4 && right >= 4 && crossing / usable.length < 0.25) {
    const thirds = [pageWidth / 3, (2 * pageWidth) / 3];
    const crossThird = thirds.map(t => usable.filter(i => i.x < t - 10 && i.x + i.width > t + 10).length);
    const bands = [0, 1, 2].map(b => usable.filter(i => {
      const cx = i.x + i.width / 2;
      return cx >= (b * pageWidth) / 3 && cx < ((b + 1) * pageWidth) / 3;
    }).length);
    if (bands.every(n => n >= 4) && crossThird.every(n => n / usable.length < 0.2)) return 3;
    return 2;
  }
  return 1;
}
// Agrupa itens de texto do PDF em linhas na ordem de leitura por coluna.
export function itemsToText(items = [], pageWidth = 595) {
  const columns = detectColumns(items, pageWidth);
  const colOf = item => Math.min(columns - 1, Math.max(0, Math.floor(((item.x + item.width / 2) / pageWidth) * columns)));
  const sorted = [...items].filter(i => i.text?.trim())
    .sort((a, b) => colOf(a) - colOf(b) || a.y - b.y || a.x - b.x);
  const lines = [];
  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && last.column === colOf(item) && Math.abs(last.y - item.y) < Math.max(3, item.height * 0.6)) {
      last.text += ` ${item.text.trim()}`;
    } else lines.push({ column: colOf(item), y: item.y, text: item.text.trim() });
  }
  return { columns, text: lines.map(l => l.text).join('\n').replace(/[ \t]+/g, ' ').trim() };
}

// ---------- layout de página de livro ----------
// measure(text, size, bold) -> largura. Retorna linhas posicionadas
// (x, y a partir do topo), fonte usada e se coube. Arte vira exclusão:
// linhas não são desenhadas por cima das imagens recolocadas.
const BLOCK_STYLE = {
  heading: { scale: 1.45, bold: true, spaceBefore: 0.9, spaceAfter: 0.45 },
  paragraph: { scale: 1, bold: false, spaceBefore: 0, spaceAfter: 0.55 },
  list: { scale: 1, bold: false, spaceBefore: 0, spaceAfter: 0.4 },
  table: { scale: 0.88, bold: false, spaceBefore: 0.3, spaceAfter: 0.6 },
  box: { scale: 0.95, bold: false, spaceBefore: 0.4, spaceAfter: 0.6 }
};
const size0 = page => page.maxFont ?? 10.5;
export function layoutBookPage(page, measure, options = {}) {
  const margin = options.margin ?? page.margin ?? page.marginX ?? Math.max(30, page.width * 0.07);
  const gutter = options.gutter ?? 20;
  const columns = page.columns || options.columns || 2;
  const columnWidth = (page.width - margin * 2 - gutter * (columns - 1)) / columns;
  const top = page.marginY ?? margin;
  const footnotes = page.blocks.filter(b => b.type === 'footnote');
  const footnoteSpace = footnotes.length ? 16 + footnotes.length * size0(page) * 1.5 : 0;
  const bottom = page.height - margin - 14 - footnoteSpace;
  const language = options.language || page.language || 'português';
  const rtl = isRtlLanguage(language);
  // Arte de fundo (capa/contracapa/ilustração de página inteira) NÃO exclui
  // texto: livro real escreve sobre ela. Só arte parcial desvia a coluna.
  const isBackground = img => img.width * img.height > page.width * page.height * 0.55;
  const exclusions = (page.images || []).filter(img => img.width > 40 && img.height > 40 && !isBackground(img));
  // Fundo de página inteira em miolo (textura) não é capa: capa é arte
  // grande com pouco texto original (ou declarada).
  const cover = (page.images || []).some(isBackground)
    && (page.cover || (page.originalItems || []).length < 25);
  const blocked = (x, y, w, h) => exclusions.some(img =>
    x < img.x + img.width && x + w > img.x && y < img.y + img.height && y + h > img.y);
  const slotsPerColumn = size => {
    const lineH = size * 1.28, slots = [];
    for (let c = 0; c < columns; c++) {
      // RTL: primeira coluna é a da direita.
      const col = rtl ? columns - 1 - c : c;
      const x = margin + col * (columnWidth + gutter);
      for (let y = top; y + lineH <= bottom; y += lineH) {
        if (!blocked(x, y, columnWidth, lineH)) slots.push({ x, y, column: c });
      }
    }
    return slots;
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
    for (const block of page.blocks.filter(b => b.type !== 'footnote')) {
      const style = BLOCK_STYLE[block.type] || BLOCK_STYLE.paragraph;
      const blockSize = size * style.scale * (block.type === 'heading' && block.level > 1 ? 0.85 : 1);
      if (style.spaceBefore && out.length) out.push({ text: '', size: blockSize * style.spaceBefore, bold: false });
      const width = block.type === 'heading' && columns > 1 && block.level === 1
        ? page.width - margin * 2 : columnWidth;
      if (block.type === 'table' && block.rows?.length) {
        const widths = tableWidths(block, width);
        for (const row of block.rows) {
          const cellLines = row.map((cell, c) =>
            wrapLines(cell, widths[c] - 6, t => measure(t, blockSize, false) * 1.18, { language }));
          const height = Math.max(1, ...cellLines.map(l => l.length));
          for (let k = 0; k < height; k++) {
            out.push({ text: cellLines.map(l => l[k] || '').join('   '), cells: row,
              cellLines: cellLines.map(l => l[k] || ''), columnWidths: widths,
              size: blockSize, bold: false, type: 'table', width, rtl });
          }
        }
      } else {
        // Capitular: primeiro parágrafo após título (ou da página) abre com
        // letra grande de 3 linhas, como livro impresso.
        const dropCap = !rtl && block.type === 'paragraph' && (afterHeading || !out.some(l => l.text))
          && /^[A-Za-zÁÉÍÓÚÂÊÔÃÕÀÇ]/.test(block.text) && block.text.length > 120;
        const text = dropCap ? block.text.slice(1) : block.text;
        const capWidth = dropCap ? blockSize * 2.1 : 0;
        const lines = [];
        let rest = text;
        if (dropCap) {
          // 3 primeiras linhas mais estreitas, ao lado da capitular.
          for (let k = 0; k < 3 && rest; k++) {
            const wrapped = wrapLines(rest, width - capWidth, t => measure(t, blockSize, style.bold), { language });
            if (!wrapped.length) break;
            lines.push(wrapped[0]);
            rest = rest.slice(wrapped[0].replace(/-$/, '').length).trimStart();
            if (wrapped.length === 1) rest = '';
          }
          if (rest) lines.push(...wrapLines(rest, width, t => measure(t, blockSize, style.bold), { language }));
        } else lines.push(...wrapLines(text, width, t => measure(t, blockSize, style.bold), { language }));
        lines.forEach((line, i) => out.push({
          text: line, size: blockSize, bold: style.bold, wide: width > columnWidth,
          type: block.type, level: block.level, width,
          justify: block.type === 'paragraph' && i < lines.length - 1,
          indent: (dropCap && i < 3 ? capWidth : 0)
            + (block.type === 'paragraph' && i === 0 && !dropCap && !afterHeading && out.some(l => l.text) ? blockSize * 1.2 : 0),
          dropCap: dropCap && i === 0 ? block.text[0] : null, rtl
        }));
        if (block.type === 'heading' && block.level === 1) {
          // Filete sob o título de capítulo, no estilo de livro.
          out.push({ text: '', size: blockSize * 0.35, bold: false, type: 'rule', width });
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
  let size = options.maxFont ?? page.maxFont ?? 10.5, placed = [], fits = false;
  for (; size >= 5.5; size -= 0.5) {
    const lines = expand(size);
    if (cover) {
      const bands = overlaySlots();
      if (bands) {
        // Linhas de texto nas faixas originais; excedentes descem em
        // sequência a partir da última faixa, ainda sobre a arte.
        let bandIndex = 0, extraY = bands[bands.length - 1].y + size * 1.4;
        placed = lines.map(line => {
          if (!line.text) return { ...line, x: margin, y: extraY };
          const band = bands[Math.min(bandIndex++, bands.length - 1)];
          const y = bandIndex <= bands.length ? band.y : (extraY += size * 1.35);
          return { ...line, x: band.x, y, width: Math.max(band.width, columnWidth), overlay: true };
        });
        fits = placed.every(l => l.y < page.height - margin);
        if (fits || size === 5.5) break;
        continue;
      }
    }
    const slots = slotsPerColumn(size);
    if (lines.length <= slots.length) {
      placed = lines.map((line, i) => ({ ...line, x: line.wide ? margin : slots[i].x, y: slots[i].y }));
      fits = true;
      break;
    }
    if (size === 5.5) {
      placed = lines.slice(0, slots.length).map((line, i) => ({ ...line, x: line.wide ? margin : slots[i].x, y: slots[i].y }));
    }
  }
  return { placed, fontSize: size, columns, columnWidth, margin, fits, cover, footnotes, rtl,
    overflowLines: fits ? 0 : Math.max(0, expand(5.5).filter(l => l.text).length - placed.filter(l => l.text).length) };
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
  const placedChars = layout.placed.reduce((n, l) => n + (l.text?.length || 0), 0);
  const origSizes = orig.map(i => i.height).filter(h => h > 4 && h < 30).sort((a, b) => a - b);
  const origFont = origSizes.length ? origSizes[Math.floor(origSizes.length / 2)] : null;
  const imagesTotal = (page.images || []).length;
  const divergences = [];
  if (!layout.fits) divergences.push(`texto não coube (${layout.overflowLines} linhas excedentes)`);
  if (imagesTotal && imagesPlaced < imagesTotal) divergences.push(`arte ${imagesPlaced}/${imagesTotal} recolocada`);
  if (origFont && Math.abs(layout.fontSize - origFont) > 2.5)
    divergences.push(`fonte ${layout.fontSize}pt vs ~${origFont.toFixed(1)}pt do original`);
  if (origChars > 200 && placedChars < origChars * 0.55)
    divergences.push(`texto colocado ${placedChars}/${origChars} caracteres do original (tradução curta ou perda)`);
  if (layout.cover && !orig.length) divergences.push('capa sem posições originais: texto sobre arte em posição aproximada');
  return { origChars, placedChars, origFont, imagesPlaced, imagesTotal, divergences };
}

// ---------- balão (mangá/quadrinhos) e legenda ----------
export function layoutBubble(text, box, measure, options = {}) {
  const pad = options.pad ?? Math.max(6, box.width * 0.08);
  const innerW = Math.max(20, box.width - pad * 2);
  const innerH = Math.max(16, box.height - pad);
  const maxLines = Math.max(1, Math.floor(innerH / (11 * 1.25)));
  const { size, lines, fits } = fitFontSize(text, {
    maxWidth: innerW, maxLines: Math.max(maxLines, 6), measure,
    max: options.maxFont ?? Math.max(12, Math.min(42, box.height / 2.2)), min: 9, step: 1
  });
  const lineH = size * 1.25;
  return { size, lines, fits, lineH,
    startY: box.y + box.height / 2 - ((lines.length - 1) * lineH) / 2, centerX: box.x + box.width / 2 };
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
  'fatura': { columns: 1, marginRatio: 0.08, maxFont: 10.5, blockScale: { table: 0.95, heading: 1.2 } },
  'contrato': { columns: 1, marginRatio: 0.11, maxFont: 11, blockScale: { paragraph: 1.02 } },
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

// ---------- renderizador PDF a partir do documento ----------
export async function renderPdfDocument(doc, pdfLib, options = {}) {
  const { PDFDocument, StandardFonts, rgb, PDFName, PDFString, PDFArray, PDFDict, PDFNumber } = pdfLib;
  const pdf = await PDFDocument.create();
  // Metadados de livro de verdade (título/autor/assunto/língua).
  try {
    pdf.setTitle(doc.title || 'Livro traduzido');
    pdf.setAuthor(options.author || "Rubik's Cube Human Rights");
    pdf.setSubject(options.subject || 'Livro traduzido página por página com o Tradutor de Livros RPG');
    pdf.setKeywords(options.keywords || ['tradução', 'RPG', 'livro']);
    pdf.setProducer('Tradutor de Livros RPG');
    pdf.setCreator('Tradutor de Livros RPG');
    if (options.language || doc.pages[0]?.language) pdf.setLanguage(langCode(options.language || doc.pages[0].language));
  } catch { /* metadado é bônus */ }
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  const oblique = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  // Hebraico: fonte padrão não tem glifo; Noto Sans Hebrew lazy (options).
  let hebrew = null, hebrewBold = null;
  if (options.hebrewFonts && (options.fontkit?.default || options.fontkit)) {
    try {
      pdf.registerFontkit(options.fontkit.default || options.fontkit);
      hebrew = await pdf.embedFont(options.hebrewFonts.regular, { subset: true });
      hebrewBold = await pdf.embedFont(options.hebrewFonts.bold, { subset: true });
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
    if (/courier|mono|consol/.test(names)) return { regular: mono, bold: mono, source: 'mapeada mono' };
    if (/times|serif|garamond|georgia|book|roman|palatino/.test(names)) return { regular: serif, bold: serifBold, source: 'mapeada serifada' };
    return { regular: font, bold, source: 'mapeada sem serifa' };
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
      const boldFile = byScore.find(f => f.bold) || regular;
      return { regular, bold: boldFile, fallbackRegular: mapped.regular, fallbackBold: mapped.bold,
        source: `original reembutida (${files.map(f => f.name).join(', ')}) + ${mapped.source} nos glifos faltantes`,
        embedded: true, missing: new Set() };
    }
    return { regular: { font: mapped.regular, coverage: null }, bold: { font: mapped.bold, coverage: null },
      fallbackRegular: mapped.regular, fallbackBold: mapped.bold, source: mapped.source, embedded: false, missing: new Set() };
  };
  // Divide o texto em trechos: coberto pela fonte original x faltante
  // (vai na mapeada). coverage null = fonte padrão, texto saneado WinAnsi.
  const fontRuns = (fonts, text, isBold) => {
    const entry = isBold ? fonts.bold : fonts.regular;
    const fallback = isBold ? fonts.fallbackBold : fonts.fallbackRegular;
    if (!entry.coverage) {
      if (hebrew && /[\u0590-\u05ff]/.test(text)) {
        const runs = [];
        for (const ch of String(text)) {
          const isHeb = /[\u0590-\u05ff]/.test(ch);
          const runFont = isHeb ? (isBold ? hebrewBold : hebrew) : entry.font;
          const runText = isHeb ? ch : safeText(ch);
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
      const runFont = covered ? entry.font : fallback;
      const runText = covered ? ch : safeText(ch);
      if (runs.length && runs[runs.length - 1].font === runFont) runs[runs.length - 1].text += runText;
      else runs.push({ text: runText, font: runFont });
    }
    return runs.length ? runs : [{ text: '', font: entry.font }];
  };
  const runsWidth = (runs, size) => runs.reduce((sum, r) => {
    try { return sum + r.font.widthOfTextAtSize(r.text, size); } catch { return sum; }
  }, 0);
  const report = [];
  const headingTargets = []; // {title, level, pageIndex}
  const pdfPages = [];
  let lastHeading = doc.title || '';
  for (const [index, page] of doc.pages.entries()) {
    const pdfPage = pdf.addPage([page.width, page.height]);
    pdfPages.push(pdfPage);
    const fonts = pageFonts(page);
    const measure = (text, size, isBold) => runsWidth(fontRuns(fonts, text, isBold), size);
    for (const image of page.images || []) {
      if (!image.bytes) { report.push(`Página ${index + 1}: arte sem bytes extraídos (${image.name || 'imagem'}), não recolocada.`); continue; }
      try {
        const embedded = image.format === 'png' ? await pdf.embedPng(image.bytes) : await pdf.embedJpg(image.bytes);
        pdfPage.drawImage(embedded, {
          x: image.x, y: page.height - image.y - image.height,
          width: image.width, height: image.height
        });
      } catch { report.push(`Página ${index + 1}: arte não embutível (${image.name || 'imagem'}).`); }
    }
    for (const box of page.boxes || []) {
      const toRgb = c => Array.isArray(c) && c.length >= 3
        ? rgb(Math.min(1, c[0] > 1 ? c[0] / 255 : c[0]), Math.min(1, c[1] > 1 ? c[1] / 255 : c[1]), Math.min(1, c[2] > 1 ? c[2] / 255 : c[2])) : null;
      try {
        pdfPage.drawRectangle({ x: box.x, y: page.height - box.y - box.height, width: box.width, height: box.height,
          color: toRgb(box.fill) || undefined, borderColor: toRgb(box.stroke) || undefined,
          borderWidth: box.stroke ? 0.7 : 0, opacity: box.fill ? 0.55 : 1 });
      } catch { /* caixa inválida não derruba a página */ }
    }
    const layout = layoutBookPage(page, measure, { ...options, language: options.language || page.language });
    const imagesPlaced = (page.images || []).filter(img => img.bytes).length;
    const imagesTotal = (page.images || []).length;
    report.push(`Página ${index + 1}: ${Math.round(page.width)}x${Math.round(page.height)}pt, ${layout.columns} ${layout.columns===1?'coluna':'colunas'}, fonte ${layout.fontSize}pt (${fonts.source}), arte ${imagesPlaced}/${imagesTotal} ${imagesPlaced===1?'recolocada':'recolocadas'}${layout.cover ? ', texto sobre arte de fundo' : ''}${layout.fits ? ', coube sem vazar' : `, NÃO coube (${layout.overflowLines} linhas excedentes)`}.`);
    const drawLine = line => {
      const headingRgb = page.headingColor?.length >= 3
        ? rgb(page.headingColor[0], page.headingColor[1], page.headingColor[2]) : rgb(0.45, 0.08, 0.08);
      const color = line.type === 'heading' ? headingRgb : rgb(0.08, 0.06, 0.04);
      const naturalW = measure(line.text, line.size, line.bold);
      const x = line.rtl
        ? line.x + (line.width || layout.columnWidth) - naturalW - (line.indent || 0)
        : line.x + (line.indent || 0);
      const y = page.height - line.y - line.size;
      const fixed = line.type === 'table' ? mono : line.type === 'box' ? oblique : null;
      // Ligaduras fi/fl só se a fonte original tiver o glifo.
      let text = line.rtl ? toVisualOrder(line.text) : line.text;
      const entry = line.bold ? fonts.bold : fonts.regular;
      if (!fixed && entry.coverage?.has(0xFB01)) text = text.replace(/fi/g, 'ﬁ');
      if (!fixed && entry.coverage?.has(0xFB02)) text = text.replace(/fl/g, 'ﬂ');
      const drawRuns = (runs, startX) => {
        let cx = startX;
        for (const run of runs) {
          if (run.text) pdfPage.drawText(run.text, { x: cx, y, size: line.size, font: run.font, color });
          cx += runsWidth([run], line.size);
        }
        return cx;
      };
      if (fixed) {
        pdfPage.drawText(safeText(text), { x, y, size: line.size, font: fixed, color });
      } else if (line.justify && line.width && text.includes(' ')) {
        // Justificação: distribui o espaço entre palavras, trechos mistos dentro.
        const words = text.split(' ');
        const natural = measure(text, line.size, line.bold);
        const target = line.width - (line.indent || 0);
        if (line.rtl) { /* x já é a borda direita menos largura natural; justifica p/ esquerda */ }
        const extra = Math.max(0, target - natural) / Math.max(1, words.length - 1);
        const spaceWidth = measure(' ', line.size, line.bold);
        let cx = x;
        words.forEach((word, i) => {
          cx = drawRuns(fontRuns(fonts, word, line.bold), cx);
          if (i < words.length - 1) cx += spaceWidth + extra;
        });
      } else {
        drawRuns(fontRuns(fonts, text, line.bold), x);
      }
      if (line.dropCap) {
        const capSize = line.size * 3.1;
        const capEntry = fonts.bold;
        const capFont = capEntry.coverage?.has(line.dropCap.codePointAt(0)) ? capEntry.font : serifBold;
        pdfPage.drawText(safeText(line.dropCap), { x: line.x, y: page.height - line.y - capSize + line.size * 0.55,
          size: capSize, font: capFont, color: rgb(0.45, 0.08, 0.08) });
      }
    };
    for (const line of layout.placed) {
      if (line.type === 'rule') {
        const w = line.width || layout.columnWidth;
        pdfPage.drawLine({ start: { x: layout.margin, y: page.height - line.y },
          end: { x: layout.margin + w, y: page.height - line.y },
          color: rgb(0.45, 0.08, 0.08), thickness: 0.8 });
        continue;
      }
      if (!line.text) continue;
      if (line.type === 'heading') {
        lastHeading = line.text;
        headingTargets.push({ title: line.text, level: line.level || 1, pageIndex: index, y: line.y });
      }
      if (line.type === 'table' && line.cellLines && line.columnWidths) {
        let cx = line.x;
        const order = line.cellLines.map((cell, c) => c);
        if (line.rtl) order.reverse();
        for (const c of order) {
          const cell = line.cellLines[c];
          if (cell) {
            const runs = fontRuns(fonts, line.rtl ? toVisualOrder(cell) : cell, false);
            let rx = line.rtl ? cx + line.columnWidths[c] - 3 - runsWidth(runs, line.size) : cx + 3;
            for (const run of runs) {
              if (run.text) pdfPage.drawText(run.text, { x: rx, y: page.height - line.y - line.size,
                size: line.size, font: run.font, color: rgb(0.08, 0.06, 0.04) });
              rx += runsWidth([run], line.size);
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
        pdfPage.drawRectangle({ x: x0, y: page.height - yBottom, width: x1 - x0, height: yBottom - yTop,
          borderColor: rgb(0.45, 0.35, 0.25), borderWidth: 0.7 });
        let gx = x0;
        for (const w of widths.slice(0, -1)) {
          gx += w;
          pdfPage.drawLine({ start: { x: gx, y: page.height - yTop }, end: { x: gx, y: page.height - yBottom },
            color: rgb(0.65, 0.55, 0.45), thickness: 0.5 });
        }
        for (const l of tableLines.slice(1)) {
          const gy = page.height - l.y + 2;
          pdfPage.drawLine({ start: { x: x0, y: gy }, end: { x: x1, y: gy }, color: rgb(0.75, 0.65, 0.55), thickness: 0.4 });
        }
      } catch { /* grade é enfeite, nunca derruba */ }
    }
    // Conferência visual automática vs original, divergências marcadas.
    const cmp = comparePageVisual(page, layout, imagesPlaced);
    if (cmp.origChars || (page.boxes || []).length || (page.fonts || []).length) {
      report.push(`Página ${index + 1} vs original: texto ${cmp.placedChars}/${cmp.origChars} caracteres, arte ${imagesPlaced}/${imagesTotal}, caixas vetoriais ${(page.boxes || []).length} ${(page.boxes||[]).length===1?'redesenhada':'redesenhadas'}, fonte ${fonts.source}.`);
      for (const d of cmp.divergences) report.push(`Página ${index + 1} ⚠ divergência: ${d}.`);
    }
    if (fonts.embedded && fonts.missing.size) {
      report.push(`Página ${index + 1}: glifos ausentes na fonte original (${[...fonts.missing].join(' ')}) desenhados na fonte mapeada próxima.`);
    }
    page._placed = layout.placed; // p/ links de sumário na 2ª passada
    if (options.sample || page.sample) {
      const label = options.sampleLabel || 'SAMPLE - VOID';
      pdfPage.drawText(label, {
        x: page.width / 2 - bold.widthOfTextAtSize(label, 54) / 2,
        y: page.height / 2, size: 54, font: bold,
        color: rgb(0.85, 0.25, 0.2), opacity: 0.28, rotate: pdfLib.degrees(35)
      });
    }
    if (options.creditFooter && index === (options.creditsPage ?? 1)) {
      const credit = safeText(options.creditFooter);
      pdfPage.drawText(credit, {
        x: page.width / 2 - font.widthOfTextAtSize(credit, 7) / 2, y: 38,
        size: 7, font, color: rgb(0.35, 0.25, 0.18)
      });
    }
    // Notas de rodapé: filete curto + notas miúdas acima do número.
    if (layout.footnotes?.length) {
      const noteSize = Math.max(7, layout.fontSize * 0.78);
      let noteY = layout.margin + 16 + (layout.footnotes.length - 1) * noteSize * 1.5;
      pdfPage.drawLine({ start: { x: layout.margin, y: noteY + noteSize * 1.6 },
        end: { x: layout.margin + layout.columnWidth * 0.45, y: noteY + noteSize * 1.6 },
        color: rgb(0.45, 0.35, 0.25), thickness: 0.6 });
      for (const note of layout.footnotes) {
        const label = `${[...String(note.note || '')].map(d => SUPERSCRIPT[d] || d).join('')} ${safeText(note.text)}`;
        pdfPage.drawText(label.slice(0, 150), { x: layout.margin, y: noteY, size: noteSize,
          font: oblique, color: rgb(0.25, 0.2, 0.16) });
        noteY -= noteSize * 1.5;
      }
    }
    // Cabeçalho e número no estilo/posição detectados do original.
    // Capa (primeira página sobre arte) não leva número nem cabeçalho.
    const furniture = detectFurniture(page);
    if (!layout.cover && index > 0 && (furniture.headerText || lastHeading)) {
      const header = safeText(options.headerText || lastHeading).slice(0, 70);
      const hSize = Math.min(9, Math.max(7, furniture.headerSize || 8));
      pdfPage.drawText(header, { x: layout.margin, y: page.height - (furniture.headerY ?? layout.margin * 0.55) - hSize,
        size: hSize, font: oblique, color: rgb(0.4, 0.3, 0.22) });
    }
    const number = layout.cover && index === 0 ? '' : String(page.number ?? index + 1);
    const nSize = Math.min(11, Math.max(8, furniture.numberSize || 9));
    const nx = furniture.numberX ?? page.width / 2;
    const ny = furniture.numberY != null ? page.height - furniture.numberY - nSize : 24;
    if (number) pdfPage.drawText(number, { x: nx - bold.widthOfTextAtSize(number, nSize) / 2, y: ny,
      size: nSize, font: bold, color: rgb(0.35, 0.25, 0.18) });
  }
  // 6) Sumário/índice clicáveis: linha "Título .... N" vira link p/ a
  // página real do título (número recalculado no relatório), e os
  // títulos viram marcadores (outline) do PDF.
  const normalizeTitle = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  let tocLinks = 0;
  doc.pages.forEach((page, index) => {
    for (const line of page._placed || []) {
      // Referência cruzada no texto: "página N" / "page N" / "pág. N".
      const crossRef = line.text?.match(/\b(?:página|pagina|pág\.|page)\s+(\d{1,4})\b/i);
      if (crossRef && Number(crossRef[1]) >= 1 && Number(crossRef[1]) <= doc.pages.length
        && Number(crossRef[1]) - 1 !== index) {
        try {
          const targetIndex = Number(crossRef[1]) - 1;
          const annot = pdf.context.flateStream('', {
            Type: 'Annot', Subtype: 'Link',
            Rect: [line.x, page.height - line.y - line.size - 2, line.x + (line.width || 200), page.height - line.y + 2],
            Border: [0, 0, 0],
            Dest: [pdfPages[targetIndex].ref, 'XYZ', null, doc.pages[targetIndex].height, null]
          });
          const annotRef = pdf.context.register(annot);
          const existing = pdfPages[index].node.Annots();
          if (existing) existing.push(annotRef);
          else pdfPages[index].node.set(PDFName.of('Annots'), pdf.context.obj([annotRef]));
          tocLinks++;
        } catch { /* bônus */ }
      }
      const match = line.text?.match(/^(.{3,}?)[\s.·…]{2,}(\d{1,4})\s*$/);
      if (!match) continue;
      const target = headingTargets.find(h => normalizeTitle(h.title) === normalizeTitle(match[1])
        || normalizeTitle(match[1]).startsWith(normalizeTitle(h.title)));
      if (!target || target.pageIndex === index) continue;
      try {
        const annot = pdf.context.flateStream('', {
          Type: 'Annot', Subtype: 'Link',
          Rect: [line.x, page.height - line.y - line.size - 2, line.x + (line.width || 200), page.height - line.y + 2],
          Border: [0, 0, 0],
          Dest: [pdfPages[target.pageIndex].ref, 'XYZ', null, doc.pages[target.pageIndex].height - target.y, null]
        });
        const annotRef = pdf.context.register(annot);
        const existing = pdfPages[index].node.Annots();
        if (existing) existing.push(annotRef);
        else pdfPages[index].node.set(PDFName.of('Annots'), pdf.context.obj([annotRef]));
        tocLinks++;
        if (Number(match[2]) !== target.pageIndex + 1)
          report.push(`Sumário: "${match[1].trim()}" apontava p/ ${match[2]}, recalculado p/ página ${target.pageIndex + 1} (link clicável).`);
      } catch { /* link é bônus, nunca derruba */ }
    }
    delete page._placed;
  });
  if (headingTargets.length) {
    try {
      const outlineRef = pdf.context.nextRef();
      const itemRefs = headingTargets.map(() => pdf.context.nextRef());
      headingTargets.forEach((h, i) => {
        const dict = pdf.context.obj({
          Title: PDFString.of(safeText(h.title).slice(0, 80)),
          Parent: outlineRef,
          Dest: [pdfPages[h.pageIndex].ref, 'XYZ', null, doc.pages[h.pageIndex].height - h.y, null],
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
  return { pdfBytes: await pdf.save(), report };
}
// Helvetica padrão é WinAnsi: troca o que ela não desenha em vez de quebrar.
export function safeText(text = '') {
  return String(text)
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '-').replace(/–/g, '-')
    .replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}
