// 1.1.113 campo: licença ainda na página 1 na 1.1.111. Parte
// guardada sem source não casava com nada; fonte volta das páginas
// originais. Prova da ordem antes de baixar: página 1/última
// original x tradução; licença na p.1 só reprova se o original da
// p.1 não for licença/designação (front-matter de verdade passa).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { orderedParts, orderProof, exportMarkdown } from '../assets/api.js';
import { reassignedParts } from '../assets/diagrama.js';

const rep = (s, n = 20) => (s + ' ').repeat(n).trim();
const topics = [
  'Introduction roleplaying gamemaster character adventure dice imagination',
  'Combat initiative attack defense damage weapon armor shield',
  'Skills climbing swimming stealth perception athletics riding',
  'Magic spells wizard ritual mana enchantment potion scroll',
  'Equipment sword backpack rope torch lantern coin market',
  'Creatures dragon goblin troll undead vampire werewolf',
  'Travel journey road mountain river forest desert ocean',
  'Cities temple guild tavern castle village harbor bridge',
  'Advancement experience level training mentor reward glory',
  'Appendix tables charts reference summary index glossary',
  'Open Game License Wizards Coast Copyright 2000 Product Identity Contributors Distribute Trademark Purgatory Publishing Designation'
];
const ranges = topics.map((_, i) => [i * 8 + 1, Math.min(83, i * 8 + 8)]);
const pages = Array.from({ length: 83 }, (_, p) => {
  const t = topics[Math.min(10, Math.floor(p / 8))];
  return rep(t + ' System page ' + (p + 1), 6);
});
// tradução em português: só nome próprio/número/termo igual atravessa
const translations = topics.map((t, i) =>
  (i === 0 ? 'ALFAINICIO ' : i === 10 ? 'ZZZLICENCA ' : '') +
  rep('texto traduzido capitulo paragrafo ' + t, 12));
const order = [10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
// source vazio: checkpoint antigo — antes não casava nada
const parts = ranges.map(([start, end], i) => ({ index: i, start, end,
  source: '', translation: translations[order[i]] }));

const fixed = reassignedParts(parts, pages);
assert.ok(fixed[0].translation.includes('ALFAINICIO'), 'introdução volta pra parte 1 sem source');
assert.ok(fixed[10].translation.includes('ZZZLICENCA'), 'licença volta pro fim');
const project = { pages, parts };
assert.ok(orderedParts(project)[0].translation.includes('ALFAINICIO'));
assert.ok(exportMarkdown(project).indexOf('ALFAINICIO') <
  exportMarkdown(project).indexOf('ZZZLICENCA'));

const proof = orderProof(project);
assert.equal(proof.pages, 83); assert.equal(proof.readyParts, 11);
assert.ok(proof.firstTranslation.includes('ALFAINICIO'), 'prova: p.1 introdução');
assert.ok(proof.lastTranslation.length > 50, 'prova: última página com tradução');
assert.equal(proof.suspect, false, 'ordem corrigida não é suspeita: ' + proof.warnings);

// sem casamento possível (sem páginas nem fonte): prova denuncia
const blind = orderProof({ pages: Array(83).fill('pagina original texto comum'), parts:
  ranges.map(([start, end], i) => ({ index: i, start, end, source: '',
    translation: translations[order[i]] })) });
assert.ok(blind.firstIsLicense && blind.suspect, 'licença p.1 sem prova = suspeita');

// front-matter de verdade: original da p.1 É designação/licença
const front = orderProof({ pages: [rep(topics[10], 6), ...pages.slice(1)],
  parts: ranges.map(([start, end], i) => ({ index: i, start, end,
    source: rep(topics[i]), translation: translations[i] })) });
assert.ok(front.originalFirstIsLicense);
assert.ok(!front.warnings.some(w => w.includes('licença na página 1')),
  'front-matter licença não reprova');

// tela: prova visível antes dos formatos, com log pro ticket
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(/box\.id\s*=\s*'prova-ordem'/.test(basico) &&
  basico.includes('Prova da ordem — confira antes de baixar') && basico.includes('api.proofText(proof)') &&
  basico.includes("logUnified('order-proof'"), 'prova na tela + log');
console.log('prova-ordem-11112: sem source casa pelas páginas, prova p.1/última — ok');
