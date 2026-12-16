import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { bubbleTranslationPrompt, groupBubbles, mangaOcrRoute, planMangaRegions } from '../assets/manga.js';

// Ideia geral dos pipelines livres de mangá (detectar -> OCR -> região/
// máscara -> traduzir com contexto -> redesenhar), reimplementada aqui:
// nenhum código/modelo de desktop/GPU foi copiado para o navegador.
const lines = [
  { text: '行くぞ', bbox: { x0: 700, y0: 100, x1: 740, y1: 260 }, confidence: 91 },
  { text: '待って', bbox: { x0: 640, y0: 110, x1: 680, y1: 250 }, confidence: 89 },
  { text: 'ドーン', bbox: { x0: 120, y0: 520, x1: 420, y1: 650 }, confidence: 77 },
];
const bubbles = groupBubbles(lines, 1000, 'rtl');
assert.equal(bubbles[0].orientation, 'vertical');
assert.equal(bubbles[0].text, '行くぞ待って');
assert.equal(bubbles[0].lineBoxes.length, 2);

const regions = planMangaRegions(bubbles, { pageWidth: 1000, pageHeight: 1400 });
assert.equal(regions[0].kind, 'fala');
assert.equal(regions[0].paint, 'caixa-cor-amostrada');
assert.ok(regions[0].mask.x0 >= 0 && regions[0].mask.x1 <= 1000);
assert.equal(regions.at(-1).kind, 'onomatopeia-provavel');
assert.equal(regions.at(-1).paint, 'arte-intacta-nota');

bubbles.forEach((b, i) => { b.region = regions[i].kind; });
const prompt = bubbleTranslationPrompt(
  [{ ...bubbles[0], page: 3 }, { ...bubbles.at(-1), page: 3 }],
  { kind: 'mangá', sourceLanguage: 'japonês', targetLanguage: 'português brasileiro', glossaryText: '行く = ir' });
assert.match(prompt, /contexto da página e da ordem de leitura/);
assert.match(prompt, /"page":3/);
assert.match(prompt, /"orientation":"vertical"/);
assert.match(prompt, /"region":"onomatopeia-provavel"/);
assert.match(prompt, /mesma ordem/);

assert.deepEqual(mangaOcrRoute('japonês'), {
  engine: 'tesseract', language: 'jpn+jpn_vert', specialized: 'manga-ocr-opcional',
});
assert.equal(mangaOcrRoute('coreano').language, 'kor');
assert.equal(mangaOcrRoute('inglês').specialized, null);

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(manga.includes('bubbleTranslationPrompt(batch'));
assert.ok(manga.includes('planMangaRegions(bubbles'));
const credits = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8');
for (const name of ['manga-image-translator', 'BallonsTranslator', 'comic-translate', 'Koharu', 'manga-ocr', 'mokuro'])
  assert.ok(credits.includes(name), name);
const doc = readFileSync(new URL('../docs/comparacao-tradutores-manga-20261216.md', import.meta.url), 'utf8');
for (const term of ['GPL-3.0', 'Apache-2.0', 'AGPL-3.0', 'modelo', 'NÃO PROVADO'])
  assert.ok(doc.includes(term), term);
console.log('mangá GitHub compatível ok');
