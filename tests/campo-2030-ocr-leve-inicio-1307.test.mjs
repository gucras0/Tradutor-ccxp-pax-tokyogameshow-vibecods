import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url),'utf8');
const leve = readFileSync(new URL('../assets/ocr-ia-leve.js', import.meta.url),'utf8');
// Preload no comeco do OCR, antes do loop de paginas.
const preload = manga.indexOf('OCR IA leve livre no comeco');
const loop = manga.indexOf('for (const [index, page] of pages.entries())');
assert.ok(preload > 0 && preload < loop, 'preload antes das paginas');
// PP-OCR primario em toda pagina, Tesseract reserva.
assert.match(manga, /ppocr-primario/);
assert.ok(manga.indexOf('ppocr-primario') < manga.indexOf('const tiles = planMangaOcrTiles'),
  'PP-OCR antes dos tiles Tesseract');
// Cache persistente dos pesos, download uma vez.
assert.ok(leve.includes("caches?.open('ppocrv5-cache-v1')"));
assert.match(leve, /ppocrv5-cache-v1/);
console.log('campo-2030-ocr-leve-inicio-1307 ok');
