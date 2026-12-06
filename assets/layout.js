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
    fonts: page.fonts || [], originalItems: page.originalItems || [],
    footerNotes: page.footerNotes || [], number: page.number || null
  };
}
export const textBlock = (type, text, extra = {}) => ({ type, text: String(text || ''), ...extra });

// ---------- texto: quebra e ajuste (antes duplicado em 3 módulos) ----------
export function wrapLines(text, maxWidth, measure) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    const words = paragraph.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) { lines.push(''); continue; }
    let line = '';
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (measure(trial) > maxWidth && line) { lines.push(line); line = word; }
      else line = trial;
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
export function stripInline(text = '') {
  return String(text)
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
export function layoutBookPage(page, measure, options = {}) {
  const margin = options.margin ?? page.margin ?? Math.max(30, page.width * 0.07);
  const gutter = options.gutter ?? 20;
  const columns = page.columns || options.columns || 2;
  const columnWidth = (page.width - margin * 2 - gutter * (columns - 1)) / columns;
  const top = margin, bottom = page.height - margin - 14;
  const exclusions = (page.images || []).filter(img => img.width > 40 && img.height > 40);
  const blocked = (x, y, w, h) => exclusions.some(img =>
    x < img.x + img.width && x + w > img.x && y < img.y + img.height && y + h > img.y);
  const slotsPerColumn = size => {
    const lineH = size * 1.28, slots = [];
    for (let c = 0; c < columns; c++) {
      const x = margin + c * (columnWidth + gutter);
      for (let y = top; y + lineH <= bottom; y += lineH) {
        if (!blocked(x, y, columnWidth, lineH)) slots.push({ x, y, column: c });
      }
    }
    return slots;
  };
  // Expande blocos em linhas com estilo, tentando a maior fonte que cabe.
  const expand = size => {
    const out = [];
    for (const block of page.blocks) {
      const style = BLOCK_STYLE[block.type] || BLOCK_STYLE.paragraph;
      const blockSize = size * style.scale * (block.type === 'heading' && block.level > 1 ? 0.85 : 1);
      if (style.spaceBefore && out.length) out.push({ text: '', size: blockSize * style.spaceBefore, bold: false });
      const width = block.type === 'heading' && columns > 1 && block.level === 1
        ? page.width - margin * 2 : columnWidth;
      if (block.type === 'table' && block.rows?.length) {
        for (const row of block.rows) out.push({ text: row.join('   '), cells: row, size: blockSize, bold: false, type: 'table' });
      } else for (const line of wrapLines(block.text, width, t => measure(t, blockSize, style.bold))) {
        out.push({ text: line, size: blockSize, bold: style.bold, wide: width > columnWidth, type: block.type, level: block.level });
      }
      if (style.spaceAfter) out.push({ text: '', size: blockSize * style.spaceAfter, bold: false });
    }
    return out;
  };
  let size = options.maxFont ?? page.maxFont ?? 10.5, placed = [], fits = false;
  for (; size >= 5.5; size -= 0.5) {
    const lines = expand(size);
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
  return { placed, fontSize: size, columns, columnWidth, margin, fits,
    overflowLines: fits ? 0 : expand(5.5).length - slotsPerColumn(5.5).length };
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
export function layoutSubtitle(text = '', maxChars = 42, maxLines = 2) {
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
  const { PDFDocument, StandardFonts, rgb } = pdfLib;
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  const oblique = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const serif = await pdf.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  // Fonte embutida do original não é reembutível sem fontkit; mapeia a
  // família detectada para a padrão mais próxima (serifada/sem serifa/mono).
  const pageFont = page => {
    const names = (page.fonts || []).join(' ').toLowerCase();
    if (/courier|mono|consol/.test(names)) return { regular: mono, bold: mono };
    if (/times|serif|garamond|georgia|book|roman|palatino/.test(names)) return { regular: serif, bold: serifBold };
    return { regular: font, bold };
  };
  const measure = (text, size, isBold) => (isBold ? bold : font).widthOfTextAtSize(safeText(text), size);
  const report = [];
  for (const [index, page] of doc.pages.entries()) {
    const pdfPage = pdf.addPage([page.width, page.height]);
    // Arte primeiro, na posição original.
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
    // Caixas/fundos vetoriais do original, atrás do texto.
    for (const box of page.boxes || []) {
      const toRgb = c => Array.isArray(c) && c.length >= 3
        ? rgb(Math.min(1, c[0] > 1 ? c[0] / 255 : c[0]), Math.min(1, c[1] > 1 ? c[1] / 255 : c[1]), Math.min(1, c[2] > 1 ? c[2] / 255 : c[2])) : null;
      try {
        pdfPage.drawRectangle({ x: box.x, y: page.height - box.y - box.height, width: box.width, height: box.height,
          color: toRgb(box.fill) || undefined, borderColor: toRgb(box.stroke) || undefined,
          borderWidth: box.stroke ? 0.7 : 0, opacity: box.fill ? 0.55 : 1 });
      } catch { /* caixa inválida não derruba a página */ }
    }
    const layout = layoutBookPage(page, measure, options);
    const imagesPlaced = (page.images || []).filter(img => img.bytes).length;
    const imagesTotal = (page.images || []).length;
    // Relatório de alinhamento página por página: o critério é igual ou
    // melhor que os livros diagramados à mão (mesmo nº/tamanho de página,
    // arte na posição, fonte ajustada sem vazar); onde degradou, diz aqui.
    report.push(`Página ${index + 1}: ${Math.round(page.width)}x${Math.round(page.height)}pt, ${layout.columns} coluna(s), fonte ${layout.fontSize}pt, arte ${imagesPlaced}/${imagesTotal} recolocada(s)${layout.fits ? ', coube sem vazar' : `, NÃO coube (${layout.overflowLines} linhas excedentes)`}.`);
    if (!layout.fits) report.push(`Página ${index + 1}: texto não coube nem em 5.5pt (${layout.overflowLines} linhas excedentes) — conferir.`);
    for (const line of layout.placed) {
      if (!line.text) continue;
      pdfPage.drawText(safeText(line.text), {
        x: line.x, y: page.height - line.y - line.size, size: line.size,
        font: line.type === 'table' ? mono : line.type === 'box' ? oblique : line.bold ? pageFont(page).bold : pageFont(page).regular,
        color: line.type === 'heading' ? rgb(0.45, 0.08, 0.08) : rgb(0.08, 0.06, 0.04)
      });
    }
    // Grade da tabela: retângulo + divisórias das células colocadas.
    const tableLines = layout.placed.filter(l => l.type === 'table' && l.cells?.length);
    if (tableLines.length) {
      const x0 = Math.min(...tableLines.map(l => l.x)) - 4;
      const x1 = x0 + layout.columnWidth;
      const yTop = Math.min(...tableLines.map(l => l.y)) - 3;
      const yBottom = Math.max(...tableLines.map(l => l.y + l.size)) + 3;
      const cols = Math.max(...tableLines.map(l => l.cells.length));
      try {
        pdfPage.drawRectangle({ x: x0, y: page.height - yBottom, width: x1 - x0, height: yBottom - yTop,
          borderColor: rgb(0.45, 0.35, 0.25), borderWidth: 0.7 });
        for (let c = 1; c < cols; c++) {
          const gx = x0 + ((x1 - x0) / cols) * c;
          pdfPage.drawLine({ start: { x: gx, y: page.height - yTop }, end: { x: gx, y: page.height - yBottom },
            color: rgb(0.65, 0.55, 0.45), thickness: 0.5 });
        }
        for (const l of tableLines.slice(1)) {
          const gy = page.height - l.y + 2;
          pdfPage.drawLine({ start: { x: x0, y: gy }, end: { x: x1, y: gy }, color: rgb(0.75, 0.65, 0.55), thickness: 0.4 });
        }
      } catch { /* grade é enfeite, nunca derruba */ }
    }
    // Comparação automática página a página vs original.
    const origChars = (page.originalItems || []).reduce((n, i) => n + (i.text?.length || 0), 0);
    const placedChars = layout.placed.reduce((n, l) => n + (l.text?.length || 0), 0);
    if (origChars || (page.boxes || []).length || (page.fonts || []).length) {
      report.push(`Página ${index + 1} vs original: texto ${placedChars}/${origChars} caracteres, arte ${imagesPlaced}/${imagesTotal}, caixas vetoriais ${(page.boxes || []).length} redesenhada(s), fontes originais: ${(page.fonts || []).join(', ') || 'não detectadas'} (mapeadas p/ padrão próxima).`);
    }
    if (options.sample || page.sample) {
      // Documento sintético de teste: marca d'água SAMPLE/VOID em diagonal,
      // para nunca confundir com documento real nem ser utilizável como tal.
      const label = options.sampleLabel || 'SAMPLE - VOID';
      pdfPage.drawText(label, {
        x: page.width / 2 - bold.widthOfTextAtSize(label, 54) / 2,
        y: page.height / 2, size: 54, font: bold,
        color: rgb(0.85, 0.25, 0.2), opacity: 0.28, rotate: pdfLib.degrees(35)
      });
    }
    // Rodapé de crédito só na página de créditos (critério dos livros
    // diagramados à mão), nunca em todas as páginas.
    if (options.creditFooter && index === (options.creditsPage ?? 1)) {
      const credit = safeText(options.creditFooter);
      pdfPage.drawText(credit, {
        x: page.width / 2 - font.widthOfTextAtSize(credit, 7) / 2, y: 38,
        size: 7, font, color: rgb(0.35, 0.25, 0.18)
      });
    }
    const number = String(page.number ?? index + 1);
    pdfPage.drawText(number, {
      x: page.width / 2 - bold.widthOfTextAtSize(number, 9) / 2, y: 24,
      size: 9, font: bold, color: rgb(0.35, 0.25, 0.18)
    });
  }
  return { pdfBytes: await pdf.save(), report };
}
// Helvetica padrão é WinAnsi: troca o que ela não desenha em vez de quebrar.
export function safeText(text = '') {
  return String(text)
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '-').replace(/–/g, '-')
    .replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}
