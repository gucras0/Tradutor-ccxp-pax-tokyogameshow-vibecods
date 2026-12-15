// 1.1.129: fallback do PDF não pode descartar a fonte Unicode pelo
// NOME da língua. "ucraniano" não contém "ciríl": a remontagem
// simples caía plain, unicodeFonts=null, e cirílico + ₴ viravam
// ???? via safeText. A fonte já foi carregada porque o TEXTO precisa
// dela (needsUnicodeFont(allText)) — o fallback mantém a fonte.
// Malta/GDPR: privacidade declara Malta (Cap. 586/GDPR) + LGPD.
// DIAG real (1.1.126) não duplica: sem prova = NO_PROOF.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportPdfBook } from '../assets/api.js';
import { buildTicket, symptomCode } from '../assets/basico.js';

function fakePdfLib() {
  const state = { pages: [], outline: [], annots: [] };
  const fontOf = name => ({ name: String(name),
    widthOfTextAtSize: (t, s) => t.length * s * 0.5 });
  const lib = {
    StandardFonts: Object.fromEntries(['Helvetica', 'HelveticaBold',
      'HelveticaOblique', 'HelveticaBoldOblique', 'Courier', 'CourierBold',
      'CourierOblique', 'CourierBoldOblique', 'TimesRoman', 'TimesRomanBold',
      'TimesRomanItalic', 'TimesRomanBoldItalic'].map(n => [n, n])),
    rgb: (r, g, b) => ({ type: 'rgb', r, g, b }),
    grayscale: v => ({ type: 'gray', v }),
    degrees: d => d,
    PDFName: { of: n => n }, PDFString: { of: s => s },
    PDFDocument: { load: async () => ({ getPageCount: () => state.pages.length }), create: async () => ({
      setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
      setProducer() {}, setCreator() {}, setLanguage() {}, registerFontkit() {},
      embedFont: async name => fontOf(name),
      embedPng: async () => ({}), embedJpg: async () => ({}),
      addPage: ([w, h]) => {
        const page = { width: w, height: h, texts: [], lines: [], rects: [],
          images: [], boxes: {}, ref: { page: state.pages.length },
          drawText: (text, opts) => page.texts.push({ text, ...opts }),
          drawLine: opts => page.lines.push(opts),
          drawRectangle: opts => page.rects.push(opts),
          drawImage: (img, opts) => page.images.push(opts),
          node: { set: (k, v) => { page.boxes[k] = v; }, Annots: () => null } };
        state.pages.push(page); return page;
      },
      context: { obj: v => v, flateStream: (s, d) => d,
        register: annot => { state.annots.push(annot); return annot; },
        nextRef: () => ({}), assign: (ref, dict) => state.outline.push(dict) },
      catalog: { set() {} },
      save: async () => new Uint8Array([37, 80, 68, 70]) }) }
  };
  return { lib, state };
}
const fontkit = { create: () => ({ characterSet: [], glyphForCodePoint: () => null }) };
const unicodeFonts = { regular: new Uint8Array([1, 2, 3]), bold: new Uint8Array([4, 5, 6]) };

// Corpo só-nota-de-rodapé força a remontagem simples (fallback),
// como no campo 1.1.120. Tabela ucraniana de eleição com ₴.
const row = '| Олексій Резніков | Єдність | 1 250 000,50 ₴ | 10.12.2026 |';
const head = '| Кандидат | Партія | Внесок | Дата |';
const sep = '|---|---|---|---|';
const pages = Array.from({ length: 12 }, (_, i) =>
  'Вибори Харків сторінка ' + (i + 1) + ' ' + 'текст '.repeat(40));
const parts = [{ start: 1, end: 12, translation: pages.map((_, i) =>
  '<!-- página ' + (i + 1) + ' -->\n[^1]: Вибори 2026 Харків ' +
  'Олексій Резніков 1 250 000,50 ₴. '.repeat(12) + '\n\n' +
  head + '\n' + sep + '\n' + row + '\n').join('\n') }];
const project = { pdfName: 'eleicao.pdf', targetLanguage: 'ucraniano',
  pages, parts, pageSizes: pages.map(() => ({ width: 612, height: 792 })) };
const { lib, state } = fakePdfLib();
await exportPdfBook(project, { pdfLib: lib, fontkit, unicodeFonts,
  swornPageNumbers: true, diagnostic: true }); // LIC-144 render diagnóstico
assert.ok(['remontado-simples','nao-coube'].includes(project.pdfReal.why),
  'fallback ou coube com reserva de nota: ' + project.pdfReal.why); // 1.1.159 reserva nota
const drawn = state.pages.flatMap(p => p.texts.map(t => t.text)).join(' ');
assert.ok(drawn.includes('Харків'), 'cirílico desenhado no fallback');
assert.ok(drawn.includes('₴'), 'hryvnia ₴ desenhada no fallback');
assert.ok(drawn.includes('Олексій'), 'nome da tabela desenhado');
assert.ok(!drawn.includes('????'), 'sem ???? no fallback: ' +
  drawn.slice(0, 200));

// Malta/GDPR declarado junto da LGPD, sem inventar conformidade total
const priv = readFileSync(new URL('../docs/privacidade-lgpd.md', import.meta.url), 'utf8');
assert.ok(/Malta/.test(priv) && /586/.test(priv) && /2016\/679/.test(priv),
  'privacidade cita Malta Cap. 586 + GDPR');
assert.ok(/LGPD/.test(priv), 'LGPD continua declarada');

// DIAG real não duplica nem finge: sem prova NO_PROOF, scan decide
assert.equal(symptomCode({}), 'NO_PROOF');
assert.ok(buildTicket({ version: '1.1.129' }).body.includes('code=NO_PROOF'));
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.ok(!api.includes("sym="), 'sem DIAG duplicado do patch externo');
console.log('ucrania-tabela-malta-11127 ok');
