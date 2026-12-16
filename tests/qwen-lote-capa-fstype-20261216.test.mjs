// Qwen lote 16/12/2026: capa MOBI/EPUB só da 1ª página (imagem de
// página interna não vira capa; decorativa também não) e fsType
// conferido também nas fontes baixadas (Unicode/hebraica), não só
// nas fontes originais reembutidas.
import assert from 'node:assert/strict';
import { exportMobi, exportEpub } from '../assets/exportar.js';
import { renderPdfDocument } from '../assets/layout.js';

const jpg = n => new Uint8Array([255, 216, n, 255, 217]);
function exthOf(mobi) {
  const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
  const rec0 = mv.getUint32(78);
  const at = rec0 + 16 + 232;
  assert.equal(new TextDecoder('latin1').decode(mobi.subarray(at, at + 4)), 'EXTH');
  const count = mv.getUint32(at + 8), out = new Map();
  for (let p = at + 12, i = 0; i < count; i++) {
    const type = mv.getUint32(p), len = mv.getUint32(p + 4);
    out.set(type, len >= 12 ? mv.getUint32(p + 8) : null);
    p += len;
  }
  return out;
}
const page = (number, images) => ({ number, images,
  blocks: [{ type: 'paragraph', text: `Texto da página ${number}.` }] });

// Imagem só na página 2: continua no livro, mas NÃO é capa.
const semCapa = exportMobi({ title: 'Sem Capa', pages: [
  page(1, []), page(2, [{ bytes: jpg(2), format: 'jpg', alt: 'Arte interna' }]),
] });
assert.equal(exthOf(semCapa).has(201), false, 'arte interna não vira capa MOBI');
assert.equal(exthOf(semCapa).has(202), false, 'sem thumbnail de capa inventada');

// Decorativa na página 1 + arte real na página 1: capa é a real,
// no offset dela entre as imagens (1), não o offset 0 decorativo.
const comCapa = exportMobi({ title: 'Com Capa', pages: [
  page(1, [{ bytes: jpg(1), format: 'jpg', decorative: true },
           { bytes: jpg(2), format: 'jpg', alt: 'Capa real' }]),
  page(2, []),
] });
assert.equal(exthOf(comCapa).get(201), 1, 'capa MOBI é a 1ª imagem não decorativa da página 1');
assert.equal(exthOf(comCapa).get(202), 1, 'thumbnail aponta para a mesma capa');

// EPUB segue a mesma régua: decorativa não é cover-image e o
// meta cover aponta para o id certo (arte-2), não arte-1 fixo.
const epub = exportEpub({ title: 'Com Capa', pages: [
  page(1, [{ bytes: jpg(1), format: 'jpg', decorative: true },
           { bytes: jpg(2), format: 'jpg', alt: 'Capa real' }]),
] });
const epubText = new TextDecoder('latin1').decode(epub);
assert.ok(epubText.includes('id="arte-2"') &&
  epubText.includes('properties="cover-image"'), 'EPUB marca a capa real');
assert.ok(epubText.includes('<meta name="cover" content="arte-2"/>'),
  'EPUB meta cover aponta para arte-2');
assert.ok(!/id="arte-1"[^>]*cover-image/.test(epubText),
  'decorativa não é cover-image no EPUB');

// fsType das fontes baixadas: restricted (0x0002) não embute nem
// chama embedFont com aqueles bytes; motivo nomeado no relatório.
function fakeFont(fsType) {
  const bytes = new Uint8Array(256);
  const view = new DataView(bytes.buffer);
  bytes.set([0, 1, 0, 0], 0);
  view.setUint16(4, 1);
  bytes.set(new TextEncoder().encode('OS/2'), 12);
  view.setUint32(20, 64); view.setUint32(24, 96);
  view.setUint16(64, 4); view.setUint16(64 + 8, fsType);
  return bytes;
}
function fakePdfLib(embedded) {
  const font = { widthOfTextAtSize: (t, s) => String(t).length * s * 0.5,
    encodeText: t => t };
  const pageObj = { drawText() {}, drawRectangle() {}, drawLine() {},
    drawImage() {}, getSize: () => ({ width: 595, height: 842 }) };
  return {
    StandardFonts: { Helvetica: 'H', HelveticaBold: 'HB', HelveticaOblique: 'HO',
      HelveticaBoldOblique: 'HBO', TimesRoman: 'TR', TimesRomanBold: 'TRB',
      TimesRomanItalic: 'TRI', TimesRomanBoldItalic: 'TRBI', Courier: 'C',
      CourierBold: 'CB', CourierOblique: 'CO', CourierBoldOblique: 'CBO' },
    rgb: (...a) => a, degrees: d => d,
    PDFDocument: { create: async () => ({
      registerFontkit() {},
      embedFont: async bytes => { embedded.push(bytes); return font; },
      embedJpg: async () => ({ width: 10, height: 10 }),
      embedPng: async () => ({ width: 10, height: 10 }),
      addPage: () => pageObj, getPages: () => [pageObj],
      setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
      setProducer() {}, setCreator() {},
      save: async () => new Uint8Array([37, 80, 68, 70]),
    }), load: async () => ({ getPages: () => [pageObj],
      getPageCount: () => 1 }) },
  };
}
const doc = { title: 'Guarani', pages: [{ number: 1, width: 595, height: 842,
  blocks: [{ type: 'paragraph', text: "Avañe'ẽ g\u0303uarani hovy." }],
  images: [] }] };
const embedded = [];
const result = await renderPdfDocument(doc, fakePdfLib(embedded), {
  fontkit: { create: () => ({ characterSet: [], glyphForCodePoint: () => null }) },
  unicodeFonts: { regular: fakeFont(0x0002), bold: fakeFont(0x0002) },
});
assert.equal(result.fontReport.embutido, false, 'fonte restricted não embute');
assert.match(result.fontReport.motivo, /fsType/, 'motivo nomeia fsType');
assert.ok(!embedded.some(b => b instanceof Uint8Array && b.length === 256),
  'embedFont nunca recebeu os bytes restricted');

console.log('qwen-lote-capa-fstype-20261216 ok');
