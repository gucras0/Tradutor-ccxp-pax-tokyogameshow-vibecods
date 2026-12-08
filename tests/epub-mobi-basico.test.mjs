// EPUB + MOBI no site básico: estrutura validada, sem chamada extra.
import assert from 'node:assert';
import fs from 'node:fs';
import { createDocument, parseMarkdownBlocks } from '../assets/layout.js';
import { exportEpub, exportMobi } from '../assets/exportar.js';
import { createProject, exportEbooks } from '../assets/api.js';

const png = new Uint8Array([137,80,78,71,13,10,26,10,1,2,3]);
const doc = createDocument({ kind:'livro', title:'Livro SAMPLE', pages:[
  { width:486, height:747, number:1, columns:1, images:[{bytes:png,format:'png',width:100,height:150,x:0,y:0}],
    blocks: parseMarkdownBlocks('# Capítulo Um\n\nO herói Experiente entra na vila.') },
  { width:486, height:747, number:2, columns:1, images:[],
    blocks: parseMarkdownBlocks('# Capítulo Dois\n\nשלום AC 15 עולם') } ]});

// EPUB: mimetype primeiro, sem compressão (método 0), conteúdo exato
const epub = exportEpub(doc, { language:'he' });
const dv = new DataView(epub.buffer, epub.byteOffset, epub.byteLength);
assert.equal(dv.getUint32(0, true), 0x04034b50, 'assinatura ZIP local');
assert.equal(dv.getUint16(8, true), 0, 'mimetype sem compressão (store)');
const nameLen = dv.getUint16(26, true), extraLen = dv.getUint16(28, true);
assert.equal(new TextDecoder().decode(epub.subarray(30, 30+nameLen)), 'mimetype', 'mimetype primeiro');
const dataLen = dv.getUint32(18, true);
assert.equal(new TextDecoder().decode(epub.subarray(30+nameLen+extraLen, 30+nameLen+extraLen+dataLen)),
  'application/epub+zip');
const epubText = new TextDecoder().decode(epub);
for (const need of ['META-INF/container.xml','OEBPS/content.opf','OEBPS/nav.xhtml','OEBPS/capa.xhtml','OEBPS/toc.ncx','dtb:uid','navPoint',
  'properties="cover-image"','<meta name="cover"','dc:creator','<dc:language>he</dc:language>',
  'dir="rtl"','page-progression-direction="rtl"','Capítulo Um','cap-1-1','שלום'])
  assert.ok(epubText.includes(need), 'EPUB sem ' + need);

// MOBI: PalmDB/PalmDOC/MOBI/EXTH/EOF e texto recuperável
const mobi = exportMobi(doc);
const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
const ascii = (o,l) => new TextDecoder('latin1').decode(mobi.subarray(o,o+l));
assert.equal(ascii(60,4),'BOOK'); assert.equal(ascii(64,4),'MOBI');
const n = mv.getUint16(76);
const offsets = Array.from({length:n},(_,i)=>mv.getUint32(78+i*8));
const rec0 = offsets[0], rv = new DataView(mobi.buffer, mobi.byteOffset+rec0);
assert.equal(rv.getUint16(0),1); assert.equal(rv.getUint32(16+12),65001,'UTF-8');
assert.equal(ascii(rec0+16,4),'MOBI');
assert.equal(ascii(rec0+16+rv.getUint32(16+4),4),'EXTH');
assert.deepEqual([...mobi.subarray(offsets[n-1])],[0xE9,0x8E,0x0D,0x0A],'EOF');
const textLen = rv.getUint32(4), nText = rv.getUint16(8);
const recovered = new TextDecoder().decode(Buffer.concat(
  Array.from({length:nText},(_,i)=>mobi.subarray(offsets[i+1],offsets[i+2]))).subarray(0,textLen));
assert.ok(recovered.includes('Capítulo Um') && recovered.includes('שלום'));

// exportEbooks: os dois, nome/mime, língua hebraica vira he
const project = createProject({ pages:['# Capítulo Um\n\nTexto traduzido.'], pdfName:'livro.pdf' });
project.parts[0].translation = '<!-- página 1 -->\n# Capítulo Um\n\nTexto traduzido.';
const books = exportEbooks(project, { baseName:'livro-traduzido', language:'hebraico' });
assert.deepEqual(books.map(b=>b.name), ['livro-traduzido.epub','livro-traduzido.mobi']);
assert.equal(books[0].type,'application/epub+zip');
assert.ok(new TextDecoder().decode(books[0].data).includes('<dc:language>he</dc:language>'));

// Ligação no básico + frase na tela
const basico = fs.readFileSync('assets/basico.js','utf8');
assert.ok(basico.includes('api.exportEbooks(out.project'));
assert.ok(basico.includes('o.extras'));
const index = fs.readFileSync('index.html','utf8');
assert.ok(index.includes('PDF+EPUB+MOBI') && index.includes('Kindle novo: EPUB'));
console.log('epub-mobi-basico.test.mjs OK — EPUB capa/capítulos/RTL + MOBI estrutura');
