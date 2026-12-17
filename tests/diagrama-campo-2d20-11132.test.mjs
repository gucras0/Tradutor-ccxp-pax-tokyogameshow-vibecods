// 1.1.132 campo: print do 2D20 SRD traduzido — texto saiu, mas
// coluna densa, capitular solta, [N. do T.] no corpo e rodapé
// "1 22 Page of". Diagramação: mobília fora, nota vira rodapé,
// título sem # vira título, capitular só após título, 2 colunas
// do original, caixa, rodapé "Página X de Y".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMarkdownBlocks, layoutBookPage, createDocument, renderPdfDocument, folioForPage } from '../assets/layout.js';

const md = '# Capítulo Um\n\nCenas e Situações\n\nAssim como os eventos de um programa, a jogabilidade acontece em cenas. A Ameaça [N. do T.: termo comum de RPG, do inglês Threat] é gasta pelos jogadores para mudar fatos da cena. 1 22 Page of\n\n> Caixa de regra importante aqui.\n\nPage 3 of 22';
const blocks = parseMarkdownBlocks(md);
assert.equal(blocks[1].type, 'heading'); assert.equal(blocks[1].level, 2);
const para = blocks.find(b => b.type === 'paragraph');
assert.ok(!para.text.includes('N. do T.'), 'nota fora do corpo');
assert.ok(!/Page of|Page 3/.test(JSON.stringify(blocks)), 'mobília fora');
const foot = blocks.find(b => b.type === 'footnote');
assert.ok(foot && foot.text.includes('Threat'), 'nota virou rodapé');
assert.ok(blocks.some(b => b.type === 'box'), 'caixa preservada');

const measure = (t, size) => String(t).length * size * 0.5;
const page = { width: 595, height: 842, columns: 2, blocks: parseMarkdownBlocks(
  '# Capítulo Um\n\n' + 'Texto da cena com jogadores e fatos importantes para a história do jogo inteiro aqui. '.repeat(30)
  + '\n\n> Caixa de regra.\n\n' + 'Segundo parágrafo do livro com mais texto para encher as duas colunas da página. '.repeat(20)) };
const l = layoutBookPage(page, measure, {});
assert.equal(l.columns, 2);
const xs = [...new Set(l.placed.filter(x => x.text && !x.wide).map(x => Math.round(x.x)))];
assert.ok(xs.length >= 2, 'duas colunas de verdade: ' + xs);
assert.ok(l.placed.some(x => x.dropCap), 'capitular após título');
// Sem título antes, sem capitular solta no meio do livro.
const l2 = layoutBookPage({ width: 595, height: 842, columns: 1,
  blocks: parseMarkdownBlocks('Parágrafo de continuação do capítulo anterior com texto longo o bastante para passar de cento e vinte caracteres sem título nenhum antes dele aqui.') }, measure, {});
assert.ok(!l2.placed.some(x => x.dropCap), 'sem capitular solta');

// Rodapé Página X de Y no fluxo normal (o 2D20 tinha fólio); na
// diagramação igual sobre fundo original, sem fólio no original não
// inventa rodapé (LIC-281, campo ZIP45) — com fólio original, volta.
assert.equal(folioForPage({ originalItems: [] }, {}, 2, 22), 'Página 3 de 22');
assert.equal(folioForPage({ originalItems: [], background: { bytes: new Uint8Array([1]) } }, {}, 2, 22), '',
  'igual sem fólio original: sem rodapé inventado');
assert.equal(folioForPage({ originalItems: [], originalFolio: true, background: { bytes: new Uint8Array([1]) } }, {}, 2, 22),
  'Página 3 de 22', 'fólio original preservado');
const layout = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
assert.ok(layout.includes('folioPlan(page, { ...options, imposition: print.imposition },\n          physicalIndex, plan.length,'), 'render passa índice físico e total do plano ao fólio');
assert.ok(layout.includes('justifyExtra <= line.size * 0.45'), 'justificação sem buraco');
console.log('diagrama-campo-2d20-11132 ok');
