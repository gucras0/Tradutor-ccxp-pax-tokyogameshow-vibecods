// 1.1.109 ticket #34: na 1.1.108 o PDF ainda abria na licença
// (página 1 = conteúdo da p.81, página 2 = p.82, 83 páginas).
// Ordem por start não bastava: tradução guardada no slot errado
// do checkpoint tinha o marcador absoluto (<!-- página 81 -->)
// clampado pra faixa do slot. Agora marcador absoluto manda na
// página dele, checkpoint recoloca na parte da faixa do marcador
// e a ordem usa o início efetivo. Sem regastar IA.
import assert from 'node:assert'; import zlib from 'node:zlib';
import { exportPdfBook, exportMarkdown, orderedParts, applyPreTranslations } from '../assets/api.js';
import { mapPartsToPages, effectivePartRange } from '../assets/diagrama.js';

const body = tag => (tag + ' ' + 'palavra '.repeat(80)).trim();
// 11 partes, 83 páginas; licença (81-83) guardada no slot 1 e
// introdução (1-8) no slot 11 — slot trocado do checkpoint.
const ranges = [[1,8],[9,16],[17,24],[25,32],[33,40],[41,48],[49,56],[57,64],[65,72],[73,80],[81,83]];
const translationFor = ([s, e]) => s === 81
  ? `<!-- página 81 -->\n${body('ZZZLICENCA81')}\n\n<!-- página 82 -->\n${body('ZZZLICENCA82')}\n\n<!-- página 83 -->\n${body('ZZZLICENCA83')}`
  : s === 1 ? Array.from({ length: 8 }, (_, k) =>
      `<!-- página ${k + 1} -->\n${body(k === 0 ? 'ALFAINICIO' : 'ALFAPAGINA' + (k + 1))}`).join('\n\n')
  : `<!-- página ${s} -->\n${body('MEIO' + s)}`;
const parts = ranges.map(([start, end], i) => ({ index: i, start, end, source: '',
  translation: translationFor(ranges[i === 0 ? 10 : i === 10 ? 0 : i]) }));

// 1.1.113 reescrita limpa: faixa do slot é imutável; quem se move
// é a tradução (casamento por marcador/conteúdo), não o slot.
assert.equal(effectivePartRange(parts[0]).start, 1, 'slot 1 continua faixa 1-8');
assert.equal(effectivePartRange(parts[10]).start, 81, 'slot 11 continua faixa 81-83');
assert.equal(orderedParts({ parts })[0].translation.includes('ALFAINICIO'), true,
  'ordem do livro abre na introdução, não na licença');
const md = exportMarkdown({ parts });
assert.ok(md.indexOf('ALFAINICIO') < md.indexOf('ZZZLICENCA81'), 'markdown introdução antes da licença');

const pagesText = mapPartsToPages({ pages: Array(83).fill('original'), parts });
assert.equal(pagesText.length, 83);
assert.ok(pagesText[0].includes('ALFAINICIO'), 'página 1 é a introdução');
assert.ok(!pagesText[0].includes('ZZZLICENCA'), 'página 1 sem licença');
assert.ok(pagesText[80].includes('ZZZLICENCA81'), 'licença na página 81');
assert.ok(pagesText[81].includes('ZZZLICENCA82'), 'licença na página 82');

// checkpoint: textos por índice trocados recolocam na faixa certa
const project = { parts: ranges.map(([start, end], i) =>
  ({ index: i, start, end, source: '', translation: '' })) };
const saved = parts.map(p => p.translation);
const moved = applyPreTranslations(project, saved);
assert.ok(moved >= 2, 'checkpoint moveu os slots trocados');
assert.ok(project.parts[0].translation.includes('ALFAINICIO'), 'parte 1 com introdução');
assert.ok(project.parts[10].translation.includes('ZZZLICENCA81'), 'parte 11 com licença');

// marcador renumerado relativo continua relativo (não quebra 1.1.108)
const rel = mapPartsToPages({ pages: Array(12).fill('original'), parts: [
  { start: 9, end: 12, translation: '<!-- página 1 -->\nRELATIVO9 texto. ' + 'palavra '.repeat(40) },
  { start: 1, end: 8, translation: '<!-- página 1 -->\nALFAINICIO texto. ' + 'palavra '.repeat(40) }] });
assert.ok(rel[8].includes('RELATIVO9'), 'renumerado cai no start da parte');
assert.ok(rel[0].includes('ALFAINICIO'), 'página 1 introdução no relativo');

// PDF real 83 páginas: introdução antes da licença no fluxo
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
  pages: Array.from({ length: 83 }, (_, i) => 'Original page ' + (i + 1) + ' ' + 'word '.repeat(80)),
  parts, pageSizes: Array.from({ length: 83 }, () => ({ width: 612, height: 792 })),
  layoutPages: Array.from({ length: 83 }, (_, i) => ({ width: 612, height: 792,
    columns: 2, items: [], images: [], boxes: [], fonts: [], fontFiles: [], number: i + 1 })) };
book.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const bytes = await exportPdfBook(book, { pdfLib, swornPageNumbers: true });
const text = pdfText(bytes).replace(/\s+/g, '');
assert.ok(text.includes('LFAINICIO') && text.includes('ZZLICENCA81'), 'tradução inteira no PDF');
assert.ok(text.indexOf('LFAINICIO') < text.indexOf('ZZLICENCA81'),
  'PDF abre na introdução, licença no fim');
console.log('ticket34-ordem-licenca-11109: marcador absoluto manda, checkpoint recoloca — ok');
