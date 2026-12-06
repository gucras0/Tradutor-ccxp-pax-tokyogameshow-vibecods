// Exportação do documento unificado (layout.js) em qualquer formato:
// PDF fica no renderPdfDocument; aqui DOCX, EPUB, HTML, Markdown e TXT,
// sem CDN nova — DOCX/EPUB são ZIP de XML montados com assets/zip.js.
import { createZip } from './zip.js?v=audiolivro-visivel';

export const EXPORT_FORMATS = [
  { id: 'pdf', label: 'PDF (diagramado, para imprimir)', ext: 'pdf', mime: 'application/pdf' },
  { id: 'docx', label: 'DOCX (Word)', ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: 'epub', label: 'EPUB (e-reader)', ext: 'epub', mime: 'application/epub+zip' },
  { id: 'html', label: 'HTML', ext: 'html', mime: 'text/html;charset=utf-8' },
  { id: 'markdown', label: 'Markdown (ZIP por capítulos)', ext: 'zip', mime: 'application/zip' },
  { id: 'txt', label: 'TXT (texto puro)', ext: 'txt', mime: 'text/plain;charset=utf-8' }
];

export const escapeXml = text => String(text ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const tableRows = block => (block.rows?.length ? block.rows
  : String(block.text || '').split('\n').filter(Boolean).map(line => line.split(/\s{2,}|\s\|\s/)));
const listItems = block => String(block.text || '').split('\n').filter(Boolean)
  .map(line => line.replace(/^•\s*/, ''));

// ---------- TXT e Markdown a partir do documento ----------
export function exportTxt(doc) {
  const out = [];
  doc.pages.forEach((page, i) => {
    out.push(`--- página ${page.number ?? i + 1} ---`, '');
    for (const block of page.blocks) out.push(block.text, '');
    for (const note of page.footerNotes || []) out.push(note, '');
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
  });
  return out.join('\n').trim() + '\n';
}

// ---------- HTML ----------
function blockHtml(block, imageSrc) {
  if (block.type === 'heading') {
    const level = Math.min(6, (block.level || 1) + 1);
    return `<h${level}>${escapeXml(block.text)}</h${level}>`;
  }
  if (block.type === 'table') {
    const rows = tableRows(block);
    if (!rows.length) return '';
    const [head, ...body] = rows;
    return `<table><thead><tr>${head.map(c => `<th>${escapeXml(c)}</th>`).join('')}</tr></thead>` +
      `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${escapeXml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  if (block.type === 'list') return `<ul>${listItems(block).map(i => `<li>${escapeXml(i)}</li>`).join('')}</ul>`;
  if (block.type === 'box') return `<aside class="caixa">${escapeXml(block.text)}</aside>`;
  return `<p>${escapeXml(block.text)}</p>`;
}
export function exportHtml(doc, { language = 'pt-BR' } = {}) {
  const pages = doc.pages.map((page, i) => {
    const images = (page.images || []).filter(img => img.bytes)
      .map(img => `<img alt="Arte da página ${page.number ?? i + 1}" src="data:image/${img.format === 'png' ? 'png' : 'jpeg'};base64,${bytesToBase64(img.bytes)}">`).join('\n');
    return `<section class="pagina" id="pagina-${page.number ?? i + 1}">\n${images}\n${page.blocks.map(b => blockHtml(b)).join('\n')}\n</section>`;
  }).join('\n');
  return `<!doctype html>\n<html lang="${escapeXml(language)}">\n<head>\n<meta charset="utf-8">\n` +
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
function docxParagraph(text, style) {
  const pStyle = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : '';
  return `<w:p>${pStyle}<w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}
function docxTable(block) {
  const rows = tableRows(block);
  if (!rows.length) return '';
  const cell = text => `<w:tc><w:p><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p></w:tc>`;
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
export function exportEpub(doc, { language = 'pt-BR', identifier } = {}) {
  const id = identifier || `urn:uuid:tradutor-${Math.abs([...String(doc.title || 'livro')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7))}`;
  const files = [{ name: 'mimetype', data: 'application/epub+zip' }];
  const manifest = [], spine = [];
  let imageIndex = 0;
  doc.pages.forEach((page, i) => {
    const pageName = `pagina-${String(i + 1).padStart(3, '0')}.xhtml`;
    const images = (page.images || []).filter(img => img.bytes).map(img => {
      const ext = img.format === 'png' ? 'png' : 'jpg';
      const name = `images/arte-${++imageIndex}.${ext}`;
      files.push({ name: `OEBPS/${name}`, data: img.bytes });
      manifest.push(`<item id="arte-${imageIndex}" href="${name}" media-type="image/${ext === 'png' ? 'png' : 'jpeg'}"/>`);
      return `<p><img alt="Arte da página ${page.number ?? i + 1}" src="${name}"/></p>`;
    }).join('\n');
    const content = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${escapeXml(language)}">` +
      `<head><title>Página ${page.number ?? i + 1}</title></head><body>${images}${page.blocks.map(b => blockHtml(b)).join('\n')}</body></html>`;
    files.push({ name: `OEBPS/${pageName}`, data: content });
    manifest.push(`<item id="pagina-${i + 1}" href="${pageName}" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="pagina-${i + 1}"/>`);
  });
  const nav = `<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${escapeXml(language)}">` +
    `<head><title>Sumário</title></head><body><nav epub:type="toc"><ol>` +
    doc.pages.map((page, i) => `<li><a href="pagina-${String(i + 1).padStart(3, '0')}.xhtml">Página ${page.number ?? i + 1}</a></li>`).join('') +
    `</ol></nav></body></html>`;
  files.push({ name: 'OEBPS/nav.xhtml', data: nav });
  manifest.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">` +
    `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">${escapeXml(id)}</dc:identifier>` +
    `<dc:title>${escapeXml(doc.title || 'Livro traduzido')}</dc:title><dc:language>${escapeXml(language)}</dc:language>` +
    `<meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta></metadata>` +
    `<manifest>${manifest.join('')}</manifest><spine>${spine.join('')}</spine></package>`;
  files.push({ name: 'META-INF/container.xml', data: `<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>` });
  files.push({ name: 'OEBPS/content.opf', data: opf });
  return createZip(files);
}

// Um formato -> {name, data, mime}. PDF e Markdown ZIP têm caminho próprio
// no api.js (renderPdfDocument / exportMarkdownZip); aqui os demais.
export function exportDocument(doc, format, options = {}) {
  const base = options.baseName || 'livro-traduzido';
  const meta = EXPORT_FORMATS.find(f => f.id === format);
  if (!meta) throw new Error(`Formato desconhecido: ${format}`);
  const encoder = new TextEncoder();
  const data = format === 'docx' ? exportDocx(doc)
    : format === 'epub' ? exportEpub(doc, options)
    : format === 'html' ? encoder.encode(exportHtml(doc, options))
    : format === 'txt' ? encoder.encode(exportTxt(doc))
    : format === 'markdown' ? encoder.encode(exportMarkdownDoc(doc))
    : null;
  if (!data) throw new Error(`Formato ${format} é exportado pelo api.js`);
  return { name: `${base}.${format === 'markdown' ? 'md' : meta.ext}`, data, mime: meta.mime };
}
