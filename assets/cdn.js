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
  hebrewFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Bold.ttf',
  unicodeFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Regular.ttf',
  unicodeFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Bold.ttf',
  ethiopicFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Regular.ttf',
  ethiopicFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Bold.ttf',
  devanagariFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf',
  devanagariFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Bold.ttf',
  bengaliFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansBengali/NotoSansBengali-Regular.ttf',
  bengaliFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansBengali/NotoSansBengali-Bold.ttf',
  tamilFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansTamil/NotoSansTamil-Regular.ttf',
  tamilFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansTamil/NotoSansTamil-Bold.ttf',
  thaiFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansThai/NotoSansThai-Regular.ttf',
  thaiFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansThai/NotoSansThai-Bold.ttf',
  arabicFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansArabic/NotoSansArabic-Regular.ttf',
  arabicFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansArabic/NotoSansArabic-Bold.ttf',
  // CJK preguiçosa: ~16 MB cada, só baixa a do bloco presente e fica
  // no cache de fontes; negrito reusa a regular (não baixar 2x16 MB).
  cjkScFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf',
  cjkJpFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@main/Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf',
  cjkKrFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@main/Sans/OTF/Korean/NotoSansCJKkr-Regular.otf'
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
const fontCache=new Map();
export async function cachedFont(url){
 if(fontCache.has(url))return fontCache.get(url);
 const job=(async()=>{
  try{const c=await caches.open('tradutor-fontes-v1');const hit=await c.match(url);
   if(hit)return new Uint8Array(await hit.arrayBuffer());
   const r=await fetch(url);if(!r.ok)throw new Error('fonte');
   c.put(url,r.clone()).catch(()=>{});return new Uint8Array(await r.arrayBuffer());
  }catch{const r=await fetch(url);if(!r.ok)throw new Error('fonte');return new Uint8Array(await r.arrayBuffer());}
 })();
 fontCache.set(url,job);return job;
}
export async function loadHebrewFonts() {
  const [regular, bold] = await Promise.all([CDN.hebrewFont, CDN.hebrewFontBold].map(cachedFont));
  return { regular, bold };
}
export const loadJsZip = () => load('jsZip', mod => mod.default);
export const loadTesseract = () => load('tesseract', mod => mod.default);
export const tesseractPaths = () => ({
  workerPath: CDN.tesseractWorker, corePath: CDN.tesseractCore, langPath: CDN.tessdata
});
// Fonte Unicode (Noto Sans, OFL) só quando o texto sai do WinAnsi
// (guarani, tupi, grego, cirílico...): sem ela viraria '?' no PDF.
// Script que a fonte precisa cobrir: Noto Sans cobre cirílico
// (ucraniano Є І Ї Ґ) e Latin Extended Additional (iorubá ẹ ọ ṣ),
// mas NÃO etiópico (amárico/tigrínia ሀ ለ ሐ) — esse baixa a Noto
// Sans Ethiopic, preguiçosa, só quando o texto tem o bloco.
export function scriptNeeds(text = '') {
  const t = String(text || '');
  if (/[\u1200-\u137F]/.test(t)) return 'ethiopic';
  if (/[\u0900-\u097F]/.test(t)) return 'devanagari';
  if (/[\u0980-\u09FF]/.test(t)) return 'bengali';
  if (/[\u0B80-\u0BFF]/.test(t)) return 'tamil';
  if (/[\u0E00-\u0E7F]/.test(t)) return 'thai';
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(t)) return 'arabic';
  if (/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(t)) return 'cjk';
  if (/[\u0400-\u04FF]/.test(t)) return 'cyrillic';
  if (/[\u0100-\u024F\u1E00-\u1EFF]/.test(t)) return 'latin-ext';
  return 'latin';
}
// Fonte por script, preguiçosa: só baixa a do bloco presente.
// CJK entra preguiçosa (1.1.20): kana→JP, hangul→KR, han→SC.
const SCRIPT_FONTS = {
  ethiopic: ['ethiopicFont', 'ethiopicFontBold'],
  devanagari: ['devanagariFont', 'devanagariFontBold'],
  bengali: ['bengaliFont', 'bengaliFontBold'],
  tamil: ['tamilFont', 'tamilFontBold'],
  thai: ['thaiFont', 'thaiFontBold'],
  arabic: ['arabicFont', 'arabicFontBold'],
  'cjk-sc': ['cjkScFont', 'cjkScFont'], 'cjk-jp': ['cjkJpFont', 'cjkJpFont'],
  'cjk-kr': ['cjkKrFont', 'cjkKrFont']
};
export function cjkScript(text = '') {
  const t = String(text || '');
  if (/[\u3040-\u30FF]/.test(t)) return 'cjk-jp';
  if (/[\uAC00-\uD7AF]/.test(t)) return 'cjk-kr';
  if (/[\u4E00-\u9FFF]/.test(t)) return 'cjk-sc';
  return null;
}
export async function loadUnicodeFonts(text = '') {
  const [r, b] = SCRIPT_FONTS[cjkScript(text) || scriptNeeds(text)] || ['unicodeFont', 'unicodeFontBold'];
  const [regular, bold] = await Promise.all([CDN[r], CDN[b]].map(cachedFont));
  return { regular, bold };
}
export const needsUnicodeFont = (text = '') => /[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/.test(String(text || ''));
