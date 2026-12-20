import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planMangaRedraw, fitMangaSpeechExactAnchor,
  mangaMaskUnionDecision } from '../assets/manga.js';

const measure = (t, s) => t.length * s * 0.55;
const W = 1179, H = 1724;

test('parcial16 balao 6 coluna estreita pinta no lugar, nao nota', () => {
  const b = { type: 'fala', vision: true,
    text: '半分正解だ！彼らを救いたい！この名品も楽しみたい！',
    translation: 'Metade está certo! Quero salvá-los! E quero aproveitar esta obra-prima!',
    bbox: { x0: 406, y0: 890, x1: 498, y1: 1724 },
    lineBoxes: [{ x0: 406, y0: 890, x1: 498, y1: 1724 }] };
  const plan = planMangaRedraw(b, { pageWidth: W, pageHeight: H,
    targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'paint');
  assert.ok(plan.maskRects.length >= 1);
  const union = { x: 394, y: 878, width: 116, height: 846 };
  assert.equal(mangaMaskUnionDecision(union, W, H).paint, true);
  // painel largo continua barrado
  assert.equal(mangaMaskUnionDecision(
    { x: 0, y: 0, width: 900, height: 900 }, W, H).paint, false);
});

test('parcial16 balao 3 ancora exata nao vetada por vizinho encostando', () => {
  const box = { x: 187, y: 130, width: 95, height: 290 };
  const anchor = { x: 193, y: 136, width: 83, height: 278 };
  const vizinho = { x: 150, y: 100, width: 200, height: 400 };
  const fitted = fitMangaSpeechExactAnchor(box,
    'Diz-se que o pioneiro em nosso país foi Yukichi Fukuzawa, que o trouxe da América há mais de uma década...',
    W, H, [], measure, { anchor, avoidRects: [vizinho] });
  assert.ok(fitted, 'fala cabe na ancora exata');
  assert.ok(fitted.textRect.x >= anchor.x - 2);
});

import { classifyMangaBubbleType } from '../assets/manga.js';
test('parcial17 balao 14 mimese repetida onomatopeia, 19 fala curta ancora', () => {
  assert.equal(classifyMangaBubbleType({ type: 'fala',
    text: 'キョロ\nキョロ', translation: 'Olha\nOlha' }), 'onomatopeia');
  const anchor = { x: 96, y: 1503, width: 126, height: 100 };
  const fitted = fitMangaSpeechExactAnchor(
    { x: 118, y: 1499, width: 67, height: 117 }, '...Sim', W, H, [],
    measure, { anchor, avoidRects: [{ x: 80, y: 1480, width: 200, height: 160 }] });
  assert.ok(fitted);
});

import { planMangaRedraw as plan2, mangaNoteBox } from '../assets/manga.js';
test('parcial17 mimese: negativos e asterisco rodape noteBox', () => {
  assert.equal(classifyMangaBubbleType({ type: 'fala', text: 'カタカナ', translation: 'palavra' }), 'fala');
  assert.equal(classifyMangaBubbleType({ type: 'fala', text: 'キョロ', translation: 'olha' }), 'fala');
  const b = { type: 'onomatopeia', text: 'キョロキョロ', translation: 'Olha Olha',
    bbox: { x0: 503, y0: 1122, x1: 560, y1: 1257 } };
  const plan = plan2(b, { pageWidth: W, pageHeight: H });
  assert.equal(plan.action, 'note');
  assert.equal(plan.reason, 'onomatopeia-asterisco-rodape');
  const nb = mangaNoteBox(b, W, H);
  assert.ok(nb.x + nb.width <= W && nb.y + nb.height <= H);
});
