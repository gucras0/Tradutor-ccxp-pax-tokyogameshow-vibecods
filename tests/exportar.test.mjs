// Exportação em qualquer formato + critério de qualidade do PDF,
// com documento 100% sintético SAMPLE (seed fixa, nenhum dado real).
// Rodar: node tests/exportar.test.mjs
import assert from 'node:assert';
import { seededRandom, syntheticBookPage } from './synthetic.mjs';
import { createDocument, parseMarkdownBlocks } from '../assets/layout.js';
import { exportDocument, exportDocx, exportEpub, exportHtml, exportTxt } from '../assets/exportar.js';

const rand = seededRandom(42);
const doc = createDocument({
  kind: 'livro', title: 'Livro Sintético SAMPLE',
  pages: [1, 2].map(number => ({
    width: 486, height: 747.12, number, columns: 2, images: [],
    blocks: parseMarkdownBlocks(syntheticBookPage(rand))
  }))
});

// Nomes de entrada do ZIP (diretório central)
function zipNames(bytes) {
  const text = new TextDecoder('latin1').decode(bytes);
  return [...text.matchAll(/PK\x01\x02/g)].length
    ? [...text.matchAll(/(?:\[Content_Types\]\.xml|_rels\/\.rels|word\/[a-z/._]+|mimetype|META-INF\/container\.xml|OEBPS\/[a-z0-9/._-]+)/g)].map(m => m[0])
    : [];
}
const docx = exportDocx(doc);
const docxNames = zipNames(docx);
for (const name of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml'])
  assert.ok(docxNames.includes(name), `DOCX sem ${name}`);
assert.ok(new TextDecoder().decode(docx).includes('SAMPLE'));

const epub = exportEpub(doc);
const epubNames = zipNames(epub);
assert.equal(epubNames[0], 'mimetype', 'EPUB: mimetype tem que ser o primeiro');
for (const name of ['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/pagina-001.xhtml'])
  assert.ok(epubNames.includes(name), `EPUB sem ${name}`);

const html = exportHtml(doc);
assert.ok(html.startsWith('<!doctype html>') && html.includes('<table>') && html.includes('SAMPLE'));
const txt = exportTxt(doc);
assert.ok(txt.includes('--- página 1 ---') && txt.includes('SAMPLE'));

for (const format of ['docx', 'epub', 'html', 'txt', 'markdown']) {
  const file = exportDocument(doc, format);
  assert.ok(file.data.length > 100 && file.name.startsWith('livro-traduzido.'), format);
}
console.log('exportar.test.mjs OK — DOCX/EPUB/HTML/TXT/Markdown sintéticos SAMPLE');
