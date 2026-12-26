import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
// ZIP 16:11 v1.2.91: paginas 13-33 zeradas, "reconhecerMs is not
// defined". PPOCR primario sucede, bloco Tesseract e pulado, e o
// pageEvent final usava reconhecerMs/tiles declarados so dentro
// do bloco; o throw caia no catch e zerava a pagina lida.
assert.match(s, /let reconhecerMs = 0;\s*\n\s*let tiles = \[\];/);
assert.doesNotMatch(s, /const reconhecerMs = lap\(\);/);
assert.doesNotMatch(s, /const tiles = planMangaOcrTiles/);
assert.match(s, /tiles = planMangaOcrTiles/);
assert.match(s, /reconhecerMs = lap\(\);/);
console.log('zip1611-ocr-reconhecer-1347 ok');
