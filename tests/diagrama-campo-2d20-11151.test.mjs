import assert from 'node:assert/strict';
import { parseMarkdownBlocks, detectColumns, buildPhysicalPlan } from '../assets/layout.js';
import { cleanTranslationText } from '../assets/api.js';

// Marcador de caixa da IA vira box, nunca imprime cru.
const md = 'Antes.\n\n[Início da Caixa de Texto]Traços em Cima da Hora\nTexto da caixa.[Fim da Caixa de Texto]\n\nDepois.';
const blocks = parseMarkdownBlocks(md);
assert.ok(blocks.some(b => b.type === 'box' && /Traços em Cima/.test(b.text)), JSON.stringify(blocks));
assert.ok(!blocks.some(b => /Início da Caixa|Fim da Caixa/.test(b.text)));
assert.ok(!/Início da Caixa|Fim da Caixa/.test(cleanTranslationText(md)));
assert.ok(/^> /m.test(cleanTranslationText(md)));

// 2 colunas mesmo com width cruzando o meio (inícios agrupados).
const items = [];
for (let i = 0; i < 10; i++) {
  items.push({ text: 'linha esquerda ' + i, x: 48, y: 80 + i * 30, width: 300, height: 10 });
  items.push({ text: 'linha direita ' + i, x: 310, y: 80 + i * 30, width: 240, height: 10 });
}
assert.equal(detectColumns(items, 595, 842), 2);

// Cabeçalho corrido não é nome do arquivo.
const doc = { title: '2D20 SRD Ch1 Core Rules v1.0.pdf', pages: [1, 2].map(n => ({
  width: 595, height: 842, number: n, columns: 2,
  blocks: [{ type: 'paragraph', text: 'Texto da página ' + n + ' com conteúdo bastante para desenhar.' }]
})) };
const { plan } = buildPhysicalPlan(doc, {});
assert.equal(plan[0].headerHeading, '');
assert.equal(plan[1].headerHeading, '');
console.log('diagrama-campo-2d20-11151 ok');
