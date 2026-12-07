// Modos Mangá e Quadrinhos — OCR no navegador, tradução em lote, desenho de
// volta. Mangá lê direita→esquerda; quadrinhos ocidental, esquerda→direita.
// Fala/narração: caixa na cor amostrada do balão + texto dentro. Onomatopeia/
// texto fora de balão: arte intacta, notinha "*tradução" ao lado + rodapé.
import { applyConcordance, correctionsReport, parseJsonArray, translateWithProvider } from './api.js?v=watson1';
import { createZip } from './zip.js?v=watson1';
import { loadJsZip, loadPdfJs, loadPdfLib, loadTesseract, tesseractPaths } from './cdn.js?v=watson1';
import { layoutBubble, wrapLines } from './layout.js?v=watson1';

export { IMAGE_RE, isMangaFile } from './tipos.js?v=watson1';

export function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

const OCR_LANGS = [
  [/japon|日本|japanese/i, 'jpn+jpn_vert'], [/ingl|english/i, 'eng'], [/portug/i, 'por'],
  [/espanhol|español|spanish/i, 'spa'], [/franc|français/i, 'fra'], [/alem|deutsch|german/i, 'deu'],
  [/corean|한국|korean/i, 'kor'], [/chin|中文|chinese/i, 'chi_sim'], [/taiwan|台灣|繁體/i, 'chi_tra'],
  [/russo|русск|russian/i, 'rus'], [/italian/i, 'ita'], [/árabe|arab/i, 'ara'], [/hindi|हिन्दी/i, 'hin'], [/hebra|עברית|hebrew/i, 'heb']
];
export function ocrLanguageFor(sourceLanguage = '') {
  if (/detectar|auto/i.test(sourceLanguage) || !sourceLanguage) return 'jpn+eng';
  return OCR_LANGS.find(([re]) => re.test(sourceLanguage))?.[1] || 'eng';
}

// Agrupa linhas OCR (bbox {x0,y0,x1,y1}, text) em balões por proximidade.
export function resolveDirection(direction = 'auto', sourceLanguage = '') {
  if (direction === 'rtl' || direction === 'ltr') return direction;
  return /japon|日本|japanese|hebra|עברית|hebrew/i.test(sourceLanguage) ? 'rtl' : 'ltr';
}

// Sondagem de roteiro: kana/kanji predominante => mangá (rtl); latino => quadrinhos (ltr).
export function scriptDirection(text = '') {
  const jp = (String(text).match(/[\u3040-\u30ff\u4e00-\u9fff\u0590-\u05ff]/g) || []).length;
  const latin = (String(text).match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  if (!jp && !latin) return null;
  return jp >= latin ? 'rtl' : 'ltr';
}

export function groupBubbles(lines = [], pageWidth = 1000, direction = 'rtl') {
  const clean = lines.filter(l => l.text?.trim() && l.bbox)
    .map(l => ({ text: l.text.trim(), bbox: { ...l.bbox }, confidence: l.confidence ?? null }));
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
    const confs = b.lines.map(l => l.confidence).filter(c => c != null);
    b.confidence = confs.length ? Math.min(...confs) : null;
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

export const wrapText = (text, maxWidth, measure) => wrapLines(text, maxWidth, measure);

export function parseBubbleTranslation(raw, count) {
  const parsed = parseJsonArray(raw, count);
  if (!parsed) return null;
  const items = parsed.map(item => typeof item === 'string'
    ? { text: item, type: 'fala' }
    : { text: String(item.text ?? item.traducao ?? ''), type: /onomat|sfx|som/i.test(item.type || item.tipo || '') ? 'onomatopeia' : 'fala' });
  return items.every(i => i.text.trim()) ? items : null;
}

// Pré-processamento OCR: cinza + esticar contraste (percentis 2/98) +
// binarização suave. Puro sobre pixels, testável sem canvas.
export function enhancePixels(data) {
  const gray = [];
  for (let i = 0; i < data.length; i += 4) gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  const sorted = [...gray].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.02)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.98)] ?? 255;
  const range = Math.max(1, hi - lo);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    let v = Math.max(0, Math.min(255, ((gray[j] - lo) / range) * 255));
    v = v < 140 ? v * 0.55 : 140 + (v - 140) * 1.35; // empurra texto p/ preto, fundo p/ branco
    v = Math.max(0, Math.min(255, v));
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return data;
}
export const isWeakBubble = b => (b.confidence != null && b.confidence < 75) || b.text.replace(/\W/g, '').length <= 1;
// Escala páginas pequenas (OCR gosta de ~2000px) e aplica contraste.
// Devolve {canvas, scale} para mapear bbox de volta ao original.
// Nitidez (unsharp simples) depois do contraste: letra pequena de balão
// ganha borda sem virar serrilha. Puro sobre pixels, testável.
export function sharpenPixels(data,width,height){
 const src=new Uint8ClampedArray(data);
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=(y*width+x)*4;
  for(let c=0;c<3;c++){
   const v=src[i+c]*1.6-(src[i-4+c]+src[i+4+c]+src[i-width*4+c]+src[i+width*4+c])*0.15;
   data[i+c]=Math.max(0,Math.min(255,v));
  }
 }
 return data;
}
function preprocessCanvas(source, targetWidth = 2600) {
  const scale = Math.min(2.5, Math.max(1, targetWidth / source.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(source.width * scale); canvas.height = Math.round(source.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  try {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    enhancePixels(img.data); sharpenPixels(img.data,canvas.width,canvas.height); ctx.putImageData(img, 0, 0);
  } catch { /* canvas contaminado: OCR no escalado mesmo */ }
  return { canvas, scale };
}
const scaleLines = (lines, scale) => lines.map(l => ({
  text: l.text, confidence: l.confidence,
  bbox: { x0: l.bbox.x0 / scale, y0: l.bbox.y0 / scale, x1: l.bbox.x1 / scale, y1: l.bbox.y1 / scale }
}));
// Segunda passada num balão fraco: recorta com margem, amplia 3x, contraste
// forte e reconhece de novo; só troca se a confiança melhorar.
async function retryWeakBubble(worker, source, bubble) {
  const pad = 18, x = Math.max(0, bubble.bbox.x0 - pad), y = Math.max(0, bubble.bbox.y0 - pad);
  const w = Math.min(source.width - x, bubble.bbox.x1 - bubble.bbox.x0 + pad * 2);
  const h = Math.min(source.height - y, bubble.bbox.y1 - bubble.bbox.y0 + pad * 2);
  if (w < 8 || h < 8) return false;
  const crop = document.createElement('canvas'); crop.width = w; crop.height = h;
  crop.getContext('2d').drawImage(source, x, y, w, h, 0, 0, w, h);
  const { canvas } = preprocessCanvas(crop, Math.max(900, w * 3));
  // Duas variantes: normal e invertida (balão escuro com letra clara).
  const inverted = document.createElement('canvas'); inverted.width = canvas.width; inverted.height = canvas.height;
  const ictx = inverted.getContext('2d'); ictx.filter = 'invert(1)'; ictx.drawImage(canvas, 0, 0);
  let best = null;
  await worker.setParameters({ tessedit_pageseg_mode: '6' }).catch(() => {});
  for (const variant of [canvas, inverted]) {
    const { data } = await worker.recognize(variant);
    const lines = (data.lines || []).filter(l => l.text?.trim());
    if (!lines.length) continue;
    const candidate = { text: lines.map(l => l.text.trim()).join(' ').replace(/\s+/g, ' ').trim(),
      confidence: Math.min(...lines.map(l => l.confidence ?? 0)) };
    if (!best || candidate.confidence > best.confidence) best = candidate;
  }
  await worker.setParameters({ tessedit_pageseg_mode: '11' }).catch(() => {});
  if (!best) return false;
  const { text, confidence } = best;
  if (text && (bubble.confidence == null || confidence > bubble.confidence)) {
    bubble.text = text; bubble.confidence = confidence; bubble.retried = true; return true;
  }
  return false;
}

async function loadPages(files) {
  const pages = [];
  for (const file of files) {
    if (IMAGE_RE.test(file.name) || file.type?.startsWith('image/')) {
      pages.push({ name: file.name, blob: file });
    } else if (/\.(cbz|zip)$/i.test(file.name)) {
      const JSZip = await loadJsZip();
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files).filter(n => IMAGE_RE.test(n) && !zip.files[n].dir).sort(naturalCompare);
      for (const name of names) pages.push({ name, blob: await zip.files[name].async('blob') });
    } else if (/\.pdf$/i.test(file.name)) {
      const pdfjsLib = await loadPdfJs();
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 1600 / base.width) });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        // Blob JPEG em vez de canvas vivo por página: canvas de todas as
        // páginas ao mesmo tempo estourava a memória no Android.
        const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.88));
        canvas.width = canvas.height = 0;
        pages.push({ name: `${file.name.replace(/\.pdf$/i, '')}-${String(i).padStart(3, '0')}.jpg`, blob });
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

function drawBubble(ctx, bubble, font) {
  const pad = Math.max(6, (bubble.bbox.x1 - bubble.bbox.x0) * 0.08);
  const box = { x: bubble.bbox.x0 - pad, y: bubble.bbox.y0 - pad,
    width: bubble.bbox.x1 - bubble.bbox.x0 + pad * 2, height: bubble.bbox.y1 - bubble.bbox.y0 + pad * 2 };
  const bg = sampleCanvasColor(ctx, box.x, box.y, box.width, box.height);
  ctx.fillStyle = bg.css; roundRect(ctx, box.x, box.y, box.width, box.height, Math.min(24, box.height / 3)); ctx.fill();
  const layout = layoutBubble(bubble.translation, box,
    (text, size) => { ctx.font = `600 ${size}px ${font||COMIC_FONTS.quadrinhos}`; return ctx.measureText(text).width; },
    { pad });
  ctx.font = `600 ${layout.size}px ${font||COMIC_FONTS.quadrinhos}`;
  ctx.fillStyle = bg.dark ? '#fff' : '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  layout.lines.forEach((line, i) => ctx.fillText(line, layout.centerX, layout.startY + i * layout.lineH));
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
  const Tesseract = await loadTesseract();
  if (probe) {
    // Língua desconhecida: OCR rápido jpn+eng na 1ª página decide pelo roteiro.
    progress('detectando', 1, pages.length);
    const probeWorker = await Tesseract.createWorker('jpn+eng', 1, tesseractPaths());
    try {
      const { data } = await probeWorker.recognize(await pageCanvas(pages[0]));
      direction = scriptDirection(data.text || '') || direction;
    } catch { /* mantém automático por língua */ } finally { await probeWorker.terminate().catch(() => {}); }
  }
  const kind = direction === 'rtl' ? 'mangá' : 'quadrinhos';
  const worker = await Tesseract.createWorker(probe ? (direction === 'rtl' ? 'jpn+jpn_vert' : 'eng') : ocrLanguageFor(options.sourceLanguage), 1, tesseractPaths());
  // Balão é texto esparso na página (PSM 11), não bloco de livro.
  await worker.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' }).catch(() => {});
  const report = [`# Relatório do modo ${kind}`, '',
    'Balão de fala: texto apagado e tradução dentro. Onomatopeia/texto fora de balão: arte intacta, notinha com asterisco ao lado e lista no rodapé da página. Confira onomatopeias e texto sobre arte.', ''];
  const outPages = [];
  try {
    for (const [index, page] of pages.entries()) {
      progress('ocr', index + 1, pages.length);
      const canvas = await pageCanvas(page);
      const pre = preprocessCanvas(canvas);
      const { data } = await worker.recognize(pre.canvas);
      const lines = scaleLines((data.lines || []).map(l => ({ text: l.text, bbox: l.bbox, confidence: l.confidence })), pre.scale);
      const bubbles = groupBubbles(lines, canvas.width, direction);
      for (const bubble of bubbles.filter(isWeakBubble)) {
        progress('ocr', index + 1, pages.length);
        await retryWeakBubble(worker, canvas, bubble).catch(() => false);
      }
      if (bubbles.length) {
        progress('traduzindo', index + 1, pages.length);
        const glossaryText = (options.glossary || []).map(t => `${t.original} = ${t.translation}`).join('; ');
        const prompt = `Traduza os balões desta página de ${kind} de ${options.sourceLanguage || 'língua original'} para ${options.targetLanguage || 'português brasileiro'}, na ordem de leitura dada. Fala natural de quadrinhos. Glossário prioritário de nomes e onomatopeias — use exatamente estes termos, o livro oficial manda${glossaryText ? `: ${glossaryText}` : ''}. Marque cada item como "fala" (dentro de balão) ou "onomatopeia" (som desenhado na cena / texto fora de balão). Responda SÓ um JSON array com ${bubbles.length} objetos {"text":"tradução","type":"fala|onomatopeia"}, mesma ordem.\n${JSON.stringify(bubbles.map(b => b.text))}`;
        let items = null;
        try { items = parseBubbleTranslation(await translateWithProvider({ ...options, prompt }), bubbles.length); } catch { /* relatório avisa */ }
        bubbles.forEach((b, i) => {
          b.translation = items?.[i].text || b.text;
          b.type = items?.[i].type || 'fala';
          b.untranslated = !items;
        });
        // Concordância final antes de desenhar de volta.
        const corrected = applyConcordance(bubbles.map(b => b.translation), options.glossary || []);
        if (corrected.corrections.length) report.push(correctionsReport(corrected.corrections), '');
        bubbles.forEach((b, i) => { b.translation = enforceGlossaryNames(corrected.texts[i], options.glossary || []); });
      }
      if (bubbles.length && options.onReview) {
        progress('revisando', index + 1, pages.length);
        const reviewed = await options.onReview(bubbles.map(b => ({ ...b, bbox: { ...b.bbox } })), index + 1, pages.length);
        if (Array.isArray(reviewed) && reviewed.length) {
          // Mapa editável: ordem e posição da revisão mandam no desenho.
          const byText = new Map(bubbles.map(b => [b.text, b]));
          const ordered = reviewed.map(r => {
            const b = byText.get(r.originalText ?? r.text) || bubbles[reviewed.indexOf(r)] || { ...r };
            if (r.translation != null) b.translation = String(r.translation);
            if (r.type) b.type = r.type;
            if (r.bbox) b.bbox = r.bbox;
            return b;
          });
          bubbles.splice(0, bubbles.length, ...ordered);
        }
      }
      progress('desenhando', index + 1, pages.length);
      const ctx = canvas.getContext('2d');
      const sfx = [];
      for (const bubble of bubbles) {
        if (bubble.type === 'onomatopeia') {
          bubble.marker = sfx.length ? `*${sfx.length + 1}` : '*';
          if (sfx.length === 1) sfx[0].marker = '*1';
          sfx.push(bubble);
        } else drawBubble(ctx, bubble, COMIC_FONTS[options.font] || options.font);
      }
      // Marcadores finais (* ou *1 *2...) antes de desenhar notinhas/rodapé.
      sfx.forEach((b, i) => { b.marker = sfx.length > 1 ? `*${i + 1}` : '*'; drawSfxNote(ctx, b, b.marker, canvas.width); });
      let finalCanvas = addFooter(canvas, sfx);
      if (options.upscale && finalCanvas.width < 1600) {
        const nw = Math.round(finalCanvas.width * 1.5), nh = Math.round(finalCanvas.height * 1.5);
        const src = finalCanvas.getContext('2d').getImageData(0, 0, finalCanvas.width, finalCanvas.height);
        const up = document.createElement('canvas'); up.width = nw; up.height = nh;
        up.getContext('2d').putImageData(new ImageData(resizeLanczosPixels(src.data, src.width, src.height, nw, nh), nw, nh), 0, 0);
        finalCanvas = up;
      }
      outPages.push({ name: `pagina-${String(index + 1).padStart(3, '0')}.jpg`, canvas: finalCanvas });
      report.push(`## Página ${index + 1} (${page.name})`, '');
      if (!bubbles.length) report.push('- Nenhum texto detectado pelo OCR.', '');
      bubbles.forEach((b, i) => report.push(`${i + 1}. [${b.type}${b.marker ? ` ${b.marker}` : ''}]${b.confidence != null ? ` (OCR ${Math.round(b.confidence)}%${b.retried ? ', 2ª passada' : ''})` : ''} ${b.text} → ${b.translation}${b.untranslated ? ' (SEM TRADUÇÃO — conferir)' : ''}`));
      report.push('');
    }
  } finally { await worker.terminate().catch(() => {}); }
  progress('empacotando', pages.length, pages.length);
  const cbzFiles = [];
  for (const p of outPages) cbzFiles.push({ name: p.name, data: await canvasBytes(p.canvas) });
  // CBZ com metadados (ComicInfo.xml) e capa = primeira página.
  if (cbzFiles.length) {
    cbzFiles.unshift({ name: '000-capa.jpg', data: cbzFiles[0].data });
    cbzFiles.push({ name: 'ComicInfo.xml', data: new TextEncoder().encode(comicInfoXml({ title: options.title || kind, language: options.targetLanguage || 'pt-BR', pages: outPages.length, summary: `Modo ${kind}, direção ${direction}.` })) });
  }
  const cbzBytes = createZip(cbzFiles);
  let pdfBytes = null;
  try {
    const { PDFDocument } = await loadPdfLib();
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

// Oficina de balões: mapa editável (ordem/posição), fonte de quadrinhos,
// glossário de nomes/onomatopeias mandando e CBZ com metadados/capa.
export const COMIC_FONTS={
 quadrinhos:'"Comic Sans MS","Comic Neue","Segoe UI",system-ui,sans-serif',
 manga:'"Anime Ace","Comic Sans MS","Segoe UI",system-ui,sans-serif',
 classica:'Georgia,"Times New Roman",serif',
};
export function reorderBubble(bubbles,from,to){
 const out=[...(bubbles||[])];
 if(from<0||from>=out.length||to<0||to>=out.length)return out;
 const [item]=out.splice(from,1);out.splice(to,0,item);return out;
}
export function moveBubble(bubble,dx=0,dy=0){
 if(!bubble?.bbox)return bubble;
 bubble.bbox={x0:bubble.bbox.x0+dx,y0:bubble.bbox.y0+dy,x1:bubble.bbox.x1+dx,y1:bubble.bbox.y1+dy};
 return bubble;
}
export function enforceGlossaryNames(text,glossary=[]){
 let out=String(text||'');
 for(const t of glossary||[]){
  if(!t?.original||!t?.translation||t.original===t.translation)continue;
  out=out.split(t.original).join(t.translation);
 }
 return out;
}
const xmlEsc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function comicInfoXml({title='Traduzido',series='',language='pt-BR',pages=0,summary=''}={}){
 return `<?xml version="1.0" encoding="UTF-8"?>\n<ComicInfo><Title>${xmlEsc(title)}</Title><Series>${xmlEsc(series||title)}</Series><LanguageISO>${xmlEsc(language)}</LanguageISO><PageCount>${pages}</PageCount><Summary>${xmlEsc(summary)}</Summary><Notes>Traduzido no Tradutor de Livros RPG, no aparelho da pessoa. Glossário do livro oficial manda.</Notes></ComicInfo>\n`;
}
// Upscale leve Lanczos-3 separável para página pequena de mangá/comic.
export function lanczosKernel(x,a=3){
 if(x===0)return 1;if(Math.abs(x)>=a)return 0;
 const px=Math.PI*x;return a*Math.sin(px)*Math.sin(px/a)/(px*px);
}
export function resizeLanczosPixels(data,width,height,newWidth,newHeight){
 const tmp=new Float32Array(newWidth*height*4),out=new Uint8ClampedArray(newWidth*newHeight*4);
 const pass=(src,sw,sh,dw,dh,dst)=>{
  for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
   const sx=(x+0.5)*sw/dw-0.5,sy=(y+0.5)*sh/dh-0.5;
   let r=0,g=0,b=0,al=0,sum=0;
   for(let j=Math.floor(sy)-2;j<=Math.floor(sy)+3;j++)for(let i=Math.floor(sx)-2;i<=Math.floor(sx)+3;i++){
    const cx=Math.max(0,Math.min(sw-1,i)),cy=Math.max(0,Math.min(sh-1,j));
    const w=lanczosKernel(sx-i)*lanczosKernel(sy-j),at=(cy*sw+cx)*4;
    r+=src[at]*w;g+=src[at+1]*w;b+=src[at+2]*w;al+=src[at+3]*w;sum+=w;
   }
   const at=(y*dw+x)*4;dst[at]=r/sum;dst[at+1]=g/sum;dst[at+2]=b/sum;dst[at+3]=al/sum;
  }
 };
 pass(data,width,height,newWidth,height,tmp);
 const outF=new Float32Array(newWidth*newHeight*4);
 pass(tmp,newWidth,height,newWidth,newHeight,outF);
 out.set(outF);return out;
}
