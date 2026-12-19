// Campo 22:28 (ZIP v1.1.345): palavra quebrada em sílabas empilhadas
// ("Be-m-vind-o", "In-fo-rt-ú-ni-o"), texto vazando do balão e nota
// duplicando a pintura. Tipografia: palavra inteira ou não pinta.
import assert from 'node:assert/strict';
import { layoutBubble } from '../assets/layout.js';
import { planMangaRedraw, mangaRectsOverlap, placeMangaNote } from '../assets/manga.js';

const measure = (t, size) => t.length * size * 0.55;

// Caixa estreita vertical: encolhe a fonte, nunca quebra a palavra.
const estreita = layoutBubble('Bem-vindo~!', { x: 0, y: 0, width: 110, height: 300 }, measure);
assert.equal(estreita.fits, true);
assert.deepEqual(estreita.lines, ['Bem-vindo~!']);
assert.ok(estreita.size >= 12, `fonte legível: ${estreita.size}`);

// Palavra maior que a caixa mesmo na fonte mínima: não cabe, nomeado.
const impossivel = layoutBubble('Infortúnio', { x: 0, y: 0, width: 60, height: 300 }, measure);
assert.equal(impossivel.fits, false);
assert.ok(!impossivel.lines.some(l => l.length < 4), 'sem sílaba empilhada');

// Altura manda: muitas linhas em caixa baixa não vazam (antes: até 6
// linhas forçadas estouravam o balão e sobrepunham a arte vizinha).
const baixa = layoutBubble('Romance é uma boa sorte grande', { x: 0, y: 0, width: 200, height: 70 }, measure);
assert.ok(!baixa.fits || baixa.lines.length * baixa.size * 1.25 <= 70,
  `linhas cabem na altura: ${baixa.lines.length}x${baixa.size}`);

// ZIP83 campo: alargar jogava o português fora do balão. Caixa
// exata manda: texto encaixa dentro da caixa original+respiro.
const plan = planMangaRedraw(
  { text: 'x', translation: 'Bem-vindo~!', vision: true, confidence: 90,
    bbox: { x0: 1100, y0: 100, x1: 1190, y1: 420 },
    lineBoxes: [{ x0: 1100, y0: 100, x1: 1190, y1: 420 }] },
  { pageWidth: 1350, pageHeight: 1920, targetLanguage: 'português brasileiro' });
assert.equal(plan.action, 'paint');
assert.ok(plan.box.width <= 90 + 48 && plan.box.x >= 1100 - 24 &&
  plan.box.x + plan.box.width <= 1190 + 24, `caixa exata sem vazar: ${JSON.stringify(plan.box)}`);
assert.ok(plan.box.x + plan.box.width <= 1350, 'dentro da página');

// Sobreposição: retângulos que se cruzam são detectados; nota procura
// lugar livre longe da pintura já colocada.
assert.equal(mangaRectsOverlap({ x: 0, y: 0, width: 100, height: 50 },
  { x: 50, y: 25, width: 100, height: 50 }), true);
assert.equal(mangaRectsOverlap({ x: 0, y: 0, width: 100, height: 50 },
  { x: 100, y: 0, width: 100, height: 50 }), false);
const placed = [{ x: 700, y: 100, width: 300, height: 200 }];
const note = placeMangaNote({ x0: 600, y0: 120, x1: 690, y1: 200 },
  280, 60, 1350, 1920, placed);
assert.ok(!mangaRectsOverlap(note, placed[0]), 'nota fora da pintura');
assert.ok(note.x >= 0 && note.y >= 0 && note.x + note.width <= 1350 &&
  note.y + note.height <= 1920, 'nota dentro da página');

console.log('tipografia-manga-347 ok');
