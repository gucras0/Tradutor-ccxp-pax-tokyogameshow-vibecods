// Única fonte das dependências externas (antes: URLs soltas em api/manga/app).
// Carregamento preguiçoso: nada baixa até o fluxo precisar.
const CDN = {
  pdfjs: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs',
  pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs',
  pdfLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js',
  jsZip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js',
  tesseractWorker: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
  tesseractCore: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5',
  tessdata: 'https://tessdata.projectnaptha.com/4.0.0',
  fontkit: 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm',
  hebrewFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Regular.ttf',
  hebrewFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Bold.ttf'
};
const cache = new Map();
function load(key, pick = mod => mod) {
  if (!cache.has(key)) cache.set(key, import(CDN[key]).then(pick));
  return cache.get(key);
}
export async function loadPdfJs() {
  const pdfjs = await load('pdfjs');
  pdfjs.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
  return pdfjs;
}
export const loadPdfLib = () => load('pdfLib');
// fontkit só quando exporta PDF com fonte original p/ reembutir (lazy).
export const loadFontkit = () => load('fontkit', mod => mod.default || mod);
// Fonte hebraica (Noto Sans Hebrew, OFL) só ao exportar PDF p/ hebraico.
export async function loadHebrewFonts() {
  const [regular, bold] = await Promise.all([CDN.hebrewFont, CDN.hebrewFontBold]
    .map(url => fetch(url).then(r => { if (!r.ok) throw new Error('fonte hebraica'); return r.arrayBuffer(); })));
  return { regular: new Uint8Array(regular), bold: new Uint8Array(bold) };
}
export const loadJsZip = () => load('jsZip', mod => mod.default);
export const loadTesseract = () => load('tesseract', mod => mod.default);
export const tesseractPaths = () => ({
  workerPath: CDN.tesseractWorker, corePath: CDN.tesseractCore, langPath: CDN.tessdata
});
