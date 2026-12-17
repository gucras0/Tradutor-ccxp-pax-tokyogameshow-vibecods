import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  classifyMangaBubbleType,
  isMangaInvariantText,
  planMangaNoteLayout,
  planMangaRedraw,
  planMangaSfxFootnotes,
  placeMangaNote,
  summarizeMangaAudit,
} from '../assets/manga.js';
import { validateMangaVisionBubbles } from '../assets/vlm-layout.js';

const measure = (text, size) => [...String(text)].length * size * 0.55;

// Campo 17/12 06:04 (v1.1.353): os 22 "eco-ia" eram número de página,
// ano, "(45)" e copyright. Invariante não é falta de tradução nem
// deve gastar outra chamada; rótulo estrangeiro continua traduzível.
for (const text of ['2023', '(45)', '10', '1/25', '©2023 Jinushi'])
  assert.equal(isMangaInvariantText(text), true, text);
for (const text of ['SINGLE', 'COMICS', '出せ出せ', 'ヤニすう'])
  assert.equal(isMangaInvariantText(text), false, text);
assert.equal(planMangaRedraw({
  text: '2023', translation: '2023', type: 'titulo', confidence: 99,
  bbox: { x0: 600, y0: 100, x1: 760, y1: 180 },
}, { pageWidth: 1350, pageHeight: 1920 }).reason, 'invariante-preservado');

const audit = summarizeMangaAudit({
  stats: { pages: 1, outputPages: 1, bubbles: 2, pageCoverage: ['visao'] },
  pageBubbles: [[
    { page: 1, text: '10', translation: '10', type: 'legenda', invariant: true, redraw: 'preserve' },
    { page: 1, text: '出せ出せ', translation: 'Solta logo!', type: 'fala', redraw: 'paint' },
  ]],
});
assert.equal(audit.complete, true);
assert.equal(audit.metricas.baloesSemTraducao, 0);
assert.equal(audit.metricas.invariantesPreservados, 1);

// Classificação: palavra falada/título/rótulo não vira onomatopeia só
// porque a visão chamou assim; som/mimese de verdade continua rodapé.
assert.equal(classifyMangaBubbleType({ text: '出せ出せ', translation: 'Solta logo!', type: 'onomatopeia' }), 'fala');
assert.equal(classifyMangaBubbleType({ text: 'おじっ', translation: 'T-Tio!', type: 'onomatopeia' }), 'fala');
assert.equal(classifyMangaBubbleType({ text: 'ヤニすう', translation: 'Fumando', type: 'onomatopeia' }), 'legenda');
assert.equal(classifyMangaBubbleType({ text: '100%目', translation: '100% olho', type: 'onomatopeia' }), 'legenda');
assert.equal(classifyMangaBubbleType({ text: 'どーーん', translation: 'Bum', type: 'onomatopeia' }), 'onomatopeia');
assert.equal(classifyMangaBubbleType({ text: 'にこっ', translation: 'Sorriso', type: 'onomatopeia' }), 'onomatopeia');

const vision = validateMangaVisionBubbles({ bubbles: [
  { text: '2023', translation: '2023', type: 'titulo', x: 700, y: 80, w: 120, h: 50, confidence: 0.99 },
  { text: '出せ出せ', translation: 'Solta logo!', type: 'onomatopeia', x: 100, y: 100, w: 160, h: 80, confidence: 0.95 },
  { text: 'どーーん', translation: 'Bum', type: 'onomatopeia', x: 300, y: 100, w: 160, h: 80, confidence: 0.95 },
] }, 1350, 1920, { targetLanguage: 'português brasileiro' });
assert.equal(vision.bubbles[0].type, 'legenda');
assert.equal(vision.bubbles[0].invariant, true);
assert.equal(vision.bubbles[0].needsTranslation, undefined);
assert.equal(vision.bubbles[1].type, 'fala');
assert.equal(vision.bubbles[2].type, 'onomatopeia');

// Nota longa: nenhuma linha pode passar da caixa nem a caixa da página.
// Antes, >6 linhas virava uma linha enorme "(inteira no relatório)".
const longNote = 'Droga, esqueci meu passe e a reemissão demora muito; '.repeat(20).trim();
const note = planMangaNoteLayout(longNote, 1350, measure);
assert.ok(note.width <= 1350 - 4);
assert.ok(note.lines.length > 6, 'nota longa quebra em linhas, sem truncar');
assert.ok(note.lines.every(line => measure(line, note.size) <= note.width - 12),
  'toda linha cabe na nota');
assert.equal(note.lines.join(' ').replace(/\s+/g, ' '), longNote);
const placed = placeMangaNote({ x0: 0, y0: 1800, x1: 200, y1: 1900 },
  note.width, note.height, 1350, 1920, [], 180);
assert.ok(placed.x >= 2 && placed.x + placed.width <= 1348);
assert.ok(placed.y + placed.height <= 1920 - 180 - 2,
  'nota respeita a faixa reservada do rodapé');

// Rodapé: palavra longa também quebra dentro da coluna.
const foot = planMangaSfxFootnotes([
  { translation: 'Supercalifragilisticoexpialidoso'.repeat(3), bbox: { x0: 100, y0: 100, x1: 300, y1: 220 } },
], 1350, 1920, measure, []);
assert.ok(foot.footer.lines.every(line => measure(line.text, foot.footer.size) <= line.width),
  'linha do rodapé cabe na coluna');
assert.ok(foot.footer.y + foot.footer.height <= 1920);

const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /invariantesPreservados/);
assert.match(manga, /footerReserve/);
assert.doesNotMatch(manga, /inteira no relatório/);
console.log('eco-ia-nota-corte-rodape-classificacao-354 ok');
