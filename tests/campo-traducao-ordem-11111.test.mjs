// 1.1.111 campo: página 1 só com <<<TRADUCAO>>> (cerca do prompt
// ecoada pela IA) e licença ainda abrindo o PDF na 1.1.110.
// Cerca fora de toda exportação; ordem casa pelo conteúdo mesmo
// com parte vazia e marcador renumerado, sem regastar IA.
import assert from 'node:assert'; import zlib from 'node:zlib';
import { exportPdfBook, exportMarkdown, exportProject, cleanTranslationText,
  orderedParts, exportBookFormats, rosettaMarkdown, exportTmxBook, buildBookDocument } from '../assets/api.js';
import { mapPartsToPages, reassignedParts } from '../assets/diagrama.js';
import { parseMarkdownBlocks } from '../assets/layout.js';

assert.equal(cleanTranslationText('<<<TRADUCAO>>>\nOlá\n<<</TRADUCAO>>>'), 'Olá');
assert.equal(cleanTranslationText('‹TRADUCAO› Olá ‹/FONTE›'), 'Olá');
assert.ok(!JSON.stringify(parseMarkdownBlocks('<<<TRADUCAO>>>\n\nTexto'))
  .includes('TRADUCAO'));

const rep = (s, n = 25) => (s + ' ').repeat(n).trim();
const topics = [
  'Introduction roleplaying gamemaster character adventure dice imagination friends',
  'Combat initiative attack defense damage weapon armor shield battle',
  'Skills climbing swimming stealth perception athletics riding jumping',
  'Magic spells wizard ritual mana enchantment potion scroll rune',
  'Equipment sword shield armor backpack rope torch lantern coin',
  'Creatures dragon goblin troll undead vampire werewolf giant',
  'Travel journey road mountain river forest desert ocean storm',
  'Cities market temple guild tavern castle village harbor bridge',
  'Advancement experience level training mentor reward glory fame',
  'Appendix tables charts reference summary index glossary notes',
  'Open Game License Wizards Coast Copyright 2000 Product Identity Contributors Distribute Trademark Purgatory Publishing Designation'
];
const ranges = topics.map((_, i) => [i * 8 + 1, Math.min(83, i * 8 + 8)]);
const sources = topics.map(t => rep(t + ' System'));
const translations = topics.map((t, i) =>
  rep(t + ' traduzido System') +
  (i === 0 ? ' ALFAINICIO' : i === 10 ? ' ZZZLICENCA' : ''));
translations[0] = 'ALFAINICIO ' + translations[0];
translations[10] = 'ZZZLICENCA ' + translations[10];
translations[10] = '<<<TRADUCAO>>>\n<!-- página 1 -->\n' + translations[10] +
  '\n<<</TRADUCAO>>>';
// slot 1 = licença, slot 11 = introdução, parte 5 vazia (vetava antes)
const order = [10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const parts = ranges.map(([start, end], i) => ({ index: i, start, end,
  source: sources[i],
  translation: i === 4 ? '' : translations[order[i]] }));

const fixed = reassignedParts(parts);
assert.ok(fixed[0].translation.includes('ALFAINICIO'), 'introdução na parte 1');
assert.ok(fixed[10].translation.includes('ZZZLICENCA'), 'licença na última');
assert.ok(orderedParts({ parts })[0].translation.includes('ALFAINICIO'));
const md = exportMarkdown({ parts });
assert.ok(!md.includes('TRADUCAO') && md.indexOf('ALFAINICIO') < md.indexOf('ZZZLICENCA'));
assert.ok(!exportProject({ parts }).includes('<<<TRADUCAO>>>'));
const pagesText = mapPartsToPages({ pages: Array(83).fill('original'), parts });
assert.ok(pagesText.slice(0,8).join('').includes('ALFAINICIO') && !pagesText.join('').includes('TRADUCAO'));
assert.ok(pagesText.slice(80).join('').includes('ZZZLICENCA'), 'licença no fim');
const book = { pdfName: 'D6 System - Corebook.pdf',
  targetLanguage: 'português brasileiro',
  pages: Array.from({ length: 83 }, (_, i) => 'Original page ' + (i + 1) + ' ' + 'word '.repeat(60)),
  parts, glossary: [], pageSizes: Array.from({ length: 83 }, () => ({ width: 612, height: 792 })),
  layoutPages: Array.from({ length: 83 }, () => ({ width: 612, height: 792,
    columns: 2, items: [], images: [], boxes: [], fonts: [], fontFiles: [] })) };
assert.ok(!rosettaMarkdown(book).includes('TRADUCAO'));
assert.ok(!new TextDecoder().decode(exportTmxBook(book, { diagnostic: true }).data).includes('TRADUCAO'));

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
const text = pdfText(await exportPdfBook(book, { pdfLib, diagnostic: true })).replace(/\s+/g, '');
assert.ok(!text.includes('TRADUCAO'), 'cerca fora do PDF');
assert.ok(text.indexOf('INICIO') >= 0 &&
  text.indexOf('INICIO') < text.indexOf('ZZLICENCA'), 'PDF abre na introdução');
const formats = await exportBookFormats(book, ['markdown', 'epub', 'html'], { diagnostic: true });
for (const f of formats)
  assert.ok(!new TextDecoder('latin1').decode(f.data).includes('<<<TRADUCAO>>>'),
    'cerca fora de ' + f.name);
console.log('campo-traducao-ordem-11111: cerca fora, ordem pelo conteúdo — ok');
