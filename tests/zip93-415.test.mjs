import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMangaLetteringMask, cleanMangaLetteringRegions } from '../assets/manga.js';
import { shadowCandidateWeakness, compareDetectorCoverage } from '../assets/manga-hibrido.js';
import { validateMangaVisionBubbles } from '../assets/vlm-layout.js';

// ZIP93 campo v414: regiao detector 837,783-906,858 inkRatio 0.0165
// (arte esparsa) barrava Pronto; japones sobrava dentro do balao
// porque a mascara grande (letreiro+arte) retornava null; balao
// "!!" rejeitado sem-texto escondia cobertura.
test('ZIP93 detector: tinta esparsa de arte e fraca nomeada, fala densa nao', () => {
  const arte = { bbox: { x0: 837, y0: 783, x1: 906, y1: 858 },
    fill: 0.527, inkRatio: 0.0165, coreInkRatio: 0.0165,
    inkRuns: { col: 2, row: 2 }, pageWidth: 1179, pageHeight: 1724 };
  assert.ok(shadowCandidateWeakness(arte).includes('tinta-esparsa-sem-letreiro'));
  const fala = { ...arte, inkRatio: 0.11, coreInkRatio: 0.10,
    inkRuns: { col: 3, row: 6 } };
  assert.deepEqual(shadowCandidateWeakness(fala), []);
  const cov = compareDetectorCoverage([arte], []);
  assert.equal(cov.missed.length, 0);
  assert.equal(cov.weakMissed.length, 1);
});

test('ZIP93 mascara grande com arte: subdivide e apaga o letreiro', () => {
  const W = 400, H = 300;
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  const ink = (x, y, w, h) => { for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) { const p = (j * W + i) * 4;
      data[p] = data[p + 1] = data[p + 2] = 0; } };
  // Arte densa metade direita (fundo dominante some na caixa toda)
  ink(220, 0, 180, H); for (let y = 0; y < H; y += 24) { for (let x=230;x<390;x+=24){const q=(y*W+x)*4;data[q]=data[q+1]=data[q+2]=255;} }
  ink(220, 0, 4, H);
  // Letreiro japones-like: colunas de glifos metade esquerda branca
  for (const gx of [40, 90, 140]) for (let gy = 30; gy < 260; gy += 42) {
    ink(gx, gy, 26, 5); ink(gx + 10, gy, 5, 30); ink(gx, gy + 25, 26, 5);
  }
  const rect = { x: 10, y: 10, width: 380, height: 280 };
  const built = buildMangaLetteringMask(data, W, H, rect);
  assert.ok(built, 'mascara grande retornou null e o japones fica');
  const region = cleanMangaLetteringRegions(data, W, H, [rect]);
  assert.ok(region);
  // Pixel do glifo (50,32) limpo; arte densa (300,3) intacta.
  const at = (x, y) => region.data[((y - region.y) * region.width + x - region.x) * 4];
  assert.ok(at(50, 32) > 200, `glifo sobrou: ${at(50, 32)}`);
  assert.ok(at(300, 12) < 80, 'arte apagada');
});

test('ZIP93 balao so pontuacao nao some: invariante nomeado', () => {
  const out = validateMangaVisionBubbles({ bubbles: [
    { text: '!!', translation: '!!', type: 'fala', x: 550, y: 810, w: 70, h: 60, confidence: 0.9 },
    { text: '行くぞ', translation: 'Vamos!', type: 'fala', x: 100, y: 100, w: 80, h: 200, confidence: 0.95 },
  ] }, 1179, 1724, { targetLanguage: 'português' });
  assert.equal(out.rejected, 0, JSON.stringify(out.rejectedReasons));
  assert.equal(out.bubbles.length, 2);
  assert.equal(out.bubbles[0].invariant, true);
});

import { fitMangaPaintBox, fixMangaProperNameTranslation } from '../assets/manga.js';
import { isMangaInvariant } from '../assets/manga-invariante.js';
test('veredito v414: alargamento transparente nao invade vizinho', () => {
  const measure = (t, s) => t.length * s * 0.52;
  const box = { x: 500, y: 200, width: 90, height: 420 };
  const neighbor = { x: 610, y: 200, width: 200, height: 420 };
  const fit = fitMangaPaintBox(box, 'O verdadeiro poder esta sendo revelado agora...!?',
    1179, 1724, [], measure,
    { shape: true, anchor: { ...box }, transparent: true, avoidRects: [neighbor] });
  if (fit) for (const c of fit.candidates)
    assert.ok(c.box.x + c.box.width <= neighbor.x + 1 ||
      c.box.x >= neighbor.x + neighbor.width - 1,
      `candidata invadiu vizinho: ${JSON.stringify(c.box)}`);
});
test('veredito v414: placa traduzivel nao e invariante, titulo sim', () => {
  for (const t of ['DANGER', 'EXIT', 'WARNING', 'NO ENTRY'])
    assert.equal(isMangaInvariant({ type: 'legenda', text: t }), false, t);
  assert.equal(isMangaInvariant({ type: 'legenda', text: 'ONE PIECE' }), true);
  assert.equal(fixMangaProperNameTranslation('シュリ', 'Schli'), 'Shuri');
});
