// ZIP80 (piloto p.35, v1.1.384, visão nova 1 chamada): 7/7,
// 5 pintados/1 nota placa/1 invariante, incompleto honesto.
// Defeito: fala de cima ("Mas o aluguel grátis...") vazou embaixo
// do balão oval e pintou sobre a arte escura, ilegível; resíduo
// japonês sobrou sob "Eu consigo!!" e sob "mês...!".
// Regra do Gustavo (17/12): cada caixinha exatamente do tamanho
// do texto que estava ali antes — caixa candidata não cresce
// além da caixa original nem desloca para fora dela; a fonte
// encolhe para caber, não a caixa que estica sobre a arte.
import assert from 'node:assert/strict';
import { fitMangaPaintBox, planMangaRedraw } from '../assets/manga.js';

const W = 959, H = 1400;
const measure = (text, size) => text.length * size * 0.52;

// Caixa do plano do balão de cima (letreiro vertical da visão).
const box = { x: 737, y: 62, width: 151, height: 166 };
const anchor = { x: 745, y: 70, width: 135, height: 150 };
const fitted = fitMangaPaintBox(box,
  'Mas o aluguel grátis só vale se você conseguir exorcizar os espíritos.',
  W, H, [], measure, { shape: true, anchor });
assert.ok(fitted, 'fala cabe encolhendo a fonte, sem virar nota');
assert.ok(fitted.box.height <= box.height + 1,
  `caixa candidata não cresce além da original: ${fitted.box.height} > ${box.height}`);
assert.ok(fitted.box.width <= box.width + 1,
  `caixa candidata não alarga além da original: ${fitted.box.width} > ${box.width}`);
assert.ok(fitted.textRect.y >= box.y - 1 &&
  fitted.textRect.y + fitted.textRect.height <= box.y + box.height + 1,
  'texto inteiro dentro da altura da caixa original: ' +
  JSON.stringify(fitted.textRect));
assert.ok(fitted.textRect.x >= box.x - 1 &&
  fitted.textRect.x + fitted.textRect.width <= box.x + box.width + 1,
  'texto inteiro dentro da largura da caixa original: ' +
  JSON.stringify(fitted.textRect));

// Resíduo sob a coluna vertical: a caixa da visão termina antes
// dos glifos de baixo (!! / の!); a máscara precisa alcançar.
const plan = planMangaRedraw({
  type: 'fala', vision: true, confidence: 98,
  text: 'がんばるっ!!', translation: 'Eu consigo!!',
  bbox: { x0: 400, y0: 80, x1: 445, y1: 180 },
}, { pageWidth: W, pageHeight: H });
assert.equal(plan.action, 'paint');
const maskBottom = Math.max(...plan.maskRects.map(r => r.y + r.height));
assert.ok(maskBottom >= 180 + 56,
  `máscara alcança o resíduo abaixo da caixa da visão: fundo ${maskBottom}`);

console.log('ok zip80-caixa-tamanho-original-384');
