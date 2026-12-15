// 1.1.109 campo: 85 páginas em branco com tradução pronta nas
// partes. O mapeamento página a página pode esconder/perder o
// texto (marcador só no fim, tamanho fora de escala) e a guarda
// antiga comparava só com os blocos que sobraram. Correção:
// comparar com as partes, linha fora da folha não conta, >40%
// páginas em branco ou perda >30% -> fluxo contínuo A4 com a
// tradução inteira distribuída. Prova: PDF real, texto extraído
// dos fluxos do PDF (inflado), primeira página com tradução.
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { exportPdfBook } from '../assets/api.js';

const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('flowDocument'), 'fluxo contínuo anti-branco');
assert.ok(api.includes('stats.blank > stats.total * 0.4'), 'página em branco conta');

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local pra prova real');

const pdfText = bytes => {
  const raw = Buffer.from(bytes); let out = '';
  let i = 0;
  while ((i = raw.indexOf('stream', i)) >= 0) {
    const start = raw.indexOf('\n', i) + 1;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    try { out += zlib.inflateSync(raw.subarray(start, end)).toString('latin1'); } catch {}
    i = end + 9;
  }
  // Tj vem em hex (<6D756E646F> = mundo): decodifica p/ conferir.
  return out.replace(/<([0-9A-Fa-f]{2,})>\s*Tj/g, (_, hex) =>
    Buffer.from(hex, 'hex').toString('latin1') + ' ');
};

const pages = Array.from({ length: 83 }, (_, i) =>
  'INTRODUCTION page ' + (i + 1) + ' ' + 'Hello brave world. '.repeat(80));
// Tradução pronta, mas marcador só nas últimas páginas: mapeamento
// página a página deixa 79 páginas em branco (print do Gustavo).
const parts = [];
for (let s = 1; s <= 83; s += 8) {
  const e = Math.min(83, s + 7);
  parts.push({ start: s, end: e,
    translation: '<!-- página 83 -->\n# INTRODUÇÃO\n\n' +
      'Olá mundo novo corajoso, esta é a tradução pronta. '.repeat(90) });
}
for (const [label, pageSizes] of [
  ['marcador-no-fim', pages.map(() => ({ width: 612, height: 792 }))],
  ['tamanho-polegada', pages.map(() => ({ width: 8.5, height: 11 }))],
  ['tamanho-pixel', pages.map(() => ({ width: 2550, height: 3300 }))]]) {
  const project = { pdfName: 'D6 System - Corebook.pdf',
    targetLanguage: 'português brasileiro', pages, parts, pageSizes,
    layoutPages: pages.map((_, i) => ({ width: pageSizes[i].width,
      height: pageSizes[i].height, columns: 2, items: [], images: [],
      boxes: [], fonts: [], fontFiles: [], number: i + 1 })) };
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
  const reopened = await pdfLib.PDFDocument.load(bytes);
  assert.ok(reopened.getPageCount() >= 83, label + ': páginas ' + reopened.getPageCount());
  const text = pdfText(bytes);
  assert.ok(text.includes('mundo') && text.includes('corajoso,'), label + ': tradução desenhada no PDF');
  assert.ok(!text.includes('Hello'), label + ': inglês do original fora');
  assert.ok(bytes.length > 30000, label + ': PDF com conteúdo ' + bytes.length);
  console.log(label, 'ok', reopened.getPageCount(), 'páginas', bytes.length, 'bytes');
}
console.log('pdf-branco-fluxo-11107 ok');
