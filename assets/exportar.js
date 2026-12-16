// Exportação do documento unificado (layout.js) em qualquer formato:
// PDF fica no renderPdfDocument; aqui DOCX, EPUB, MOBI, HTML, Markdown e TXT,
// sem CDN nova — DOCX/EPUB são ZIP de XML (zip.js); MOBI é PalmDB/MOBI em JS puro.
import { createZip } from './zip.js?v=1.1.311';
import { isRtlLanguage, parseInlineRuns, stripInline, normalizePrintOptions, PRINT_OPTION_DEFAULTS, PDF_PROFILES, preflightDocument, bookletImpositionOrder } from './layout.js?v=1.1.311';
import { assertProjectExportAllowed } from './gate.js?v=1.1.311';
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
  { id: 'txt', label: 'TXT (texto puro)', ext: 'txt', mime: 'text/plain;charset=utf-8' }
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
    return `<h${level}>${inlineHtml(block.text)}</h${level}>`;
  }
  if (block.type === 'table') {
    const rows = tableRows(block);
    if (!rows.length) return '';
    const [head, ...body] = rows;
    return `<table><thead><tr>${head.map(c => `<th>${inlineHtml(c)}</th>`).join('')}</tr></thead>` +
      `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${inlineHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  if (block.type === 'list') return `<ul>${listItems(block).map(i => `<li>${inlineHtml(i)}</li>`).join('')}</ul>`;
  if (block.type === 'box') return `<aside class="caixa">${inlineHtml(block.text)}</aside>`;
  return `<p>${inlineHtml(block.text)}</p>`;
}
export function exportHtml(doc, { language = 'pt-BR' } = {}) {
  const pages = doc.pages.map((page, i) => {
    const images = (page.images || []).filter(img => img.bytes)
      .map(img => `<img alt="Arte da página ${page.number ?? i + 1}" src="data:image/${img.format === 'png' ? 'png' : 'jpeg'};base64,${bytesToBase64(img.bytes)}">`).join('\n');
    return `<section class="pagina" id="pagina-${page.number ?? i + 1}">\n${images}\n${page.blocks.map(b => blockHtml(b)).join('\n')}${(page.footerNotes || []).map(n => `<footer>${inlineHtml(n)}</footer>`).join('')}\n</section>`;
  }).join('\n');
  return `<!doctype html>\n<html lang="${escapeXml(language)}" dir="${dirOf(language)}">\n<head>\n<meta charset="utf-8">\n` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${escapeXml(doc.title || 'Livro traduzido')}</title>\n` +
    `<style>body{font-family:Georgia,serif;max-width:46em;margin:auto;padding:1em;line-height:1.5}` +
    `.pagina{border-bottom:1px solid #ccc;padding:1em 0}img{max-width:100%}table{border-collapse:collapse}` +
    `td,th{border:1px solid #999;padding:.3em .6em}.caixa{background:#f4ecd8;padding:.8em;border-radius:.4em}</style>\n` +
    `</head>\n<body>\n<h1>${escapeXml(doc.title || 'Livro traduzido')}</h1>\n${pages}\n</body>\n</html>\n`;
}
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

// ---------- DOCX (ZIP de XML, sem dependência) ----------
const docxRuns = text => parseInlineRuns(text).map(run => {
  const rPr = run.bold || run.italic
    ? `<w:rPr>${run.bold ? '<w:b/>' : ''}${run.italic ? '<w:i/>' : ''}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(run.text)}</w:t></w:r>`;
}).join('');
function docxParagraph(text, style) {
  const pStyle = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : '';
  return `<w:p>${pStyle}${docxRuns(text)}</w:p>`;
}
function docxTable(block) {
  const rows = tableRows(block);
  if (!rows.length) return '';
  const cell = text => `<w:tc><w:p>${docxRuns(text)}</w:p></w:tc>`;
  return `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/></w:tblPr>` +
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
export function exportDocx(doc) {
  const media = [], rels = [];
  const body = [docxParagraph(doc.title || 'Livro traduzido', 'Title')];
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
      if (block.type === 'heading') body.push(docxParagraph(block.text, `Heading${Math.min(3, block.level || 1)}`));
      else if (block.type === 'table') body.push(docxTable(block));
      else if (block.type === 'list') listItems(block).forEach(item => body.push(docxParagraph(item, 'ListBullet')));
      else body.push(docxParagraph(block.text));
    }
    for (const note of page.footerNotes || []) body.push(docxParagraph(note));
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
  files.push({ name: 'OEBPS/estilo.css', data: 'body{font-family:Georgia,serif;line-height:1.55;margin:5%}h1{font-size:1.6em;line-height:1.25;text-align:center;margin-top:25%}p{margin:0 0 .8em;text-indent:1.2em}p:first-of-type{text-indent:0}.credito{text-align:center;text-indent:0;font-size:.9em}table{border-collapse:collapse}td,th{border:1px solid #999;padding:.3em .6em}img{max-width:100%}' });
  manifest.push('<item id="estilo" href="estilo.css" media-type="text/css"/>');
  files.push({ name: 'OEBPS/titulo.xhtml', data: `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" dir="${dirOf(language)}"><head><title>${escapeXml(title)}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head><body><h1>${escapeXml(title)}</h1><p class="credito">${escapeXml(author)}</p></body></html>` });
  manifest.push('<item id="titulo" href="titulo.xhtml" media-type="application/xhtml+xml"/>');
  spine.push('<itemref idref="titulo"/>');
  let imageIndex = 0, cover = null;
  doc.pages.forEach((page, i) => {
    const pageName = `pagina-${String(i + 1).padStart(3, '0')}.xhtml`;
    const images = (page.images || []).filter(img => img.bytes).map(img => {
      const ext = img.format === 'png' ? 'png' : 'jpg';
      const name = `images/arte-${++imageIndex}.${ext}`;
      files.push({ name: `OEBPS/${name}`, data: img.bytes });
      const isCover = !cover && i === 0;
      if (isCover) cover = name;
      manifest.push(`<item id="arte-${imageIndex}" href="${name}" media-type="image/${ext === 'png' ? 'png' : 'jpeg'}"${isCover ? ' properties="cover-image"' : ''}/>`);
      return isCover ? '' : `<p><img alt="Arte da página ${page.number ?? i + 1}" src="${name}"/></p>`;
    }).join('\n');
    let headingIndex = 0;
    const blocks = page.blocks.map(b => {
      const html = blockHtml(b);
      if (b.type === 'heading') {
        const anchor = `cap-${i + 1}-${++headingIndex}`;
        chapters.push({ href: `${pageName}#${anchor}`, label: stripInline(b.text).trim() || `Página ${page.number ?? i + 1}` });
        return html.replace(/^(<h\d)/, `$1 id="${anchor}"`);
      }
      return html;
    }).join('\n');
    const content = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" dir="${dirOf(language)}">` +
      `<head><title>Página ${page.number ?? i + 1}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head><body>${images}${blocks}${(page.footerNotes || []).map(n => `<footer>${inlineHtml(n)}</footer>`).join('')}</body></html>`;
    files.push({ name: `OEBPS/${pageName}`, data: content });
    manifest.push(`<item id="pagina-${i + 1}" href="${pageName}" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="pagina-${i + 1}"/>`);
  });
  if (cover) {
    files.push({ name: 'OEBPS/capa.xhtml', data: `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}" dir="${dirOf(language)}"><head><title>Capa</title></head><body><p><img alt="Capa" src="${cover}"/></p></body></html>` });
    manifest.unshift('<item id="capa" href="capa.xhtml" media-type="application/xhtml+xml"/>');
    spine.unshift('<itemref idref="capa"/>');
  }
  const toc = chapters.length ? chapters
    : doc.pages.map((page, i) => ({ href: `pagina-${String(i + 1).padStart(3, '0')}.xhtml`, label: `Página ${page.number ?? i + 1}` }));
  const nav = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeXml(language)}" dir="${dirOf(language)}">` +
    `<head><title>Sumário</title></head><body><nav epub:type="toc"><ol>` +
    toc.map(c => `<li><a href="${c.href}">${escapeXml(c.label)}</a></li>`).join('') +
    `</ol></nav></body></html>`;
  files.push({ name: 'OEBPS/nav.xhtml', data: nav });
  manifest.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
  // toc.ncx (EPUB 2) junto do nav (EPUB 3): leitor antigo acha o sumário.
  const ncx = `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">` +
    `<head><meta name="dtb:uid" content="${escapeXml(id)}"/></head><docTitle><text>${escapeXml(title)}</text></docTitle><navMap>` +
    toc.map((c, i) => `<navPoint id="np-${i + 1}" playOrder="${i + 1}"><navLabel><text>${escapeXml(c.label)}</text></navLabel><content src="${c.href}"/></navPoint>`).join('') +
    `</navMap></ncx>`;
  files.push({ name: 'OEBPS/toc.ncx', data: ncx });
  manifest.push('<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>');
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">` +
    `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">${escapeXml(id)}</dc:identifier>` +
    `<dc:title>${escapeXml(title)}</dc:title><dc:creator>${escapeXml(author)}</dc:creator>` +
    `<dc:language>${escapeXml(language)}</dc:language>` +
    (cover ? '<meta name="cover" content="arte-1"/>' : '') +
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
function mobiHtml(doc) {
  let imageIndex = 0;
  const pages = doc.pages.map((page, i) => {
    const imgs = (page.images || []).filter(img => img.bytes?.length)
      .map(() => `<p><img recindex="${String(++imageIndex).padStart(5, '0')}"/></p>`).join('\n');
    return (i ? '<mbp:pagebreak/>' : '') + imgs + page.blocks.map(b => blockHtml(b)).join('\n') + (page.footerNotes || []).map(n => `<p>${inlineHtml(n)}</p>`).join('');
  }).join('\n');
  return `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">` +
    `<title>${escapeXml(doc.title || 'Livro traduzido')}</title></head><body>` +
    `<h1>${escapeXml(doc.title || 'Livro traduzido')}</h1>\n${pages}\n</body></html>`;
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
  const index = new Map();
  const keyAt = p => (block[p] << 16) | (block[p + 1] << 8) | block[p + 2];
  const remember = p => {
    if (p + 2 >= block.length) return;
    const k = keyAt(p);
    let chain = index.get(k);
    if (!chain) index.set(k, chain = []);
    chain.push(p);
    if (chain.length > 32) chain.splice(0, chain.length - 32);
  };
  let i = 0;
  while (i < block.length) {
    let bestLen = 0, bestDist = 0;
    const maxLen = Math.min(10, block.length - i);
    if (maxLen >= 3) {
      const chain = index.get(keyAt(i)) || [];
      for (let c = chain.length - 1; c >= 0; c--) {
        const j = chain[c];
        if (i - j > 2047) break;
        let len = 0;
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
export function exportMobi(doc, { author = "Rubik's Cube Human Rights" } = {}) {
  const encoder = new TextEncoder();
  const title = String(doc.title || 'Livro traduzido');
  // Encode por página e concatena bytes: não guarda string do livro
  // inteiro + cópia em bytes ao mesmo tempo (RAM no Android).
  const chunks = mobiHtml(doc).split(/(?=<mbp:pagebreak\/>)/).map(c => encoder.encode(c));
  const text = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let off = 0; for (const c of chunks) { text.set(c, off); off += c.length; }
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
  const flisIndex = firstImageIndex + images.length, fcisIndex = flisIndex + 1;
  const lastContent = images.length ? firstImageIndex + images.length - 1 : textRecords.length;

  // EXTH: autor (100) e título atualizado (503), registros alinhados a 4 bytes.
  const exthRecords = [[100, author], [503, title]].map(([type, value]) => {
    const data = encoder.encode(value);
    const length = 8 + data.length, padded = Math.ceil(length / 4) * 4;
    const record = new Uint8Array(padded), view = new DataView(record.buffer);
    view.setUint32(0, type); view.setUint32(4, padded); record.set(data, 8); // length inclui padding (parser real exige)
    return record;
  });
  if (images.length) for (const type of [201, 202]) { // capa = 1ª imagem (offset 0)
    const record = new Uint8Array(12), view = new DataView(record.buffer);
    view.setUint32(0, type); view.setUint32(4, 12); view.setUint32(8, 0);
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
  v.setUint32(m + 76, 0x0416); // locale pt-BR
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
  v.setUint32(m + 228, 0xFFFFFFFF); // NCX/INDX: nenhum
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
  const records = [record0, ...textRecords, ...images, flis, fcis,
    new Uint8Array([0xE9, 0x8E, 0x0D, 0x0A])]; // EOF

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
  const data = format === 'docx' ? exportDocx(doc)
    : format === 'epub' ? exportEpub(doc, options)
    : format === 'mobi' ? exportMobi(doc, options)
    : format === 'html' ? encoder.encode(exportHtml(doc, options))
    : format === 'txt' ? encoder.encode(exportTxt(doc))
    : format === 'markdown' ? encoder.encode(exportMarkdownDoc(doc))
    : null;
  if (!data) throw new Error(`Formato ${format} não sai daqui: PDF é renderizado pelo api.js (exportPdfBook/exportBookFormats), com diagramação página por página.`);
  return { name: `${base}.${format === 'markdown' ? 'md' : meta.ext}`, data, mime: meta.mime };
}
