// Ticket #38 (1.1.113): print da licença na p.1 era PDF gerado na
// 1.1.111 — log mostra abertura da 1.1.113 sem gerar PDF nela.
// Mesmo assim: ordem reescrita limpa (uma regra), sem pilha de
// exceções. Slot = faixa start–end; tradução volta por marcador
// absoluto ou conteúdo; marcador nunca escapa da faixa.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { orderedParts, orderProof, exportMarkdown } from '../assets/api.js';
import { reassignedParts, mapPartsToPages } from '../assets/diagrama.js';

const rep = (s, n = 20) => (s + ' ').repeat(n).trim();
const topics = [
  'Introduction roleplaying gamemaster character adventure dice',
  'Combat initiative attack defense damage weapon armor',
  'Skills climbing swimming stealth perception athletics',
  'Magic spells wizard ritual mana enchantment potion',
  'Equipment sword backpack rope torch lantern market',
  'Creatures dragon goblin troll undead vampire',
  'Travel journey road mountain river forest desert',
  'Cities temple guild tavern castle village harbor',
  'Advancement experience level training mentor glory',
  'Appendix tables charts reference summary glossary',
  'Open Game License Wizards Coast Copyright Product Identity Contributors Distribute Trademark Purgatory Designation'
];
const ranges = topics.map((_, i) => [i * 8 + 1, Math.min(83, i * 8 + 8)]);
const pages = Array.from({ length: 83 }, (_, p) =>
  rep(topics[Math.min(10, Math.floor(p / 8))] + ' System page ' + (p + 1), 6));
const translations = topics.map((t, i) =>
  (i === 0 ? 'ALFAINICIO ' : i === 10 ? 'ZZZLICENCA ' : '') +
  rep('texto traduzido capitulo ' + t, 12));
// rotação de campo: licença no slot 1, introdução no slot 11, sem source
const order = [10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const parts = ranges.map(([start, end], i) => ({ index: i, start, end,
  source: '', translation: translations[order[i]] }));
const project = { pages, parts };
assert.ok(reassignedParts(parts, pages)[0].translation.includes('ALFAINICIO'));
assert.ok(reassignedParts(parts, pages)[10].translation.includes('ZZZLICENCA'));
assert.ok(orderedParts(project)[0].translation.includes('ALFAINICIO'));
assert.ok(exportMarkdown(project).indexOf('ALFAINICIO') <
  exportMarkdown(project).indexOf('ZZZLICENCA'));
const mapped = mapPartsToPages(project);
assert.equal(mapped.length, 83);
assert.ok(mapped[0].includes('ALFAINICIO'), 'p.1 introdução');
assert.ok(mapped[80].includes('ZZZLICENCA'), 'licença no fim');
assert.equal(orderProof(project).suspect, false);

// marcador absoluto manda; marcador fora da faixa não escapa pra p.1
const marked = { pages, parts: ranges.map(([start, end], i) => ({
  index: i, start, end, source: rep(topics[i]),
  translation: `<!-- página ${start} -->` + translations[i] })) };
assert.ok(mapPartsToPages(marked)[0].includes('ALFAINICIO'));
const stray = { pages: pages.slice(0, 16), parts: [
  { index: 0, start: 1, end: 8, source: rep(topics[0]),
    translation: '<!-- página 81 -->ZZZLICENCA ' + rep(topics[10], 12) },
  { index: 1, start: 9, end: 16, source: rep(topics[1]),
    translation: translations[1] }] };
const strayMapped = mapPartsToPages(stray);
assert.ok(strayMapped.every(p => !p.includes('ZZZLICENCA')) ||
  strayMapped.slice(0, 8).some(p => p.includes('ZZZLICENCA')),
  'marcador 81 preso na faixa do slot, sem vazar pra fora do livro');
assert.equal(strayMapped.length, 16, 'total é o livro, não o marcador');

// sem ganho real, nada se move (ordem certa fica)
const right = ranges.map(([start, end], i) => ({ index: i, start, end,
  source: '', translation: translations[i] }));
assert.deepEqual(reassignedParts(right, pages).map(p => p.translation),
  right.map(p => p.translation));

const diagrama = readFileSync(new URL('../assets/diagrama.js', import.meta.url), 'utf8');
assert.ok(diagrama.includes('ORDEM DO LIVRO — reescrita limpa'));
assert.ok(!diagrama.includes('ticket #36'), 'pilha de remendos fora');
console.log('ticket38-ordem-limpa-11113: rotação corrigida, marcador preso na faixa — ok');
