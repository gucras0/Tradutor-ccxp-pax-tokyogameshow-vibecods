// Ticket #41 (1.1.115): prova da ordem dizia "página 1 da tradução
// vazia" (83p, 11/11, todos os números 0) e não decidia nada.
// Capa/p.1 sem texto extraído vazia nos dois lados é do livro, não
// defeito; a prova compara a primeira página traduzida COM texto
// com o original da mesma página, e o log leva firstPage +
// originalFirstChars (só números).
import assert from 'node:assert';
import { orderProof } from '../assets/api.js';
import { createUnifiedLog, unifiedLogText } from '../assets/terminal.js';

const rep = (words, n = 4) => Array(n).fill(words).join(' ');
const contents = rep('contents chapter introduction characters combat magic equipment');
const contentsPt = rep('sumario capitulo introducao characters combat magic equipment');
const intro = rep('introduction welcome brave heroes adventure world');
const introPt = rep('introducao bemvindos heroes adventure world brave');
const license = rep('open game license designation of product identity wizards coast');
const licensePt = rep('licenca de jogo aberto designacao de identidade wizards coast open game license designation product identity');

// Capa vazia nos dois lados + sumário p.2 casando com original p.2:
// não reprova, firstPage=2, match na própria página.
const cover = orderProof({
  pages: ['', contents, intro, license],
  parts: [
    { start: 1, end: 2, source: contents, translation: '<!-- página 2 -->\n' + contentsPt },
    { start: 3, end: 4, source: intro + ' ' + license, translation: '<!-- página 3 -->\n' + introPt + '\n<!-- página 4 -->\n' + licensePt },
  ],
});
assert.equal(cover.firstPage, 2, JSON.stringify(cover));
assert.equal(cover.originalFirstChars, 0);
assert.equal(cover.suspect, false, cover.warnings.join('; '));
assert.equal(cover.firstMatchesOriginalPage, 2);

// Original p.1 com texto de verdade e tradução p.1 vazia: reprova.
const missing = orderProof({
  pages: [rep('designation product identity trademark west end games opend6 available'), contents, intro, license],
  parts: [
    { start: 1, end: 2, source: contents, translation: '<!-- página 2 -->\n' + contentsPt },
    { start: 3, end: 4, source: intro + ' ' + license, translation: '<!-- página 3 -->\n' + introPt + '\n<!-- página 4 -->\n' + licensePt },
  ],
});
assert.equal(missing.suspect, true);
assert.ok(missing.warnings.some(w => w.includes('original inicial tinha texto')), missing.warnings.join('; '));
assert.ok(missing.originalFirstChars >= 40);

// Primeira página com texto é licença casando com o fim: reprova
// nomeando a página casada, mesmo com capa vazia antes.
const broken = orderProof({
  pages: ['', contents, intro, license],
  parts: [
    { start: 1, end: 2, source: contents, translation: '<!-- página 2 -->\n' + licensePt },
    { start: 3, end: 4, source: intro + ' ' + license, translation: '<!-- página 3 -->\n' + introPt + '\n<!-- página 4 -->\n' + contentsPt },
  ],
});
assert.equal(broken.firstPage, 2);
assert.equal(broken.firstIsLicense, true);
assert.equal(broken.originalFirstIsLicense, false);
assert.equal(broken.suspect, true);
assert.ok(broken.warnings.some(w => w.includes('p.4')), broken.warnings.join('; '));

// Log leva os números novos (allowlist + formatação).
const log = createUnifiedLog();
log.push('order-proof', { what: 'ordem confere', pages: 83, ready: 11, parts: 11,
  firstLicense: 0, originalFirstLicense: 0, frontMatter: 0, matchPage: 2,
  matchScore: 9, lastLicense: 0, firstPage: 2, originalFirstChars: 0 });
const line = unifiedLogText(log, 'pt');
assert.ok(line.includes('firstPage=2'), line);
assert.ok(line.includes('originalFirstChars=0'), line);

console.log('ticket41-prova-ordem-capa-11117: capa vazia não reprova, p.1 com texto sem tradução reprova, licença no começo nomeia a página — ok');
