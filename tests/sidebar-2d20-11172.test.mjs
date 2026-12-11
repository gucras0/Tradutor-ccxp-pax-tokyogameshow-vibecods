// Campo 2D20 p.5-6/22 (1.1.172): sidebar cada linha caixa separada,
// [Begin Sidebar] impresso, cabeçalho corrido colado, ● virando '?'.
// Original é 1 coluna: largura cheia está certa, não é defeito.
import assert from 'node:assert/strict';
import { parseMarkdownBlocks, itemsToText, safeText, needsUnicodeRun, layoutBookPage } from '../assets/layout.js';

const blocks = parseMarkdownBlocks([
  'Autor Titulo SRD 17 de julho de 2022 Tarefas e Testes',
  'Texto corrido do corpo da pagina.',
  '',
  '[Begin Sidebar]',
  'Nao, Mas...',
  'Primeira linha da caixa',
  'segunda linha da caixa.',
  '',
  'Outro paragrafo da caixa.',
  '[End Sidebar]',
  '',
  '[Begin Sidebar]',
  'O Que Esta em Jogo?',
  'Texto da segunda caixa.',
  '[End Sidebar]',
  '',
  '> linha um da citacao',
  '> linha dois da citacao',
  '',
  '● item da lista'
].join('\n'));
assert.ok(!JSON.stringify(blocks).includes('Begin Sidebar'), 'marcador imprimiu');
assert.ok(!JSON.stringify(blocks).includes('17 de julho'), 'cabecalho colado ficou');
const boxes = blocks.filter(b => b.type === 'box');
assert.equal(boxes.length, 3, `caixas: ${boxes.length}`);
assert.ok(boxes[0].text.includes('Primeira linha') && boxes[0].text.includes('Outro paragrafo'),
  'sidebar partida em caixas por linha');
assert.ok(boxes[2].text.includes('linha um') && boxes[2].text.includes('linha dois'),
  'citacao > partida por linha');

// Mobília fora na extração, corpo fica, 1 coluna preservada.
const items = [
  { text: 'Autor Titulo 17 July 2022', x: 40, y: 20, width: 500, height: 10 },
  { text: 'Page 5 of 22', x: 250, y: 750, width: 80, height: 10 },
  ...Array.from({ length: 8 }, (_, i) => ({ text: 'linha corpo ' + i, x: 40, y: 80 + i * 20, width: 500, height: 10 }))
];
const extracted = itemsToText(items, 612, 792);
assert.equal(extracted.columns, 1);
assert.ok(!extracted.text.includes('17 July') && !extracted.text.includes('Page 5'));
assert.ok(extracted.text.includes('linha corpo 7'));

// Glifo: ● não vira '?' mesmo sem fonte Unicode.
assert.equal(safeText('● ○ ◆ →'), '· o · ->');
assert.equal(needsUnicodeRun('● item'), false);

// Layout: linhas da caixa sem sobreposição (y crescente, passo >= fonte).
const page = { width: 612, height: 792, columns: 1, blocks, images: [], boxes: [], originalItems: [] };
const measure = (t, size) => String(t).length * size * 0.5;
const layout = layoutBookPage(page, measure, {});
const placed = layout.placed.filter(l => l.text);
const seen = new Set();
for (const l of placed) {
  const key = `${Math.round(l.x)}:${Math.round(l.y)}:${l.text}`;
  assert.ok(!seen.has(key), 'linha duplicada sobreposta');
  seen.add(key);
}
const boxPlaced = placed.filter(l => l.type === 'box');
for (let i = 1; i < boxPlaced.length; i++)
  if (boxPlaced[i].x === boxPlaced[i - 1].x)
    assert.ok(boxPlaced[i].y >= boxPlaced[i - 1].y + boxPlaced[i - 1].size,
      'linhas da caixa sobrepostas');
console.log('sidebar 2d20 1.1.172: caixa unica, sem marcador/cabecalho colado, glifo ok');
