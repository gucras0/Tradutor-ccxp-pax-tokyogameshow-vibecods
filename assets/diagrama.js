// FIM-DIAGRAMA (1.1.93): PDF overlay — a página ORIGINAL entra como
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
      report.tiltedPages?.length || report.overflowPages?.length) return false;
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
  const overflowPages = [], uncoveredPages = [], partialPages = [], tiltedPages = [];
  let boxCount = 0, textPages = 0, coveredPages = 0;
  for (let i = 0; i < totalPages; i++) {
    const [page] = await out.copyPages(src, [i]); // stream: 1 página por vez
    out.addPage(page);
    const { width, height } = page.getSize();
    const layout = normalizeLayout(layoutPages[i] || { width, height, items: [] }, width, height);
    const plan = planOverlayPage(layout, pagesText[i] || '');
    if (plan.overflow) overflowPages.push(i + 1);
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
    let drawnLines = 0; const drawnRects = [];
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
        try { draw(line); drawnLines++; }
        catch { // caractere fora da Helvetica: tenta sem ele, não pula a linha
          try { draw(line.replace(/[^\x20-\x7E\xA0-\xFF]/g, '')); drawnLines++; }
          catch { /* linha perdida: cobertura abaixo denuncia */ } }
      });
    }
    // Cobertura por área intersectada dos blocos originais.
    const blocks = groupTextBlocks(layout.items || [], layout.width || width);
    const blockRects = blocks.map(b => clipRectToPage(
      { x: b.x * sx, y: b.y * sy, width: b.width * sx, height: b.height * sy }, width, height));
    const blockArea = blockRects.reduce((a, r) => a + r.width * r.height, 0);
    const coveredArea = blockRects.reduce((a, r) => a + Math.min(r.width * r.height,
      drawnRects.reduce((x, d) => x + rectIntersectionArea(r, d), 0)), 0);
    const areaRatio = blockArea ? coveredArea / blockArea : 0;
    if ((hasText || hasTranslation) && hasTranslation && drawnLines > 0 &&
        !tilted && areaRatio >= 0.9 && !plan.overflow) coveredPages++;
    else if (hasText || hasTranslation) {
      uncoveredPages.push(i + 1);
      if (drawnLines > 0 || (areaRatio > 0 && areaRatio < 0.9)) partialPages.push(i + 1);
    }
    onProgress?.({ done: i + 1, total: totalPages });
    await new Promise(r => setTimeout(r, 0)); // respiro por página
  }
  const data = await out.save();
  return { data, report: { pages: totalPages, boxes: boxCount, overflowPages,
    textPages, coveredPages, uncoveredPages, partialPages, tiltedPages } };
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


// 1.1.109 ticket #34: na 1.1.109 o PDF ainda abria na licença
// (página 1 = conteúdo da p.81, página 2 = p.82). Ordem por
// start não bastava: tradução guardada pode cair no slot errado
// do checkpoint (índice deslocado na retomada) e o marcador
// absoluto dela (<!-- página 81 -->) era clampado pra faixa do
// slot — licença impressa na página 1. Marcador absoluto manda:
// se os marcadores não cabem como renumerados relativos à faixa
// (max > tamanho da faixa), a faixa efetiva é a dos marcadores.
export function partPageMarkers(text = '') {
  return [...String(text || '').matchAll(/<!-- página (\d+) -->/g)]
    .map(m => Number(m[1])).filter(n => n > 0);
}
export function effectivePartRange(part = {}) {
  const start = Math.max(1, part.start || (part.index != null ? part.index + 1 : 1));
  const end = Math.max(start, part.end || start);
  const marks = partPageMarkers(part.translation || '');
  if (!marks.length) return { start, end, relative: false, absolute: false };
  const min = Math.min(...marks), max = Math.max(...marks), span = end - start + 1;
  const relative = start > 1 && min >= 1 && max <= span && max < start;
  if (relative) return { start, end, relative: true, absolute: false };
  if (max > span && (min < start || max > end))
    return { start: min, end: max, relative: false, absolute: true };
  return { start, end, relative: false, absolute: true };
}
// Checkpoint por índice: se a tradução guardada traz marcador
// absoluto de outra faixa, ela entra na parte daquela faixa —
// nunca no slot errado pra depois imprimir licença na página 1.
export function applyPreTranslations(project = {}, texts = []) {
  const parts = project.parts || []; let moved = 0;
  (texts || []).forEach((text, i) => {
    if (!text || !String(text).trim()) return;
    const slot = parts[i];
    const eff = effectivePartRange({ ...(slot || {}), translation: text });
    const target = parts.find(part => eff.start >= (part.start || 1) &&
      eff.start <= (part.end || part.start || 1)) || slot;
    if (target && !String(target.translation || '').trim()) {
      target.translation = text; if (target !== slot) moved++;
    } else if (slot && !String(slot.translation || '').trim()) slot.translation = text;
  });
  const fixed = reassignedParts(parts, project.pages || []);
  fixed.forEach((part, i) => { if (part.translation !== parts[i].translation) { parts[i].translation = part.translation; moved++; } });
  return moved;
}


// 1.1.110 ticket #36: tradução guardada SEM marcador de página no
// slot errado (checkpoint de outra divisão de partes) — marcador
// não salva, índice não salva. Casa tradução x fonte pelo conteúdo
// que atravessa a língua: nome próprio, sigla, número, termo igual.
// Só permuta com prova forte (cada troca vence o slot original dos
// dois lados); sem prova, ordem de sempre. Sem regastar IA.
const normTokens = text => new Set(String(text || '')
  .replace(/<!--[^>]*-->/g, ' ').replace(/<<<\s*\/?\s*(?:FONTE|TRADUCAO|CONTEXTO)\s*>>>/gi, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g)?.filter(w =>
    w.length >= 4 || /\d/.test(w)) || []);
export function reassignedParts(parts = [], pages = []) {
  const list = [...(parts || [])];
  // 1.1.112 campo: parte guardada pode vir sem source (checkpoint
  // antigo/importado) — fonte volta das páginas originais da faixa.
  // Sem fonte não há casamento e a licença ficava na página 1.
  const src = list.map(part => {
    const own = normTokens(part.source || '');
    if (own.size >= 8 || !pages?.length) return own;
    const start = Math.max(1, part.start || 1), end = Math.max(start, part.end || start);
    return normTokens(pages.slice(start - 1, end).join('\n'));
  });
  const tgt = list.map(part => normTokens(part.translation || ''));
  // 1.1.111 campo: 1.1.110 ainda abriu na licença. As travas
  // antigas (toda fonte >=8, toda tradução cheia, nenhum slot
  // pior, ganho >=15% do total) reprovavam o livro real: parte
  // vazia/curta ou um slot intermediário pior vetava a troca
  // inteira. Agora só entram slots/traduções com prova, a
  // atribuição é ótima (DP, não gulosa) e a trava é ganho
  // absoluto forte numa troca — sem prova, ordem de sempre.
  const eligible = list.filter((_, i) => src[i].size >= 8 && tgt[i].size >= 8);
  if (list.length < 2 || eligible.length < 2) return list;
  // Permutação completa (parte vazia/curta entra com escore 0 e
  // bônus de identidade): nunca duplica nem perde tradução.
  const slots = list.map((_, i) => i), trans = slots;
  const df = new Map();
  for (const s of src) for (const w of s) df.set(w, (df.get(w) || 0) + 1);
  const weight = w => /\d/.test(w) ? 6 : (1 + Math.log(list.length / (df.get(w) || 1))) ** 2;
  const score = (slot, tr) => {
    let n = 0; for (const w of tgt[tr]) if (src[slot].has(w)) n += weight(w);
    return n;
  };
  // Atribuição ótima slot->tradução entre os elegíveis (DP por
  // máscara até 16; acima, gulosa global como antes).
  const n = Math.min(slots.length, trans.length);
  const S = slots.slice(0, Math.max(n, slots.length)), T = trans;
  let assign = new Map();
  if (S.length <= 16 && T.length <= 16) {
    const dp = new Map([[0, { v: 0, pick: [] }]]);
    for (let i = 0; i < S.length; i++) {
      const next = new Map();
      for (const [mask, cur] of dp) {
        for (let j = 0; j < T.length; j++) {
          if (mask & (1 << j)) continue;
          const nm = mask | (1 << j), v = cur.v + score(S[i], T[j]) + (S[i] === T[j] ? 0.001 : 0);
          const old = next.get(nm);
          if (!old || v > old.v) next.set(nm, { v, pick: [...cur.pick, [S[i], T[j]]] });
        }
      }
      dp.clear(); for (const [k, v] of next) dp.set(k, v);
    }
    let best = { v: -1, pick: [] };
    for (const cur of dp.values()) if (cur.v > best.v) best = cur;
    assign = new Map(best.pick);
  } else {
    const pairs = [];
    for (const s of S) for (const tr of T) pairs.push([score(s, tr), s, tr]);
    pairs.sort((a, b) => b[0] - a[0]);
    const used = new Set();
    for (const [, s, tr] of pairs) {
      if (assign.has(s) || used.has(tr)) continue;
      assign.set(s, tr); used.add(tr);
    }
  }
  const moved = [...assign].filter(([s, tr]) => s !== tr);
  if (!moved.length) return list;
  const identity = [...assign].reduce((sum, [s]) => sum + score(s, s), 0);
  const permuted = [...assign].reduce((sum, [s, tr]) => sum + score(s, tr), 0);
  const gain = permuted - identity;
  const strongPair = moved.some(([s, tr]) =>
    score(s, tr) >= 12 && score(s, tr) - score(s, s) >= 6);
  if (!strongPair || gain < 8) return list;
  const out = list.map(part => ({ ...part }));
  for (const [s, tr] of assign) out[s].translation = list[tr].translation;
  return out;
}

// Mapeamento parte -> página (1.1.106, campo: PDF overlay em inglês).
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
  // 1.1.108: ordem é start da parte, não ordem de chegada/restauração.
  const ordered = reassignedParts(project.parts || [], project.pages || []).map((part, i) => ({ part, i }))
    .sort((a, b) => effectivePartRange(a.part).start -
      effectivePartRange(b.part).start || a.i - b.i)
    .map(({ part }) => part);
  for (const part of ordered) {
    // Cerca ```markdown da IA não é texto do livro (ticket #33).
    const rawTranslation = String(part.translation || '').trim()
      .replace(/^```[^\n]*\n([\s\S]*?)\n?```\s*$/, '$1')
      .replace(/<<<\s*\/?\s*(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)\s*>>>/gi, '')
      .replace(/[‹<]\/?(?:FONTE|TRADUCAO|TRADUÇÃO|CONTEXTO)[›>]/gi, '')
      .replace(/^```(?:markdown|md)\s*$/gim, '');
    const partMarks = [...rawTranslation
      .matchAll(/<!-- página (\d+) -->/g)].map(m => Number(m[1]));
    const eff = effectivePartRange({ ...part, translation: rawTranslation });
    const start = eff.start, end = eff.end;
    const translation = rawTranslation;
    if (!translation.trim()) continue;
    const marks = [...translation.matchAll(/<!-- página (\d+) -->([\s\S]*?)(?=<!-- página \d+ -->|$)/g)];
    if (marks.length) {
      const preamble = translation.slice(0, marks[0].index).trim();
      if (preamble) add(start - 1, preamble);
      // IA renumera marcador a partir de 1 dentro da parte: se todos
      // os marcadores cabem no tamanho da faixa e começam antes do
      // start, são relativos — desloca pro start em vez de empilhar
      // tudo na primeira página da parte (licença na página 1).
      for (const m of marks) {
        const pageNo = Number(m[1]) + (eff.relative ? start - 1 : 0);
        // 1.1.109: marcador absoluto manda na página dele (clamp só
        // no tamanho do livro) — clamp na faixa do slot jogava a
        // licença (p.81) pra página 1 quando o slot estava errado.
        const bookTotal = project.pages?.length || total;
        add(Math.min(bookTotal, Math.max(1, pageNo)) - 1, m[2]);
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

// 1.1.112: prova da ordem ANTES de baixar. Mostra página 1 e última
// (original x tradução) pra pessoa conferir com os olhos — licença
// na página 1 só é defeito se o original da página 1 não for a
// licença/designação (front-matter de verdade existe). Sem prova,
// aviso na tela e no log; nunca "pronto" calado.
const LICENSE_RE = /open game license|licen[çc]a de jogo aberto|designation of (product identity|open game content)|designa[çc][ãa]o de (identidade|conte[úu]do)/i;
const snippet = (text, max = 180) => clean(text).slice(0, max);
export function orderProof(project = {}) {
  const pages = project.pages || [];
  const translated = mapPartsToPages(project);
  const total = Math.max(pages.length, translated.length);
  const firstOriginal = snippet(pages[0] || '');
  const firstTranslation = snippet(translated[0] || '');
  const lastOriginal = snippet(pages[total - 1] || '');
  const lastTranslation = snippet(translated[total - 1] || '');
  const parts = project.parts || [];
  const readyParts = parts.filter(part => String(part.translation || '').trim()).length;
  const firstIsLicense = LICENSE_RE.test(firstTranslation);
  const originalFirstIsLicense = LICENSE_RE.test(firstOriginal);
  const lastIsLicense = LICENSE_RE.test(lastTranslation);
  const warnings = [];
  if (firstIsLicense && !originalFirstIsLicense)
    warnings.push('licença na página 1, mas o original da página 1 não é a licença — ordem suspeita');
  if (!firstTranslation && readyParts)
    warnings.push('página 1 da tradução vazia com tradução pronta nas partes');
  if (parts.length && readyParts < parts.length)
    warnings.push(`só ${readyParts} de ${parts.length} partes prontas`);
  return { pages: total, parts: parts.length, readyParts,
    firstOriginal, firstTranslation, lastOriginal, lastTranslation,
    firstIsLicense, originalFirstIsLicense, lastIsLicense,
    suspect: warnings.length > 0, warnings, ok: warnings.length === 0 };
}
