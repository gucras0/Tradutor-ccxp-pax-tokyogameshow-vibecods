import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url),'utf8');
// Ticket 186: canvas_vivos=-2 nao pode repetir.
assert.match(manga, /canvasVivos=Math\.max\(0,/);
// Aba escondida: pausa trabalho pesado entre paginas OCR.
assert.match(manga, /aba-escondida-pausa-pesado/);
assert.match(manga, /document\.hidden/);
console.log('campo-2031-ticket186-visibility-1308 ok');
