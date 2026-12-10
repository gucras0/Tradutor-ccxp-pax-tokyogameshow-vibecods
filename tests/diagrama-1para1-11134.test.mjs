// 1.1.135: 2 colunas + título largo (sem colidir com col 2 nem arte)
// + capitular Unicode (latino e cirílico/ucraniano) + caixa + arte
// + tabela + comparePageVisual sem colisões + overlay recusa tofu
// + perfil digital mantém cor (pureBlack false), gráfica preto puro.
import assert from 'node:assert/strict';
import {
  detectColumns, itemsToText, parseMarkdownBlocks,
  layoutBookPage, comparePageVisual, normalizePrintOptions
} from '../assets/layout.js';
import { overlayAcceptable } from '../assets/diagrama.js';

const twoColItems = [
  { text: 'Capítulo Um', x: 50, y: 20, width: 460, height: 18 },
  ...Array.from({ length: 5 }, (_, k) => ({ text: 'Esq ' + k, x: 40, y: 90 + k * 20, width: 180, height: 10 })),
  ...Array.from({ length: 5 }, (_, k) => ({ text: 'Dir ' + k, x: 320, y: 90 + k * 20, width: 180, height: 10 }))
];
assert.equal(detectColumns(twoColItems, 595, 842), 2);
const extracted = itemsToText(twoColItems, 595, 842);
assert.equal(extracted.columns, 2);
assert.ok(extracted.text.startsWith('Capítulo Um'));

const measure = (t, size) => String(t).length * size * 0.5;
const md = [
  '# Capítulo Um', '',
  'Texto inicial com mais de cento e vinte caracteres para testar a capitular Unicode e o fluxo em duas colunas sem colisão com a arte da segunda coluna.', '',
  '> Caixa de regra importante aqui dentro da coluna.', '',
  '| Arma | Dano | Preço |', '|---|---|---|', '| Sabre | 2d6 | 50 ₴ |'
].join('\n');
const img = { x: 310, y: 120, width: 200, height: 140, bytes: new Uint8Array([1, 2, 3]) };
const page = { width: 595, height: 842, columns: 2, images: [img], blocks: parseMarkdownBlocks(md) };
const lay = layoutBookPage(page, measure, {});
assert.equal(lay.columns, 2);
const wideHeading = lay.placed.find(l => l.type === 'heading' && l.wide);
assert.ok(wideHeading, 'título largo presente');
assert.ok(lay.placed.some(l => l.dropCap === 'T'), 'capitular após título');
assert.ok(lay.placed.some(l => l.type === 'box'), 'caixa preservada');
assert.ok(lay.placed.some(l => l.type === 'table' && l.text.includes('50 ₴')), 'tabela e ₴ preservados');
const belowWide = lay.placed.filter(l => l.text && l !== wideHeading);
assert.ok(belowWide.every(l => l.y >= wideHeading.y + wideHeading.size), 'colunas abaixo do título largo');
const cmp = comparePageVisual(page, lay, 1);
assert.equal(cmp.collisions, 0, 'zero colisão com arte: ' + cmp.divergences.join('; '));

const mdUkr = '# Розділ один\n\n' + 'Український текст довжиною понад сто двадцять символів для перевірки великої початкової літери після заголовка у двох колонках тут.';
const layUkr = layoutBookPage({ width: 595, height: 842, columns: 2, blocks: parseMarkdownBlocks(mdUkr) }, measure, { language: 'ucraniano' });
assert.ok(layUkr.placed.some(l => l.dropCap === 'У'), 'capitular ucraniana');

assert.equal(overlayAcceptable({ boxes: 2, textPages: 1, coveredPages: 1, tofuPages: [1] }), false);
assert.equal(normalizePrintOptions({ profile: 'digital' }).pureBlack, false, 'digital mantém headingColor');
assert.equal(normalizePrintOptions({ profile: 'grafica' }).pureBlack, true, 'gráfica preto puro');
console.log('diagrama-1para1-11134 ok');
