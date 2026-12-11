// 1.1.178 contraexemplos: tabela 1 pipe, título-ano, verso \n,
// overlay 408p em lotes. Vermelho antes, verde depois.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isBarcodeNoise, cleanOcrNoiseText, deslugTitleLine } from '../assets/layout.js';
import { wrapText, planOverlayPage, renderOverlayPdf, OVERLAY_BATCH_PAGES } from '../assets/diagrama.js';

assert.equal(isBarcodeNoise('IIII 1111 | IIII 1111'), false);
assert.equal(cleanOcrNoiseText('IIII 1111 | IIII 1111'), 'IIII 1111 | IIII 1111');
assert.equal(isBarcodeNoise('~I I II 1 1 1 111 I I II II I II'), true);
assert.equal(isBarcodeNoise('~ I | 1 | I | 1 | II'), true);

assert.equal(deslugTitleLine('HISTORIA-DO-BRASIL-1500'), 'HISTORIA DO BRASIL 1500');
assert.equal(deslugTitleLine('GEORGE-ORWELL-1984'), 'GEORGE ORWELL 1984');
assert.equal(deslugTitleLine('O-FIM-DO-MUNDO-2012'), 'O FIM DO MUNDO 2012');
assert.equal(deslugTitleLine('ISO-IEC-IEEE-29119'), 'ISO-IEC-IEEE-29119');
assert.equal(deslugTitleLine('PCI-SIG-PCIE-6'), 'PCI-SIG-PCIE-6');
assert.equal(deslugTitleLine('GUARDA-CHUVA'), 'GUARDA-CHUVA');

assert.deepEqual(wrapText('Linha um\nLinha dois', 80), ['Linha um', 'Linha dois']);
assert.deepEqual(wrapText('Verso um\nVerso dois\n\nEstrofe dois', 80),
  ['Verso um', 'Verso dois', '', 'Estrofe dois']);
const items = [{ text: 'Original', x: 50, y: 50, width: 400, height: 80, fontSize: 11 }];
const plan = planOverlayPage({ width: 595, height: 842, items },
  'Linha um\nLinha dois');
assert.deepEqual(plan.boxes[0].lines, ['Linha um', 'Linha dois']);

// Lotes: mock pdf-lib conta loads/saves; 45 páginas = 3 lotes de 20.
assert.equal(OVERLAY_BATCH_PAGES, 20);
let loads = 0, saves = 0, copies = [];
const page = () => ({ getSize: () => ({ width: 595, height: 842 }),
  drawRectangle() {}, drawText() {} });
const doc = pages => ({ getPageCount: () => pages,
  embedFont: async () => ({}),
  copyPages: async (src, idx) => { copies.push(idx.length); return idx.map(page); },
  addPage() {}, save: async () => { saves++; return new Uint8Array([37, 80, 68, 70]); } });
const pdfLib = { StandardFonts: { Helvetica: 'H' }, rgb: () => ({}),
  PDFDocument: { load: async () => { loads++; return doc(45); },
    create: async () => doc(0) } };
const seen = [];
const out = await renderOverlayPdf({ pdfLib, originalBytes: new Uint8Array([1]),
  pagesText: Array(45).fill('Texto'), layoutPages: Array(45).fill({ width: 595, height: 842, items }),
  onProgress: p => seen.push(p.done) });
assert.equal(out.report.pages, 45);
assert.equal(out.report.batchPages, 20);
assert.equal(out.report.batches, 3);
assert.ok(loads >= 3, 'src recarregado por lote: ' + loads);
assert.ok(saves >= 4, 'chunk saves + final: ' + saves);
assert.ok(copies.every(n => n <= 20), 'nenhum copyPages > lote: ' + copies);
assert.equal(seen.length, 45);
const diagrama = fs.readFileSync('assets/diagrama.js', 'utf8');
assert.ok(diagrama.includes('OVERLAY_BATCH_PAGES'));
console.log('contraexemplos2 1.1.178: tabela 1 pipe fica, ano vira titulo, verso nao colapsa, overlay em lotes');
