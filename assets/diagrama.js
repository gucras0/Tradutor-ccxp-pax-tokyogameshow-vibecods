// FIM-DIAGRAMA (1.1.99): PDF overlay — a página ORIGINAL entra como
// fundo (arte, caixas, cores, tudo no lugar) e a tradução é desenhada
// por cima, em caixas brancas sobre os blocos de texto originais.
// Texto continua selecionável. Sem original/layout, quem chama cai
// pro render diagramado de sempre (exportPdfBook).
// Módulo puro: pdfLib entra injetado (teste usa o real local; tela e
// worker usam o do CDN com SRI). Coordenadas dos itens: origem no
// topo-esquerda (como a extração guarda); PDF: origem embaixo.

export const MIN_FONT_PT = 6; // piso legível do overlay
const clean = s => String(s || '').replace(/<!--[^>]*-->/g, '')
  .replace(/[#>*_`]/g, '').replace(/\s+/g, ' ').trim();

// Agrupa itens de texto em blocos (coluna + proximidade vertical).
// Item: {text,x,y,width,height,fontSize} com y do topo.
export function groupTextBlocks(items = [], pageWidth = 595) {
  const usable = (items || []).filter(i => i && clean(i.text) &&
    Number.isFinite(i.x) && Number.isFinite(i.y) && i.width > 0);
  // linhas: mesmo y aproximado, ordenadas por x
  const sorted = [...usable].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = [];
  for (const item of sorted) {
    const h = item.height || item.fontSize || 10;
    const line = lines.find(l => Math.abs(l.y - item.y) <= Math.max(2, h * 0.5) &&
      item.x >= l.x - 4 && item.x <= l.x + l.width + pageWidth * 0.08);
    if (line) {
      const right = Math.max(line.x + line.width, item.x + item.width);
      line.x = Math.min(line.x, item.x); line.width = right - line.x;
      line.y = Math.min(line.y, item.y);
      line.height = Math.max(line.height, h);
      line.fontSize = Math.max(line.fontSize, item.fontSize || h);
      line.text += ' ' + clean(item.text);
    } else lines.push({ x: item.x, y: item.y, width: item.width, height: h,
      fontSize: item.fontSize || h, text: clean(item.text) });
  }
  lines.sort((a, b) => a.y - b.y || a.x - b.x); // bloco nasce de cima pra baixo
  // blocos: linhas da mesma coluna, gap vertical pequeno, fonte parecida
  const blocks = [];
  for (const line of lines) {
    const block = blocks.find(b =>
      Math.abs(b.x - line.x) <= Math.max(12, pageWidth * 0.04) &&
      line.y - (b.y + b.height) <= Math.max(6, line.fontSize * 0.9) &&
      line.y >= b.y &&
      Math.abs((line.fontSize || 10) - b.fontSize) <= Math.max(3, b.fontSize * 0.6));
    if (block) {
      const right = Math.max(block.x + block.width, line.x + line.width);
      const bottom = Math.max(block.y + block.height, line.y + line.height);
      block.x = Math.min(block.x, line.x); block.y = Math.min(block.y, line.y);
      block.width = right - block.x; block.height = bottom - block.y;
      block.text += ' ' + line.text;
      block.lines++;
    } else blocks.push({ ...line, lines: 1 });
  }
  // ordem de leitura: coluna (x) primeiro em página de 2 colunas é
  // ambíguo; usa y com tolerância de faixa, x desempata.
  return blocks.sort((a, b) =>
    (Math.floor(a.y / 40) - Math.floor(b.y / 40)) || a.x - b.x || a.y - b.y);
}

export function wrapText(text, maxChars) {
  const words = clean(text).split(' ').filter(Boolean);
  const lines = []; let cur = '';
  for (const word of words) {
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word;
    else { lines.push(cur); cur = word; }
    while (cur.length > maxChars && maxChars > 4) {
      lines.push(cur.slice(0, maxChars)); cur = cur.slice(maxChars);
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Planeja uma página: distribui o texto traduzido pelos blocos
// originais, na ordem, proporcional à capacidade de cada bloco.
// Fonte encolhe até caber (piso 5pt); o que não couber volta como
// overflow (quem chama avisa; nunca some calado).
export function planOverlayPage(layout = {}, translatedText = '') {
  const blocks = groupTextBlocks(layout.items || [], layout.width || 595);
  const paragraphs = String(translatedText || '').split(/\n{2,}/)
    .map(clean).filter(Boolean);
  const full = paragraphs.join(' ');
  if (!blocks.length) return { boxes: [], overflow: full, blocks: 0 };
  if (!full) { // página com texto original e sem tradução: cobre e avisa
    const b = blocks[0];
    return { boxes: blocks.map(block => ({ x: block.x, y: block.y,
      width: block.width, height: block.height,
      fontSize: Math.max(MIN_FONT_PT, Math.min(12, block.fontSize || 10)),
      lines: block === b ? ['[página sem tradução — confira]'] : [],
      text: '', overflow: '' })), overflow: '[página sem tradução]',
      blocks: blocks.length };
  }
  const capacity = blocks.map(b => {
    const charsPerLine = Math.max(8, Math.floor(b.width / ((b.fontSize || 10) * 0.52)));
    const linesFit = Math.max(1, Math.floor(b.height / ((b.fontSize || 10) * 1.18)));
    return charsPerLine * linesFit;
  });
  const totalCap = capacity.reduce((a, c) => a + c, 0) || 1;
  const boxes = []; let cursor = 0;
  blocks.forEach((block, i) => {
    const share = i === blocks.length - 1
      ? full.length - cursor
      : Math.round(full.length * capacity[i] / totalCap);
    let slice = full.slice(cursor, cursor + Math.max(0, share)).trim();
    cursor += Math.max(0, share);
    // não corta palavra no meio se der pra recuar até o espaço
    if (slice && cursor < full.length && full[cursor] !== ' ') {
      const cut = slice.lastIndexOf(' ');
      if (cut > slice.length * 0.6) { cursor -= slice.length - cut - 1; slice = slice.slice(0, cut); }
    }
    if (!slice) return;
    let fontSize = Math.min(28, Math.max(MIN_FONT_PT, block.fontSize || 10));
    let lines = [], boxOverflow = '';
    while (true) {
      const charsPerLine = Math.max(8, Math.floor(block.width / (fontSize * 0.52)));
      lines = wrapText(slice, charsPerLine);
      if (lines.length * fontSize * 1.18 <= block.height + fontSize * 0.4) break;
      if (fontSize <= MIN_FONT_PT) {
        // piso legível: não encolhe mais; excedente vira overflow dito
        const fit = Math.max(1, Math.floor((block.height + fontSize * 0.4) / (fontSize * 1.18)));
        boxOverflow = lines.slice(fit).join(' ');
        lines = lines.slice(0, fit);
        break;
      }
      fontSize = Math.max(MIN_FONT_PT, fontSize - 0.5);
    }
    boxes.push({ x: block.x, y: block.y, width: block.width,
      height: block.height, fontSize, lines, text: slice, overflow: boxOverflow });
  });
  const overflow = [full.slice(cursor).trim(),
    ...boxes.map(b => b.overflow).filter(Boolean)].filter(Boolean).join(' ');
  return { boxes, overflow, blocks: blocks.length };
}

// Aceite do overlay (ticket #26, campo: PDF em inglês): boxes>0 era
// fraco demais — 1 caixa em 83 páginas passava e o resto saía com o
// inglês original descoberto. Só aceita se a tradução cobre a
// maioria das páginas que têm texto original; senão quem chama cai
// pro render diagramado (traduzido), nunca pro original disfarçado.
export function overlayAcceptable(report) {
  if (!report?.boxes || !report?.textPages) return false;
  return report.coveredPages / report.textPages >= 0.8;
}

// Renderiza o PDF overlay. originalBytes: PDF original (fundo).
// pagesText[i]: tradução da página i+1. layoutPages[i]: geometria.
// Devolve {data, report:{pages,boxes,overflowPages,textPages,
// coveredPages,uncoveredPages}}.
export async function renderOverlayPdf({ pdfLib, originalBytes,
  pagesText = [], layoutPages = [], fontBytes = null, onProgress } = {}) {
  if (!pdfLib?.PDFDocument) throw new Error('pdf-lib indisponível pro overlay');
  if (!originalBytes?.length) throw new Error('sem PDF original pro fundo');
  const src = await pdfLib.PDFDocument.load(originalBytes,
    { ignoreEncryption: true });
  const out = await pdfLib.PDFDocument.create();
  const totalPages = src.getPageCount();
  let font = null;
  if (fontBytes?.length && out.embedFont) {
    try { font = await out.embedFont(fontBytes, { subset: true }); } catch {}
  }
  if (!font) font = await out.embedFont(pdfLib.StandardFonts.Helvetica);
  const white = pdfLib.rgb(1, 1, 1), black = pdfLib.rgb(0.05, 0.05, 0.05);
  const overflowPages = [], uncoveredPages = [];
  let boxCount = 0, textPages = 0, coveredPages = 0;
  for (let i = 0; i < totalPages; i++) {
    const [page] = await out.copyPages(src, [i]); // stream: 1 página por vez
    out.addPage(page);
    const { width, height } = page.getSize();
    const layout = layoutPages[i] || { width, height, items: [] };
    const plan = planOverlayPage(
      { ...layout, width: layout.width || width, height: layout.height || height },
      pagesText[i] || '');
    if (plan.overflow) overflowPages.push(i + 1);
    // Cobertura honesta: página com texto original só conta coberta
    // se alguma caixa com tradução de verdade foi desenhada nela.
    const hasText = (layout.items || []).some(it => clean(it?.text));
    const hasTranslation = Boolean(clean(pagesText[i]));
    if (hasText) textPages++;
    // Escala layout->página: viewport da extração pode diferir do
    // tamanho real da página (CropBox/rotação) — sem escalar, a
    // caixa caía fora da página e o inglês ficava descoberto.
    const sx = width / (layout.width || width), sy = height / (layout.height || height);
    let drawnLines = 0;
    for (const box of plan.boxes) {
      boxCount++;
      const bx = box.x * sx, by = box.y * sy;
      const bw = box.width * sx, bh = box.height * sy;
      const fs = Math.max(MIN_FONT_PT, box.fontSize * sy);
      // bounding box EXATO do bloco original, sem folga inventada
      page.drawRectangle({ x: bx, y: height - by - bh,
        width: bw, height: bh, color: white });
      box.lines.forEach((line, li) => {
        const draw = text => page.drawText(text, { x: bx,
          y: height - by - fs - li * fs * 1.18, size: fs, font, color: black });
        try { draw(line); drawnLines++; }
        catch { // caractere fora da Helvetica: tenta sem ele, não pula a linha
          try { draw(line.replace(/[^\x20-\x7E\xA0-\xFF]/g, '')); drawnLines++; }
          catch { /* linha perdida: cobertura abaixo denuncia */ } }
      });
    }
    if (hasText && hasTranslation && drawnLines > 0) coveredPages++;
    else if (hasText) uncoveredPages.push(i + 1);
    onProgress?.({ done: i + 1, total: totalPages });
    await new Promise(r => setTimeout(r, 0)); // respiro por página
  }
  const data = await out.save();
  return { data, report: { pages: totalPages, boxes: boxCount, overflowPages,
    textPages, coveredPages, uncoveredPages } };
}

// Worker/background quando der; sem Worker ou worker quebrado, cai
// pra thread principal com o mesmo resultado (nunca trava o baixar).
let overlayWorker = null, overlaySeq = 0;
export async function renderOverlayInBackground(payload, { onProgress } = {}) {
  if (typeof Worker === 'undefined') return null;
  try {
    overlayWorker = overlayWorker || new Worker(
      new URL('./cpu-worker.js', import.meta.url), { type: 'module' });
    const id = ++overlaySeq;
    const original = payload.originalBytes.slice();
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('worker do diagrama demorou demais')), 600000);
      const onMsg = e => {
        if (e.data?.id !== id) return;
        if (e.data.progress) { onProgress?.(e.data.progress); return; }
        clearTimeout(timer);
        overlayWorker.removeEventListener('message', onMsg);
        if (e.data.ok) resolve({ data: new Uint8Array(e.data.buffer),
          report: e.data.report });
        else reject(new Error(e.data.error || 'worker do diagrama falhou'));
      };
      overlayWorker.addEventListener('message', onMsg);
      overlayWorker.postMessage({ id, type: 'diagrama',
        originalBytes: original.buffer, pagesText: payload.pagesText,
        layoutPages: payload.layoutPages }, [original.buffer]);
    });
  } catch { overlayWorker = null; return null; }
}

// Mapeamento parte -> página (1.1.99, campo: PDF overlay em inglês).
// translatedPages só enxergava marcador <!-- página N -->: tradução
// sem marcador (IA apagou, parte retomada, memória) virava página
// vazia e o overlay deixava o inglês original descoberto. Agora a
// parte manda: start/end dizem as páginas; marcador dentro da parte
// refina; sem marcador, distribui proporcional ao tamanho da página
// original (ou igual), cortando em parágrafo/frase quando der.
export function mapPartsToPages(project = {}) {
  const markerMax = Math.max(0, ...(project.parts || []).flatMap(part =>
    [...String(part.translation || '').matchAll(/<!-- página (\d+) -->/g)]
      .map(m => Number(m[1]))));
  const total = Math.max(project.pages?.length || 0, markerMax,
    ...(project.parts || []).map(p => p.end || 0), 0);
  const pages = Array.from({ length: total }, () => '');
  const add = (idx, text) => {
    const chunk = String(text || '').trim();
    if (idx < 0 || idx >= total || !chunk) return;
    pages[idx] = pages[idx] ? pages[idx] + '\n\n' + chunk : chunk;
  };
  for (const part of project.parts || []) {
    const partMarks = [...String(part.translation || '')
      .matchAll(/<!-- página (\d+) -->/g)].map(m => Number(m[1]));
    const start = Math.max(1, part.start || (partMarks.length ? Math.min(...partMarks) : 1));
    const end = Math.max(start, part.end || (partMarks.length ? Math.max(...partMarks) : start));
    const translation = String(part.translation || '');
    if (!translation.trim()) continue;
    const marks = [...translation.matchAll(/<!-- página (\d+) -->([\s\S]*?)(?=<!-- página \d+ -->|$)/g)];
    if (marks.length) {
      const preamble = translation.slice(0, marks[0].index).trim();
      if (preamble) add(start - 1, preamble);
      for (const m of marks) {
        const pageNo = Number(m[1]);
        // marcador fora da faixa da parte: prende na página mais perto
        add(Math.min(end, Math.max(start, pageNo)) - 1, m[2]);
      }
      continue;
    }
    if (start === end) { add(start - 1, translation); continue; }
    const weights = [];
    for (let p = start; p <= end; p++)
      weights.push(Math.max(1, String(project.pages?.[p - 1] || '').length));
    const totalWeight = weights.reduce((a, w) => a + w, 0);
    const paragraphs = translation.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
    let cursor = 0;
    for (let p = start; p <= end; p++) {
      if (p === end) { add(p - 1, translation.slice(cursor)); break; }
      const target = cursor + Math.round(translation.length * weights[p - start] / totalWeight);
      let cut = translation.lastIndexOf('\n\n', target);
      if (cut <= cursor) cut = translation.lastIndexOf('. ', target);
      if (cut <= cursor) cut = target;
      add(p - 1, translation.slice(cursor, cut + 1));
      cursor = cut + 1;
      while (cursor < translation.length && /\s/.test(translation[cursor])) cursor++;
    }
    void paragraphs;
  }
  return pages;
}
