// Localização do balão (campo 17/12 09:27, ZIP 69): a caixa da
// visão é do letreiro e vem torta/apertada; português pintado nela
// corta, sobrepõe e vira notinha. Refinamento local por pixels:
// flood-fill da cor de fundo a partir da caixa acha o interior real
// do balão cercado pela borda; sem interior confiável, caixa antiga
// fica intacta. Sem rede, sem fichinha, sem modelo novo.
import assert from 'node:assert/strict';
import {
  refineMangaBubbleBox, refineMangaPageBubbles, planMangaRedraw,
  summarizeMangaAudit,
} from '../assets/manga.js';

function page(draw) {
  const W = 800, H = 1000, d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = 120; d[i * 4 + 1] = 110; d[i * 4 + 2] = 100; d[i * 4 + 3] = 255;
  }
  const set = (x, y, c) => {
    const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  };
  draw(set);
  return { data: d, width: W, height: H };
}

// Balão elíptico branco, borda preta, letreiro vertical em colunas.
const ellipse = page(set => {
  for (let y = 200; y < 560; y++) for (let x = 300; x < 620; x++) {
    const e = ((x - 460) / 160) ** 2 + ((y - 380) / 180) ** 2;
    if (e <= 1) set(x, y, e > 0.92 ? [10, 10, 10] : [250, 250, 248]);
  }
  for (let y = 280; y < 480; y += 4)
    for (const cx of [430, 475])
      for (let x = cx; x < cx + 22; x++) if ((y / 4) % 3) set(x, y, [15, 15, 15]);
});
// Caixa da visão apertada e deslocada (erro típico de 0..1000).
const visionBox = { x0: 445, y0: 255, x1: 535, y1: 475 };
const r = refineMangaBubbleBox(ellipse.data, 800, 1000, visionBox);
assert.ok(r, 'interior do balão elíptico é achado');
assert.ok(r.interior.x0 < 330 && r.interior.x1 > 590,
  `interior real, não a caixa apertada: ${JSON.stringify(r.interior)}`);
assert.ok(r.lettering.x0 >= 420 && r.lettering.x1 <= 510,
  `letreiro sem pegar a borda: ${JSON.stringify(r.lettering)}`);
assert.ok(r.safe.x0 > r.interior.x0 && r.safe.x1 < r.interior.x1,
  'caixa segura dentro do interior (elipse)');

// Texto sobre arte/painel branco sem borda: flood vaza, recusa e
// a caixa antiga continua valendo (nada de inventar balão).
const leak = page(set => {
  for (let y = 0; y < 1000; y++) for (let x = 0; x < 800; x++) set(x, y, [250, 250, 248]);
  for (let y = 300; y < 500; y += 4)
    for (let x = 400; x < 440; x++) set(x, y, [0, 0, 0]);
});
assert.equal(refineMangaBubbleBox(leak.data, 800, 1000,
  { x0: 395, y0: 295, x1: 445, y1: 505 }), null, 'vazamento recusado');

// Legenda retangular amarela: interior e cor de fundo próprios.
const caption = page(set => {
  for (let y = 150; y < 330; y++) for (let x = 100; x < 560; x++)
    set(x, y, (x < 106 || x > 553 || y < 156 || y > 323)
      ? [20, 20, 20] : [245, 220, 120]);
  for (let y = 200; y < 280; y += 4)
    for (let x = 180; x < 480; x++) if ((x / 8) % 2) set(x, y, [30, 30, 30]);
});
const rc = refineMangaBubbleBox(caption.data, 800, 1000,
  { x0: 170, y0: 190, x1: 490, y1: 290 });
assert.ok(rc && rc.interior.x0 <= 112 && rc.interior.x1 >= 548,
  `legenda retangular: ${JSON.stringify(rc?.interior)}`);
assert.ok(rc.bg[0] > 200 && rc.bg[2] < 170, 'fundo amarelo amostrado');

// Página inteira: balão refinado pinta dentro do interior real;
// onomatopeia e capa não refinam; dois balões no mesmo interior
// não brigam (ambos ficam com a caixa original).
const bubbles = [
  { text: 'こんにちは', translation: 'Olá, tudo bem com você?',
    type: 'fala', vision: true, bbox: { ...visionBox } },
  { text: 'ドン', translation: 'estrondo', type: 'onomatopeia',
    vision: true, bbox: { x0: 430, y0: 280, x1: 500, y1: 480 } },
];
const refined = refineMangaPageBubbles(bubbles, ellipse, {});
assert.equal(refined, 1, 'só a fala refina');
assert.equal(bubbles[0].refinedBox, true);
assert.ok(bubbles[0].bbox.x1 - bubbles[0].bbox.x0 > 200,
  'caixa de pintura vira o interior seguro, maior que o letreiro');
assert.ok(bubbles[1].refinedBox !== true, 'onomatopeia intacta');

const plan = planMangaRedraw(bubbles[0],
  { pageWidth: 800, pageHeight: 1000, targetLanguage: 'português brasileiro' });
assert.equal(plan.action, 'paint');
assert.ok(plan.box.x >= r.interior.x0 - 8 &&
  plan.box.x + plan.box.width <= r.interior.x1 + 8,
  `pintura dentro do balão: ${JSON.stringify(plan.box)}`);
assert.ok(plan.maskRects.some(m => m.width > 200),
  'máscara cobre o interior seguro e apaga o letreiro inteiro');

const twins = [
  { text: 'あ', translation: 'primeira fala aqui', type: 'fala',
    vision: true, bbox: { x0: 425, y0: 275, x1: 500, y1: 380 } },
  { text: 'い', translation: 'segunda fala aqui', type: 'fala',
    vision: true, bbox: { x0: 440, y0: 390, x1: 510, y1: 485 } },
];
// ZIP71 (v1.1.364): dois textos no mesmo balão refinam em caixas
// inscritas distintas ao redor de cada letreiro, com sobreposição
// limitada — antes nenhum refinava e a fala virava nota. Interior
// sobreposto acima de 0,35 continua sem refinar (máscara de um
// apagaria o letreiro do outro).
assert.equal(refineMangaPageBubbles(twins, ellipse, {}), 2,
  'dois textos no mesmo balão: caixas inscritas distintas');
assert.ok(twins.every(b => b.refinedBox));
{
  const [a, b] = twins.map(t => t.bbox);
  const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const union = (a.x1 - a.x0) * (a.y1 - a.y0) +
    (b.x1 - b.x0) * (b.y1 - b.y0) - ix * iy;
  assert.ok(ix * iy / union <= 0.35,
    `caixas dos dois textos pouco sobrepostas: ${ix * iy / union}`);
}

assert.equal(refineMangaPageBubbles(
  [{ text: 'あ', translation: 'fala da capa', type: 'fala',
     vision: true, bbox: { ...visionBox } }], ellipse, { cover: true }), 0,
  'capa não refina');

// Auditoria conta o refinamento (número medido, não promessa).
const audit = summarizeMangaAudit({
  stats: { pages: 1, bubbles: 1, pageCoverage: ['visao'],
    baloesCaixaRefinada: 1 },
  pageBubbles: [[{ text: 'あ', translation: 'oi', type: 'fala',
    redraw: 'paint', page: 1 }]],
});
assert.equal(audit.metricas.baloesCaixaRefinada, 1);

console.log('ok localizacao-balao-refinada-358');
