// FIM-DIAGRAMA (1.1.93): PDF overlay — a página ORIGINAL entra como
// fundo (arte, caixas, cores, tudo no lugar) e a tradução é desenhada
// por cima, em caixas brancas sobre os blocos de texto originais.
// Texto continua selecionável. Sem original/layout, quem chama cai
// pro render diagramado de sempre (exportPdfBook).
// Módulo puro: pdfLib entra injetado (teste usa o real local; tela e
// worker usam o do CDN com SRI). Coordenadas dos itens: origem no
// topo-esquerda (como a extração guarda); PDF: origem embaixo.

import { cleanOcrNoiseText } from './layout.js';

export const MIN_FONT_PT = 6; // piso legível do overlay
// 1.1.178: livro grande (408p) em lotes — src/chunk de 20 páginas
// por vez, merge sequencial. PDF final inteiro segue existindo
// (é o entregável); o que não coexiste é src+saída de 408p em
// objetos pdf-lib ao mesmo tempo. Campo moto decide o ganho.
export const OVERLAY_BATCH_PAGES = 20;
const clean = s => String(s || '').replace(/<!--[^>]*-->/g, '')
  .replace(/[#>*_`]/g, '').replace(/\s+/g, ' ').trim();
// 1.1.178: verso/lista — quebra simples (\n) é estrutura, não
// espaço. Limpa linha a linha e mantém as quebras.
const cleanLines = s => String(s || '').split('\n').map(clean).join('\n')
  .replace(/\n{3,}/g, '\n\n').trim();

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
  // 1.1.177: quebra de parágrafo (\n\n) vira linha em branco.
  // 1.1.178: quebra simples (\n) também é linha — verso, estrofe,
  // lista e ficha não colapsam em espaço.
  const lines = [];
  const paragraphs = String(text || '').split(/\n{2,}/)
    .map(cleanLines).filter(Boolean);
  paragraphs.forEach((para, pi) => {
    if (pi) lines.push('');
    for (const hardLine of para.split('\n')) {
      let cur = '';
      for (const word of hardLine.split(' ').filter(Boolean)) {
        if (!cur) cur = word;
        else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word;
        else { lines.push(cur); cur = word; }
        while (cur.length > maxChars && maxChars > 4) {
          lines.push(cur.slice(0, maxChars)); cur = cur.slice(maxChars);
        }
      }
      if (cur) lines.push(cur);
    }
  });
  return lines;
}

// Planeja uma página: distribui o texto traduzido pelos blocos
// originais NA ORDEM SEMÂNTICA (1.1.176 auditoria Google): parágrafo
// não atravessa pra caixa do título só porque a capacidade volumétrica
// mandou. Parágrafo curto fica na caixa dele; parágrafo longo pode
// ocupar blocos consecutivos, fatiado por capacidade DENTRO dele.
// Fonte encolhe até caber (piso legível); excedente volta overflow
// dito, com métricas por estágio sem texto (nada some calado).
export function overlayStageMetrics({ rawExtracted = 0, afterOcrClean = 0,
  translated = 0, blocksParsed = 0, rendered = 0, overflowChars = 0 } = {}) {
  // 1.1.177: estágio antes da tradução também conta — linha apagada
  // na limpeza OCR não pode sair como status OK calado.
  const ocrRemovedChars = Math.max(0, rawExtracted - afterOcrClean);
  return { stageCharCounts: { rawExtracted, afterOcrClean,
      translated, blocksParsed, rendered },
    ocrRemovedChars, overflowChars,
    overflowRatio: translated ? +(overflowChars / translated).toFixed(4) : 0,
    status: overflowChars ? 'OVERFLOW_DETECTED'
      : ocrRemovedChars ? 'OCR_CLEAN_REMOVED' : 'OK' };
}
// Contagens da página original sem guardar texto: bruto dos itens
// extraídos × depois da limpeza de ruído OCR (fonte única layout.js).
function sourceStageCounts(layout = {}) {
  if (Number.isFinite(layout.rawExtractedChars) ||
      Number.isFinite(layout.afterOcrCleanChars))
    return { rawExtracted: layout.rawExtractedChars || 0,
      afterOcrClean: layout.afterOcrCleanChars || 0 };
  const raw = (layout.items || []).map(i => String(i?.text || ''))
    .filter(Boolean).join('\n');
  return { rawExtracted: raw.length,
    afterOcrClean: cleanOcrNoiseText(raw).length };
}
export function planOverlayPage(layout = {}, translatedText = '') {
  const blocks = groupTextBlocks(layout.items || [], layout.width || 595);
  const paragraphs = String(translatedText || '').split(/\n{2,}/)
    .map(cleanLines).filter(Boolean);
  const full = paragraphs.join('\n\n');
  if (!blocks.length) return { boxes: [], overflow: full, blocks: 0,
    metrics: overlayStageMetrics({ ...sourceStageCounts(layout),
      translated: full.length, blocksParsed: full.length, rendered: 0,
      overflowChars: full.length }) };
  if (!full) { // página com texto original e sem tradução: cobre e avisa
    const b = blocks[0];
    return { boxes: blocks.map(block => ({ x: block.x, y: block.y,
      width: block.width, height: block.height,
      fontSize: Math.max(MIN_FONT_PT, Math.min(12, block.fontSize || 10)),
      lines: block === b ? ['[página sem tradução — confira]'] : [],
      text: '', overflow: '' })), overflow: '[página sem tradução]',
      blocks: blocks.length,
      metrics: overlayStageMetrics({ ...sourceStageCounts(layout),
        translated: 0, blocksParsed: 0, rendered: 0, overflowChars: 0 }) };
  }
  const capacity = blocks.map(b => {
    const charsPerLine = Math.max(8, Math.floor(b.width / ((b.fontSize || 10) * 0.52)));
    const linesFit = Math.max(1, Math.floor(b.height / ((b.fontSize || 10) * 1.18)));
    return charsPerLine * linesFit;
  });
  // Fatias semânticas por bloco.
  const slices = new Array(blocks.length).fill('');
  if (paragraphs.length >= blocks.length) {
    blocks.forEach((_, i) => {
      slices[i] = i < blocks.length - 1 ? paragraphs[i]
        : paragraphs.slice(i).join('\n\n');
    });
  } else {
    // Cada parágrafo ganha >=1 bloco; blocos extras vão pros
    // parágrafos mais longos (maior resto), ordem preservada.
    const extra = blocks.length - paragraphs.length;
    const totalLen = paragraphs.reduce((a, p) => a + p.length, 0) || 1;
    const quotas = paragraphs.map(p => extra * p.length / totalLen);
    const counts = quotas.map(q => 1 + Math.floor(q));
    let left = blocks.length - counts.reduce((a, c) => a + c, 0);
    quotas.map((q, i) => [q - Math.floor(q), i])
      .sort((a, b) => b[0] - a[0])
      .forEach(([, i]) => { if (left > 0) { counts[i]++; left--; } });
    let bi = 0;
    paragraphs.forEach((para, pi) => {
      const group = capacity.slice(bi, bi + counts[pi]);
      const groupCap = group.reduce((a, c) => a + c, 0) || 1;
      let cursor = 0;
      group.forEach((cap, gi) => {
        const share = gi === group.length - 1 ? para.length - cursor
          : Math.round(para.length * cap / groupCap);
        let slice = para.slice(cursor, cursor + Math.max(0, share)).trim();
        cursor += Math.max(0, share);
        if (slice && cursor < para.length && para[cursor] !== ' ') {
          const cut = slice.lastIndexOf(' ');
          if (cut > slice.length * 0.6) {
            cursor -= slice.length - cut - 1; slice = slice.slice(0, cut);
          }
        }
        slices[bi + gi] = slice;
      });
      bi += counts[pi];
    });
  }
  const boxes = [];
  blocks.forEach((block, i) => {
    const slice = slices[i];
    if (!slice) return;
    let fontSize = Math.min(28, Math.max(MIN_FONT_PT, block.fontSize || 10));
    let lines = [], boxOverflow = '';
    while (true) {
      const charsPerLine = Math.max(8, Math.floor(block.width / (fontSize * 0.52)));
      lines = wrapText(slice, charsPerLine);
      if (lines.length * fontSize * 1.18 <= block.height + fontSize * 0.4) break;
      if (fontSize <= MIN_FONT_PT) {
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
  const overflow = boxes.map(b => b.overflow).filter(Boolean).join(' ');
  const rendered = boxes.reduce((a, b) => a + b.lines.join(' ').length, 0);
  return { boxes, overflow, blocks: blocks.length,
    metrics: overlayStageMetrics({ ...sourceStageCounts(layout),
      translated: full.length, blocksParsed: paragraphs.join(' ').length,
      rendered, overflowChars: overflow.length }) };
}

// Aceite do overlay (ticket #26, campo: PDF em inglês): boxes>0 era
// fraco demais — 1 caixa em 83 páginas passava e o resto saía com o
// inglês original descoberto. Só aceita se a tradução cobre a
// maioria das páginas que têm texto original; senão quem chama cai
// pro render diagramado (traduzido), nunca pro original disfarçado.
// Ticket #28 (1.1.98 em campo, D6 escaneado 83 págs): caixa desenhada
// FORA da página contava como página coberta — PDF saía original em
// inglês com aceite aprovado. Coordenada de camada OCR pode vir em
// outra escala/origem que o layout guardado; normaliza pelos limites
// reais dos itens pra dentro da página e só conta cobertura se a
// caixa intersecta a página de verdade.
export function normalizeLayout(layout = {}, pageWidth = 595, pageHeight = 842) {
  const items = (layout.items || []).filter(i => i && clean(i.text) &&
    Number.isFinite(i.x) && Number.isFinite(i.y) && i.width > 0);
  if (!items.length) return { ...layout, width: pageWidth, height: pageHeight, items: [] };
  const minX = Math.min(...items.map(i => i.x)), minY = Math.min(...items.map(i => i.y));
  const maxX = Math.max(...items.map(i => i.x + i.width));
  const maxY = Math.max(...items.map(i => i.y + (i.height || i.fontSize || 10)));
  const lw = layout.width || pageWidth, lh = layout.height || pageHeight;
  // Já dentro do layout declarado: mantém (escala layout->página depois).
  if (minX >= -2 && minY >= -2 && maxX <= lw * 1.02 && maxY <= lh * 1.02)
    return { ...layout, width: lw, height: lh, items };
  // Fora: reescala o bounding box dos itens pra página real.
  const sx = pageWidth / Math.max(1, maxX - Math.min(0, minX));
  const sy = pageHeight / Math.max(1, maxY - Math.min(0, minY));
  const k = Math.min(sx, sy);
  const ox = Math.min(0, minX), oy = Math.min(0, minY);
  return { width: pageWidth, height: pageHeight,
    items: items.map(i => ({ ...i, x: (i.x - ox) * k, y: (i.y - oy) * k,
      width: i.width * k, height: (i.height || i.fontSize || 10) * k,
      fontSize: Math.max(MIN_FONT_PT, (i.fontSize || i.height || 10) * k) })) };
}
export const boxIntersectsPage = (bx, by, bw, bh, width, height) =>
  bw > 4 && bh > 2 && bx < width - 2 && by < height - 2 &&
  bx + bw > 2 && by + bh > 2;

// FIM-GEOMETRIA: interseção de verdade, não presença. Área da caixa
// desenhada (cortada na página) sobre a área dos blocos originais.
export const rectIntersectionArea = (a, b) => {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};
export const clipRectToPage = (r, width, height) => {
  const x = Math.max(0, r.x), y = Math.max(0, r.y);
  return { x, y, width: Math.max(0, Math.min(width, r.x + r.width) - x),
    height: Math.max(0, Math.min(height, r.y + r.height) - y) };
};
// Texto inclinado (sumário/caixa/título torto): retângulo reto deixa
// inglês na borda ou apaga arte. Página inclinada não é coberta —
// reprova a sobreposição e quem chama cai pro diagramado traduzido.
export const isTiltedItem = i => Math.abs(((Number(i?.angle) || 0) + 540) % 360 - 180) > 3;
export function overlayAcceptable(report) {
  if (!report?.boxes || !report?.textPages) return false;
  // Inglês selecionável descoberto reprova: parcial, inclinada,
  // descoberta ou texto que não coube = sobreposição recusada.
  if (report.uncoveredPages?.length || report.partialPages?.length ||
      report.tiltedPages?.length || report.overflowPages?.length ||
      report.tofuPages?.length) return false;
  return report.coveredPages >= report.textPages;
}

// Renderiza o PDF overlay. originalBytes: PDF original (fundo).
// pagesText[i]: tradução da página i+1. layoutPages[i]: geometria.
// Devolve {data, report:{pages,boxes,overflowPages,textPages,
// coveredPages,uncoveredPages}}.
export async function renderOverlayPdf({ pdfLib, originalBytes,
  pagesText = [], layoutPages = [], fontBytes = null, onProgress } = {}) {
  if (!pdfLib?.PDFDocument) throw new Error('pdf-lib indisponível pro overlay');
  if (!originalBytes?.length) throw new Error('sem PDF original pro fundo');
  const probe = await pdfLib.PDFDocument.load(originalBytes,
    { ignoreEncryption: true });
  const totalPages = probe.getPageCount();
  const batches = Math.max(1, Math.ceil(totalPages / OVERLAY_BATCH_PAGES));
  const chunkBytes = [];
  const white = pdfLib.rgb(1, 1, 1), black = pdfLib.rgb(0.05, 0.05, 0.05);
  const overflowPages = [], uncoveredPages = [], partialPages = [], tiltedPages = [], tofuPages = [], pageMetrics = [];
  let boxCount = 0, textPages = 0, coveredPages = 0;
  for (let batch = 0; batch < batches; batch++) {
   const src = batch === 0 ? probe : await pdfLib.PDFDocument.load(originalBytes,
     { ignoreEncryption: true });
   const out = await pdfLib.PDFDocument.create();
   let font = null, hasCustomFont = false;
   if (fontBytes?.length && out.embedFont) {
     try { font = await out.embedFont(fontBytes, { subset: true }); hasCustomFont = true; } catch {}
   }
   if (!font) font = await out.embedFont(pdfLib.StandardFonts.Helvetica);
   const batchEnd = Math.min(totalPages, (batch + 1) * OVERLAY_BATCH_PAGES);
   for (let i = batch * OVERLAY_BATCH_PAGES; i < batchEnd; i++) {
    const [page] = await out.copyPages(src, [i]); // stream: 1 página por vez
    out.addPage(page);
    const { width, height } = page.getSize();
    const layout = normalizeLayout(layoutPages[i] || { width, height, items: [] }, width, height);
    const plan = planOverlayPage(layout, pagesText[i] || '');
    if (plan.overflow) overflowPages.push(i + 1);
    pageMetrics.push({ page: i + 1, ...plan.metrics }); // estágios sem texto
    // Cobertura honesta: página com texto original só conta coberta
    // se alguma caixa com tradução de verdade foi desenhada nela.
    const hasText = (layout.items || []).some(it => clean(it?.text));
    const hasTranslation = Boolean(clean(pagesText[i]));
    const tilted = (layout.items || []).some(it => clean(it?.text) && isTiltedItem(it));
    if (tilted) tiltedPages.push(i + 1);
    // Tradução sem layout (scan sem camada) também é descoberta:
    // inglês da imagem ficaria sem caixa por cima.
    if (hasText || hasTranslation) textPages++;
    // Escala layout->página: viewport da extração pode diferir do
    // tamanho real da página (CropBox/rotação) — sem escalar, a
    // caixa caía fora da página e o inglês ficava descoberto.
    const sx = width / (layout.width || width), sy = height / (layout.height || height);
    let drawnLines = 0, pageTofu = false; const drawnRects = [];
    for (const box of tilted ? [] : plan.boxes) {
      if (!boxIntersectsPage(box.x * sx, box.y * sy, box.width * sx, box.height * sy, width, height))
        continue; // fora da página não desenha nem conta cobertura
      boxCount++;
      const bx = box.x * sx, by = box.y * sy;
      drawnRects.push(clipRectToPage({ x: bx, y: by, width: box.width * sx, height: box.height * sy }, width, height));
      const bw = box.width * sx, bh = box.height * sy;
      const fs = Math.max(MIN_FONT_PT, box.fontSize * sy);
      // bounding box EXATO do bloco original, sem folga inventada
      page.drawRectangle({ x: bx, y: height - by - bh,
        width: bw, height: bh, color: white });
      box.lines.forEach((line, li) => {
        const draw = text => page.drawText(text, { x: bx,
          y: height - by - fs - li * fs * 1.18, size: fs, font, color: black });
        // 1.1.134: sem fonte Unicode, cirílico/₴ viraria apagado —
        // marca tofu e o overlay é recusado (cai pro diagramado).
        if (!hasCustomFont && /[^\x20-\x7E\xA0-\xFF]/.test(line)) pageTofu = true;
        try { draw(line); drawnLines++; }
        catch { // caractere fora da Helvetica: tenta sem ele, não pula a linha
          pageTofu = true;
          try { draw(line.replace(/[^\x20-\x7E\xA0-\xFF]/g, '')); drawnLines++; }
          catch { /* linha perdida: cobertura abaixo denuncia */ } }
      });
    }
    // Cobertura por área intersectada dos blocos originais.
    if (pageTofu) tofuPages.push(i + 1);
    const blocks = groupTextBlocks(layout.items || [], layout.width || width);
    const blockRects = blocks.map(b => clipRectToPage(
      { x: b.x * sx, y: b.y * sy, width: b.width * sx, height: b.height * sy }, width, height));
    const blockArea = blockRects.reduce((a, r) => a + r.width * r.height, 0);
    const coveredArea = blockRects.reduce((a, r) => a + Math.min(r.width * r.height,
      drawnRects.reduce((x, d) => x + rectIntersectionArea(r, d), 0)), 0);
    const areaRatio = blockArea ? coveredArea / blockArea : 0;
    if ((hasText || hasTranslation) && hasTranslation && drawnLines > 0 &&
        !tilted && !pageTofu && areaRatio >= 0.9 && !plan.overflow) coveredPages++;
    else if (hasText || hasTranslation) {
      uncoveredPages.push(i + 1);
      if (drawnLines > 0 || (areaRatio > 0 && areaRatio < 0.9)) partialPages.push(i + 1);
    }
    onProgress?.({ done: i + 1, total: totalPages });
    await new Promise(r => setTimeout(r, 0)); // respiro por página
   }
   chunkBytes.push(await out.save());
   await new Promise(r => setTimeout(r, 0)); // respiro por lote
  }
  // Merge sequencial: um chunk por vez entra no final e sai.
  let data;
  if (chunkBytes.length === 1) data = chunkBytes[0];
  else {
    const finalDoc = await pdfLib.PDFDocument.create();
    for (let b = 0; b < chunkBytes.length; b++) {
      const chunk = await pdfLib.PDFDocument.load(chunkBytes[b]);
      const idx = Array.from({ length: chunk.getPageCount() }, (_, k) => k);
      // copyPages em sub-lotes do mesmo tamanho do lote
      for (let k = 0; k < idx.length; k += OVERLAY_BATCH_PAGES) {
        const copied = await finalDoc.copyPages(chunk, idx.slice(k, k + OVERLAY_BATCH_PAGES));
        copied.forEach(pg => finalDoc.addPage(pg));
      }
      chunkBytes[b] = null;
      await new Promise(r => setTimeout(r, 0));
    }
    data = await finalDoc.save();
  }
  return { data, report: { pages: totalPages, boxes: boxCount, overflowPages,
    textPages, coveredPages, uncoveredPages, partialPages, tiltedPages, tofuPages, pageMetrics,
    batchPages: OVERLAY_BATCH_PAGES, batches } };
}

// Worker/background quando der; sem Worker ou worker quebrado, cai
// pra thread principal com o mesmo resultado (nunca trava o baixar).
let overlayWorker = null, overlaySeq = 0;
export async function renderOverlayInBackground(payload, { onProgress } = {}) {
  if (typeof Worker === 'undefined') return null;
  try {
    overlayWorker = overlayWorker || new Worker(
      new URL('./cpu-worker.js?v='+(new URL(import.meta.url).searchParams.get('v')||'dev'), import.meta.url), { type: 'module' });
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


// ── ORDEM DO LIVRO — reescrita limpa (1.1.113) ──────────────────
// Acabou remendo: uma regra só, sem pilha de exceções.
//
// 1. A faixa da parte (start–end, páginas do original) é a identidade
//    do slot. Nunca muda. Ordem do livro = start crescente.
// 2. Tradução guardada pode estar no slot errado (checkpoint). Ela
//    volta pro slot certo por UM casamento: marcadores absolutos de
//    página, quando existem, apontam o slot; senão, conteúdo que
//    atravessa a língua (nome próprio, sigla, número) casa tradução
//    × fonte do slot (source da parte ou páginas originais da faixa).
// 3. Atribuição ótima (DP) entre slots e traduções. Permuta só com
//    ganho real sobre a identidade; sem ganho, nada se move. Nunca
//    duplica, nunca perde, nunca regasta IA.
// 4. Dentro do slot, marcador de página só refina a página DENTRO
//    da faixa — marcador nenhum joga texto pra fora da faixa.
// 5. orderProof mostra página 1 e última (original × tradução)
//    antes de baixar; licença na p.1 com original diferente avisa.
export function partPageMarkers(text = '') {
  return [...String(text || '').matchAll(/<!-- página (\d+) -->/g)]
    .map(m => Number(m[1])).filter(n => n > 0);
}
// Parte 6 (Hayaku): checagem de ordem e contagem antes de liberar
// tradução/download. Página perdida, duplicada ou fora de ordem
// reprova na hora (binário). Sem marcadores não inventa prova:
// inconclusivo, nunca "ok" fingido.
export function conferirOrdemPaginas({ total = 0, marcadores = [] } = {}) {
  const t = Math.max(0, Math.round(+total || 0));
  const ms = (marcadores || []).map(Number).filter(n => Number.isFinite(n) && n > 0);
  if (!t || !ms.length)
    return { ok: false, inconclusivo: true, total: t, faltando: [], duplicadas: [], foraDeOrdem: false };
  const cont = new Map();
  for (const m of ms) cont.set(m, (cont.get(m) || 0) + 1);
  const faltando = [], duplicadas = [];
  for (let i = 1; i <= t; i++) {
    if (!cont.has(i)) faltando.push(i);
    else if (cont.get(i) > 1) duplicadas.push(i);
  }
  const foraDoTotal = ms.filter(m => m > t);
  let foraDeOrdem = false;
  for (let i = 1; i < ms.length; i++) if (ms[i] < ms[i - 1]) foraDeOrdem = true;
  const ok = !faltando.length && !duplicadas.length && !foraDoTotal.length && !foraDeOrdem;
  return { ok, inconclusivo: false, total: t, faltando, duplicadas, foraDoTotal, foraDeOrdem };
}
const slotRange = (part = {}) => {
  // Sem faixa guardada, o marcador absoluto é a identidade da parte.
  const start = Math.max(1, part.start ||
    partPageMarkers(part.translation || '')[0] ||
    (part.index != null ? part.index + 1 : 1));
  return { start, end: Math.max(start, part.end || start) };
};
export function effectivePartRange(part = {}) {
  const { start, end } = slotRange(part);
  const marks = partPageMarkers(part.translation || '');
  const span = end - start + 1;
  const relative = marks.length > 0 && start > 1 &&
    Math.max(...marks) <= span && Math.max(...marks) < start;
  return { start, end, relative, absolute: marks.length > 0 && !relative };
}

const tokens = text => new Set(String(text || '')
  .replace(/<!--[^>]*-->/g, ' ')
  .replace(/<<<\s*\/?\s*(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)\s*>>>/gi, ' ')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g)
  ?.filter(w => w.length >= 4 || /\d/.test(w)) || []);

export function reassignedParts(parts = [], pages = []) {
  const list = [...(parts || [])];
  if (list.length < 2) return list;
  const ranges = list.map(slotRange);
  const src = list.map((part, i) => {
    const own = tokens(part.source || '');
    if (own.size >= 8 || !pages?.length) return own;
    return tokens(pages.slice(ranges[i].start - 1, ranges[i].end).join('\n'));
  });
  const tgt = list.map(part => tokens(part.translation || ''));
  const hasMarks = list.some(part =>
    partPageMarkers(part.translation || '').length &&
    !effectivePartRange(part).relative);
  if (!hasMarks && (src.filter(s => s.size >= 8).length < 2 ||
      tgt.filter(t => t.size >= 8).length < 2)) return list;
  // Peso por raridade: termo que aparece em todo slot não prova nada.
  const df = new Map();
  for (const s of src) for (const w of s) df.set(w, (df.get(w) || 0) + 1);
  const weight = w => /\d/.test(w) ? 6
    : (1 + Math.log(list.length / (df.get(w) || 1))) ** 2;
  const score = (slot, tr) => {
    // Marcador absoluto dentro da faixa do slot: sinal mais forte.
    const marks = partPageMarkers(list[tr].translation || '');
    let n = 0;
    // Marcador único "página 1" é ambíguo (renumerado pela IA):
    // não veta o conteúdo. Sinal forte é marcador no início da
    // faixa com faixa começando depois da página 1, ou vários.
    if (marks.length && !effectivePartRange(list[tr]).relative &&
        marks[0] >= ranges[slot].start && marks[0] <= ranges[slot].end &&
        (ranges[slot].start > 1 || marks.length > 1)) n += 1000;
    for (const w of tgt[tr]) if (src[slot].has(w)) n += weight(w);
    return n;
  };
  const S = list.map((_, i) => i);
  let assign = new Map();
  if (S.length <= 16) { // atribuição ótima por DP de máscara
    let dp = new Map([[0, { v: 0, pick: [] }]]);
    for (let i = 0; i < S.length; i++) {
      const next = new Map();
      for (const [mask, cur] of dp) for (let j = 0; j < S.length; j++) {
        if (mask & (1 << j)) continue;
        const nm = mask | (1 << j);
        const v = cur.v + score(i, j) + (i === j ? 0.001 : 0);
        if (!next.has(nm) || v > next.get(nm).v)
          next.set(nm, { v, pick: [...cur.pick, [i, j]] });
      }
      dp = next;
    }
    let best = { v: -1, pick: [] };
    for (const cur of dp.values()) if (cur.v > best.v) best = cur;
    assign = new Map(best.pick);
  } else { // livro grande: gulosa global pelo maior escore
    const pairs = S.flatMap(s => S.map(tr => [score(s, tr), s, tr]))
      .sort((a, b) => b[0] - a[0]);
    const used = new Set();
    for (const [, s, tr] of pairs) {
      if (assign.has(s) || used.has(tr)) continue;
      assign.set(s, tr); used.add(tr);
    }
  }
  const moved = [...assign].filter(([s, tr]) => s !== tr);
  if (!moved.length) return list;
  const identity = S.reduce((sum, s) => sum + score(s, s), 0);
  const permuted = [...assign].reduce((sum, [s, tr]) => sum + score(s, tr), 0);
  // Ganho real e pelo menos uma troca que vence o próprio slot.
  const strong = moved.some(([s, tr]) => score(s, tr) - score(s, s) >= 3);
  if (!strong || permuted - identity < Math.max(4, identity * 0.02)) return list;
  const out = list.map(part => ({ ...part }));
  for (const [s, tr] of assign) out[s].translation = list[tr].translation;
  return out;
}

// Checkpoint: tradução guardada entra no slot do marcador absoluto
// dela; sem marcador, no índice guardado. Depois o casamento limpo
// acima confere tudo de uma vez.
export function applyPreTranslations(project = {}, texts = []) {
  const parts = project.parts || []; let moved = 0;
  (texts || []).forEach((text, i) => {
    if (!text || !String(text).trim()) return;
    const marks = partPageMarkers(text);
    const byMark = marks.length && parts.find(part => {
      const r = slotRange(part);
      return marks[0] >= r.start && marks[0] <= r.end;
    });
    const target = (byMark && !String(byMark.translation || '').trim())
      ? byMark : parts[i];
    // 1.1.122 ticket #45: checkpoint de livro escaneado sem OCR
    // guardou só marcadores (parte "pronta" vazia). Se a fonte agora
    // tem texto de verdade (OCR/IA Labs leu), marcador-só não entra:
    // senão Retomar pula a IA e o PDF sai branco nas páginas 1-80.
    const poisoned = target && clean(text).length < 40 &&
      clean(target.source || '').length >= 400;
    if (target && !poisoned && !String(target.translation || '').trim()) {
      target.translation = text; if (target !== parts[i]) moved++;
      // LIC-242: procedência do Retomar — veio do checkpoint
      // guardado; sem a marca a evidência perdia checkpoint e a
      // parte retomada saía suspeita mesmo conferida.
      target.resumed = true; target.saved = true;
    }
  });
  reassignedParts(parts, project.pages || []).forEach((part, i) => {
    if (part.translation !== parts[i].translation) {
      parts[i].translation = part.translation; moved++;
      if (part.resumed) { parts[i].resumed = true; parts[i].saved = true; }
    }
  });
  return moved;
}

const stripFences = text => String(text || '').trim()
  .replace(/^```[^\n]*\n([\s\S]*?)\n?```\s*$/, '$1')
  .replace(/<<<\s*\/?\s*(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)\s*>>>/gi, '')
  .replace(/[‹<]\/?(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)[›>]/gi, '')
  .replace(/^```(?:markdown|md)\s*$/gim, '');

// Parte → páginas: slot manda na faixa; marcador refina dentro dela;
// sem marcador, distribui proporcional ao tamanho da página original.
export function mapPartsToPages(project = {}) {
  const parts = reassignedParts(project.parts || [], project.pages || [])
    .map((part, i) => ({ part, i }))
    .sort((a, b) => slotRange(a.part).start - slotRange(b.part).start || a.i - b.i)
    .map(({ part }) => part);
  const total = Math.max(project.pages?.length || 0,
    ...parts.map(p => slotRange(p).end), 0);
  const pages = Array.from({ length: total }, () => '');
  const add = (pageNo, text) => {
    const chunk = String(text || '').trim();
    if (!chunk || pageNo < 1 || pageNo > total) return;
    pages[pageNo - 1] = pages[pageNo - 1]
      ? pages[pageNo - 1] + '\n\n' + chunk : chunk;
  };
  for (const part of parts) {
    const { start, end } = slotRange(part);
    const span = end - start + 1;
    const translation = stripFences(part.translation);
    if (!translation.trim()) continue;
    const marks = [...translation.matchAll(
      /<!-- página (\d+) -->([\s\S]*?)(?=<!-- página \d+ -->|$)/g)];
    if (marks.length) {
      add(start, translation.slice(0, marks[0].index));
      const first = Number(marks[0][1]);
      for (const m of marks) {
        const n = Number(m[1]);
        // Absoluto dentro da faixa: página dele. Renumerado ou fora
        // da faixa: posição relativa ao primeiro marcador, presa
        // na faixa — nunca escapa pra página 1.
        const pageNo = (n >= start && n <= end) ? n
          : start + Math.min(span - 1, Math.max(0, n - first));
        add(pageNo, m[2]);
      }
      continue;
    }
    if (start === end) { add(start, translation); continue; }
    const weights = [];
    for (let p = start; p <= end; p++)
      weights.push(Math.max(1, String(project.pages?.[p - 1] || '').length));
    const totalWeight = weights.reduce((a, w) => a + w, 0);
    let cursor = 0;
    for (let p = start; p <= end; p++) {
      if (p === end) { add(p, translation.slice(cursor)); break; }
      const target = cursor +
        Math.round(translation.length * weights[p - start] / totalWeight);
      let cut = translation.lastIndexOf('\n\n', target);
      if (cut <= cursor) cut = translation.lastIndexOf('. ', target);
      if (cut <= cursor) cut = target;
      add(p, translation.slice(cursor, cut + 1));
      cursor = cut + 1;
      while (cursor < translation.length && /\s/.test(translation[cursor])) cursor++;
    }
  }
  return pages;
}

const LICENSE_RE = /open game license|licen[çc]a de jogo aberto|designation of (product identity|open game content)|designa[çc][ãa]o de (identidade|conte[úu]do)/i;
export const hasLicense = text => LICENSE_RE.test(String(text || ''));
const snippet = (text, max = 180) => clean(text).slice(0, max);
// 1.1.118 (patch externo revisado): prova do PDF que foi montado,
// não só da simulação página por página. Caminho/motivo são códigos
// fechados; log leva só página e 0/1, sem texto do livro.
const PDF_WHY = ['texto-perdido', 'nao-coube', 'paginas-vazias',
  'blocos-vazios', 'concentrado', 'remontado-pagina', 'remontado-simples'];
export function pdfPathReport(got = {}) {
  const path = got.path === 'fluxo' ? 'fluxo' : 'pagina';
  const why = PDF_WHY.includes(got.why) ? got.why : '';
  const pages = Number(got.pages) || 0;
  const firstPage = Number(got.firstPage) || 0;
  const firstLicense = got.firstLicense ? 1 : 0;
  const lastLicense = got.lastLicense ? 1 : 0;
  const text = (path === 'fluxo'
    ? `⚠️ Este PDF saiu pelo fluxo contínuo${why ? ' (' + why + ')' : ''}: o texto foi repartido por tamanho, não pela página do original. A prova da ordem acima NÃO vale para este PDF. `
    : 'Este PDF saiu página por página, como a prova acima. ') +
    `PDF montado: primeira página com texto = p.${firstPage || '—'}, ` +
    (firstLicense ? 'ela é licença/designação' : 'ela não é licença') +
    `; última página ${lastLicense ? 'é' : 'não é'} licença` +
    (got.renderedChars != null ? `; caracteres visíveis=${Number(got.renderedChars) || 0} em ${Number(got.renderedPagesWithText) || 0} páginas` +
      (Number(got.offBoxChars) ? `, fora da caixa visível=${Number(got.offBoxChars)}` : '') +
      (Number(got.cachedLoaded) ? `, partes do guardado=${Number(got.cachedLoaded)}` : '') + '.' : '.');
  return { text, log: { what: `caminho do PDF: ${path}${why ? ' (' + why + ')' : ''} · páginas=${pages} pdfFirstPage=${firstPage} pdfFirstLicense=${firstLicense} pdfLastLicense=${lastLicense}` } };
}
export function showPdfPath(got, logFn) {
  if (!got) return;
  const r = pdfPathReport(got);
  if (typeof document !== 'undefined') {
    let line = document.getElementById('prova-pdf');
    if (!line) {
      line = document.createElement('p'); line.id = 'prova-pdf'; line.className = 'nota';
      (document.getElementById('prova-ordem') ||
        document.getElementById('saidas'))?.append(line);
    }
    if (line) line.textContent = r.text;
  }
  logFn?.('info', r.log);
}
// 1.1.114 (ticket #39): a prova responde a pergunta que o print
// levanta — página 1 original É licença/designação (front-matter do
// livro) ou a tradução da p.1 casa com outra página do original
// (ordem quebrada)? Licença é lida na página inteira, não no
// recorte de 180 caracteres, e o casamento p.1 tradução × cada
// página original usa o conteúdo que atravessa a língua.
// 1.1.119: o livro todo, não só a página 1. Para cada página traduzida
// com texto, a página do original que mais se parece com ela é a
// própria? Páginas de licença repetida empatam: vale a própria página
// a 70% do melhor casamento. Só números; sem texto do livro.
export function pageSelfMatch(pages = [], translated = [], max = 250) {
  const n = Math.min(pages.length, translated.length);
  if (n < 2 || n > max) return { ok: 0, of: 0 };
  const src = pages.slice(0, n).map(tokens), dst = translated.slice(0, n).map(tokens);
  // Índice invertido palavra -> páginas do original: mesmo resultado
  // do cruzamento página x página, sem travar o Android em livro grande.
  const byWord = new Map();
  src.forEach((set, j) => { for (const w of set) {
    const a = byWord.get(w); if (a) a.push(j); else byWord.set(w, [j]); } });
  let ok = 0, of = 0;
  for (let i = 0; i < n; i++) {
    if (!dst[i].size || !src[i].size) continue;
    const score = new Map();
    for (const w of dst[i]) for (const j of byWord.get(w) || [])
      score.set(j, (score.get(j) || 0) + 1);
    let best = 0; for (const v of score.values()) if (v > best) best = v;
    if (best < 4) continue;
    of++; if ((score.get(i) || 0) >= best * 0.7) ok++;
  }
  return { ok, of };
}
// Frase da tela da prova. Mora aqui (carrega depois) e não no basico.
export function proofText(p = {}) {
  const q = s => `“${s || '(vazia)'}”`, fp = p.firstPage || 1;
  const hit = p.firstMatchScore >= 8 && p.firstMatchesOriginalPage &&
    p.firstMatchesOriginalPage !== fp;
  return `Partes ${p.readyParts}/${p.parts} · Páginas ${p.pages}. Página 1 original: ${q(p.firstOriginal)} · Página 1 tradução: ${q(p.firstTranslation)} · ` +
    (p.firstPage > 1 ? `Primeira página traduzida com texto: p.${p.firstPage} original: ${q(p.firstTextOriginal)} · p.${p.firstPage} tradução: ${q(p.firstTextTranslation)} · ` : '') +
    `Última página original: ${q(p.lastOriginal)} · Última página tradução: ${q(p.lastTranslation)}` +
    (p.frontMatter ? ' Página 1 original já é licença/designação — front-matter do livro, não defeito de ordem.' : '') +
    (hit ? (p.frontMatter
      ? ` A p.${p.firstMatchesOriginalPage} do original repete a licença; isso sozinho não prova ordem quebrada (compare as páginas seguintes e as últimas).`
      : ` Tradução da p.${fp} casa com o original da p.${p.firstMatchesOriginalPage}.`) : '') +
    (p.selfOf >= 10 ? ` Páginas que casam com o original da mesma página: ${p.selfOk} de ${p.selfOf}.` : '') +
    (p.pdfPath === 'fluxo' ? ' ⚠️ Este PDF saiu pelo fluxo contínuo; a prova acima é da montagem por página e pode não ser a página 1 do PDF.'
      : p.pdfPath === 'pagina' ? ' Caminho do PDF: página por página.'
      : ' Caminho do PDF: ainda não gerado; a prova é da montagem por página.') +
    (p.warnings?.length ? ' ⚠️ ' + p.warnings.join('; ') + '.'
      : p.pdfPath === 'fluxo' ? ''
      : p.selfOf >= 10 ? ' Ordem confere com o original (páginas comparadas).'
      : ' Só a página 1 foi comparada; a ordem das demais não foi provada.');
}
export function orderProof(project = {}) {
  const pages = project.pages || [];
  const translated = mapPartsToPages(project);
  const total = Math.max(pages.length, translated.length);
  const firstOriginal = snippet(pages[0] || '');
  const firstTranslation = snippet(translated[0] || '');
  const lastOriginal = snippet(pages[total - 1] || '');
  const lastTranslation = snippet(translated[total - 1] || '');
  const parts = project.parts || [];
  const readyParts = parts.filter(p => clean(p.translation || '')).length; // marcador-só não é parte pronta (1.1.122)
  // 1.1.117 (ticket #41): capa/página 1 sem texto extraído não é
  // defeito — a prova compara a PRIMEIRA página traduzida COM texto
  // com o original da mesma página. Antes, p.1 vazia reprovava
  // calada (matchPage=0) mesmo com o original da p.1 também vazio,
  // e a prova não decidia front-matter x ordem quebrada.
  const firstIdx = translated.findIndex(t => clean(t));
  const firstPage = firstIdx >= 0 ? firstIdx + 1 : 0;
  const firstTextTranslation = firstIdx >= 0 ? snippet(translated[firstIdx]) : '';
  const firstTextOriginal = firstIdx >= 0 ? snippet(pages[firstIdx] || '') : '';
  const originalFirstChars = clean(pages[0] || '').length;
  const firstIsLicense = LICENSE_RE.test(firstIdx >= 0 ? translated[firstIdx] : '');
  const originalFirstIsLicense =
    LICENSE_RE.test(firstIdx >= 0 ? (pages[firstIdx] || '') : (pages[0] || ''));
  const firstTokens = tokens(firstIdx >= 0 ? translated[firstIdx] : '');
  let firstMatchesOriginalPage = 0, firstMatchScore = 0, ownScore = 0;
  pages.forEach((page, i) => {
    const pageTokens = tokens(page || '');
    if (!pageTokens.size || !firstTokens.size) return;
    let shared = 0;
    for (const w of firstTokens) if (pageTokens.has(w)) shared++;
    if (i === firstIdx) ownScore = shared;
    if (shared > firstMatchScore) {
      firstMatchScore = shared; firstMatchesOriginalPage = i + 1;
    }
  });
  // Front-matter de verdade: original da mesma página já é licença.
  const frontMatter = firstIsLicense && originalFirstIsLicense;
  const warnings = [];
  if (firstIsLicense && !originalFirstIsLicense)
    warnings.push(`licença na página ${firstPage || 1} da tradução, mas o original dessa página não é a licença` +
      (firstMatchScore >= 8 && firstMatchesOriginalPage !== firstPage
        ? ` — tradução casa com o original da p.${firstMatchesOriginalPage}, ordem suspeita`
        : ' — ordem suspeita'));
  else if (firstMatchScore >= 8 && firstMatchesOriginalPage !== firstPage &&
      firstMatchScore >= ownScore + 8)
    warnings.push(`primeira página traduzida (p.${firstPage}) casa com o original da p.${firstMatchesOriginalPage}, ordem suspeita`);
  // Página inicial vazia só reprova se o original dela tinha texto:
  // capa/arte sem camada de texto vazia nos dois lados é do livro.
  const blankBefore = firstIdx > 0
    ? pages.slice(0, firstIdx).filter(pg => clean(pg).length >= 40).length : 0;
  if (readyParts && firstIdx < 0)
    warnings.push('nenhuma página traduzida com texto, com tradução pronta nas partes');
  else if (blankBefore)
    warnings.push(`página 1 da tradução vazia, mas o original inicial tinha texto (${blankBefore} página(s) inicial(is) com texto sem tradução na mesma página)`);
  const { ok: selfOk, of: selfOf } = pageSelfMatch(pages, translated);
  if (selfOf >= 10 && selfOk < selfOf * 0.5)
    warnings.push(`só ${selfOk} de ${selfOf} páginas casam com o original da mesma página, ordem suspeita`);
  if (parts.length && readyParts < parts.length)
    warnings.push(`só ${readyParts} de ${parts.length} partes prontas`);
  return { pages: total, selfOk, selfOf, parts: parts.length, readyParts,
    firstOriginal, firstTranslation, lastOriginal, lastTranslation,
    firstPage, firstTextOriginal, firstTextTranslation, originalFirstChars,
    firstIsLicense, originalFirstIsLicense, frontMatter,
    firstMatchesOriginalPage, firstMatchScore, ownScore,
    lastIsLicense: LICENSE_RE.test(translated[total - 1] || ''),
    pdfPath: ['fluxo','pagina'].includes(project.pdfPath) ? project.pdfPath : 'nao-gerado',
    suspect: warnings.length > 0, warnings, ok: warnings.length === 0 };
}
