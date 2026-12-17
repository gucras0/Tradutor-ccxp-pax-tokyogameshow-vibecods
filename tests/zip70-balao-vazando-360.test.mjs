// ZIP70 (piloto Shōnen p.35, v1.1.358): complete:true mas texto
// vazando do balão — "Mas o aluguel..." acima/abaixo do balão oval,
// "Vou dar o meu melhor!" sobre a arte, fala de baixo sobre o painel
// e máscara retangular apagando o formato do balão. Causa: a busca
// da caixa pintada alargava/deslocava para fora do interior refinado
// e premiava fonte gigante; nota ao lado de japonês contava completo.
import assert from 'node:assert/strict';
import { fitMangaPaintBox, planMangaRedraw, summarizeMangaAudit }
  from '../assets/manga.js';

const measure = (text, size) => text.length * size * 0.52;
const inside = (r, a) => r.x >= a.x - 0.5 && r.y >= a.y - 0.5 &&
  r.x + r.width <= a.x + a.width + 0.5 &&
  r.y + r.height <= a.y + a.height + 0.5;

// Balão oval refinado (interior real provado por pixels): a caixa
// pintada e o texto real ficam DENTRO do interior, fonte encolhe.
const interior = { x: 730, y: 60, width: 170, height: 230 };
const fitted = fitMangaPaintBox(
  { x: 724, y: 54, width: 182, height: 242 },
  'Mas o aluguel grátis só vale se você conseguir exorcizar o espírito.',
  959, 1400, [], measure, { strictInside: true, anchor: interior });
assert.ok(fitted, 'tradução longa ainda pinta dentro do balão');
assert.ok(inside(fitted.box, interior),
  `caixa pintada vazou do interior: ${JSON.stringify(fitted.box)}`);
assert.ok(inside(fitted.textRect, interior),
  `texto vazou do interior: ${JSON.stringify(fitted.textRect)}`);
assert.ok(fitted.layout.size <= 27,
  `fonte gigante em página de 959px: ${fitted.layout.size}`);

// Sem refinamento: caixa candidata não pode morar majoritariamente
// fora da caixa do balão (texto sobre arte/painel vizinho).
const spiky = fitMangaPaintBox(
  { x: 300, y: 90, width: 150, height: 260 },
  'Vou dar o meu melhor!!', 959, 1400, [], measure);
assert.ok(spiky, 'fala curta pinta');
const ix = Math.max(0, Math.min(spiky.box.x + spiky.box.width, 450) -
  Math.max(spiky.box.x, 300));
const iy = Math.max(0, Math.min(spiky.box.y + spiky.box.height, 350) -
  Math.max(spiky.box.y, 90));
assert.ok(ix * iy >= spiky.box.width * spiky.box.height * 0.55,
  `caixa majoritariamente fora do balão: ${JSON.stringify(spiky.box)}`);
assert.ok(spiky.layout.size <= 27, 'fonte proporcional à página');

// Máscara do balão refinado não é o retângulo inteiro: cantos do
// oval e a borda do balão sobrevivem.
const plan = planMangaRedraw({
  text: 'おお…!!', translation: 'Uau...!!', type: 'fala', vision: true,
  refinedBox: true, confidence: 95,
  bbox: { x0: 730, y0: 820, x1: 880, y1: 1010 },
  lineBoxes: [{ x0: 785, y0: 850, x1: 825, y1: 980 }],
}, { pageWidth: 959, pageHeight: 1400 });
assert.equal(plan.action, 'paint');
for (const r of plan.maskRects) {
  assert.ok(!(r.x <= 730 && r.y <= 820 &&
    r.x + r.width >= 880 && r.y + r.height >= 1010),
    'máscara retangular inteira apaga formato do balão');
}

// Nota ao lado de japonês restante não é completo: só onomatopeia
// com asterisco/rodapé e invariante preservam o completo.
const audit = summarizeMangaAudit({
  stats: { pages: 1, outputPages: 1, bubbles: 2, pageCoverage: ['visao'] },
  pageBubbles: [[
    { text: '展望露天風呂', translation: 'Banho ao ar livre', type: 'legenda',
      redraw: 'note', redrawReason: 'caixa-sobreposta-vira-nota', page: 1 },
    { text: '35', translation: '35', type: 'legenda', invariant: true,
      redraw: 'preserve', redrawReason: 'invariante-preservado', page: 1 },
  ]],
});
assert.equal(audit.complete, false, 'nota com japonês ao lado não é completo');
assert.ok(audit.falhas.some(f => /nota/i.test(f)), 'falha nomeia a nota');
assert.equal(audit.metricas.redesenho.note, 1);

const sfxOnly = summarizeMangaAudit({
  stats: { pages: 1, outputPages: 1, bubbles: 1, pageCoverage: ['visao'] },
  pageBubbles: [[
    { text: 'ドーン', translation: 'estrondo', type: 'onomatopeia',
      redraw: 'note', redrawReason: 'onomatopeia-asterisco-rodape', page: 1 },
  ]],
});
assert.equal(sfxOnly.complete, true, 'onomatopeia asterisco/rodapé é desenho completo');

// Fala vertical alargada não invade o balão vizinho.
const neighbor = { x: 60, y: 1080, width: 70, height: 180 };
const bottom = fitMangaPaintBox(
  { x: 49, y: 1084, width: 228, height: 162 },
  'Não é um rio... Nem uma cachoeira...', 959, 1400, [], measure,
  { avoidRects: [neighbor] });
if (bottom) {
  const tr = bottom.textRect;
  assert.ok(!(tr.x < neighbor.x + neighbor.width &&
    tr.x + tr.width > neighbor.x && tr.y < neighbor.y + neighbor.height &&
    tr.y + tr.height > neighbor.y),
    `texto invadiu balão vizinho: ${JSON.stringify(tr)}`);
}

console.log('zip70-balao-vazando-360: ok');
