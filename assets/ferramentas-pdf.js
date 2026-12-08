// Caixa de ferramentas de PDF (branch experimental, 1.1 em
// desenvolvimento): juntar, dividir, comprimir, girar, organizar,
// remover/extrair, recortar, marca d'água, numeração, imagem<->PDF,
// comparar, redigir, reparar e metadados — tudo local, sem chave de
// IA e sem enviar arquivo para servidor nenhum.
//
// Decisão de arquitetura (diário de desenvolvimento): o motor recebe
// pdf-lib/pdf.js injetados por quem chama (app.js carrega do CDN sob
// demanda; o teste injeta a cópia local). Assim este arquivo não tem
// dependência, não pesa na abertura e é testável em Node com PDF
// sintético. Renderizar página (comprimir forte, PDF->imagem, redigir)
// também é callback injetado: no navegador é pdf.js + canvas, página
// por página, para não estourar a memória do Android.
//
// Honestidade embutida:
// - Comprimir tem dois modos ditos na tela: leve (reescreve o PDF,
//   texto continua selecionável, ganho pequeno) e forte (página vira
//   imagem JPEG na qualidade escolhida, ganho grande, texto deixa de
//   ser selecionável). Tamanho antes/depois sempre mostrado; se não
//   diminuir, o relatório diz que não diminuiu.
// - Redigir NÃO pinta por cima: a página afetada é rasterizada, a
//   tarja entra sobre a imagem e a página nova não tem camada de
//   texto nenhuma — o termo some do arquivo, não só da vista. Página
//   sem o termo é copiada intacta. Se o termo não for achado, avisa.
// - Proteger com senha ficou fora: pdf-lib não cifra. Desbloquear só
//   o PDF da própria pessoa, com a senha dela conferida pelo pdf.js
//   antes de copiar as páginas; sem senha certa, nada abre.

const checkAbort = signal => { if (signal?.aborted) throw new Error('Parado por você. Nada foi baixado.'); };
const progress = (onProgress, done, total, label) => { try { onProgress?.({ done, total, label }); } catch {} };

// "1-3, 5, 8-" -> índices 0-based, na ordem escrita, sem repetir.
// Página fora do documento é erro dito, não corte silencioso.
export function parsePageRanges(text, total) {
  const src = String(text || '').trim();
  if (!src) throw new Error('Escreva as páginas, ex.: 1-3, 5, 8-');
  const out = [], seen = new Set();
  for (const part of src.split(',')) {
    const m = part.trim().match(/^(\d+)?\s*(?:-\s*(\d+)?)?$/);
    if (!m || (m[1] == null && m[2] == null)) throw new Error(`Intervalo não entendido: "${part.trim()}". Use ex.: 1-3, 5, 8-`);
    let a = m[1] == null ? 1 : +m[1];
    let b = part.includes('-') ? (m[2] == null ? total : +m[2]) : a;
    if (a < 1 || b < 1 || a > total || b > total) throw new Error(`Página fora do documento (1–${total}): "${part.trim()}"`);
    const step = a <= b ? 1 : -1;
    for (let p = a; step > 0 ? p <= b : p >= b; p += step)
      if (!seen.has(p)) { seen.add(p); out.push(p - 1); }
  }
  if (!out.length) throw new Error('Nenhuma página selecionada.');
  return out;
}

// Intervalos separados por ";" viram arquivos separados no dividir.
export function parseSplitGroups(text, total) {
  return String(text || '').split(';').map(s => s.trim()).filter(Boolean)
    .map(g => ({ label: g, indices: parsePageRanges(g, total) }));
}

const baseName = name => String(name || 'documento').replace(/\.pdf$/i, '').replace(/[^\wÀ-ÿ-]+/g, '-').replace(/^-+|-+$/g, '') || 'documento';

async function loadDoc(pdfLib, bytes, opts = {}) {
  return pdfLib.PDFDocument.load(bytes, { ignoreEncryption: !!opts.ignoreEncryption, updateMetadata: false });
}
async function copyInto(pdfLib, srcDoc, indices, outDoc) {
  const pages = await outDoc.copyPages(srcDoc, indices);
  pages.forEach(p => outDoc.addPage(p));
  return outDoc;
}

// Juntar: ordem é a da lista que a tela monta (subir/descer).
export async function mergePdfs(pdfLib, inputs, { onProgress, signal } = {}) {
  if (!inputs?.length) throw new Error('Escolha pelo menos um PDF para juntar.');
  const out = await pdfLib.PDFDocument.create();
  let pages = 0;
  for (let i = 0; i < inputs.length; i++) {
    checkAbort(signal);
    const doc = await loadDoc(pdfLib, inputs[i].bytes);
    await copyInto(pdfLib, doc, doc.getPageIndices(), out);
    pages += doc.getPageCount();
    progress(onProgress, i + 1, inputs.length, inputs[i].name);
  }
  return { bytes: await out.save({ useObjectStreams: true }), pages, files: inputs.length };
}

// Dividir: um arquivo por grupo "1-3; 4-6". Sem grupo, uma página por arquivo.
export async function splitPdf(pdfLib, bytes, { groupsText = '', name = 'documento.pdf', onProgress, signal } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  const total = doc.getPageCount();
  const groups = groupsText.trim() ? parseSplitGroups(groupsText, total)
    : doc.getPageIndices().map(i => ({ label: String(i + 1), indices: [i] }));
  const files = [];
  for (let g = 0; g < groups.length; g++) {
    checkAbort(signal);
    const out = await pdfLib.PDFDocument.create();
    await copyInto(pdfLib, doc, groups[g].indices, out);
    files.push({ name: `${baseName(name)}-paginas-${groups[g].label.replace(/\s+/g, '')}.pdf`, bytes: await out.save({ useObjectStreams: true }) });
    progress(onProgress, g + 1, groups.length, groups[g].label);
  }
  return { files, pages: total };
}

export async function extractPages(pdfLib, bytes, rangesText) {
  const doc = await loadDoc(pdfLib, bytes);
  const indices = parsePageRanges(rangesText, doc.getPageCount());
  const out = await pdfLib.PDFDocument.create();
  await copyInto(pdfLib, doc, indices, out);
  return { bytes: await out.save({ useObjectStreams: true }), pages: indices.length };
}

export async function removePages(pdfLib, bytes, rangesText) {
  const doc = await loadDoc(pdfLib, bytes);
  const drop = new Set(parsePageRanges(rangesText, doc.getPageCount()));
  const keep = doc.getPageIndices().filter(i => !drop.has(i));
  if (!keep.length) throw new Error('Isso removeria todas as páginas. Deixe pelo menos uma.');
  const out = await pdfLib.PDFDocument.create();
  await copyInto(pdfLib, doc, keep, out);
  return { bytes: await out.save({ useObjectStreams: true }), pages: keep.length, removed: drop.size };
}

// Organizar: ordem escrita pela pessoa ("3,1,2") ou inverter tudo.
export async function reorderPages(pdfLib, bytes, { orderText = '', reverse = false } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  const total = doc.getPageCount();
  const indices = reverse ? doc.getPageIndices().reverse() : parsePageRanges(orderText, total);
  const out = await pdfLib.PDFDocument.create();
  await copyInto(pdfLib, doc, indices, out);
  return { bytes: await out.save({ useObjectStreams: true }), pages: indices.length };
}

export async function rotatePages(pdfLib, bytes, { degrees = 90, rangesText = '' } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  const indices = rangesText.trim() ? parsePageRanges(rangesText, doc.getPageCount()) : doc.getPageIndices();
  for (const i of indices) {
    const page = doc.getPage(i);
    page.setRotation(pdfLib.degrees(((page.getRotation().angle + degrees) % 360 + 360) % 360));
  }
  return { bytes: await doc.save({ useObjectStreams: true }), pages: indices.length };
}

// Recortar margens em milímetros (igual nos 4 lados ou por lado).
export async function cropMargins(pdfLib, bytes, { mm = 10, sides = null, rangesText = '' } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  const indices = rangesText.trim() ? parsePageRanges(rangesText, doc.getPageCount()) : doc.getPageIndices();
  const pt = v => (Number(v) || 0) * 72 / 25.4;
  const s = sides || { left: mm, right: mm, top: mm, bottom: mm };
  for (const i of indices) {
    const page = doc.getPage(i), { width, height } = page.getSize();
    const x = pt(s.left), y = pt(s.bottom);
    const w = width - pt(s.left) - pt(s.right), h = height - pt(s.top) - pt(s.bottom);
    if (w <= 36 || h <= 36) throw new Error('Recorte grande demais: sobraria quase nada da página. Diminua as margens.');
    page.setCropBox(x, y, w, h);
    page.setMediaBox(x, y, w, h);
  }
  return { bytes: await doc.save({ useObjectStreams: true }), pages: indices.length };
}

const winAnsiSafe = text => String(text || '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

export async function watermarkPdf(pdfLib, bytes, { text, opacity = 0.18, size = 42, angle = 45, rangesText = '' } = {}) {
  if (!String(text || '').trim()) throw new Error('Escreva o texto da marca d\'água.');
  const doc = await loadDoc(pdfLib, bytes);
  const font = await doc.embedFont(pdfLib.StandardFonts.HelveticaBold);
  const indices = rangesText.trim() ? parsePageRanges(rangesText, doc.getPageCount()) : doc.getPageIndices();
  const label = winAnsiSafe(text);
  for (const i of indices) {
    const page = doc.getPage(i), { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(label, size);
    page.drawText(label, {
      x: (width - tw * Math.cos(angle * Math.PI / 180)) / 2,
      y: height / 2 - tw * Math.sin(angle * Math.PI / 180) / 2,
      size, font, opacity: Math.min(0.9, Math.max(0.03, opacity)),
      rotate: pdfLib.degrees(angle), color: pdfLib.rgb(0.55, 0.55, 0.55)
    });
  }
  return { bytes: await doc.save({ useObjectStreams: true }), pages: indices.length };
}

export async function numberPages(pdfLib, bytes, { start = 1, position = 'bottom-center', format = '{n}', size = 10 } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  const font = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
  doc.getPages().forEach((page, i) => {
    const { width, height } = page.getSize();
    const label = winAnsiSafe(format.replace('{n}', String(start + i)).replace('{total}', String(doc.getPageCount())));
    const tw = font.widthOfTextAtSize(label, size);
    const x = position.endsWith('left') ? 36 : position.endsWith('right') ? width - 36 - tw : (width - tw) / 2;
    const y = position.startsWith('top') ? height - 30 : 24;
    page.drawText(label, { x, y, size, font, color: pdfLib.rgb(0.25, 0.25, 0.25) });
  });
  return { bytes: await doc.save({ useObjectStreams: true }), pages: doc.getPageCount() };
}

export async function readMetadata(pdfLib, bytes) {
  const doc = await loadDoc(pdfLib, bytes);
  return {
    title: doc.getTitle() || '', author: doc.getAuthor() || '',
    subject: doc.getSubject() || '', keywords: doc.getKeywords() || '',
    creator: doc.getCreator() || '', producer: doc.getProducer() || '',
    pages: doc.getPageCount()
  };
}

// Editar ou remover metadados. Remover apaga os campos do dicionário
// Info e o fluxo XMP do catálogo, quando existe.
export async function editMetadata(pdfLib, bytes, { title, author, subject, keywords, remove = false } = {}) {
  const doc = await loadDoc(pdfLib, bytes);
  if (remove) {
    doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
    doc.setCreator(''); doc.setProducer('');
    try { doc.catalog.delete(pdfLib.PDFName.of('Metadata')); } catch {}
  } else {
    if (title != null) doc.setTitle(title);
    if (author != null) doc.setAuthor(author);
    if (subject != null) doc.setSubject(subject);
    if (keywords != null) doc.setKeywords(String(keywords).split(',').map(s => s.trim()).filter(Boolean));
  }
  return { bytes: await doc.save({ useObjectStreams: true }), metadata: await readMetadata(pdfLib, await doc.save()) };
}

// Reparar: relê tolerante e reescreve a estrutura. Se nem abrir, diz.
export async function repairPdf(pdfLib, bytes) {
  const before = bytes.length;
  const doc = await loadDoc(pdfLib, bytes);
  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, pages: doc.getPageCount(), before, after: out.length };
}

// Comprimir leve: reescreve com fluxos de objetos. Ganho pequeno,
// texto intacto. O relatório mostra antes/depois sem prometer milagre.
export async function compressLight(pdfLib, bytes) {
  const doc = await loadDoc(pdfLib, bytes);
  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, before: bytes.length, after: out.length, pages: doc.getPageCount(), mode: 'leve' };
}

// Comprimir forte: página vira imagem JPEG (renderPage injetado).
// Texto deixa de ser selecionável — dito na tela antes de rodar.
export async function compressStrong(pdfLib, bytes, { renderPage, quality = 0.72, grayscale = false, onProgress, signal } = {}) {
  if (!renderPage) throw new Error('Renderizador de página não disponível neste aparelho.');
  const src = await loadDoc(pdfLib, bytes);
  const total = src.getPageCount();
  const out = await pdfLib.PDFDocument.create();
  for (let i = 0; i < total; i++) {
    checkAbort(signal);
    const { width, height } = src.getPage(i).getSize();
    const img = await renderPage(i, { quality, grayscale });
    const embedded = await out.embedJpg(img.bytes);
    const page = out.addPage([width, height]);
    page.drawImage(embedded, { x: 0, y: 0, width, height });
    progress(onProgress, i + 1, total, `página ${i + 1}`);
  }
  const outBytes = await out.save({ useObjectStreams: true });
  return { bytes: outBytes, before: bytes.length, after: outBytes.length, pages: total, mode: 'forte' };
}

export async function imagesToPdf(pdfLib, images, { onProgress, signal } = {}) {
  if (!images?.length) throw new Error('Escolha pelo menos uma imagem JPG ou PNG.');
  const out = await pdfLib.PDFDocument.create();
  for (let i = 0; i < images.length; i++) {
    checkAbort(signal);
    const img = images[i];
    const embedded = /png/i.test(img.type || img.name) ? await out.embedPng(img.bytes) : await out.embedJpg(img.bytes);
    const page = out.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    progress(onProgress, i + 1, images.length, img.name);
  }
  return { bytes: await out.save({ useObjectStreams: true }), pages: images.length };
}

// PDF -> imagens: renderPage injetado devolve {bytes, ext}.
export async function pdfToImages(bytes, { renderPage, pageCount, name = 'documento.pdf', onProgress, signal } = {}) {
  if (!renderPage || !pageCount) throw new Error('Renderizador de página não disponível neste aparelho.');
  const files = [];
  for (let i = 0; i < pageCount; i++) {
    checkAbort(signal);
    const img = await renderPage(i);
    files.push({ name: `${baseName(name)}-pagina-${String(i + 1).padStart(3, '0')}.${img.ext || 'jpg'}`, bytes: img.bytes });
    progress(onProgress, i + 1, pageCount, `página ${i + 1}`);
  }
  return { files, pages: pageCount };
}

// Comparar: texto por página, linhas que saíram/entraram. Simples e
// honesto — não é comparação visual de layout, e a tela diz isso.
export function comparePageTexts(pagesA = [], pagesB = []) {
  const total = Math.max(pagesA.length, pagesB.length);
  const pages = [];
  let changed = 0;
  for (let i = 0; i < total; i++) {
    const a = String(pagesA[i] || '').split('\n').map(s => s.trim()).filter(Boolean);
    const b = String(pagesB[i] || '').split('\n').map(s => s.trim()).filter(Boolean);
    const setA = new Map(), setB = new Map();
    a.forEach(l => setA.set(l, (setA.get(l) || 0) + 1));
    b.forEach(l => setB.set(l, (setB.get(l) || 0) + 1));
    const removed = [], added = [];
    for (const [l, n] of setA) for (let k = 0; k < n - (setB.get(l) || 0); k++) removed.push(l);
    for (const [l, n] of setB) for (let k = 0; k < n - (setA.get(l) || 0); k++) added.push(l);
    if (removed.length || added.length) changed++;
    pages.push({ page: i + 1, removed, added, same: !removed.length && !added.length });
  }
  return { pages, changed, total, summary: changed ? `${changed} de ${total} páginas com texto diferente` : 'Texto igual em todas as páginas comparadas' };
}

// Redigir de verdade: página com o termo vira imagem + tarja; a
// página nova não tem texto nenhum para recuperar. findBoxes e
// renderPage são injetados (pdf.js na tela, sintético no teste).
export async function redactPdf(pdfLib, bytes, { terms = [], findBoxes, renderPage, onProgress, signal } = {}) {
  const clean = terms.map(t => String(t).trim()).filter(Boolean);
  if (!clean.length) throw new Error('Escreva o que ocultar, um termo por linha.');
  if (!findBoxes || !renderPage) throw new Error('Busca/renderização não disponível neste aparelho.');
  const src = await loadDoc(pdfLib, bytes);
  const total = src.getPageCount();
  const out = await pdfLib.PDFDocument.create();
  let redactedPages = 0, boxesTotal = 0;
  for (let i = 0; i < total; i++) {
    checkAbort(signal);
    const boxes = await findBoxes(i, clean);
    if (!boxes?.length) {
      await copyInto(pdfLib, src, [i], out);
    } else {
      redactedPages++; boxesTotal += boxes.length;
      const { width, height } = src.getPage(i).getSize();
      const img = await renderPage(i, { quality: 0.9 });
      const embedded = await out.embedJpg(img.bytes);
      const page = out.addPage([width, height]);
      page.drawImage(embedded, { x: 0, y: 0, width, height });
      for (const b of boxes)
        page.drawRectangle({ x: b.x - 2, y: b.y - 2, width: b.width + 4, height: b.height + 4, color: pdfLib.rgb(0, 0, 0) });
    }
    progress(onProgress, i + 1, total, `página ${i + 1}`);
  }
  if (!redactedPages) throw new Error('Nenhum dos termos foi achado no texto do PDF. Nada foi alterado — confira a grafia ou se o PDF é escaneado (sem texto, a busca não acha).');
  return { bytes: await out.save({ useObjectStreams: true }), pages: total, redactedPages, boxes: boxesTotal };
}

// Desbloquear o próprio PDF: a senha é conferida antes (pdf.js na
// tela); só com senha certa as páginas são copiadas sem a trava.
// Proteger com senha ficou fora: pdf-lib não cifra (diário).
export async function unlockOwnPdf(pdfLib, bytes, { password, verifyPassword } = {}) {
  if (!password) throw new Error('Escreva a senha do seu PDF.');
  if (!verifyPassword) throw new Error('Conferência de senha não disponível neste aparelho.');
  const ok = await verifyPassword(bytes, password);
  if (!ok) throw new Error('Senha não confere. Só desbloqueio o PDF de quem tem a senha dele.');
  const src = await loadDoc(pdfLib, bytes, { ignoreEncryption: true });
  const out = await pdfLib.PDFDocument.create();
  await copyInto(pdfLib, src, src.getPageIndices(), out);
  return { bytes: await out.save({ useObjectStreams: true }), pages: src.getPageCount() };
}

export const formatBytes = n => n < 1024 ? `${n} B`
  : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;

// Deixar bem leve: tratamento local neste aparelho (não é a IA quem
// comprime, e o arquivo não sai daqui). Níveis: leve mantém texto
// selecionável; equilibrado/bemleve viram imagem menor, com tons de
// cinza opcional. Antes/depois e o que se perde vão no retorno —
// leve demais borra a arte; a meta é qualidade boa pra ler/imprimir.
export const LIGHTEN_LEVELS = { leve: null, equilibrado: 0.72, bemleve: 0.5 };
export async function lightenPdf(pdfLib, bytes, { level = 'bemleve', grayscale = false, renderPage, onProgress, signal } = {}) {
  const quality = LIGHTEN_LEVELS[level];
  if (!quality || !renderPage) {
    const r = await compressLight(pdfLib, bytes);
    return { ...r, level: 'leve',
      loss: 'texto continua selecionável; ganho pequeno, sem perda de qualidade',
      note: quality && !renderPage ? 'sem renderizador neste aparelho: ficou só o tratamento leve' : '' };
  }
  const r = await compressStrong(pdfLib, bytes, { renderPage, quality, grayscale, onProgress, signal });
  return { ...r, level,
    loss: grayscale
      ? 'página vira imagem em tons de cinza: cor se perde e texto deixa de ser selecionável'
      : 'página vira imagem: texto deixa de ser selecionável e detalhe fino pode borrar',
    note: r.after >= r.before ? 'não diminuiu: este PDF já estava enxuto' : '' };
}
