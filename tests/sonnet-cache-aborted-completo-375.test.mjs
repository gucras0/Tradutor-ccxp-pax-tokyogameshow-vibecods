// Sonnet SWARM-01: cache por página sem identidade, aborted não
// declarado, tradução de uma letra descartada, completo cego a
// tradução descartada, duplicado apagando fala repetida, piso do
// fit contra interior estreito, normalização fresca × guardada.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planMangaRedraw, summarizeMangaAudit, fitMangaPaintBox,
  isDuplicateDraw, targetUsesLatin, normalizeVisionBubbles,
  mangaPageCacheIdentity, mangaCacheHitMatches } from '../assets/manga.js';

const bbox = { x0: 100, y0: 100, x1: 260, y1: 220 };
const plan = (text, translation, targetLanguage) => planMangaRedraw(
  { text, translation, type: 'fala', confidence: 90, bbox },
  { pageWidth: 1000, pageHeight: 1400, targetLanguage });

// 3) Uma letra latina é tradução; alvo não-latino fora da lista antiga
//    não cai em lixo; eco japonês p/ português continua barrado.
assert.equal(plan('そう！', 'É!', 'Português').action, 'paint');
assert.equal(plan('そう！', 'Привіт', 'Ucraniano').action, 'paint');
assert.equal(plan('そう！', 'ใช่', 'Thai').action, 'paint');
assert.equal(plan('こんにちは', 'こんにちは', 'Português').action, 'preserve');
assert.equal(targetUsesLatin('Português'), true);
assert.equal(targetUsesLatin('Japanese'), false);
assert.equal(targetUsesLatin('Ucraniano'), false);

// 4) Completo enxerga tradução descartada e duplicado preservado.
const audit = summarizeMangaAudit({ stats: { pages: 1, outputPages: 1,
  pageCoverage: ['visao'] }, pageBubbles: [[
  { text: 'こんにちは', translation: 'Olá', confidence: 90, bbox,
    redraw: 'preserve', redrawReason: 'traducao-eco-ocr' }]] });
assert.equal(audit.complete, false);
assert.equal(audit.metricas.traducoesDescartadas, 1);
const dupAudit = summarizeMangaAudit({ stats: { pages: 1, outputPages: 1,
  pageCoverage: ['visao'] }, pageBubbles: [[
  { text: 'はい', translation: 'Sim.', confidence: 90, bbox,
    redraw: 'preserve', redrawReason: 'duplicado-na-pagina' }]] });
assert.equal(dupAudit.complete, false);
assert.equal(dupAudit.metricas.duplicadosPreservados, 1);

// 5) Fala repetida longe pinta; duplicata no mesmo lugar preserva.
const drawn = [{ norm: 'ha', bbox: { x0: 100, y0: 100, x1: 200, y1: 200 } }];
assert.equal(isDuplicateDraw({ x0: 500, y0: 500, x1: 600, y1: 600 }, drawn), false);
assert.equal(isDuplicateDraw({ x0: 110, y0: 110, x1: 210, y1: 210 }, drawn), true);

// 6) Interior refinado estreito (66px) gera candidata.
const fitted = fitMangaPaintBox({ x: 0, y: 0, width: 66, height: 200 },
  'Hã?', 1000, 1400, [], (t, s) => t.length * s * 0.55,
  { strictInside: true, anchor: { x: 0, y: 0, width: 66, height: 200 } });
assert.ok(fitted, 'fit estreito não pode ser null');

// 7) Normalização única fresca × guardada.
const [nb] = normalizeVisionBubbles(
  [{ text: 'はい', translation: 'Sim.', bbox }], 3);
assert.equal(nb.vision, true);
assert.equal(nb.page, 3);
assert.equal(nb.order, 1);
assert.deepEqual(nb.lineBoxes, [bbox]);

// 1) Identidade da página no cache: capítulo/página diferente não casa;
//    legado sem identidade continua valendo (Retomar não regasta).
const idA = mangaPageCacheIdentity({ name: 'p001.jpg', blob: { size: 111 } }, 'cap-a');
const idB = mangaPageCacheIdentity({ name: 'p001.jpg', blob: { size: 111 } }, 'cap-b');
assert.equal(mangaCacheHitMatches({ pageIdentity: idA, targetLanguage: 'Português' },
  idA, 'Português'), true);
assert.equal(mangaCacheHitMatches({ pageIdentity: idA }, idB, 'Português'), false);
assert.equal(mangaCacheHitMatches({ pageIdentity: idA, targetLanguage: 'Inglês' },
  idA, 'Português'), false);
assert.equal(mangaCacheHitMatches({ bubbles: [] }, idB, 'Português'), true);

// 2) aborted declarado no módulo (pushMangaPage não dá ReferenceError).
const src = fs.readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(src, /const aborted = \(\) => Object\.assign/);
assert.doesNotMatch(src, /items\?\.\[i\]\.text/);
assert.match(src, /cacheScope: chapter\.id/);
console.log('ok sonnet cache/aborted/completo/duplicado/fit');
