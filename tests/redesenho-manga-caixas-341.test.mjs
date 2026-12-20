import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  groupBubbles, isMangaCoverPage, planMangaRedraw,
} from '../assets/manga.js';

// Campo 16/12 21:19: CBZ traduzido na v1.1.339 saiu com retângulos
// opacos gigantes apagando a arte, traduções só com reticências,
// capa duplicada com resíduo do título e páginas mais altas que o
// original (rodapé de onomatopeias somado à altura). Página padrão
// do campo: 1350x1920.
const W = 1350, H = 1920;

// Caixa gigante com reticências: nunca pintar por cima da arte.
const giantEllipsis = planMangaRedraw({
  text: '何か言っている', translation: '...', type: 'fala', confidence: 82,
  bbox: { x0: 180, y0: 240, x1: 1240, y1: 1620 },
  lineBoxes: [{ x0: 180, y0: 240, x1: 1240, y1: 1620 }],
}, { pageWidth: W, pageHeight: H });
assert.equal(giantEllipsis.action, 'preserve');
assert.equal(giantEllipsis.maskRects.length, 0);

// Caixa gigante com tradução de verdade: arte intacta + notinha,
// nunca um retângulo do tamanho do painel.
const giantMeaningful = planMangaRedraw({
  text: '長い説明文です', translation: 'Uma explicação longa demais para apagar o painel.',
  type: 'fala', confidence: 88,
  bbox: { x0: 120, y0: 300, x1: 1230, y1: 1500 },
  lineBoxes: [{ x0: 600, y0: 400, x1: 700, y1: 900 }],
}, { pageWidth: W, pageHeight: H });
assert.equal(giantMeaningful.action, 'note');
assert.equal(giantMeaningful.maskRects.length, 0);

// Reticências mesmo em caixa pequena não apagam o original.
for (const translation of ['...', '…', '・ ・ ・', '']) {
  const plan = planMangaRedraw({
    text: '待って', translation, type: 'fala', confidence: 90,
    bbox: { x0: 600, y0: 300, x1: 760, y1: 520 },
    lineBoxes: [{ x0: 660, y0: 320, x1: 710, y1: 500 }],
  }, { pageWidth: W, pageHeight: H });
  assert.equal(plan.action, 'preserve', JSON.stringify(translation));
  assert.equal(plan.maskRects.length, 0);
}

// Balão normal continua pintando, mas a máscara segue as linhas do
// OCR expandidas (resíduo da borda some) em vez do retângulo inteiro
// entre colunas verticais.
const normal = planMangaRedraw({
  text: '行くぞ待って', translation: 'Vamos, espera!', type: 'fala', confidence: 91,
  bbox: { x0: 840, y0: 180, x1: 1010, y1: 470 },
  lineBoxes: [
    { x0: 940, y0: 200, x1: 990, y1: 450 },
    { x0: 860, y0: 210, x1: 910, y1: 440 },
  ],
}, { pageWidth: W, pageHeight: H });
assert.equal(normal.action, 'paint');
assert.equal(normal.maskRects.length, 2);
for (const rect of normal.maskRects) {
  assert.ok(rect.width <= 110, `máscara estreita: ${rect.width}`);
  assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= W && rect.y + rect.height <= H);
}
assert.ok(normal.maskRects[0].x < 940 && normal.maskRects[0].x + normal.maskRects[0].width > 990,
  'máscara expande além da linha OCR para não deixar resíduo');

// OCR falso na arte (letra solta, confiança baixa) não vira caixa.
const falsePositive = planMangaRedraw({
  text: 'M', translation: 'M', type: 'fala', confidence: 24,
  bbox: { x0: 430, y0: 360, x1: 480, y1: 410 },
  lineBoxes: [{ x0: 430, y0: 360, x1: 480, y1: 410 }],
}, { pageWidth: W, pageHeight: H });
assert.equal(falsePositive.action, 'preserve');

// Capa/contracapa nomeadas: título/logo/arte não ganham caixa
// destrutiva; só balão pequeno e confiante pinta.
assert.equal(isMangaCoverPage('p000 [Cover] [raw].jpg'), true);
assert.equal(isMangaCoverPage('p049 [Back Cover] [raw].jpg'), true);
assert.equal(isMangaCoverPage('p001 [raw].jpg'), false);
const coverTitle = planMangaRedraw({
  text: '裏ヤニ', translation: 'Ura Yani', type: 'fala', confidence: 95,
  bbox: { x0: 760, y0: 1180, x1: 1240, y1: 1620 },
  lineBoxes: [{ x0: 800, y0: 1220, x1: 1200, y1: 1580 }],
}, { pageWidth: W, pageHeight: H, cover: true });
assert.notEqual(coverTitle.action, 'paint');
assert.equal(coverTitle.maskRects.length, 0);

// Agrupamento não encadeia painéis distantes num balão gigante.
const chained = groupBubbles([
  { text: '一', bbox: { x0: 1050, y0: 100, x1: 1110, y1: 260 }, confidence: 90 },
  { text: '二', bbox: { x0: 960, y0: 280, x1: 1020, y1: 440 }, confidence: 90 },
  { text: '三', bbox: { x0: 870, y0: 460, x1: 930, y1: 620 }, confidence: 90 },
  { text: '四', bbox: { x0: 780, y0: 640, x1: 840, y1: 800 }, confidence: 90 },
  { text: '五', bbox: { x0: 690, y0: 820, x1: 750, y1: 980 }, confidence: 90 },
  { text: '六', bbox: { x0: 600, y0: 1000, x1: 660, y1: 1160 }, confidence: 90 },
], W, 'rtl', H);
assert.ok(chained.length > 1, 'painéis distantes não viram um balão só');
for (const bubble of chained) {
  const area = (bubble.bbox.x1 - bubble.bbox.x0) * (bubble.bbox.y1 - bubble.bbox.y0);
  assert.ok(area <= W * H * 0.16, `balão agrupado gigante: ${area}`);
}

// Integração: sem capa duplicada, sem rodapé somando altura e com o
// plano de redesenho no caminho real de desenho.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(!manga.includes("000-capa.jpg"), 'CBZ não duplica a primeira página como capa');
assert.ok(!manga.includes('canvas.height + footerH'), 'página redesenhada mantém a altura original');
assert.ok(manga.includes('planMangaRedraw(bubble'), 'desenho usa o plano seguro');
assert.ok(manga.includes('isMangaCoverLikePage(page.name'), 'capa detectada pelo nome da página');

console.log('redesenho-manga-caixas-341 ok');
