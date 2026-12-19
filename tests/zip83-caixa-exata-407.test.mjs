// ZIP83 campo 19/12/2026 v1.1.406: balões superiores mantiveram
// japonês dentro e português caiu fora/embaixo do balão (Uca, Uaa).
// Regra do Gustavo: cada caixinha exatamente do tamanho do texto
// original — alargar caixa da visão não pode vazar do balão.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planMangaRedraw } from '../assets/manga.js';

test('fala vertical da visão: caixa do português dentro da caixa exata', () => {
  const bbox = { x0: 100, y0: 60, x1: 190, y1: 380 };
  const plan = planMangaRedraw({ type: 'fala', vision: true, confidence: 95,
    text: 'ウキャ!!', translation: 'Uca, espera aí!!', bbox,
    lineBoxes: [{ x0: 125, y0: 80, x1: 165, y1: 360 }] },
    { pageWidth: 1000, pageHeight: 1400, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'paint');
  assert.ok(plan.box.x >= bbox.x0 - 24, 'caixa vazou à esquerda: ' + JSON.stringify(plan.box));
  assert.ok(plan.box.x + plan.box.width <= bbox.x1 + 24, 'caixa vazou à direita: ' + JSON.stringify(plan.box));
  const cobre = plan.maskRects.some(r => r.x <= 111 && r.y <= 66 &&
    r.x + r.width >= 179 && r.y + r.height >= 374);
  assert.ok(cobre, 'máscara apaga o japonês dentro da caixa: ' + JSON.stringify(plan.maskRects));
});
