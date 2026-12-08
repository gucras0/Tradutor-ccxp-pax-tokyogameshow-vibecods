import assert from 'node:assert';
import {createDocument,parseMarkdownBlocks,renderPdfDocument,bookletImpositionOrder,printPageGeometry,normalizePrintOptions,needsUnicodeRun,safeText} from '../assets/layout.js';
function fakePdfLib() {
  const state = { pages: [], outline: [], annots: [] };
  const fontOf = name => ({ name, widthOfTextAtSize: (t, s) => t.length * s * (/Bold/.test(name) ? 0.58 : 0.5) });
  const lib = {
    StandardFonts: Object.fromEntries(['Helvetica', 'HelveticaBold', 'HelveticaOblique',
      'HelveticaBoldOblique', 'Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique',
      'TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'].map(n => [n, n])),
    rgb: (r, g, b) => ({ type: 'rgb', r, g, b }),
    grayscale: v => ({ type: 'gray', v }),
    degrees: d => d,
    PDFName: { of: n => n }, PDFString: { of: s => s },
    PDFDocument: {
      create: async () => ({
        setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
        setProducer() {}, setCreator() {}, setLanguage() {}, registerFontkit() {},
        embedFont: async name => fontOf(String(name)),
        embedPng: async () => ({}), embedJpg: async () => ({}),
        addPage: ([w, h]) => {
          const page = { width: w, height: h, texts: [], lines: [], rects: [], images: [],
            boxes: {}, ref: { page: state.pages.length },
            drawText: (text, opts) => page.texts.push({ text, ...opts }),
            drawLine: opts => page.lines.push(opts),
            drawRectangle: opts => page.rects.push(opts),
            drawImage: (img, opts) => page.images.push(opts),
            node: { set: (k, v) => { page.boxes[k] = v; }, Annots: () => null } };
          state.pages.push(page);
          return page;
        },
        context: { obj: v => v, flateStream: (s, d) => d,
          register: annot => { state.annots.push(annot); return annot; },
          nextRef: () => ({}), assign: (ref, dict) => state.outline.push(dict) },
        catalog: { set() {} },
        save: async () => new Uint8Array([37, 80, 68, 70])
      })
    }
  };
  return { lib, state };
}

const pageOf=(md,extra={})=>({width:595,height:842,columns:1,images:[],blocks:parseMarkdownBlocks(md),...extra});
const fontkit={create:()=>({characterSet:[],glyphForCodePoint:()=>null})};
const unicodeFonts={regular:new Uint8Array([1,2,3]),bold:new Uint8Array([4,5,6])};
// Unicode: guarani/grego/cirílico não viram '?'
assert.equal(needsUnicodeRun('Avañe\u1ef9'),true);
assert.equal(needsUnicodeRun('coração — “aspas”'),false);
assert.equal(safeText('Ω'),'?','sem fonte unicode, safeText troca');
{
 const {lib,state}=fakePdfLib();
 const doc=createDocument({title:'Teste',pages:[pageOf('# Avañe\u1ef9 Ω Привет\n\nÑande reko \u1ef9va, αβγ e привет no livro.')]});
 await renderPdfDocument(doc,lib,{fontkit,unicodeFonts,language:'guarani'});
 const drawn=state.pages.flatMap(p=>p.texts.map(t=>t.text)).join(' ');
 assert.ok(drawn.includes('\u1ef9')&&drawn.includes('Ω')&&drawn.includes('Привет'),drawn.slice(0,200));
 assert.ok(!drawn.includes('?'),'sem ? no lugar do Unicode: '+drawn.slice(0,200));
}
// Continuidade: página cheia reflui, nenhum token some nem duplica
{
 const tokens=Array.from({length:3000},(_,i)=>`tok${String(i).padStart(4,'0')}`).join(' ');
 const {lib,state}=fakePdfLib();
 const doc=createDocument({title:'Longo',pages:[pageOf('# Capítulo\n\n'+tokens)]});
 const r=await renderPdfDocument(doc,lib,{});
 assert.ok(r.print.continuations>=1,'continuação inserida');
 const drawn=state.pages.flatMap(p=>p.texts.map(t=>t.text)).join(' ');
 for(const i of [1500,2999]) assert.ok(drawn.includes(`tok${String(i).padStart(4,'0')}`),`token ${i} presente`);
}
// Booklet: ordem frente-verso + brancas p/ múltiplo de 4
assert.deepEqual(bookletImpositionOrder(4),[3,0,1,2]);
assert.deepEqual(bookletImpositionOrder(8),[7,0,1,6,5,2,3,4]);
{
 const {lib}=fakePdfLib();
 const doc=createDocument({title:'Livrinho',pages:[1,2,3,4,5].map(i=>pageOf(`# Página ${i}\n\nTexto ${i}.`))});
 const r=await renderPdfDocument(doc,lib,{profile:'booklet'});
 assert.equal(r.print.totalPages,8);assert.equal(r.print.blankPages,3);
 assert.deepEqual(r.pageMap.map(e=>e.outputPage).sort((a,b)=>a-b),[1,2,3,4,5,6,7,8]);
}
// Sangria: gráfica 3mm, Trim/BleedBox, folha maior que o trim
{
 const o=normalizePrintOptions({profile:'grafica'});
 assert.equal(o.bleedMm,3);assert.equal(o.trimBox,true);assert.equal(o.bleedBox,true);
 const g=printPageGeometry({width:595,height:842},{profile:'grafica'});
 assert.ok(g.mediaWidth>g.trimWidth&&g.bleedBox[0]<g.trimBox[0]&&g.bleedBox[2]>g.trimBox[2]);
 const {lib,state}=fakePdfLib();
 const doc=createDocument({title:'Gráfica',pages:[pageOf('# Título\n\nTexto.')]});
 const r=await renderPdfDocument(doc,lib,{profile:'grafica'});
 assert.ok(state.pages[0].boxes.TrimBox&&state.pages[0].boxes.BleedBox,'caixas na página');
 assert.ok(r.report.some(l=>/sangria 3mm/i.test(l)),r.report.join(' | '));
}
console.log('fonte-unicode-continuidade-booklet-sangria ok');
