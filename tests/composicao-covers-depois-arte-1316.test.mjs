// Composicao V7 (Perplexity partes 4-5 + patch layout): ordem
// obrigatoria arte -> mascara/covers -> lettering. Imagem de
// pagina inteira desenhada depois da mascara recoloca o texto
// original sobre a limpeza. Prova pela ordem dos comandos.
import assert from 'node:assert/strict';
import { createDocument, renderPdfDocument } from '../assets/layout.js';
import { dpiEfetivo, avisoDpiGrafica } from '../assets/perfis-pdf.js';

function fakePdfLib() {
  const ops = [];
  const font = { widthOfTextAtSize: (t, s) => String(t).length * s * 0.5 };
  const page = {
    node: { set() {} },
    drawImage() { ops.push('image'); },
    drawRectangle() { ops.push('cover'); },
    drawText() { ops.push('text'); },
    drawLine() { ops.push('line'); },
    setRotation() {},
  };
  const pdf = {
    context: { obj: x => x, register: x => x, nextRef: () => ({}), assign() {} },
    catalog: { set() {} },
    addPage() { return page; },
    registerFontkit() {},
    embedFont: async () => font,
    embedPng: async () => ({}),
    embedJpg: async () => ({}),
    setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
    setProducer() {}, setCreator() {},
    save: async () => new Uint8Array([37, 80, 68, 70, 45]),
  };
  const names = ['Helvetica','HelveticaBold','Courier','CourierBold',
    'CourierOblique','CourierBoldOblique','HelveticaOblique',
    'HelveticaBoldOblique','TimesRoman','TimesRomanBold',
    'TimesRomanItalic','TimesRomanBoldItalic'];
  return {
    PDFDocument: { create: async () => pdf },
    StandardFonts: Object.fromEntries(names.map(n => [n, n])),
    rgb: () => ({}), grayscale: () => ({}), degrees: d => d,
    PDFName: { of: x => x }, PDFString: { of: x => x },
    PDFHexString: { fromText: x => x },
    PDFArray: {}, PDFDict: {}, PDFNumber: {},
    __ops: ops,
  };
}

const lib = fakePdfLib();
const page = {
  width: 595.28, height: 841.89, columns: 1,
  background: { bytes: new Uint8Array([1]), format: 'png',
    x: 0, y: 0, width: 595.28, height: 841.89 },
  images: [{ bytes: new Uint8Array([1]), format: 'png',
    x: 0, y: 0, width: 595.28, height: 841.89 }],
  covers: [{ x: 100, y: 100, width: 100, height: 20, color: '#ffffff' }],
  blocks: [{ type: 'paragraph', text: 'Texto traduzido' }],
  ocrLines: [{ text: 'ORIGINAL', x: 100 / 595.28, y: 100 / 841.89,
    width: 100 / 595.28, height: 20 / 841.89 }],
};
await renderPdfDocument(createDocument({ kind: 'livro', pages: [page] }),
  lib, { profile: 'digital' });
const ops = lib.__ops;
const ultimaImagem = ops.lastIndexOf('image');
const cover = ops.indexOf('cover');
const texto = ops.indexOf('text');
assert.ok(ultimaImagem >= 0, 'arte original desenhada: ' + ops.join(','));
assert.ok(cover >= 0, 'mascara desenhada: ' + ops.join(','));
assert.ok(cover > ultimaImagem,
  'mascara OCR depois de TODA arte: ' + ops.join(','));
if (texto >= 0) assert.ok(texto > cover, 'lettering depois da mascara');

// Grafica: dpi efetivo e aviso honesto abaixo de 300.
assert.equal(Math.round(dpiEfetivo(1200, 170)), 179);
assert.match(avisoDpiGrafica(1200, 170), /179 dpi.*abaixo de 300/);
assert.equal(avisoDpiGrafica(2400, 170), null);
assert.match(avisoDpiGrafica(0, 170), /nao medido/i);
console.log('composicao-covers-depois-arte-1316 ok');
