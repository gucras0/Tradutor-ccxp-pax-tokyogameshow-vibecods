// LIC-273: diagramação certa, sem "papinha de neném" (Gustavo):
// página igual ao original, duas colunas, arte na posição, caixa/
// tabela/título/lista como blocos, fonte legível, sem vazar/sobrepor.
import assert from 'node:assert/strict';
import { layoutBookPage, buildPhysicalPlan, preflightDocument, createDocument } from '../assets/layout.js';
const measure = (t, s) => String(t).length * s * 0.5;
const para = 'A porta azul está aberta e a casa grande guarda o mapa antigo do reino inteiro. ';
const page1 = { width: 612, height: 792, columns: 2, number: 1,
  images: [{ x: 330, y: 90, width: 220, height: 150 }],
  blocks: [
    { type: 'heading', text: 'Capítulo Um' },
    { type: 'paragraph', text: para.repeat(14) },
    { type: 'list', text: '- espada longa\n- escudo de madeira\n- mapa do reino' },
    { type: 'table', text: 'Item | Valor\nEspada | 10\nEscudo | 5' },
    { type: 'box', text: 'Regra da caixa lateral com texto importante para ler sem apertar os olhos.',
      box: { x: 40, y: 560, width: 240, height: 90 } },
    { type: 'paragraph', text: para.repeat(10) }] };
const lay = layoutBookPage(page1, measure, { minFontSize: 8.5 });
assert.ok(lay.placed.length > 10, 'linhas colocadas');
for (const l of lay.placed.filter(l => l.text)) {
  assert.ok(l.x >= 0 && l.y >= 0 && l.y < 792, `linha dentro da página y=${l.y}`);
  assert.ok(l.size >= 8.5, `fonte legível >=8.5, veio ${l.size} em "${l.text.slice(0, 30)}"`);
  const img = page1.images[0];
  const overlap = l.x < img.x + img.width && l.x + (l.width || 0) > img.x &&
    l.y < img.y + img.height && l.y + l.size > img.y;
  assert.ok(!overlap || l.boxFitted, `linha sobre a arte: "${l.text.slice(0, 40)}" x=${l.x} y=${l.y}`);
}
const xs = [...new Set(lay.placed.filter(l => l.text && !l.wide).map(l => Math.round(l.x)))];
assert.ok(xs.some(x => x < 280) && xs.some(x => x > 300), `duas colunas reais: ${xs}`);

// Página cheia: não encolhe abaixo do legível; excedente reflui e
// preflight sem reflow reprova (PDF não sai como conferido).
const page2 = { width: 612, height: 792, columns: 2, number: 2,
  blocks: [{ type: 'paragraph', text: para.repeat(200) }] };
const lay2 = layoutBookPage(page2, measure, { minFontSize: 8.5 });
assert.equal(lay2.fits, false, 'página cheia declara que não coube');
assert.ok((lay2.overflow || []).length > 0, 'excedente contado, não cortado');
assert.ok(lay2.placed.every(l => !l.text || l.size >= 8.5), 'sem fonte miúda na página cheia');
const doc = createDocument({ kind: 'livro', title: 'Papinha', pages: [page1, page2] });
const built = buildPhysicalPlan(doc, { measure });
assert.ok(built.continuations >= 1, 'continuação para o excedente');
const pfOff = preflightDocument(doc, { measure, reflow: false });
assert.equal(pfOff.ok, false, 'sem reflow o preflight reprova, PDF não sai conferido');
// Caixa densa: fonte não cai abaixo do legível; excedente reflui.
const dense = layoutBookPage({ width: 612, height: 792, columns: 1, blocks: [
  { type: 'box', text: para.repeat(8), box: { x: 40, y: 100, width: 240, height: 60 } }] },
  measure, { minFontSize: 8.5 });
assert.ok(dense.placed.every(l => !l.text || l.size >= 8.5),
  'caixa densa sem fonte miúda: ' + dense.placed.map(l => l.size));
assert.ok((dense.overflow || []).length > 0, 'excedente da caixa densa reflui');
console.log('diagramacao-papinha-273 ok placed=' + lay.placed.length +
  ' overflow2=' + (lay2.overflow || []).length);
