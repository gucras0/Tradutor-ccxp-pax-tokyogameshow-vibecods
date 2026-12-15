import assert from 'node:assert';import fs from 'node:fs';
import {createProject,estimateBookTranslation,testProviderKey,layoutOnlyBook} from '../assets/api.js';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.match(app,/Prévia PDF \+ estimativa \(sem traduzir\)/);
assert.match(app,/Testar chave \(1 chamada mínima\)/);
assert.match(app,/Só diagramar \(sem traduzir, sem chave\)/);
const project=createProject({pages:['# Knight\n\nHello world.','## Village\n\nBell rings.'],pdfName:'x.pdf',glossary:[],pagesPerPart:1});
const est=estimateBookTranslation(project,{provider:'groq'});
assert.equal(est.pages,2);assert.equal(est.parts,2);
assert.ok(est.tokens.total.max>est.tokens.total.min>0);
assert.deepEqual(est.calls,{min:2,max:6});
assert.ok(est.costRange.max>0,'groq com preço na tabela datada');
assert.equal(estimateBookTranslation(project,{provider:'nvidia'}).costRange,null,'preço desconhecido dito, não inventado');
// testar chave: 1 chamada mínima, teto de tokens
let body;const r=await testProviderKey({provider:'groq',apiKey:'x',
 fetchImpl:async(u,o)=>{body=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({choices:[{message:{content:'OK'}}]})}}});
assert.equal(r.ok,true);assert.equal(body.max_tokens,8);assert.equal(body.temperature,0);
// só diagramar: PDF sem chave, texto original, prévia limita páginas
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
      load: async () => ({ getPageCount: () => state.pages.length }),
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
const full=await layoutOnlyBook(project,{pdfLib:fakePdfLib().lib});
assert.equal(full.pages,2);assert.ok(full.pdfBytes.length>=4);
assert.equal(new TextDecoder().decode(full.pdfBytes.slice(0,4)),'%PDF');
const prev=await layoutOnlyBook(project,{maxPages:1,pdfLib:fakePdfLib().lib});
assert.equal(prev.pages,1);
console.log('previa-estimativa ok');
