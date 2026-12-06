// Modos Mangá e Quadrinhos — OCR no navegador, tradução em lote, desenho de
// volta. Mangá lê direita→esquerda; quadrinhos ocidental, esquerda→direita.
// Fala/narração: caixa na cor amostrada do balão + texto dentro. Onomatopeia/
// texto fora de balão: arte intacta, notinha "*tradução" ao lado + rodapé.
import { createProject, createZip, finalConcordanceCheck, translateWithProvider } from './api.js';

export const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;
export const isMangaFile = file => IMAGE_RE.test(file.name) || /\.(cbz|zip)$/i.test(file.name) || file.type?.startsWith('image/');

export function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

const OCR_LANGS = [
  [/japon|日本|japanese/i, 'jpn+jpn_vert'], [/ingl|english/i, 'eng'], [/portug/i, 'por'],
  [/espanhol|español|spanish/i, 'spa'], [/franc|français/i, 'fra'], [/alem|deutsch|german/i, 'deu'],
  [/corean|한국|korean/i, 'kor'], [/chin|中文|chinese/i, 'chi_sim'], [/taiwan|台灣|繁體/i, 'chi_tra'],
  [/russo|русск|russian/i, 'rus'], [/italian/i, 'ita'], [/árabe|arab/i, 'ara'], [/hindi|हिन्दी/i, 'hin']
];
export function ocrLanguageFor(sourceLanguage = '') {
  if (/detectar|auto/i.test(sourceLanguage) || !sourceLanguage) return 'jpn+eng';
  return OCR_LANGS.find(([re]) => re.test(sourceLanguage))?.[1] || 'eng';
}

// Agrupa linhas OCR (bbox {x0,y0,x1,y1}, text) em balões por proximidade.
export function resolveDirection(direction = 'auto', sourceLanguage = '') {
  if (direction === 'rtl' || direction === 'ltr') return direction;
  return /japon|日本|japanese/i.test(sourceLanguage) ? 'rtl' : 'ltr';
}

// Sondagem de roteiro: kana/kanji predominante => mangá (rtl); latino => quadrinhos (ltr).
export function scriptDirection(text = '') {
  const jp = (String(text).match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;
  const latin = (String(text).match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  if (!jp && !latin) return null;
  return jp >= latin ? 'rtl' : 'ltr';
}

export function groupBubbles(lines = [], pageWidth = 1000, direction = 'rtl') {
  const clean = lines.filter(l => l.text?.trim() && l.bbox)
    .map(l => ({ text: l.text.trim(), bbox: { ...l.bbox } }));
  const bubbles = [];
  for (const line of clean) {
    const h = Math.max(10, line.bbox.y1 - line.bbox.y0);
    const near = bubbles.find(b => {
      const gapY = Math.max(line.bbox.y0 - b.bbox.y1, b.bbox.y0 - line.bbox.y1);
      const overlapX = Math.min(line.bbox.x1, b.bbox.x1) - Math.max(line.bbox.x0, b.bbox.x0);
      const gapX = Math.max(line.bbox.x0 - b.bbox.x1, b.bbox.x0 - line.bbox.x1);
      return (gapY < h * 1.2 && overlapX > -pageWidth * 0.05) || (gapX < h * 1.2 && gapY < h * 0.5);
    });
    if (near) {
      near.lines.push(line);
      near.bbox.x0 = Math.min(near.bbox.x0, line.bbox.x0); near.bbox.y0 = Math.min(near.bbox.y0, line.bbox.y0);
      near.bbox.x1 = Math.max(near.bbox.x1, line.bbox.x1); near.bbox.y1 = Math.max(near.bbox.y1, line.bbox.y1);
    } else bubbles.push({ lines: [line], bbox: { ...line.bbox } });
  }
  for (const b of bubbles) {
    // Texto vertical japonês: colunas da direita para a esquerda; horizontal: cima→baixo.
    const vertical = b.lines.some(l => (l.bbox.y1 - l.bbox.y0) > (l.bbox.x1 - l.bbox.x0) * 2);
    b.lines.sort((a, c) => vertical ? c.bbox.x0 - a.bbox.x0 : a.bbox.y0 - c.bbox.y0);
    b.text = b.lines.map(l => l.text).join(vertical ? '' : ' ').replace(/\s+/g, ' ').trim();
    delete b.lines;
  }
  return sortReadingOrder(bubbles, direction);
}

// Faixas horizontais cima→baixo; dentro da faixa, mangá direita→esquerda (rtl),
// quadrinhos esquerda→direita (ltr).
export function sortReadingOrder(bubbles = [], direction = 'rtl') {
  return [...bubbles].sort((a, b) => {
    const overlapY = Math.min(a.bbox.y1, b.bbox.y1) - Math.max(a.bbox.y0, b.bbox.y0);
    const minH = Math.min(a.bbox.y1 - a.bbox.y0, b.bbox.y1 - b.bbox.y0);
    if (overlapY > minH * 0.4) return direction === 'ltr' ? a.bbox.x0 - b.bbox.x0 : b.bbox.x0 - a.bbox.x0;
    return a.bbox.y0 - b.bbox.y0;
  });
}

// Cor de fundo do balão a partir de pixels amostrados (array [r,g,b] ou
// [r,g,b,a]): mediana por canal, ignorando pixels quase pretos (texto/borda)
// quando há claros suficientes. Caixa amarela continua amarela.
export function sampleBubbleColor(pixels = []) {
  const clean = pixels.filter(px => px && px.length >= 3 && (px.length < 4 || px[3] > 200));
  if (!clean.length) return { r: 255, g: 255, b: 255, css: 'rgb(255,255,255)', dark: false };
  const light = clean.filter(px => (px[0] + px[1] + px[2]) / 3 > 60);
  const pool = light.length >= Math.max(3, clean.length * 0.25) ? light : clean;
  const median = i => { const v = pool.map(px => px[i]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  const [r, g, b] = [median(0), median(1), median(2)];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { r, g, b, css: `rgb(${r},${g},${b})`, dark: luminance < 110 };
}

function sampleCanvasColor(ctx, x, y, w, h) {
  try {
    const W = ctx.canvas.width, H = ctx.canvas.height, pixels = [], ring = 4;
    const x0 = Math.max(0, Math.floor(x - ring)), y0 = Math.max(0, Math.floor(y - ring));
    const x1 = Math.min(W, Math.ceil(x + w + ring)), y1 = Math.min(H, Math.ceil(y + h + ring));
    const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    for (let py = y0; py < y1; py += 2) for (let px = x0; px < x1; px += 2) {
      const onRing = px < x + ring || px > x + w - ring || py < y + ring || py > y + h - ring;
      if (!onRing) continue;
      const i = ((py - y0) * (x1 - x0) + (px - x0)) * 4;
      pixels.push([data[i], data[i + 1], data[i + 2], data[i + 3]]);
    }
    return sampleBubbleColor(pixels);
  } catch { return sampleBubbleColor([]); }
}

export function wrapText(text, maxWidth, measure) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = []; let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (measure(trial) > maxWidth && line) { lines.push(line); line = word; } else line = trial;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export function parseBubbleTranslation(raw, count) {
  try {
    const match = String(raw).match(/\[[\s\S]*\]/);
    const parsed = JSON.parse(match ? match[0] : raw);
    if (!Array.isArray(parsed)) return null;
    const items = parsed.map(item => typeof item === 'string'
      ? { text: item, type: 'fala' }
      : { text: String(item.text ?? item.traducao ?? ''), type: /onomat|sfx|som/i.test(item.type || item.tipo || '') ? 'onomatopeia' : 'fala' });
    return items.length === count && items.every(i => i.text.trim()) ? items : null;
  } catch { return null; }
}

async function loadPages(files) {
  const pages = [];
  for (const file of files) {
    if (IMAGE_RE.test(file.name) || file.type?.startsWith('image/')) {
      pages.push({ name: file.name, blob: file });
    } else if (/\.(cbz|zip)$/i.test(file.name)) {
      const JSZip = (await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files).filter(n => IMAGE_RE.test(n) && !zip.files[n].dir).sort(naturalCompare);
      for (const name of names) pages.push({ name, blob: await zip.files[name].async('blob') });
    } else if (/\.pdf$/i.test(file.name)) {
      const pdfjsLib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        pages.push({ name: `${file.name.replace(/\.pdf$/i, '')}-${String(i).padStart(3, '0')}.png`, canvas });
        page.cleanup();
      }
      await pdf.destroy();
    }
  }
  return pages;
}

async function pageCanvas(page) {
  if (page.canvas) return page.canvas;
  const bitmap = await createImageBitmap(page.blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawBubble(ctx, bubble) {
  const pad = Math.max(6, (bubble.bbox.x1 - bubble.bbox.x0) * 0.08);
  const x = bubble.bbox.x0 - pad, y = bubble.bbox.y0 - pad;
  const w = bubble.bbox.x1 - bubble.bbox.x0 + pad * 2, h = bubble.bbox.y1 - bubble.bbox.y0 + pad * 2;
  const bg = sampleCanvasColor(ctx, x, y, w, h);
  ctx.fillStyle = bg.css; roundRect(ctx, x, y, w, h, Math.min(24, h / 3)); ctx.fill();
  let size = Math.max(12, Math.min(42, h / 2.2));
  let lines = [];
  while (size > 9) {
    ctx.font = `600 ${size}px "Comic Sans MS","Segoe UI",system-ui,sans-serif`;
    lines = wrapText(bubble.translation, w - pad * 2, t => ctx.measureText(t).width);
    if (lines.length * size * 1.25 <= h - pad) break;
    size -= 2;
  }
  ctx.fillStyle = bg.dark ? '#fff' : '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const startY = y + h / 2 - ((lines.length - 1) * size * 1.25) / 2;
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, startY + i * size * 1.25));
}

function drawSfxNote(ctx, bubble, marker, pageWidth) {
  // Arte intacta: só notinha discreta ao lado da onomatopeia.
  const label = `${marker}${bubble.translation}`;
  const size = Math.max(13, Math.min(26, pageWidth * 0.022));
  ctx.font = `italic 600 ${size}px "Segoe UI",system-ui,sans-serif`;
  const w = ctx.measureText(label).width + 12, h = size * 1.5;
  let x = bubble.bbox.x1 + 6; if (x + w > pageWidth) x = Math.max(2, bubble.bbox.x0 - w - 6);
  const y = Math.max(2, bubble.bbox.y0);
  ctx.fillStyle = 'rgba(255,255,255,0.82)'; roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2);
}

function addFooter(canvas, sfx) {
  if (!sfx.length) return canvas;
  const size = Math.max(15, Math.min(30, canvas.width * 0.026));
  const lineH = size * 1.45, footerH = Math.ceil(lineH * sfx.length + size * 0.8);
  const out = document.createElement('canvas');
  out.width = canvas.width; out.height = canvas.height + footerH;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `italic 600 ${size}px "Segoe UI",system-ui,sans-serif`;
  sfx.forEach((item, i) => ctx.fillText(`${item.marker} ${item.translation}`, size * 0.7, canvas.height + size * 0.6 + lineH * (i + 0.5)));
  return out;
}

const canvasBytes = (canvas, type = 'image/jpeg') => new Promise(resolve =>
  canvas.toBlob(async blob => resolve(new Uint8Array(await blob.arrayBuffer())), type, 0.9));

export async function makeManga(files, options = {}) {
  const progress = (phase, page, total) => options.onProgress?.({ phase, page, total });
  const pages = await loadPages(files);
  if (!pages.length) throw new Error('Nenhuma página de mangá/quadrinhos encontrada (imagem, CBZ/ZIP ou PDF).');
  let direction = resolveDirection(options.direction, options.sourceLanguage);
  const probe = (!options.direction || options.direction === 'auto') && (/detectar|auto/i.test(options.sourceLanguage || '') || !options.sourceLanguage);
  const Tesseract = (await import('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js')).default;
  if (probe) {
    // Língua desconhecida: OCR rápido jpn+eng na 1ª página decide pelo roteiro.
    progress('detectando', 1, pages.length);
    const probeWorker = await Tesseract.createWorker('jpn+eng', 1, {
      workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
      corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5',
      langPath: 'https://tessdata.projectnaptha.com/4.0.0'
    });
    try {
      const { data } = await probeWorker.recognize(await pageCanvas(pages[0]));
      direction = scriptDirection(data.text || '') || direction;
    } catch { /* mantém automático por língua */ } finally { await probeWorker.terminate().catch(() => {}); }
  }
  const kind = direction === 'rtl' ? 'mangá' : 'quadrinhos';
  const worker = await Tesseract.createWorker(probe ? (direction === 'rtl' ? 'jpn+jpn_vert' : 'eng') : ocrLanguageFor(options.sourceLanguage), 1, {
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
    corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5',
    langPath: 'https://tessdata.projectnaptha.com/4.0.0'
  });
  const report = [`# Relatório do modo ${kind}`, '',
    'Balão de fala: texto apagado e tradução dentro. Onomatopeia/texto fora de balão: arte intacta, notinha com asterisco ao lado e lista no rodapé da página. Confira onomatopeias e texto sobre arte.', ''];
  const outPages = [];
  try {
    for (const [index, page] of pages.entries()) {
      progress('ocr', index + 1, pages.length);
      const canvas = await pageCanvas(page);
      const { data } = await worker.recognize(canvas);
      const lines = (data.lines || []).map(l => ({ text: l.text, bbox: l.bbox }));
      const bubbles = groupBubbles(lines, canvas.width, direction);
      if (bubbles.length) {
        progress('traduzindo', index + 1, pages.length);
        const glossaryText = (options.glossary || []).map(t => `${t.original} = ${t.translation}`).join('; ');
        const prompt = `Traduza os balões desta página de ${kind} de ${options.sourceLanguage || 'língua original'} para ${options.targetLanguage || 'português brasileiro'}, na ordem de leitura dada. Fala natural de quadrinhos, nomes consistentes${glossaryText ? `. Glossário: ${glossaryText}` : ''}. Marque cada item como "fala" (dentro de balão) ou "onomatopeia" (som desenhado na cena / texto fora de balão). Responda SÓ um JSON array com ${bubbles.length} objetos {"text":"tradução","type":"fala|onomatopeia"}, mesma ordem.\n${JSON.stringify(bubbles.map(b => b.text))}`;
        let items = null;
        try { items = parseBubbleTranslation(await translateWithProvider({ ...options, prompt }), bubbles.length); } catch { /* relatório avisa */ }
        bubbles.forEach((b, i) => {
          b.translation = items?.[i].text || b.text;
          b.type = items?.[i].type || 'fala';
          b.untranslated = !items;
        });
        // Concordância final antes de desenhar de volta.
        const temp = createProject({ pages: [kind], glossary: options.glossary || [] });
        temp.parts = bubbles.map(b => ({ source: b.text, translation: b.translation }));
        finalConcordanceCheck(temp);
        bubbles.forEach((b, i) => { b.translation = temp.parts[i].translation; });
      }
      progress('desenhando', index + 1, pages.length);
      const ctx = canvas.getContext('2d');
      const sfx = [];
      for (const bubble of bubbles) {
        if (bubble.type === 'onomatopeia') {
          bubble.marker = sfx.length ? `*${sfx.length + 1}` : '*';
          if (sfx.length === 1) sfx[0].marker = '*1';
          sfx.push(bubble);
        } else drawBubble(ctx, bubble);
      }
      // Marcadores finais (* ou *1 *2...) antes de desenhar notinhas/rodapé.
      sfx.forEach((b, i) => { b.marker = sfx.length > 1 ? `*${i + 1}` : '*'; drawSfxNote(ctx, b, b.marker, canvas.width); });
      const finalCanvas = addFooter(canvas, sfx);
      outPages.push({ name: `pagina-${String(index + 1).padStart(3, '0')}.jpg`, canvas: finalCanvas });
      report.push(`## Página ${index + 1} (${page.name})`, '');
      if (!bubbles.length) report.push('- Nenhum texto detectado pelo OCR.', '');
      bubbles.forEach((b, i) => report.push(`${i + 1}. [${b.type}${b.marker ? ` ${b.marker}` : ''}] ${b.text} → ${b.translation}${b.untranslated ? ' (SEM TRADUÇÃO — conferir)' : ''}`));
      report.push('');
    }
  } finally { await worker.terminate().catch(() => {}); }
  progress('empacotando', pages.length, pages.length);
  const cbzFiles = [];
  for (const p of outPages) cbzFiles.push({ name: p.name, data: await canvasBytes(p.canvas) });
  const cbzBytes = createZip(cbzFiles);
  let pdfBytes = null;
  try {
    const { PDFDocument } = await import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js');
    const pdf = await PDFDocument.create();
    for (const [i, p] of outPages.entries()) {
      const img = await pdf.embedJpg(cbzFiles[i].data);
      const page = pdf.addPage([p.canvas.width, p.canvas.height]);
      page.drawImage(img, { x: 0, y: 0, width: p.canvas.width, height: p.canvas.height });
    }
    pdfBytes = await pdf.save();
  } catch { /* CBZ + relatório bastam */ }
  return { cbzBytes, pdfBytes, reportText: report.join('\n'), pages: outPages.length, direction, kind };
}
