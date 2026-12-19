// ZIP82 campo 19/12/2026 v1.1.406: título ONE PIECE igual ao
// original virou eco-ia/sem-tradução e capítulo incompleto;
// resíduo japonês vertical sobrou ao lado do português no balão.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isMangaTitleInvariant, planMangaRedraw } from '../assets/manga.js';
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');

test('título igual ao original é invariante, não sem-tradução', () => {
  assert.equal(isMangaTitleInvariant({ type: 'titulo', text: 'ONE PIECE' }), true);
  assert.equal(isMangaTitleInvariant({ type: 'fala', text: 'ONE PIECE' }), false);
  assert.equal(isMangaTitleInvariant({ type: 'titulo', text: '第1201話' }), false);
  const plan = planMangaRedraw({ type: 'titulo', text: 'ONE PIECE', translation: 'ONE PIECE',
    untranslated: true, bbox: { x0: 400, y0: 1200, x1: 600, y1: 1260 } },
    { pageWidth: 1000, pageHeight: 1400, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'preserve');
  assert.equal(plan.reason, 'titulo-invariante-preservado');
  assert.match(manga, /isMangaTitleInvariant\(bubble\)/);
});

test('balão de fala refinado: máscara cobre o letreiro vertical inteiro', () => {
  const plan = planMangaRedraw({ type: 'fala', text: '戦士達よ来たぞ', translation: 'Guerreiros, vocês vieram',
    refinedBox: true, confidence: 99,
    bbox: { x0: 60, y0: 80, x1: 220, y1: 420 },
    lineBoxes: [{ x0: 120, y0: 100, x1: 170, y1: 400 }] },
    { pageWidth: 1000, pageHeight: 1400, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'paint');
  const cobre = plan.maskRects.some(r => r.x <= 106 && r.y <= 86 &&
    r.x + r.width >= 184 && r.y + r.height >= 414);
  assert.ok(cobre, 'máscara tem que apagar o japonês dentro da caixa exata: ' + JSON.stringify(plan.maskRects));
});
