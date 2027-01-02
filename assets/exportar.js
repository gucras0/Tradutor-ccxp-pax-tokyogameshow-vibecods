// Exportação do documento unificado (layout.js) em qualquer formato:
// PDF fica no renderPdfDocument; aqui DOCX, EPUB, MOBI, HTML, Markdown e TXT,
// sem CDN nova — DOCX/EPUB são ZIP de XML (zip.js); MOBI é PalmDB/MOBI em JS puro.
import { createZip, escreverZipProgressivo } from './zip.js?v=1.2.173';
import { isRtlLanguage, parseInlineRuns, stripInline, normalizePrintOptions, PRINT_OPTION_DEFAULTS, PDF_PROFILES, preflightDocument, bookletImpositionOrder } from './layout.js?v=1.2.173';
import { assertProjectExportAllowed } from './gate.js?v=1.2.173';
import { gerarLatexDocumento } from './latex-export.js?v=1.2.173';
// Opções de impressão do PDF (sangria/marcas/TrimBox/crédito/fonte
// mínima/reflow/margem espelhada) moram no layout.js; re-exportadas
// aqui p/ a UI de exportação montar as opções sem importar dois módulos.
// Padrão seguro: sangria/marcas desligadas, crédito só na pág. de créditos.
export { normalizePrintOptions, PRINT_OPTION_DEFAULTS, PDF_PROFILES, preflightDocument, bookletImpositionOrder };
// Perfis: options.profile = 'digital'|'caseira'|'grafica'|'booklet'
// (opção explícita vence o preset; sem perfil = padrão seguro).
// preflightDocument(doc, options) -> {ok, checks, summary, report}
// p/ mostrar as checagens antes de gerar o PDF.
const dirOf = language => isRtlLanguage(language) ? 'rtl' : 'ltr';
// Retro tickets PDF/MOBI guardado: exportação é estado próprio,
// não defeito de tradução. Pronto sem bytes é falha nomeada.
export function estadoExportacao({ rodando = false, pronto = false,
  bytes = null, erro = null, guardado = false } = {}) {
  if (erro) return 'EXPORT_FAILED';
  if (pronto) return Number(bytes) > 0 ? 'EXPORT_READY' : 'EXPORT_FAILED';
  if (rodando) return 'EXPORT_RUNNING';
  if (guardado) return 'EXPORT_GUARDED';
  return 'EXPORT_PENDING';
}

// LIC-175 (bibliografia aplicada): título de livro não é nome de
// arquivo. "g0-fixture (1).pdf" vazava p/ dc:title, <h1> e capa do
// EPUB/HTML. Tira extensão e sufixo de cópia "(1)"; vazio vira
// título honesto, nunca nome inventado de obra.
export function cleanBookTitle(title = '') {
  const clean = String(title || '').trim()
    .replace(/\.(pdf|epub|mobi|docx|txt|md|html?)$/i, '')
    .replace(/\s*\(\d+\)\s*$/, '').trim();
  return clean || 'Livro traduzido';
}
// UUID v4 de verdade p/ dc:identifier (antes "urn:uuid:tradutor-N"
// não era UUID e leitor estrito pode recusar). Sem crypto, monta
// v4-shaped a partir de hash do título (determinístico, declarado).
export function bookUuid(seed = '') {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* segue */ }
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (const c of String(seed)) { h1 = Math.imul(h1 ^ c.charCodeAt(0), 0x01000193); h2 = Math.imul(h2 + c.charCodeAt(0), 0x85ebca6b); }
  const hex = (n, w) => (n >>> 0).toString(16).padStart(w, '0').slice(-w);
  return `${hex(h1, 8)}-${hex(h2, 4)}-4${hex(h1 ^ h2, 3)}-${'89ab'[Math.abs(h2) % 4]}${hex(h2 ^ 0x9e37, 3)}-${hex(h1, 8)}${hex(h2, 4)}`;
}

export const EXPORT_FORMATS = [
  { id: 'pdf', label: 'PDF (diagramado, para imprimir)', ext: 'pdf', mime: 'application/pdf', external: true }, // pdf renderiza no api.js (exportPdfBook), não aqui
  { id: 'docx', label: 'DOCX (Word)', ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: 'epub', label: 'EPUB (e-reader)', ext: 'epub', mime: 'application/epub+zip' },
  { id: 'mobi', label: 'MOBI (Kindle antigo)', ext: 'mobi', mime: 'application/x-mobipocket-ebook' },
  { id: 'html', label: 'HTML', ext: 'html', mime: 'text/html;charset=utf-8' },
  { id: 'markdown', label: 'Markdown (ZIP por capítulos)', ext: 'zip', mime: 'application/zip' },
  { id: 'txt', label: 'TXT (texto puro)', ext: 'txt', mime: 'text/plain;charset=utf-8' },
  { id: 'latex', label: 'LaTeX ZIP (.tex + imagens)', ext: 'zip', mime: 'application/zip' }
];

// Caractere de controle vindo do PDF (\u0000-\u0008, \u000B, \u000C,
// \u000E-\u001F, \uFFFE/\uFFFF, surrogate solto) é inválido em XML 1.0:
// sem tirar, EPUB/DOCX/NCX/OPF quebram no leitor estrito. Mesmo
// saneamento de diagramas.js/qualidade.js, aqui na saída.
export const escapeXml = text => String(text ?? '').normalize('NFC')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const tableRows = block => (block.rows?.length ? block.rows
  : String(block.text || '').split('\n').filter(Boolean).map(line => line.split(/\s{2,}|\s\|\s/)));
const listItems = block => String(block.text || '').split('\n').filter(Boolean)
  .map(line => line.replace(/^•\s*/, ''));
// **forte**/*leve*/***ambos*** do bloco viram marcação de verdade em
// cada formato (nada de marcador cru vazando no HTML/DOCX/EPUB).
export const inlineHtml = text => parseInlineRuns(text).map(run => {
  const escaped = escapeXml(run.text);
  const styled = run.code ? `<code>${escaped}</code>` : escaped;
  return run.bold && run.italic ? `<strong><em>${styled}</em></strong>`
    : run.bold ? `<strong>${styled}</strong>`
    : run.italic ? `<em>${styled}</em>` : styled;
}).join('');

// ---------- TXT e Markdown a partir do documento ----------
export function exportTxt(doc) {
  const out = [];
  doc.pages.forEach((page, i) => {
    out.push(`--- página ${page.number ?? i + 1} ---`, '');
    for (const block of page.blocks) out.push(stripInline(block.text), '');
    for (const note of page.footerNotes || []) out.push(stripInline(note), '');
  });
  return out.join('\n').trim() + '\n';
}
export function exportMarkdownDoc(doc) {
  const out = [`# ${doc.title || 'Livro traduzido'}`, ''];
  doc.pages.forEach((page, i) => {
    out.push(`<!-- página ${page.number ?? i + 1} -->`, '');
    for (const block of page.blocks) {
      if (block.type === 'heading') out.push(`${'#'.repeat(Math.min(6, (block.level || 1) + 1))} ${block.text}`, '');
      else if (block.type === 'table') {
        const rows = tableRows(block);
        if (rows.length) {
          out.push(`| ${rows[0].join(' | ')} |`, `| ${rows[0].map(() => '---').join(' | ')} |`,
            ...rows.slice(1).map(r => `| ${r.join(' | ')} |`), '');
        }
      } else if (block.type === 'list') out.push(...listItems(block).map(item => `- ${item}`), '');
      else if (block.type === 'box') out.push(...String(block.text).split('\n').map(l => `> ${l}`), '');
      else out.push(block.text, '');
    }
    for (const note of page.footerNotes || []) out.push(note, '');
  });
  return out.join('\n').trim() + '\n';
}

// ---------- HTML ----------
function blockHtml(block, imageSrc) {
  if (block.type === 'heading') {
    const level = Math.min(6, (block.level || 1) + 1);
    return `<h${level} dir="auto">${inlineHtml(block.text)}</h${level}>`;
  }
  if (block.type === 'table') {
    const rows = tableRows(block);
    if (!rows.length) return '';
    const [head, ...body] = rows;
    return `<table><thead><tr>${head.map(c => `<th scope="col" dir="auto">${inlineHtml(c)}</th>`).join('')}</tr></thead>` +
      `<tbody>${body.map(r => `<tr>${r.map(c => `<td dir="auto">${inlineHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  if (block.type === 'list') return `<ul>${listItems(block).map(i => `<li dir="auto">${inlineHtml(i)}</li>`).join('')}</ul>`;
  if (block.type === 'box') return `<aside class="caixa" dir="auto">${inlineHtml(block.text)}</aside>`;
  return `<p dir="auto">${inlineHtml(block.text)}</p>`;
}
export function exportHtml(doc, { language = 'pt-BR' } = {}) {
  const pages = doc.pages.map((page, i) => {
    const images = (page.images || []).filter(img => img.bytes)
      .map(img => `<img ${imageAltAttrs(img, `Arte da página ${page.number ?? i + 1}`)} src="data:image/${img.format === 'png' ? 'png' : 'jpeg'};base64,${bytesToBase64(img.bytes)}">`).join('\n');
    return `<section class="pagina" id="pagina-${page.number ?? i + 1}">\n${images}\n${page.blocks.map(b => blockHtml(b)).join('\n')}${(page.footerNotes || []).map(n => `<footer dir="auto">${inlineHtml(n)}</footer>`).join('')}\n</section>`;
  }).join('\n');
  return `<!doctype html>\n<html lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}" dir="${dirOf(language)}">\n<head>\n<meta charset="utf-8">\n` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${escapeXml(doc.title || 'Livro traduzido')}</title>\n` +
    `<style>body{font-family:Georgia,serif;max-width:46em;margin:auto;padding:1em;line-height:1.5}` +
    `.pagina{border-bottom:1px solid #ccc;padding:1em 0}img{max-width:100%}table{border-collapse:collapse}` +
    `td,th{border:1px solid #999;padding:.3em .6em}.caixa{background:#f4ecd8;padding:.8em;border-radius:.4em}[dir=auto]{unicode-bidi:isolate}</style>\n` +
    `</head>\n<body>\n<h1>${escapeXml(doc.title || 'Livro traduzido')}</h1>\n${pages}\n</body>\n</html>\n`;
}
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
// Alt real quando o documento traz; decorativa é vazia declarada;
// sem descrição, genérico nomeado (nunca fingir descrição boa).
export function imageAltText(image = {}, fallback = '') {
  if (image.decorative) return '';
  return String(image.alt || image.description || image.caption || fallback || '').trim();
}
const imageAltAttrs = (image, fallback) => image?.decorative
  ? 'alt="" role="presentation"'
  : `alt="${escapeXml(imageAltText(image, fallback))}"`;

// ---------- DOCX (ZIP de XML, sem dependência) ----------
const docxRuns = (text, rtl = false) => parseInlineRuns(text).map(run => {
  const rPr = run.bold || run.italic || rtl
    ? `<w:rPr>${run.bold ? '<w:b/>' : ''}${run.italic ? '<w:i/>' : ''}${rtl ? '<w:rtl/>' : ''}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(run.text)}</w:t></w:r>`;
}).join('');
function docxParagraph(text, style, rtl = false) {
  const pPr = style || rtl ? `<w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${rtl ? '<w:bidi/>' : ''}</w:pPr>` : '';
  return `<w:p>${pPr}${docxRuns(text, rtl)}</w:p>`;
}
function docxTable(block, rtl = false) {
  const rows = tableRows(block);
  if (!rows.length) return '';
  const cell = text => `<w:tc>${docxParagraph(text, null, rtl)}</w:tc>`;
  return `<w:tbl><w:tblPr>${rtl ? '<w:bidiVisual/>' : ''}<w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/></w:tblPr>` +
    rows.map(r => `<w:tr>${r.map(cell).join('')}</w:tr>`).join('') + `</w:tbl>`;
}
function docxImage(relId, image, index) {
  const cx = Math.round((image.width || 300) * 12700), cy = Math.round((image.height || 200) * 12700);
  return `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">` +
    `<wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index + 1}" name="Arte ${index + 1}"/>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${index + 1}" name="arte-${index + 1}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
export function exportDocx(doc, { language = 'pt-BR' } = {}) {
  const rtl = isRtlLanguage(language);
  const media = [], rels = [];
  const body = [docxParagraph(doc.title || 'Livro traduzido', 'Title', rtl)];
  let imageIndex = 0;
  for (const page of doc.pages) {
    for (const image of page.images || []) {
      if (!image.bytes) continue;
      const ext = image.format === 'png' ? 'png' : 'jpg';
      const name = `word/media/arte-${++imageIndex}.${ext}`;
      const relId = `rId${imageIndex + 1}`;
      media.push({ name, data: image.bytes });
      rels.push(`<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/arte-${imageIndex}.${ext}"/>`);
      body.push(docxImage(relId, image, imageIndex - 1));
    }
    for (const block of page.blocks) {
      if (block.type === 'heading') body.push(docxParagraph(block.text, `Heading${Math.min(3, block.level || 1)}`, rtl));
      else if (block.type === 'table') body.push(docxTable(block, rtl));
      else if (block.type === 'list') listItems(block).forEach(item => body.push(docxParagraph(item, 'ListBullet', rtl)));
      else body.push(docxParagraph(block.text, null, rtl));
    }
    for (const note of page.footerNotes || []) body.push(docxParagraph(note, null, rtl));
    body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  }
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join('')}` +
    `<w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    ['Title', 'Heading1', 'Heading2', 'Heading3', 'ListBullet'].map(name =>
      `<w:style w:type="paragraph" w:styleId="${name}"><w:name w:val="${name}"/></w:style>`).join('') +
    `<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/></w:style></w:styles>`;
  return createZip([
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: 'word/document.xml', data: documentXml },
    { name: 'word/styles.xml', data: stylesXml },
    { name: 'word/_rels/document.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>` },
    ...media
  ]);
}

// ---------- EPUB (ZIP de XML, mimetype primeiro) ----------
export function exportEpub(doc, { language = 'pt-BR', identifier, author = "Rubik's Cube Human Rights" } = {}) {
  const title = cleanBookTitle(doc.title);
  const id = identifier || `urn:uuid:${bookUuid(title)}`;
  const files = [{ name: 'mimetype', data: 'application/epub+zip' }];
  const manifest = [], spine = [], chapters = [];
  // LIC-175: EPUB diagramado mínimo — CSS próprio (Butterick/Pickering:
  // mancha legível, respiro, título) e página de título limpa.
  files.push({ name: 'OEBPS/estilo.css', data: 'body{font-family:Georgia,serif;font-size:1em;line-height:1.55;margin:5%}h1{font-size:1.6em;line-height:1.25;text-align:center;margin-top:25%}p{margin:0 0 .8em;text-indent:1.2em}p:first-of-type{text-indent:0}.credito{text-align:center;text-indent:0;font-size:.9em}table{border-collapse:collapse}td,th{border:1px solid #999;padding:.3em .6em}img{max-width:100%}[dir=auto]{unicode-bidi:isolate}' });
  manifest.push('<item id="estilo" href="estilo.css" media-type="text/css"/>');
  files.push({ name: 'OEBPS/titulo.xhtml', data: `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}" dir="${dirOf(language)}"><head><title>${escapeXml(title)}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head><body><h1>${escapeXml(title)}</h1><p class="credito">${escapeXml(author)}</p></body></html>` });
  manifest.push('<item id="titulo" href="titulo.xhtml" media-type="application/xhtml+xml"/>');
  spine.push('<itemref idref="titulo"/>');
  let imageIndex = 0, cover = null, coverImage = null, coverId = null;
  doc.pages.forEach((page, i) => {
    const pageName = `pagina-${String(i + 1).padStart(3, '0')}.xhtml`;
    // Ordem do layout: imagem entre paragrafos fica entre eles
    // (posicao y); sem y em nada, ordem antiga imagens->texto.
    const imageEntries = (page.images || []).filter(img => img.bytes).map(img => {
      const ext = img.format === 'png' ? 'png' : 'jpg';
      const name = `images/arte-${++imageIndex}.${ext}`;
      files.push({ name: `OEBPS/${name}`, data: img.bytes });
      const isCover = !cover && i === 0 && !img.decorative;
      if (isCover) { cover = name; coverImage = img; coverId = `arte-${imageIndex}`; }
      manifest.push(`<item id="arte-${imageIndex}" href="${name}" media-type="image/${ext === 'png' ? 'png' : 'jpeg'}"${isCover ? ' properties="cover-image"' : ''}/>`);
      return { y: Number.isFinite(img.y) ? img.y : null,
        html: isCover ? '' : `<p><img ${imageAltAttrs(img, `Arte da página ${page.number ?? i + 1}`)} src="${name}"/></p>` };
    });
    let headingIndex = 0;
    const blockEntries = page.blocks.map(b => {
      const html = blockHtml(b);
      if (b.type === 'heading') {
        const anchor = `cap-${i + 1}-${++headingIndex}`;
        chapters.push({ href: `${pageName}#${anchor}`, label: stripInline(b.text).trim() || `Página ${page.number ?? i + 1}` });
        return { y: Number.isFinite(b.y) ? b.y : null,
          html: html.replace(/^(<h\d)/, `$1 id="${anchor}"`) };
      }
      return { y: Number.isFinite(b.y) ? b.y : null, html };
    });
    const comY = [...imageEntries, ...blockEntries]
      .some(e => e.y !== null && e.html);
    const corpo = (comY
      ? [...imageEntries.map((e, k) => ({ ...e, ordem: k })),
         ...blockEntries.map((e, k) => ({ ...e, ordem: 1000 + k }))]
          .sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || a.ordem - b.ordem)
      : [...imageEntries, ...blockEntries])
      .map(e => e.html).filter(Boolean).join('\n');
    const content = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}" dir="${dirOf(language)}">` +
      `<head><title>Página ${page.number ?? i + 1}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head><body><span epub:type="pagebreak" role="doc-pagebreak" aria-label="${page.number ?? i + 1}" title="${page.number ?? i + 1}"></span>${corpo}${(page.footerNotes || []).map(n => `<footer>${inlineHtml(n)}</footer>`).join('')}</body></html>`;
    files.push({ name: `OEBPS/${pageName}`, data: content });
    manifest.push(`<item id="pagina-${i + 1}" href="${pageName}" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="pagina-${i + 1}"/>`);
  });
  if (cover) {
    files.push({ name: 'OEBPS/capa.xhtml', data: `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}" dir="${dirOf(language)}"><head><title>Capa</title></head><body><p><img ${imageAltAttrs(coverImage, `Capa de ${title}`)} src="${cover}"/></p></body></html>` });
    manifest.unshift('<item id="capa" href="capa.xhtml" media-type="application/xhtml+xml"/>');
    spine.unshift('<itemref idref="capa"/>');
  }
  const toc = chapters.length ? chapters
    : doc.pages.map((page, i) => ({ href: `pagina-${String(i + 1).padStart(3, '0')}.xhtml`, label: `Página ${page.number ?? i + 1}` }));
  const firstPageHref = `pagina-${String(1).padStart(3, '0')}.xhtml`;
  const nav = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeXml(language)}" xml:lang="${escapeXml(language)}" dir="${dirOf(language)}">` +
    `<head><title>Sumário</title></head><body><nav epub:type="toc" id="toc"><ol>` +
    toc.map(c => `<li><a href="${c.href}">${escapeXml(c.label)}</a></li>`).join('') +
    `</ol></nav><nav epub:type="landmarks"><ol>` +
    `<li><a epub:type="toc" href="nav.xhtml#toc">Sumário</a></li>` +
    (doc.pages.length ? `<li><a epub:type="bodymatter" href="${firstPageHref}">Início do livro</a></li>` : '') +
    `</ol></nav>` +
    (doc.pages.length > 1 ? `<nav epub:type="page-list"><ol>` +
      doc.pages.map((page, i) => `<li><a href="pagina-${String(i + 1).padStart(3, '0')}.xhtml">${escapeXml(String(page.number ?? i + 1))}</a></li>`).join('') +
      `</ol></nav>` : '') +
    `</body></html>`;
  files.push({ name: 'OEBPS/nav.xhtml', data: nav });
  manifest.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
  // toc.ncx (EPUB 2) junto do nav (EPUB 3): leitor antigo acha o sumário.
  const ncx = `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">` +
    `<head><meta name="dtb:uid" content="${escapeXml(id)}"/></head><docTitle><text>${escapeXml(title)}</text></docTitle><navMap>` +
    toc.map((c, i) => `<navPoint id="np-${i + 1}" playOrder="${i + 1}"><navLabel><text>${escapeXml(c.label)}</text></navLabel><content src="${c.href}"/></navPoint>`).join('') +
    `</navMap></ncx>`;
  files.push({ name: 'OEBPS/toc.ncx', data: ncx });
  manifest.push('<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>');
  // EPUB Accessibility 1.1: metadados de descoberta obrigatórios.
  // Declara só o que este arquivo tem; imagem ganha alt genérico,
  // não descrição significativa garantida, e nenhuma conformidade
  // WCAG é declarada sem auditoria própria.
  const allImages = doc.pages.flatMap(page => (page.images || [])
    .filter(img => img.bytes));
  const hasImages = allImages.length > 0;
  const meaningfulAlt = hasImages && allImages.every(img =>
    img.decorative || imageAltText(img));
  const hasHeadings = doc.pages.some(page => (page.blocks || [])
    .some(block => block.type === 'heading'));
  const a11ySummary = meaningfulAlt
    ? 'Publicação refluível com sumário, ordem de leitura e texto alternativo fornecido para as imagens não decorativas. Sem áudio, vídeo ou conteúdo piscante gerado.'
    : hasImages
    ? 'Publicação refluível com sumário e ordem de leitura. As imagens têm texto alternativo genérico; descrições significativas das imagens não são garantidas. Sem áudio, vídeo ou conteúdo piscante gerado.'
    : 'Publicação refluível só de texto, com sumário e ordem de leitura. Sem imagens, áudio, vídeo ou conteúdo piscante gerado.';
  const a11yMeta =
    '<meta property="schema:accessMode">textual</meta>' +
    (hasImages ? '<meta property="schema:accessMode">visual</meta>' : '') +
    ((!hasImages || meaningfulAlt) ? '<meta property="schema:accessModeSufficient">textual</meta>' : '') +
    (meaningfulAlt ? '<meta property="schema:accessibilityFeature">alternativeText</meta>' : '') +
    '<meta property="schema:accessibilityFeature">tableOfContents</meta>' +
    '<meta property="schema:accessibilityFeature">readingOrder</meta>' +
    (hasHeadings ? '<meta property="schema:accessibilityFeature">structuralNavigation</meta>' : '') +
    '<meta property="schema:accessibilityFeature">displayTransformability</meta>' +
    '<meta property="schema:accessibilityHazard">none</meta>' +
    `<meta property="schema:accessibilitySummary">${escapeXml(a11ySummary)}</meta>`;
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">` +
    `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">${escapeXml(id)}</dc:identifier>` +
    `<dc:title>${escapeXml(title)}</dc:title><dc:creator>${escapeXml(author)}</dc:creator>` +
    `<dc:language>${escapeXml(language)}</dc:language>` +
    (cover ? `<meta name="cover" content="${coverId}"/>` : '') + a11yMeta +
    `<meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta></metadata>` +
    `<manifest>${manifest.join('')}</manifest><spine toc="ncx" page-progression-direction="${dirOf(language)}">${spine.join('')}</spine></package>`;
  files.push({ name: 'META-INF/container.xml', data: `<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>` });
  files.push({ name: 'OEBPS/content.opf', data: opf });
  return createZip(files);
}

// ---------- MOBI (PalmDB + PalmDOC/MOBI + EXTH, JS puro) ----------
// Formato legado: Kindle atual prefere EPUB; MOBI serve para aparelhos antigos.
// Texto HTML UTF-8 em blocos de 4096 bytes (descomprimidos) com compressão
// PalmDOC (tipo 2, o que calibre/KindleGen gravam) e trailing multibyte
// (extraDataFlags bit 0) quando um caractere UTF-8 cruza o bloco.
// Falha de campo 08/12/2026: campos da cauda do cabeçalho MOBI estavam
// deslocados 12 bytes (firstContent=0, FCIS apontando pro texto,
// FLIS=0xFFFFFFFF) e o leitor deu "erro de decodificação". Offsets abaixo
// são relativos ao início do cabeçalho MOBI (registro 0 + 16), conferidos
// contra MobileRead Wiki/KindleUnpack: firstContent 176, FCIS 184, FLIS 192,
// extraDataFlags 226 (uint16), NCX 228.
function mobiImages(doc) {
  const images = [];
  for (const page of doc.pages) for (const img of page.images || []) {
    if (img.bytes?.length) images.push(img.bytes);
  }
  return images;
}
// Capa é a 1ª imagem não decorativa DA PRIMEIRA PÁGINA (mesma
// régua do EPUB). Arte de página interna não vira capa; sem
// imagem na página 1, o MOBI sai sem capa em vez de inventar uma.
export function mobiCoverIndex(doc) {
  let index = 0;
  for (const [i, page] of (doc.pages || []).entries())
    for (const img of page.images || []) {
      if (!img.bytes?.length) continue;
      if (i === 0 && !img.decorative) return index;
      index++;
    }
  return -1;
}
const MOBI_LANGUAGE_CODES = {
  'português brasileiro': 'pt-BR', 'portugues brasileiro': 'pt-BR',
  guarani: 'gn', 'inglês': 'en', ingles: 'en', espanhol: 'es',
  'japonês': 'ja', japones: 'ja', hebraico: 'he', 'alemão': 'de',
  alemao: 'de', 'francês': 'fr', frances: 'fr', italiano: 'it',
  russo: 'ru', 'chinês': 'zh', chines: 'zh', coreano: 'ko',
  'árabe': 'ar', arabe: 'ar', tupi: 'tup', urdu: 'ur', pashto: 'ps',
  sindhi: 'sd', panjabi: 'pa', punjabi: 'pa', saraiki: 'skr',
  brahui: 'brh', hindko: 'hnd', khowar: 'khw', balti: 'bft', shina: 'scl'
};
export function mobiLanguageCode(language = 'pt-BR') {
  const raw = String(language || '').trim();
  const mapped = MOBI_LANGUAGE_CODES[raw.toLowerCase()];
  if (mapped) return mapped;
  return /^[a-z]{2,3}(?:-[A-Za-z]{2})?$/.test(raw) ? raw : 'und';
}
const MOBI_LOCALES = { 'pt-BR': 0x0416, pt: 0x0816, en: 0x0409,
  es: 0x0C0A, gn: 0x0474, he: 0x040D, ja: 0x0411, de: 0x0407,
  fr: 0x040C, it: 0x0410, ru: 0x0419, zh: 0x0804, ko: 0x0412,
  ar: 0x0401, ur: 0x0420, ps: 0x0463, sd: 0x0459, pa: 0x0446 };
// Spike MOBI (Qwen 16/12/2026): guide + sumário visível com
// filepos em bytes do HTML descomprimido. Placeholder de largura
// fixa: trocar pelo offset não desloca os demais. Kindle real
// continua sendo a prova que fecha; isto é estrutura conferível.
export function mobiHtml(doc, title = cleanBookTitle(doc.title)) {
  const encoder = new TextEncoder();
  const chapters = [];
  doc.pages.forEach((page, i) => {
    for (const block of page.blocks || [])
      if (block.type === 'heading')
        chapters.push({ label: stripInline(block.text).trim() ||
          `Página ${page.number ?? i + 1}` });
  });
  const entries = chapters.length ? chapters
    : doc.pages.map((page, i) => ({ label: `Página ${page.number ?? i + 1}` }));
  const placeholder = 'filepos="0000000000"';
  const head = `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">` +
    `<title>${escapeXml(title)}</title>` +
    `<guide><reference type="toc" title="Sumário" ${placeholder}/></guide></head>`;
  const opening = `<body><h1>${escapeXml(title)}</h1>\n`;
  const toc = `<a name="toc"></a><h2>Sumário</h2>\n` +
    entries.map(entry =>
      `<p><a ${placeholder}>${escapeXml(entry.label)}</a></p>`).join('\n') +
    '\n<mbp:pagebreak/>\n';
  // MOBI é HTML antigo: &apos; pode sair literal no Kindle.
  // Troca antes de contar bytes, senão filepos desloca.
  const cleanPiece = piece => piece.replace(/&apos;/g, "'");
  const pieces = [cleanPiece(head), cleanPiece(opening)];
  let byteLength = pieces.reduce((n, piece) => n + encoder.encode(piece).length, 0);
  const tocOffset = byteLength;
  pieces.push(cleanPiece(toc));
  byteLength += encoder.encode(cleanPiece(toc)).length;
  const entryOffsets = [];
  const push = rawPiece => {
    const piece = cleanPiece(rawPiece);
    pieces.push(piece);
    byteLength += encoder.encode(piece).length;
  };
  let imageIndex = 0, chapterIndex = 0;
  doc.pages.forEach((page, i) => {
    if (i) push('<mbp:pagebreak/>\n');
    if (!chapters.length) entryOffsets.push(byteLength);
    push(`<a name="pagina-${page.number ?? i + 1}"></a>`); // v491: pagina original sempre alcancavel
    for (const img of page.images || []) {
      if (!img.bytes?.length) continue;
      push(`<p><img recindex="${String(++imageIndex).padStart(5, '0')}" ` +
        `${imageAltAttrs(img, `Arte da página ${page.number ?? i + 1}`)}/></p>\n`);
    }
    for (const block of page.blocks || []) {
      if (block.type === 'heading' && chapters.length) {
        entryOffsets.push(byteLength);
        push(`<a name="cap-${++chapterIndex}"></a>`);
      }
      push(blockHtml(block) + '\n');
    }
    for (const note of page.footerNotes || [])
      push(`<p>${inlineHtml(note)}</p>\n`);
  });
  push('</body></html>');
  const offsets = [tocOffset, ...entryOffsets];
  let next = 0;
  const html = pieces.join('').replace(/filepos="0000000000"/g, () =>
    `filepos="${String(offsets[next++] ?? tocOffset).padStart(10, '0')}"`);
  // Entradas do índice nativo (NCX/INDX): mesmo offset em bytes do
  // filepos, comprimento até a próxima entrada (ou fim do HTML).
  const ncxEntries = entries.map((entry, i) => ({
    label: entry.label, offset: entryOffsets[i],
    length: (entryOffsets[i + 1] ?? byteLength) - entryOffsets[i],
  })).filter(entry => entry.length > 0);
  return { html, ncxEntries };
}
// NCX nativo do MOBI (Qwen 16/12/2026): índice INDX plano de
// capítulos — meta INDX (TAGX tags 1 offset, 2 comprimento,
// 3 rótulo CNCX, 4 profundidade), registros INDX de entradas e
// CNCX com os rótulos. Fatos do formato conferidos na
// documentação pública do MOBI/INDX; código original daqui.
// Sem TBS (trailing byte sequence de progresso): extraDataFlags
// continua só multibyte. Kindle real segue sendo a prova que
// fecha — isto é estrutura decodificável, não campo provado.
function mobiVwi(value) {
  const groups = [];
  let v = value >>> 0;
  do { groups.push(v & 0x7F); v >>>= 7; } while (v);
  groups.reverse();
  groups[groups.length - 1] |= 0x80; // terminador no último byte
  return groups;
}
const align4 = bytes => {
  const pad = (4 - (bytes.length % 4)) % 4;
  if (!pad) return bytes;
  const out = new Uint8Array(bytes.length + pad);
  out.set(bytes); return out;
};
function mobiNcxRecords(entries, locale) {
  const encoder = new TextEncoder();
  if (!entries.length) return [];
  // CNCX: vwi(comprimento)+UTF-8 por rótulo; registro fecha em
  // 0xFBF8 com zeros e o offset vira registro*0x10000+posição.
  const CNCX_CAP = 0xFBF8;
  const cncxRecords = [];
  let cncx = [];
  const labelOffsets = entries.map(entry => {
    const label = encoder.encode(String(entry.label || '').trim()
      .slice(0, 200) || 'Página');
    const encoded = [...mobiVwi(label.length), ...label];
    if (cncx.length && CNCX_CAP - cncx.length < encoded.length) {
      while (cncx.length < CNCX_CAP) cncx.push(0);
      cncxRecords.push(new Uint8Array(cncx)); cncx = [];
    }
    const offset = cncxRecords.length * 0x10000 + cncx.length;
    cncx.push(...encoded);
    return offset;
  });
  cncxRecords.push(align4(new Uint8Array(cncx)));
  // Entradas: chave "%04X", controle 0x0F (tags 1-4 presentes),
  // vwi offset/comprimento/rótulo/profundidade 0. Registro de
  // entradas fecha antes de o offset IDXT (uint16) estourar.
  const chunks = [];
  let chunk = [], chunkBytes = 0;
  entries.forEach((entry, i) => {
    const key = encoder.encode(i.toString(16).toUpperCase().padStart(4, '0'));
    const bytes = [key.length, ...key, 0x0F,
      ...mobiVwi(entry.offset), ...mobiVwi(entry.length),
      ...mobiVwi(labelOffsets[i]), ...mobiVwi(0)];
    if (chunk.length && chunkBytes + bytes.length > 60000) {
      chunks.push(chunk); chunk = []; chunkBytes = 0;
    }
    chunk.push({ key, bytes }); chunkBytes += bytes.length;
  });
  if (chunk.length) chunks.push(chunk);
  const header = (type, idxtOffset, idxtCount) => {
    const h = new Uint8Array(0xC0), hv = new DataView(h.buffer);
    h.set(encoder.encode('INDX'), 0);
    hv.setUint32(4, 0xC0); hv.setUint32(12, type);
    hv.setUint32(20, idxtOffset); hv.setUint32(24, idxtCount);
    return h;
  };
  const dataRecords = chunks.map(list => {
    const body = align4(new Uint8Array(list.flatMap(x => x.bytes)));
    const idxt = new Uint8Array(4 + list.length * 2);
    const iv = new DataView(idxt.buffer);
    idxt.set(encoder.encode('IDXT'), 0);
    let pos = 0xC0;
    list.forEach((x, i) => { iv.setUint16(4 + i * 2, pos); pos += x.bytes.length; });
    const record = new Uint8Array(0xC0 + body.length + align4(idxt).length);
    record.set(header(1, 0xC0 + body.length, list.length), 0);
    const hv = new DataView(record.buffer);
    hv.setUint32(28, 0xFFFFFFFF); hv.setUint32(32, 0xFFFFFFFF);
    record.set(body, 0xC0); record.set(align4(idxt), 0xC0 + body.length);
    return record;
  });
  // Meta: TAGX plano + resumo (última chave de cada registro +
  // contagem acumulada) + IDXT apontando cada resumo.
  const tagxBody = [0, 0, 0, 1,
    1, 1, 0x01, 0, 2, 1, 0x02, 0, 3, 1, 0x04, 0, 4, 1, 0x08, 0,
    0, 0, 0, 1];
  const tagx = new Uint8Array(8 + tagxBody.length);
  tagx.set(encoder.encode('TAGX'), 0);
  new DataView(tagx.buffer).setUint32(4, tagx.length);
  tagx.set(tagxBody, 8);
  let cumulative = 0;
  const summaries = chunks.map(list => {
    cumulative += list.length;
    const key = list[list.length - 1].key;
    return [key.length, ...key, (cumulative >> 8) & 0xFF, cumulative & 0xFF];
  });
  const summaryBytes = align4(new Uint8Array(summaries.flat()));
  const metaIdxt = new Uint8Array(4 + summaries.length * 2);
  metaIdxt.set(encoder.encode('IDXT'), 0);
  const mv = new DataView(metaIdxt.buffer);
  let summaryPos = 0xC0 + tagx.length;
  summaries.forEach((s, i) => {
    mv.setUint16(4 + i * 2, summaryPos); summaryPos += s.length;
  });
  const meta = new Uint8Array(0xC0 + tagx.length + summaryBytes.length +
    align4(metaIdxt).length);
  meta.set(header(0, 0xC0 + tagx.length + summaryBytes.length,
    chunks.length), 0);
  const hv = new DataView(meta.buffer);
  hv.setUint32(16, 6); // generator id, como os escritores conhecidos
  hv.setUint32(28, 65001); // UTF-8
  hv.setUint32(32, locale || 0);
  hv.setUint32(36, entries.length); // total de entradas
  hv.setUint32(52, cncxRecords.length); // registros CNCX
  hv.setUint32(180, 0xC0); // offset do TAGX
  meta.set(tagx, 0xC0);
  meta.set(summaryBytes, 0xC0 + tagx.length);
  meta.set(align4(metaIdxt), 0xC0 + tagx.length + summaryBytes.length);
  return [meta, ...dataRecords, ...cncxRecords];
}
// PalmDOC LZ77: literal 0x00/0x09-0x7F; 0x01-0x08 = corrida de literais;
// 0x80-0xBF = par distância/comprimento; 0xC0-0xFF = espaço + caractere.
export function palmdocCompress(block) {
  const out = [];
  let literal = [];
  const flush = () => {
    for (let i = 0; i < literal.length; i += 8) {
      const run = literal.slice(i, i + 8);
      out.push(run.length, ...run);
    }
    literal = [];
  };
  // LIC-285 (tickets "gerando MOBI"): busca de match era O(n²) por
  // bloco — livro de 301 páginas congelava o celular por minutos.
  // Índice hash dos trigramas já vistos (cadeia curta, distância
  // PalmDOC ≤2047): mesmo formato, tempo quase linear.
  // Cadeia ligada em arrays tipados: Map + splice por posicao ainda
  // pesava no livro grande e estourava o teto do teste no CI.
  const head = new Int32Array(32768).fill(-1);
  const prev = new Int32Array(block.length).fill(-1);
  const hashAt = p => ((block[p] << 10) ^ (block[p + 1] << 5) ^ block[p + 2]) & 32767;
  const remember = p => {
    if (p + 2 >= block.length) return;
    const h = hashAt(p);
    prev[p] = head[h];
    head[h] = p;
  };
  let i = 0;
  while (i < block.length) {
    let bestLen = 0, bestDist = 0;
    const maxLen = Math.min(10, block.length - i);
    if (maxLen >= 3) {
      let candidates = 0;
      for (let j = head[hashAt(i)]; j >= 0 && candidates < 16; j = prev[j], candidates++) {
        if (i - j > 2047) break;
        if (block[j] !== block[i] || block[j + 1] !== block[i + 1] || block[j + 2] !== block[i + 2]) continue;
        let len = 3;
        while (len < maxLen && block[j + len] === block[i + len]) len++;
        if (len > bestLen) { bestLen = len; bestDist = i - j; if (len === maxLen) break; }
      }
    }
    const advance = n => { for (let p = i; p < i + n; p++) remember(p); i += n; };
    if (bestLen >= 3) {
      flush();
      const value = (bestDist << 3) | (bestLen - 3);
      out.push(0x80 | (value >> 8), value & 0xFF);
      advance(bestLen);
    } else if (block[i] === 0x20 && i + 1 < block.length && block[i + 1] >= 0x40 && block[i + 1] <= 0x7F) {
      flush();
      out.push(block[i + 1] | 0x80);
      advance(2);
    } else if (block[i] === 0 || (block[i] >= 0x09 && block[i] <= 0x7F)) {
      flush();
      out.push(block[i]);
      advance(1);
    } else {
      literal.push(block[i]);
      advance(1);
      if (literal.length === 8) flush();
    }
  }
  flush();
  return new Uint8Array(out);
}
export function exportMobi(doc, { author = "Rubik's Cube Human Rights",
  language = 'pt-BR' } = {}) {
  const encoder = new TextEncoder();
  const title = cleanBookTitle(doc.title);
  const languageCode = mobiLanguageCode(language);
  // Encode por página e concatena bytes: não guarda string do livro
  // inteiro + cópia em bytes ao mesmo tempo (RAM no Android).
  // sem segurar HTML inteiro + chunks + bytes ao mesmo tempo:
  // codifica página a página direto no buffer final dimensionado
  // por estimativa e aparado no fim.
  const { html, ncxEntries } = mobiHtml(doc, title);
  const text = encoder.encode(html);
  const RECORD_SIZE = 4096;
  const textRecords = [];
  for (let i = 0; i < text.length; i += RECORD_SIZE) {
    const block = text.subarray(i, i + RECORD_SIZE);
    // Trailing multibyte: bytes que completam o caractere UTF-8 cortado
    // na fronteira do bloco + byte de contagem (0 quando não corta).
    let overlap = [];
    if (i + RECORD_SIZE < text.length) {
      let j = i + RECORD_SIZE;
      while (j < text.length && (text[j] & 0xC0) === 0x80 && overlap.length < 3) overlap.push(text[j++]);
      // Só é overlap se o bloco termina no meio de um caractere.
      let k = i + RECORD_SIZE - 1, cont = 0;
      while (k >= i && (text[k] & 0xC0) === 0x80) { cont++; k--; }
      const lead = k >= i ? text[k] : 0;
      const need = lead >= 0xF0 ? 3 : lead >= 0xE0 ? 2 : lead >= 0xC0 ? 1 : 0;
      if (cont >= need) overlap = [];
    }
    const compressed = palmdocCompress(block);
    const record = new Uint8Array(compressed.length + overlap.length + 1);
    record.set(compressed); record.set(overlap, compressed.length);
    record[record.length - 1] = overlap.length;
    textRecords.push(record);
  }
  if (!textRecords.length) textRecords.push(new Uint8Array([0]));
  const images = mobiImages(doc);
  const firstImageIndex = textRecords.length + 1;
  // NCX/INDX depois das imagens, antes de FLIS/FCIS/EOF.
  const ncxRecords = mobiNcxRecords(ncxEntries,
    MOBI_LOCALES[languageCode] || 0);
  const ncxIndex = ncxRecords.length
    ? firstImageIndex + images.length : 0xFFFFFFFF;
  const flisIndex = firstImageIndex + images.length + ncxRecords.length;
  const fcisIndex = flisIndex + 1;
  const lastContent = ncxRecords.length
    ? ncxIndex + ncxRecords.length - 1
    : images.length ? firstImageIndex + images.length - 1
    : textRecords.length;

  // EXTH: autor (100), título (503), cdetype (501) e idioma
  // (524), registros alinhados a 4 bytes.
  const exthRecords = [[100, author], [503, title], [501, 'EBOK'],
    [524, languageCode]].map(([type, value]) => {
    const data = encoder.encode(value);
    const length = 8 + data.length, padded = Math.ceil(length / 4) * 4;
    const record = new Uint8Array(padded), view = new DataView(record.buffer);
    view.setUint32(0, type); view.setUint32(4, padded); record.set(data, 8); // length inclui padding (parser real exige)
    return record;
  });
  const coverIndex = mobiCoverIndex(doc);
  if (coverIndex >= 0) for (const type of [201, 202]) {
    const record = new Uint8Array(12), view = new DataView(record.buffer);
    view.setUint32(0, type); view.setUint32(4, 12); view.setUint32(8, coverIndex);
    exthRecords.push(record);
  }
  const exthLength = 12 + exthRecords.reduce((n, r) => n + r.length, 0);
  const MOBI_LENGTH = 232;
  const fullName = encoder.encode(title);
  // Nome completo + 2 bytes nulos, registro 0 alinhado a 4 bytes.
  const record0Length = Math.ceil((16 + MOBI_LENGTH + exthLength + fullName.length + 2) / 4) * 4;
  const record0 = new Uint8Array(record0Length);
  const v = new DataView(record0.buffer);
  // PalmDOC header (16 bytes): compressão 2 = PalmDOC.
  v.setUint16(0, 2); v.setUint32(4, text.length);
  v.setUint16(8, textRecords.length); v.setUint16(10, RECORD_SIZE);
  // MOBI header (offsets relativos ao 'MOBI').
  const m = 16;
  record0.set(encoder.encode('MOBI'), m);
  v.setUint32(m + 4, MOBI_LENGTH); v.setUint32(m + 8, 2); // tipo livro
  v.setUint32(m + 12, 65001); // UTF-8
  v.setUint32(m + 16, 0x54524144); // uid 'TRAD'
  v.setUint32(m + 20, 6); // versão do arquivo
  for (const off of [24, 28, 32, 36, 40, 44, 48, 52, 56, 60]) v.setUint32(m + off, 0xFFFFFFFF);
  v.setUint32(m + 64, firstImageIndex); // primeiro registro não-livro (após o texto)
  v.setUint32(m + 68, 16 + MOBI_LENGTH + exthLength); // offset do nome completo
  v.setUint32(m + 72, fullName.length);
  v.setUint32(m + 76, MOBI_LOCALES[languageCode] || 0); // locale, 0 = desconhecido
  v.setUint32(m + 88, 6); // versão mínima
  v.setUint32(m + 92, images.length ? firstImageIndex : 0xFFFFFFFF); // 1º registro de imagem
  v.setUint32(m + 112, 0x40); // EXTH presente
  v.setUint32(m + 148, 0xFFFFFFFF); // desconhecido (0xA4 do registro)
  v.setUint32(m + 152, 0xFFFFFFFF); // DRM offset: sem DRM
  v.setUint32(m + 156, 0xFFFFFFFF); // DRM count: sem DRM
  // 160 DRM size, 164 DRM flags, 168/172 desconhecidos: 0.
  v.setUint16(m + 176, 1); v.setUint16(m + 178, lastContent);
  v.setUint32(m + 180, 1);
  v.setUint32(m + 184, fcisIndex); v.setUint32(m + 188, 1);
  v.setUint32(m + 192, flisIndex); v.setUint32(m + 196, 1);
  // 200/204 desconhecidos: 0.
  v.setUint32(m + 208, 0xFFFFFFFF); // SRCS: nenhum
  // 212 SRCS count: 0.
  v.setUint32(m + 216, 0xFFFFFFFF); v.setUint32(m + 220, 0xFFFFFFFF);
  v.setUint16(m + 226, 1); // extraDataFlags: trailing multibyte em cada bloco
  v.setUint32(m + 228, ncxIndex); // NCX/INDX: meta, ou nenhum
  // EXTH header + registros, depois o nome completo.
  const e = 16 + MOBI_LENGTH;
  record0.set(encoder.encode('EXTH'), e);
  v.setUint32(e + 4, exthLength); v.setUint32(e + 8, exthRecords.length);
  let pos = e + 12;
  for (const record of exthRecords) { record0.set(record, pos); pos += record.length; }
  record0.set(fullName, pos);

  // FLIS (36 bytes) e FCIS (44 bytes) nos valores fixos da especificação,
  // nessa ordem, depois o EOF — como o Mobipocket Creator encerra.
  const flis = new Uint8Array(36), lv = new DataView(flis.buffer);
  flis.set(encoder.encode('FLIS')); lv.setUint32(4, 8); lv.setUint16(8, 65);
  lv.setUint32(16, 0xFFFFFFFF); lv.setUint16(20, 1); lv.setUint16(22, 3);
  lv.setUint32(24, 3); lv.setUint32(28, 1); lv.setUint32(32, 0xFFFFFFFF);
  const fcis = new Uint8Array(44), fv = new DataView(fcis.buffer);
  fcis.set(encoder.encode('FCIS')); fv.setUint32(4, 20); fv.setUint32(8, 16);
  fv.setUint32(12, 1); fv.setUint32(20, text.length);
  fv.setUint32(28, 32); fv.setUint32(32, 8);
  fv.setUint16(36, 1); fv.setUint16(38, 1);
  const records = [record0, ...textRecords, ...images, ...ncxRecords,
    flis, fcis, new Uint8Array([0xE9, 0x8E, 0x0D, 0x0A])]; // EOF

  // PalmDB header (78 bytes) + tabela de registros + gap de 2 bytes.
  const headerLength = 78 + records.length * 8 + 2;
  const total = headerLength + records.reduce((n, r) => n + r.length, 0);
  const out = new Uint8Array(total), ov = new DataView(out.buffer);
  const asciiName = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '').trim();
  const name = encoder.encode(asciiName || 'Livro traduzido').subarray(0, 31);
  out.set(name, 0);
  const macTime = Math.floor(Date.now() / 1000) + 2082844800; // época 1904
  ov.setUint32(36, macTime); ov.setUint32(40, macTime);
  out.set(encoder.encode('BOOK'), 60); out.set(encoder.encode('MOBI'), 64);
  ov.setUint16(76, records.length);
  let offset = headerLength;
  records.forEach((record, i) => {
    ov.setUint32(78 + i * 8, offset);
    ov.setUint32(78 + i * 8 + 4, i); // atributos 0 + uid sequencial
    out.set(record, offset); offset += record.length;
  });
  return out;
}

// Um formato -> {name, data, mime}. PDF e Markdown ZIP têm caminho próprio
// no api.js (renderPdfDocument / exportMarkdownZip); aqui os demais.
export function exportDocument(doc, format, options = {}) {
  const meta0 = EXPORT_FORMATS.find(f => f.id === format);
  if (!meta0) throw new Error(`Formato desconhecido: ${format}`);
  if (meta0.external) throw new Error(`Formato ${format} não sai daqui: PDF é renderizado pelo api.js (exportPdfBook/exportBookFormats), com diagramação página por página.`);
  // LIC-102/117: veredito, verifyFix, preflight e parte não
  // avaliada barram todo formato aqui, não só o PDF. Diagnóstico
  // separado só com diagnostic:true explícito.
  assertProjectExportAllowed({ parts: options.parts || doc?.parts || [],
    targetLanguage: options.targetLanguage || options.language || doc?.targetLanguage || '',
    sourceLanguage: options.sourceLanguage || doc?.sourceLanguage || '',
    gateRecords: options.gateRecords || doc?.gateRecords,
    suspectParts: options.suspectParts || doc?.suspectParts,
    pendingRepair: options.pendingRepair || doc?.pendingRepair,
    verifyFix: options.verifyFix ?? doc?.verifyFix,
    preflight: options.preflight ?? doc?.preflight,
    totalParts: options.totalParts || doc?.totalParts },
  { diagnostic: !!options.diagnostic });
  const base = options.baseName || 'livro-traduzido';
  const meta = EXPORT_FORMATS.find(f => f.id === format);
  if (!meta) throw new Error(`Formato desconhecido: ${format}`);
  const encoder = new TextEncoder();
  const data = format === 'docx' ? exportDocx(doc, options)
    : format === 'epub' ? exportEpub(doc, options)
    : format === 'mobi' ? exportMobi(doc, options)
    : format === 'html' ? encoder.encode(exportHtml(doc, options))
    : format === 'txt' ? encoder.encode(exportTxt(doc))
    // Grok-06: catálogo promete Markdown ZIP; aqui sai ZIP de
    // verdade (antes saía .md solto com mime de ZIP).
    : format === 'latex' ? createZip([{ name: 'main.tex', data: gerarLatexDocumento(doc, options) },
        ...(doc.pages || []).flatMap((page, pi) => (page.images || []).filter(img => img.bytes)
          .map((img, ii) => ({ name: `imagens/pagina-${pi + 1}-${ii + 1}.${img.format === 'png' ? 'png' : 'jpg'}`, data: img.bytes })))])
    : format === 'markdown' ? createZip([{ name: `${base}.md`,
        data: exportMarkdownDoc(doc) }])
    : null;
  if (!data) throw new Error(`Formato ${format} não sai daqui: PDF é renderizado pelo api.js (exportPdfBook/exportBookFormats), com diagramação página por página.`);
  return { name: `${base}.${meta.ext}`, data, mime: meta.mime, bytes: data.length,
    estado: estadoExportacao({ pronto: true, bytes: data.length }) };
}


// Exportacao progressiva 600 paginas: pagina entra, escreve no
// sink (OPFS quando houver), pagina solta. CBZ e ZIP store; PDF e
// objetos por pagina com xref no fim, sem montar livro na memoria.
// Sink sem OPFS: quem chama passa writable/coletor; sem sink, erro
// nomeado (nunca cai silencioso para montar tudo na RAM).
export async function abrirSinkOpfs(nome, { dir = null } = {}) {
  const root = dir || await globalThis.navigator?.storage?.getDirectory?.()
    .catch(() => null);
  if (!root?.getFileHandle)
    throw Object.assign(new Error('OPFS indisponivel neste navegador para exportacao progressiva; use baixar por lotes.'),
      { code: 'opfs-indisponivel' });
  const handle = await root.getFileHandle(nome, { create: true });
  const writable = await handle.createWritable();
  return { handle, write: chunk => writable.write(chunk),
    close: () => writable.close(), abort: () => writable.abort?.() };
}
async function* comComicInfo(fonte, opts) {
  let paginas = 0;
  const iterador = fonte?.[Symbol.asyncIterator] ? fonte[Symbol.asyncIterator]()
    : (async function* () { for (const f of fonte || []) yield f; })();
  for (;;) { const p = await iterador.next(); if (p.done) break;
    paginas++; yield p.value; }
  yield { name: 'ComicInfo.xml', data: new TextEncoder().encode(
    `<?xml version="1.0" encoding="utf-8"?><ComicInfo><Title>${escapeXml(cleanBookTitle(opts.title || 'Livro traduzido'))}</Title><PageCount>${paginas}</PageCount><LanguageISO>${escapeXml(opts.language || 'pt-BR')}</LanguageISO></ComicInfo>`) };
  return paginas;
}
export async function exportarCbzProgressivo(fonte, opts = {}) {
  if (!opts.sink?.write) throw new Error('CBZ progressivo sem sink');
  let paginas = 0;
  async function* contar() {
    for await (const f of comComicInfo(fonte, opts)) {
      if (f.name !== 'ComicInfo.xml') paginas++;
      yield f;
    }
  }
  const r = await escreverZipProgressivo(contar(), opts.sink,
    { signal: opts.signal, onProgress: opts.onProgress });
  return { paginas, files: r.files, bytes: r.bytes, formato: 'cbz',
    estado: estadoExportacao({ pronto: true, bytes: r.bytes }) };
}
// PDF progressivo: JPEG DCTDecode direto (pagina de manga ja e
// JPEG); largura/altura da pagina quando vierem, senao A4 nomeado
// no retorno. Objetos: 1 catalogo, 2 paginas, depois 3 por pagina.
export async function exportarPdfProgressivo(fonte, opts = {}) {
  if (!opts.sink?.write) throw new Error('PDF progressivo sem sink');
  const enc = new TextEncoder();
  const offsets = []; let pos = 0, paginas = 0;
  const escrever = async chunk => {
    const data = typeof chunk === 'string' ? enc.encode(chunk) : chunk;
    await opts.sink.write(data); pos += data.length; };
  const objeto = async (n, corpo) => { offsets[n] = pos;
    await escrever(`${n} 0 obj\n`); await escrever(corpo);
    await escrever('\nendobj\n'); };
  await escrever('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const total = Math.max(0, Number(opts.total) || 0);
  // Sem total conhecido nao da para fechar /Kids sem reter: exige
  // denominador (600 sabe o total antes de exportar).
  if (!total) throw new Error('PDF progressivo exige total de paginas (denominador)');
  const kids = Array.from({ length: total }, (_, i) => `${3 + i * 3} 0 R`).join(' ');
  await objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  await objeto(2, `<< /Type /Pages /Kids [${kids}] /Count ${total} >>`);
  const iterador = fonte?.[Symbol.asyncIterator] ? fonte[Symbol.asyncIterator]()
    : (async function* () { for (const f of fonte || []) yield f; })();
  for (;;) {
    if (opts.signal?.aborted)
      throw Object.assign(new Error('Exportacao PDF cancelada.'), { code: 'aborted' });
    const proximo = await iterador.next(); if (proximo.done) break;
    const pagina = proximo.value; paginas++;
    if (paginas > total) throw new Error('PDF progressivo: paginas alem do denominador');
    const data = pagina.data instanceof Uint8Array ? pagina.data
      : new Uint8Array(pagina.data || []);
    const w = Math.max(1, Math.round(pagina.width || 595));
    const h = Math.max(1, Math.round(pagina.height || 842));
    const base = 3 + (paginas - 1) * 3;
    await objeto(base, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${base + 1} 0 R >> >> /Contents ${base + 2} 0 R >>`);
    offsets[base + 1] = pos;
    await escrever(`${base + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`);
    for (let i = 0; i < data.length; i += 262144)
      await escrever(data.subarray(i, i + 262144));
    await escrever('\nendstream\nendobj\n');
    const conteudo = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    await objeto(base + 2, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
    try { opts.onProgress?.({ paginas, total, bytes: pos }); } catch {}
    try { await pagina.liberar?.(); } catch {}
  }
  if (paginas !== total)
    throw new Error(`PDF progressivo incompleto: ${paginas}/${total} paginas`);
  const xref = pos, nObj = 3 + total * 3;
  await escrever(`xref\n0 ${nObj}\n0000000000 65535 f \n`);
  for (let i = 1; i < nObj; i++)
    await escrever(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`);
  await escrever(`trailer\n<< /Size ${nObj} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return { paginas, bytes: pos, formato: 'pdf',
    estado: estadoExportacao({ pronto: true, bytes: pos }) };
}
