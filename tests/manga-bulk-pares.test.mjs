import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { batchBubbles, planChapters, groupPageNames, chapterTitle } from '../assets/manga.js';
import { alignPair, glossaryFromPair, pairCache, relevantGlossary, mergeGlossary, splitSegments } from '../assets/pares.js';

// Fila de capítulos: CBZ/PDF por capítulo, imagens soltas num capítulo só,
// ordem natural (capítulo 2 antes do 10).
const chapters = planChapters([
  { name: 'capitulo-10.cbz' }, { name: 'capitulo-2.cbz' },
  { name: 'p2.png', type: 'image/png' }, { name: 'p1.png', type: 'image/png' },
  { name: 'capitulo-1.pdf' },
]);
assert.deepEqual(chapters.map(c => c.title), ['capitulo 1', 'capitulo 2', 'capitulo 10', 'paginas']);
assert.deepEqual(chapters.at(-1).files.map(f => f.name), ['p1.png', 'p2.png']);
assert.equal(chapterTitle('One_Piece-001.cbz'), 'One Piece 001');

// ZIP com uma pasta por capítulo vira vários capítulos.
const groups = groupPageNames(['cap2/002.jpg', 'cap1/001.jpg', 'cap1/002.jpg', 'cap2/001.jpg', 'leia-me.txt']);
assert.deepEqual(groups.map(g => [g.folder, g.pages.length]), [['cap1', 2], ['cap2', 2]]);

// Lote de balões entre páginas: teto de itens e de caracteres.
const bubbles = Array.from({ length: 100 }, (_, i) => ({ text: 'balão ' + i, page: 1 + (i % 5) }));
const batches = batchBubbles(bubbles);
assert.ok(batches.every(b => b.length <= 48));
assert.equal(batches.flat().length, 100);
assert.ok(batchBubbles([{ text: 'x'.repeat(5000) }, { text: 'y'.repeat(5000) }]).length === 2);

// Par de idiomas: trechos alinhados viram memória, termo repetido vira
// glossário, balão igual sai do cache sem gastar a chave.
const original = [
  'Seasoned knight rolled a Wild Die at dawn.',
  'The Wild Die decided the Seasoned knight fate.',
  'A Wild Die again for the Seasoned knight.',
].join('\n\n');
const translated = [
  'Cavaleiro Experiente rolou um Dado Selvagem ao amanhecer.',
  'O Dado Selvagem decidiu o destino do Cavaleiro Experiente.',
  'Um Dado Selvagem de novo para o Cavaleiro Experiente.',
].join('\n\n');
const segments = alignPair(original, translated, 'português brasileiro');
assert.equal(segments.length, 3);
assert.equal(segments[0].translation, translated.split('\n\n')[0]);
const terms = glossaryFromPair(segments);
assert.ok(terms.some(t => t.original === 'Wild Die' && t.translation === 'Dado Selvagem'), JSON.stringify(terms));
const cache = pairCache(segments);
assert.equal(cache.get('seasoned knight rolled a wild die at dawn.').text, segments[0].translation);
assert.equal(splitSegments('aa\n\nbb').length, 2);

// Glossário relevante: prompt do lote só leva termo que aparece nele.
const big = Array.from({ length: 60 }, (_, i) => ({ original: 'Termo' + i, translation: 'T' + i }));
big.push({ original: 'Wild Die', translation: 'Dado Selvagem' });
assert.deepEqual(relevantGlossary(big, ['rolled a Wild Die']).map(t => t.original), ['Wild Die']);
// Par manda na mescla.
assert.equal(mergeGlossary([{ original: 'Wild Die', translation: 'Dado Selvagem' }],
  [{ original: 'wild die', translation: 'ERRADO' }])[0].translation, 'Dado Selvagem');

// Memória Android: canvas solto página a página, bytes em vez de canvas vivo.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(manga.includes('canvas.width = canvas.height = 0'));
assert.ok(!manga.includes('outPages.push({ name: `pagina-${String(index + 1).padStart(3, \'0\')}.jpg`, canvas'));
assert.ok(manga.includes('makeMangaBulk') && manga.includes('onChapterDone'));
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok(app.includes('par-original') && app.includes('par-traduzido') && app.includes('makeMangaBulk'));
console.log('mangá bulk + par de idiomas ok');

// Escala: fila de mil capítulos, retomável pulando os já prontos.
const { queueId, queuePlan, queueSummary } = await import('../assets/fila.js');
const mil = Array.from({ length: 1000 }, (_, i) => ({ id: queueId('manga', `capitulo ${i + 1}`, 1000 + i), title: `capitulo ${i + 1}` }));
const doneIds = new Set(mil.slice(0, 640).map(c => c.id));
const plan = queuePlan(mil, doneIds);
assert.equal(plan.skipped.length, 640);
assert.equal(plan.pending.length, 360);
assert.equal(plan.pending[0].title, 'capitulo 641');
assert.deepEqual(queueSummary({ done: 360, skipped: 640, total: 1000 }),
  { done: 360, failed: 0, skipped: 640, total: 1000, remaining: 0 });
assert.notEqual(queueId('manga', 'capitulo 1', 10), queueId('livro', 'capitulo 1', 10));
const appFila = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok(appFila.includes('queueStore.doneIds') && appFila.includes('Livros em lote'));
console.log('fila mil capítulos retomável ok');
