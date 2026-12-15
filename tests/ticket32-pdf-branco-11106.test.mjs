// Ticket #32 (1.1.106 em campo): PDF em branco, só rodapé
// juramentado e nome do arquivo no cabeçalho — tradução pronta
// (11/11 partes) não aparecia. Geometria/fonte/caixa guardadas do
// scan/OCR envenenavam o diagramado: caixa branca de página
// inteira, fonte da camada invisível, margem fora de escala.
// Correção: PDF traduzido sem imagem/caixa/fonte/itens originais,
// margem/top/colunas saneados no layout e guarda anti-branco com
// remontagem sem geometria. Prova: PDF real com geometria
// envenenada sai com texto colocado na folha.
import assert from 'node:assert'; import fs from 'node:fs';
import { exportPdfBook, buildBookDocument } from '../assets/api.js';
import { layoutBookPage, buildPhysicalPlan } from '../assets/layout.js';

const api = fs.readFileSync('assets/api.js', 'utf8');
// 1.1.135: caixa vetorial real de página digital volta (filtrada
// <=85% da folha); scan segue zerado e fonte original nunca volta.
assert.ok(api.includes('boxes: isScan ? []') && api.includes('fontFiles: [], fonts: []'),
  'PDF sem caixa de scan/fonte original');
assert.ok(api.includes('PDF sairia em branco'), 'guarda anti-branco honesta');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('const bytes = await api.exportPdfBook'),
  'lazyPdf espera os bytes antes de dizer pronto');

// Margem/top/colunas fora de escala não jogam o texto fora da folha.
const measure = (t, size) => String(t).length * size * 0.5;
const poisoned = { width: 612, height: 792, columns: 9,
  marginX: 5000, marginY: 5000,
  blocks: [{ type: 'paragraph', text: 'Olá mundo novo. '.repeat(60) }],
  images: [], boxes: [], originalItems: [] };
const layout = layoutBookPage(poisoned, measure, {});
assert.ok(layout.placed.some(l => l.text), 'texto colocado com margem envenenada');
assert.ok(layout.placed.every(l => !l.text ||
  (l.x >= 0 && l.x < 612 && l.y >= 0 && l.y < 792)),
  'linhas dentro da folha');

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local pra prova real');

const pages = Array.from({ length: 83 }, (_, i) =>
  'INTRODUCTION page ' + (i + 1) + ' ' + 'Hello brave world. '.repeat(80));
const parts = [];
for (let s = 1; s <= 83; s += 8) {
  const e = Math.min(83, s + 7); let t = '';
  for (let p = s; p <= e; p++)
    t += '<!-- página ' + p + ' -->\n# INTRODUÇÃO ' + p + '\n\n' +
      'Olá mundo novo corajoso. '.repeat(80) + '\n\n';
  parts.push({ start: s, end: e, translation: t });
}
const project = { pdfName: 'D6 System - Corebook.pdf',
  targetLanguage: 'português brasileiro', pages, parts,
  pageSizes: pages.map(() => ({ width: 612, height: 792 })),
  layoutPages: pages.map((_, i) => ({ width: 612, height: 792, columns: 9,
    items: [{ text: 'INTRODUCTION', x: 50, y: 50, width: 200, height: 12 }],
    images: [{ x: 0, y: 0, width: 612, height: 792, format: 'jpg',
      bytes: new Uint8Array([255, 216, 255, 217]) }],
    boxes: [{ x: 0, y: 0, width: 612, height: 792, fill: [1, 1, 1] }],
    fonts: ['HiddenOCR'], fontFiles: [{ name: 'HiddenOCR',
      data: new Uint8Array([0, 1, 2, 3]) }],
    margins: { marginX: 5000, marginY: 5000 }, number: i + 1 })) };
const doc = buildBookDocument(project);
const plan = buildPhysicalPlan(
  { ...doc, pages: doc.pages.map(pg => ({ ...pg, images: [], boxes: [],
    fontFiles: [], fonts: [], originalItems: [] })) }, {});
const placed = plan.plan.reduce((n, e) => n + e.layout.placed
  .reduce((m, l) => m + String(l.text || '').length, 0), 0);
assert.ok(placed > 50000, 'tradução colocada na folha: ' + placed + ' chars');
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
assert.ok(bytes.length > 50000, 'PDF com conteúdo, não folha em branco: ' + bytes.length);
const raw = new TextDecoder('latin1').decode(bytes);
assert.ok(!raw.includes('/Subtype /Image') && !raw.includes('/Subtype/Image'),
  'nenhuma imagem original');
assert.ok(!raw.includes('INTRODUCTION'), 'inglês do original fora');
const reopened = await pdfLib.PDFDocument.load(bytes);
assert.equal(reopened.getPageCount(), 83, '83 páginas, sem continuação fantasma');
console.log('ticket32-pdf-branco-11106 ok');
