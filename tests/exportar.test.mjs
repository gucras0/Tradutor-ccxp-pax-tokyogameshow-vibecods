// Exportação em qualquer formato + critério de qualidade do PDF,
// com documento 100% sintético SAMPLE (seed fixa, nenhum dado real).
// Rodar: node tests/exportar.test.mjs
import assert from 'node:assert';
import { seededRandom, syntheticBookPage } from './synthetic.mjs';
import { createDocument, parseMarkdownBlocks } from '../assets/layout.js';
import { exportDocument, exportDocx, exportEpub, exportHtml, exportMobi, exportTxt } from '../assets/exportar.js';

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

// MOBI: parser próprio confere PalmDB/PalmDOC/MOBI/EXTH e texto recuperável
// (sem kindlegen/ebook-convert no ambiente; Kindle atual prefere EPUB).
const mobi = exportMobi(doc);
const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
const ascii = (off, len) => new TextDecoder('latin1').decode(mobi.subarray(off, off + len));
assert.equal(ascii(60, 4), 'BOOK'); assert.equal(ascii(64, 4), 'MOBI');
const nRecords = mv.getUint16(76);
const offsets = Array.from({ length: nRecords }, (_, i) => mv.getUint32(78 + i * 8));
assert.ok(offsets.every((o, i) => o > 0 && (i === 0 || o > offsets[i - 1])));
const rec0 = offsets[0], rv = new DataView(mobi.buffer, mobi.byteOffset + rec0);
assert.equal(rv.getUint16(0), 2, 'PalmDOC com compressão (tipo 2)');
const textLength = rv.getUint32(4), nText = rv.getUint16(8);
assert.equal(rv.getUint16(10), 4096);
assert.equal(ascii(rec0 + 16, 4), 'MOBI');
assert.equal(rv.getUint32(16 + 12), 65001, 'UTF-8');
assert.equal(rv.getUint32(16 + 112) & 0x40, 0x40, 'EXTH presente');
const exth = rec0 + 16 + rv.getUint32(16 + 4);
assert.equal(ascii(exth, 4), 'EXTH');
assert.ok(ascii(exth, rv.getUint32(16 + rv.getUint32(16 + 4) + 4)).includes('SAMPLE'));
const palmdoc = rec => { const ov = rec[rec.length-1], data = rec.subarray(0, rec.length-1-ov), out = [];
  for (let i=0;i<data.length;) { const b=data[i++];
    if (b>=1&&b<=8) { for(let j=0;j<b;j++) out.push(data[i++]); }
    else if (b<0x80) out.push(b);
    else if (b<0xC0) { const v=((b&0x3F)<<8)|data[i++]; for(let j=0;j<(v&7)+3;j++) out.push(out[out.length-(v>>3)]); }
    else out.push(0x20,b^0x80); } return new Uint8Array(out); };
const recovered = new TextDecoder().decode(Buffer.concat(
  Array.from({ length: nText }, (_, i) => palmdoc(mobi.subarray(offsets[i + 1], offsets[i + 2])))).subarray(0, textLength));
assert.ok(recovered.includes('SAMPLE') && recovered.includes('<table>'));
assert.deepEqual([...mobi.subarray(offsets[nRecords - 1])], [0xE9, 0x8E, 0x0D, 0x0A], 'EOF');

for (const format of ['docx', 'epub', 'mobi', 'html', 'txt', 'markdown']) {
  doc.gateRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }]; doc.verifyFix = { ok: true }; doc.totalParts = 1; // LIC-144
  const file = exportDocument(doc, format);
  assert.ok(file.data.length > 100 && file.name.startsWith('livro-traduzido.'), format);
}
console.log('exportar.test.mjs OK — DOCX/EPUB/MOBI/HTML/TXT/Markdown sintéticos SAMPLE');
