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

// MOBI: PalmDB/PalmDOC/MOBI/EXTH/EOF, offsets canônicos e texto recuperável.
// Falha de campo 08/12/2026 ("erro de decodificação" no Android): cauda do
// cabeçalho deslocada 12 bytes — firstContent=0, FCIS no texto, FLIS ausente.
// Estes asserts travam os offsets do registro 0 (MobileRead/KindleUnpack).
const mobi = exportMobi(doc);
const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
const ascii = (o,l) => new TextDecoder('latin1').decode(mobi.subarray(o,o+l));
assert.equal(ascii(60,4),'BOOK'); assert.equal(ascii(64,4),'MOBI');
const n = mv.getUint16(76);
const offsets = Array.from({length:n},(_,i)=>mv.getUint32(78+i*8));
const rec0 = offsets[0], rv = new DataView(mobi.buffer, mobi.byteOffset+rec0, offsets[1]-offsets[0]);
assert.equal(rv.getUint16(0),2,'compressão PalmDOC declarada');
assert.equal(rv.getUint32(0x1C),65001,'UTF-8');
assert.equal(ascii(rec0+16,4),'MOBI');
assert.equal(rv.getUint32(0x14),232,'headerLength');
assert.equal(ascii(rec0+16+232,4),'EXTH','EXTH logo após o cabeçalho MOBI');
const textLen = rv.getUint32(4), nText = rv.getUint16(8);
assert.equal(rv.getUint32(0x50),nText+1,'firstNonBookIndex após o texto');
assert.equal(rv.getUint32(0xA8),0xFFFFFFFF,'drmOffset sem DRM');
assert.equal(rv.getUint32(0xAC),0xFFFFFFFF,'drmCount sem DRM');
assert.equal(rv.getUint32(0xB4),0,'drmFlags zerado');
assert.equal(rv.getUint16(0xC0),1,'firstContentRecord = 1');
assert.equal(rv.getUint16(0xC2),rv.getUint32(0xD0)-1,'lastContentRecord = último CNCX, antes do FLIS (NCX Qwen 16/12)');
assert.equal(rv.getUint32(0xC4),1);
const flisRec = rv.getUint32(0xD0), fcisRec = rv.getUint32(0xC8);
assert.equal(ascii(offsets[flisRec],4),'FLIS','FLIS no registro apontado');
assert.equal(ascii(offsets[fcisRec],4),'FCIS','FCIS no registro apontado');
assert.equal(rv.getUint32(0xCC),1,'fcisCount'); assert.equal(rv.getUint32(0xD4),1,'flisCount');
assert.equal(offsets[fcisRec+1]-offsets[fcisRec],44,'FCIS 44 bytes');
assert.equal(offsets[flisRec+1]-offsets[flisRec],36,'FLIS 36 bytes');
assert.equal(rv.getUint16(0xF2),1,'extraDataFlags: trailing multibyte');
assert.equal(rv.getUint32(0xF4),nText+2,'NCX/INDX após texto+imagem (Qwen 16/12)');
assert.equal(ascii(offsets[nText+2],4),'INDX','meta INDX no registro NCX');
// Nome completo no offset declarado, 2 nulos e alinhamento a 4 no registro 0.
const nameOff = rv.getUint32(0x54), fullNameLen = rv.getUint32(0x58);
assert.equal(new TextDecoder().decode(mobi.subarray(rec0+nameOff,rec0+nameOff+fullNameLen)),'Livro SAMPLE');
assert.equal((offsets[1]-offsets[0])%4,0,'registro 0 alinhado a 4');
assert.deepEqual([...mobi.subarray(offsets[n-1])],[0xE9,0x8E,0x0D,0x0A],'EOF');
// Descomprime PalmDOC tirando o trailing multibyte: texto íntegro.
function palmdocDecompress(rec) {
  const overlap = rec[rec.length-1];
  const data = rec.subarray(0, rec.length-1-overlap), out = [];
  for (let i=0;i<data.length;) {
    const b = data[i++];
    if (b>=1 && b<=8) { for (let j=0;j<b;j++) out.push(data[i++]); }
    else if (b<0x80) out.push(b);
    else if (b<0xC0) {
      const v=((b&0x3F)<<8)|data[i++], dist=v>>3, len=(v&7)+3;
      for (let j=0;j<len;j++) out.push(out[out.length-dist]);
    } else out.push(0x20, b^0x80);
  }
  return new Uint8Array(out);
}
const recoveredBytes = Buffer.concat(Array.from({length:nText},(_,i)=>
  palmdocDecompress(mobi.subarray(offsets[i+1],offsets[i+2]))));
assert.equal(recoveredBytes.length,textLen,'textLength bate com o descomprimido');
const recovered = new TextDecoder().decode(recoveredBytes);
assert.ok(recovered.includes('Capítulo Um') && recovered.includes('שלום'));
// Livro grande: UTF-8 cruzando bloco de 4096 volta íntegro.
const big = exportMobi(createDocument({ kind:'livro', title:'Grande Çãõ', pages:[
  { width:486, height:747, number:1, columns:1, images:[],
    blocks: parseMarkdownBlocks('# Capítulo\n\n' + 'Acentuação coração maçã ônibus — '.repeat(400)) } ]}));
const bv = new DataView(big.buffer, big.byteOffset, big.byteLength);
const bn = bv.getUint16(76), boff = Array.from({length:bn},(_,i)=>bv.getUint32(78+i*8));
const brv = new DataView(big.buffer, big.byteOffset+boff[0], boff[1]-boff[0]);
const bigText = new TextDecoder().decode(Buffer.concat(
  Array.from({length:brv.getUint16(8)},(_,i)=>palmdocDecompress(big.subarray(boff[i+1],boff[i+2])))));
assert.equal(bigText.split('coração').length-1,400,'UTF-8 íntegro entre blocos');
assert.ok(!bigText.includes('�'),'sem caractere de substituição');

// exportEbooks: os dois, nome/mime, língua hebraica vira he
const project = createProject({ pages:['# Chapter One\n\nThe blue door is open and the hero walks through it slowly.'], pdfName:'livro.pdf' });
project.targetLanguage = 'português brasileiro';
project.parts[0].translation = '<!-- página 1 -->\n# Capítulo Um\n\nA porta azul está aberta e o herói atravessa devagar.';
project.verifyFix = { ok: true }; // LIC-144 gate obrigatório
project.gateRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }];
const books = exportEbooks(project, { baseName:'livro-traduzido', language:'hebraico' });
assert.deepEqual(books.map(b=>b.name), ['livro-traduzido.epub','livro-traduzido.mobi']);
assert.equal(books[0].type,'application/epub+zip');
assert.ok(new TextDecoder().decode(books[0].data).includes('<dc:language>he</dc:language>'));

// Ligação no básico + frase na tela
const basico = fs.readFileSync('assets/basico.js','utf8');
assert.ok(basico.includes('lazyEbook')); // 1.1.61 sob demanda (1.1.58 serializado)
assert.ok(basico.includes('o.extras'));
const index = fs.readFileSync('index.html','utf8');
assert.ok(index.includes('PDF+EPUB+MOBI') && index.includes('Kindle novo: EPUB'));
console.log('epub-mobi-basico.test.mjs OK — EPUB capa/capítulos/RTL + MOBI estrutura');
