// 1.1.119 ticket #43: prova dizia frontMatter=1 e matchPage=81 ao
// mesmo tempo, com matchScore cortado no ticket. Agora: livro todo
// comparado (selfMatch), ownScore no log, linhas da prova sobrevivem
// aos cortes do ticket, e a tela não diz "ordem confere" sem comparar.
import assert from 'node:assert';
import { orderProof, pageSelfMatch, proofText } from '../assets/diagrama.js';
import { buildTicket, ticketIssueUrl } from '../assets/basico.js';

const lic = 'Open Game License Wizards Coast Copyright 2000 Product Identity Contributors Distribute Designation';
const topics = Array.from({ length: 20 }, (_, i) =>
  `tema${i} alfa${i} bravo${i} charlie${i} delta${i} eco${i} foxtrot${i} golf${i}`);
// Livro OGL: licença na p.1 (front-matter) E repetida no fim (p.20).
const pages = [lic, ...topics.slice(1, 19), lic];
const tr = pages.map((t, i) => 'texto traduzido ' + t + ' pagina ' + (i + 1));
const parts = [{ index: 0, start: 1, end: 20, source: pages.join('\n'),
  translation: tr.map((t, i) => `<!-- página ${i + 1} -->\n${t}`).join('\n\n') }];
const proof = orderProof({ pages, parts });
assert.equal(proof.frontMatter, true, 'p.1 original é licença = front-matter');
assert.ok(proof.ownScore >= 8, 'ownScore presente: ' + proof.ownScore);
assert.equal(proof.selfOf, 20); assert.equal(proof.selfOk, 20,
  'licença repetida empata e vale a própria página');
assert.equal(proof.suspect, false, proof.warnings.join(';'));
const txt = proofText(proof);
assert.ok(txt.includes('front-matter do livro'), txt);
assert.ok(txt.includes('20 de 20'), txt);
assert.ok(!txt.includes('81'), 'sem página hardcoded de outro livro: ' + txt);

// Ordem quebrada de verdade: tradução deslocada uma página.
const shifted = [tr[19], ...tr.slice(0, 19)];
const sm = pageSelfMatch(pages, shifted);
assert.ok(sm.of >= 10 && sm.ok < sm.of * 0.5, JSON.stringify(sm));
const broken = orderProof({ pages, parts: [{ index: 0, start: 1, end: 20,
  source: '', translation: shifted.map((t, i) =>
    `<!-- página ${i + 1} -->\n${t}`).join('\n\n') }] });
assert.ok(broken.suspect && broken.warnings.some(w => w.includes('casam com o original')),
  broken.warnings.join(';'));

// Sem páginas comparáveis: tela não promete ordem conferida.
const small = proofText({ readyParts: 1, parts: 1, pages: 2, firstPage: 1,
  pdfPath: 'pagina', warnings: [], selfOf: 0, selfOk: 0 });
assert.ok(small.includes('não foi provada'), small);
assert.ok(!small.includes('Ordem confere'), small);

// Ticket: linha da prova sobrevive ao corte do meio da URL e ao
// corte da cauda do log unificado.
const proofLine = '10:00 prova da ordem: front-matter · páginas=83 partes=11/11 firstLicense=1 originalFirstLicense=1 frontMatter=1 matchPage=81 matchScore=12 ownScore=12 selfMatch=80/83 pdfPath=pagina';
const filler = Array.from({ length: 200 }, (_, i) => `linha comum ${i} ` + 'x'.repeat(60)).join('\n');
const ticket = buildTicket({ version: '1.1.119', stage: 'PDF pronto',
  unifiedLog: proofLine + '\n' + filler });
assert.ok(ticket.body.includes('matchScore=12'), 'prova sobrevive à cauda do log');
const url = ticketIssueUrl({ title: 't', body: filler + '\n' + proofLine + '\n' + filler },
  { previewed: true });
const body = decodeURIComponent(url.split('&body=')[1]);
assert.ok(body.includes('selfMatch=80/83'), 'prova sobrevive ao corte do meio');
assert.ok(body.length <= 6100, 'teto da URL: ' + body.length);
console.log('ticket43-prova-livro-todo-11119: front-matter x matchPage, selfMatch, ticket sem corte — ok');
