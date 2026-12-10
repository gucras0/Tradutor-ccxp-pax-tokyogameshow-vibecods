// Ticket #39 (1.1.114): print da licença na p.1 era PDF gerado na
// 1.1.112 (log: PDF pronto v1.1.112 10:09:10Z; 1.1.113 abriu
// 10:09:51Z e o ticket saiu sem gerar PDF nela). A prova da ordem
// não respondia a pergunta: original da p.1 é licença/designação
// (front-matter) ou tradução da p.1 casa com outra página?
// Licença agora é lida na página inteira (não no recorte de 180),
// casamento p.1 tradução × páginas originais vai pra tela e pro
// log do ticket (só números, sem texto do livro).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { orderProof } from '../assets/api.js';

const rep = (s, n = 12) => (s + ' ').repeat(n).trim();
const license = 'West End Games WEG D6 System trademarks Purgatory Publishing ' +
  'DESIGNATION OF PRODUCT IDENTITY Open Game License Version 1.0a ' +
  'Wizards Coast Copyright 2000 Contributors Distribute';
const intro = 'Introduction roleplaying gamemaster character adventure dice imagination';
const filler = p => rep('chapter rules combat skills magic equipment page ' + p, 6);

// Front-matter: designação depois de 300 caracteres de créditos na
// p.1 original — recorte de 180 não via, página inteira vê.
const frontPages = [rep('D6 System Corebook credits authors editors artists', 8) +
  ' ' + license, ...Array.from({ length: 81 }, (_, i) => filler(i + 2)), rep(license)];
const frontParts = [
  { index: 0, start: 1, end: 8, source: '', translation: rep('traducao ' + license) },
  { index: 1, start: 9, end: 83, source: '', translation: rep('traducao ' + intro) }];
const front = orderProof({ pages: frontPages, parts: frontParts });
assert.ok(front.firstIsLicense && front.originalFirstIsLicense,
  'licença lida na página inteira, além do recorte');
assert.equal(front.frontMatter, true, 'front-matter declarado');
assert.ok(!front.warnings.some(w => w.includes('licença na página 1')),
  'front-matter não reprova: ' + front.warnings);

// Ordem quebrada: original p.1 introdução, tradução p.1 licença que
// casa com o original da última página — prova nomeia a página.
const brokenPages = [rep(intro), ...Array.from({ length: 81 }, (_, i) => filler(i + 2)), rep(license)];
const broken = orderProof({ pages: brokenPages, parts: [
  { index: 0, start: 1, end: 83, source: '', translation: rep('traducao ' + license, 40) }] });
assert.ok(broken.firstIsLicense && !broken.originalFirstIsLicense);
assert.equal(broken.frontMatter, false);
assert.equal(broken.firstMatchesOriginalPage, 83,
  'tradução da p.1 casa com original da p.83: ' + broken.firstMatchesOriginalPage);
assert.ok(broken.suspect && broken.warnings.some(w => w.includes('p.83')),
  'aviso nomeia a página casada: ' + broken.warnings);

// Tela + log: front-matter e página casada visíveis; log só números
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const { proofText } = await import('../assets/diagrama.js');
assert.ok(proofText(front).includes('front-matter do livro, não defeito de ordem') &&
  proofText(broken).includes('casa com o original da p.') &&
  basico.includes('api.proofText(proof)') &&
  basico.includes('originalFirstLicense:') &&
  basico.includes('matchPage:'), 'prova na tela + log do ticket');
console.log('ticket39-prova-ordem-frontmatter-11114: front-matter x ordem quebrada — ok');
