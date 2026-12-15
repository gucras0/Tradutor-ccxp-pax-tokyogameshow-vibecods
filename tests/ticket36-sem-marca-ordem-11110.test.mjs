// 1.1.110 ticket #36: PDF abria na licença e levava crédito +
// disclaimer de rodapé em toda página ("marca d'água"). Tradução
// guardada sem marcador no slot errado casa com a fonte pelo
// conteúdo (nome/número/termo igual); PDF sai sem crédito nenhum,
// só tradução e número da página.
import assert from 'node:assert'; import zlib from 'node:zlib';
import { exportPdfBook, exportMarkdown, orderedParts, applyPreTranslations, CREDIT_FOOTER } from '../assets/api.js';
import { mapPartsToPages, reassignedParts } from '../assets/diagrama.js';

assert.equal(CREDIT_FOOTER, '', 'sem crédito pra imprimir');
const rep = (s, n = 30) => (s + ' ').repeat(n).trim();
const sources = [
  rep('Introduction roleplaying gamemaster character adventure dice imagination friends table story'),
  rep('Combat initiative attack defense damage weapon armor shield battle round'),
  rep('Open Game License Wizards Coast Copyright 2000 Product Identity Content Contributors Distribute Trademark Purgatory Publishing Designation Section Version System')
];
const translations = [
  // slot 1 guarda a licença (sem marcador nenhum)
  rep('OPEN GAME LICENSE Versao 1.0a Wizards Coast Copyright 2000 Product Identity Content Contributors Distribute Trademark Purgatory Publishing Designation Section Version System ZZZLICENCA'),
  rep('Combate iniciativa ataque defesa dano arma armadura escudo batalha rodada Combat'),
  // slot 3 guarda a introdução
  rep('Introducao roleplaying gamemaster personagem aventura dados imaginacao amigos mesa historia ALFAINICIO')
];
const ranges = [[1, 8], [9, 16], [17, 20]];
const parts = ranges.map(([start, end], i) => ({ index: i, start, end,
  source: sources[i], translation: translations[i] }));

const fixed = reassignedParts(parts);
assert.ok(fixed[0].translation.includes('ALFAINICIO'), 'introdução volta pra parte 1');
assert.ok(fixed[2].translation.includes('ZZZLICENCA'), 'licença volta pra última parte');
assert.ok(orderedParts({ parts })[0].translation.includes('ALFAINICIO'));
const md = exportMarkdown({ parts });
assert.ok(md.indexOf('ALFAINICIO') < md.indexOf('ZZZLICENCA'), 'markdown na ordem');
const pagesText = mapPartsToPages({ pages: Array(20).fill('original'), parts });
assert.ok(pagesText[0].includes('ALFAINICIO') && !pagesText[0].includes('ZZZLICENCA'));
assert.ok(pagesText[16].includes('ZZZLICENCA'), 'licença na página 17');

// checkpoint sem marcador recoloca pelo conteúdo, sem regastar IA
const project = { parts: ranges.map(([start, end], i) =>
  ({ index: i, start, end, source: sources[i], translation: '' })) };
applyPreTranslations(project, translations);
assert.ok(project.parts[0].translation.includes('ALFAINICIO'));
assert.ok(project.parts[2].translation.includes('ZZZLICENCA'));

// sem prova forte não permuta: fontes vazias = ordem de sempre
const weak = reassignedParts(parts.map(p => ({ ...p, source: '' })));
assert.equal(weak[0].translation, parts[0].translation);

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local pra prova real');
const pdfText = bytes => {
  const raw = Buffer.from(bytes); let out = ''; let i = 0;
  while ((i = raw.indexOf('stream', i)) >= 0) {
    const start = raw.indexOf('\n', i) + 1;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    try { out += zlib.inflateSync(raw.subarray(start, end)).toString('latin1'); } catch {}
    i = end + 9;
  }
  return out.replace(/<([0-9A-Fa-f]{2,})>\s*Tj/g, (_, hex) =>
    Buffer.from(hex, 'hex').toString('latin1') + ' ');
};
const book = { pdfName: 'D6 System - Corebook.pdf', targetLanguage: 'português brasileiro',
  pages: Array.from({ length: 20 }, (_, i) => 'Original page ' + (i + 1) + ' ' + 'word '.repeat(80)),
  parts, pageSizes: Array.from({ length: 20 }, () => ({ width: 612, height: 792 })),
  layoutPages: Array.from({ length: 20 }, () => ({ width: 612, height: 792,
    columns: 2, items: [], images: [], boxes: [], fonts: [], fontFiles: [] })) };
book.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const bytes = await exportPdfBook(book, { pdfLib, swornPageNumbers: true,
  showCreditFooter: true, creditFooterMode: 'all' });
const text = pdfText(bytes).replace(/\s+/g, '');
assert.ok(text.indexOf('LFAINICIO') >= 0 && text.indexOf('LFAINICIO') < text.indexOf('ZZLICENCA'),
  'PDF abre na introdução, licença no fim');
for (const banned of ['guca0', 'Rubik', 'corrup', 'TPIC', 'auditavel', 'feita', 'feito'])
  assert.ok(!text.toLowerCase().includes(banned.toLowerCase()), 'sem marca: ' + banned);
assert.ok(text.includes('Página1de') || text.includes('Pgina1de') || /1de20/.test(text),
  'número da página fica');
console.log('ticket36-sem-marca-ordem-11110: sem crédito/disclaimer, ordem pelo conteúdo — ok');
