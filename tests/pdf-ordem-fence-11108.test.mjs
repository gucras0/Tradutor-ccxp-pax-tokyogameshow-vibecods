// 1.1.109 ticket #33: PDF traduzido abria na licença (parte 11)
// com ```markdown impresso na página 1. Correções: ordem do livro
// é start da parte (array embaralhado/restaurado não manda),
// marcador renumerado a partir de 1 dentro da parte é relativo ao
// start, e cerca ```markdown da IA nunca imprime — inclusive em
// tradução já guardada, sem regastar IA.
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { exportPdfBook, exportMarkdown, cleanTranslationText, orderedParts } from '../assets/api.js';
import { mapPartsToPages } from '../assets/diagrama.js';
import { parseMarkdownBlocks } from '../assets/layout.js';

// cerca: embrulho inteiro e linha solta saem; código de verdade fica
assert.equal(cleanTranslationText('```markdown\nOlá mundo\n```'), 'Olá mundo');
assert.equal(cleanTranslationText('```markdown\nOlá\n\nmundo'), 'Olá\n\nmundo');
assert.ok(cleanTranslationText('antes\n\n```js\nconst x = 1;\n```\n\ndepois')
  .includes('```js'), 'cerca de código no meio fica');
assert.ok(!parseMarkdownBlocks('```markdown\n\nTexto real aqui.')
  .some(b => /markdown|```/.test(b.text)), 'bloco sem cerca');

// ordem: array reverso, start manda
const mk = (start, end, translation) => ({ start, end, translation, source: '' });
const scrambled = { parts: [
  mk(9, 12, '```markdown\n<!-- página 9 -->\nZZZLICENCA texto da licenca final. ' + 'palavra '.repeat(60) + '\n```'),
  mk(5, 8, '<!-- página 1 -->\nMMMEMEIO texto do meio do livro. ' + 'palavra '.repeat(60) +
    '\n\n<!-- página 2 -->\nmeio pagina dois. ' + 'palavra '.repeat(60)),
  mk(1, 4, '<!-- página 1 -->\nALFAINICIO texto da introducao. ' + 'palavra '.repeat(60)),
]};
assert.deepEqual(orderedParts(scrambled).map(p => p.start), [1, 5, 9], 'ordenado por start');
const md = exportMarkdown(scrambled);
assert.ok(md.indexOf('ALFAINICIO') < md.indexOf('MMMEMEIO') &&
  md.indexOf('MMMEMEIO') < md.indexOf('ZZZLICENCA'), 'markdown na ordem do livro');
assert.ok(!md.includes('```'), 'markdown sem cerca vazada');

// mapeamento: marcador renumerado 1,2 na parte 5-8 cai em 5 e 6,
// licença da parte 9-12 não vai pra página 1
const pagesText = mapPartsToPages({ pages: Array(12).fill('original'), parts: scrambled.parts });
assert.ok(pagesText[0].includes('ALFAINICIO'), 'página 1 é a introdução');
assert.ok(pagesText[4].includes('MMMEMEIO'), 'renumerado relativo ao start');
assert.ok(pagesText[5].includes('meio pagina dois'), 'renumerado página seguinte');
assert.ok(pagesText[8].includes('ZZZLICENCA'), 'licença na página dela');
assert.ok(!pagesText.join('\n').includes('```'), 'páginas sem cerca');

// PDF real: primeira página não é licença, sem ```markdown impresso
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
const project = { pdfName: 'D6 System - Corebook.pdf',
  targetLanguage: 'português brasileiro',
  pages: Array.from({ length: 12 }, (_, i) => 'Original page ' + (i + 1) + ' ' + 'word '.repeat(80)),
  parts: scrambled.parts,
  pageSizes: Array.from({ length: 12 }, () => ({ width: 612, height: 792 })),
  layoutPages: Array.from({ length: 12 }, (_, i) => ({ width: 612, height: 792,
    columns: 2, items: [], images: [], boxes: [], fonts: [], fontFiles: [], number: i + 1 })) };
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
const text = pdfText(bytes).replace(/\s+/g, ''); // capitular separa a 1ª letra
assert.ok(text.includes('LFAINICIO') && text.includes('ZZLICENCA'), 'tradução inteira no PDF');
assert.ok(text.indexOf('LFAINICIO') < text.indexOf('ZZLICENCA'),
  'introdução antes da licença no PDF');
assert.ok(!/```|markdown/.test(text), 'sem cerca impressa no PDF');
console.log('pdf-ordem-fence-11108: ordem por start, marcador relativo, cerca fora — ok');
