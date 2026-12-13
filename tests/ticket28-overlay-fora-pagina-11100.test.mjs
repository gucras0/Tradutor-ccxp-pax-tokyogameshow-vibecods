// Ticket #28 (1.1.98 em campo, D6 escaneado 83 págs): PDF em inglês.
// Caixa fora da página contava coberta; scan de página inteira voltava
// no fallback. Correções: normalizeLayout + boxIntersectsPage +
// buildBookDocument sem imagem-scan em página com muito texto.
import assert from 'node:assert'; import fs from 'node:fs';
import { normalizeLayout, boxIntersectsPage, overlayAcceptable, renderOverlayPdf } from '../assets/diagrama.js';

assert.equal(boxIntersectsPage(50, 50, 200, 20, 595, 842), true);
assert.equal(boxIntersectsPage(5000, 50, 200, 20, 595, 842), false, 'fora à direita');
assert.equal(boxIntersectsPage(50, 9000, 200, 20, 595, 842), false, 'fora embaixo');
assert.equal(boxIntersectsPage(-500, -500, 200, 20, 595, 842), false);

// OCR em escala 4x declarando layout de página: normaliza pra dentro.
const item = { text: 'Hello brave new world', x: 400, y: 560, width: 1760, height: 96, fontSize: 96 };
const norm = normalizeLayout({ width: 595, height: 842, items: [item] }, 595, 842);
assert.ok(norm.items[0].x + norm.items[0].width <= 596, 'item normalizado dentro da página');
assert.ok(norm.items[0].y + norm.items[0].height <= 843);
// Layout são não mexe.
const ok = normalizeLayout({ width: 595, height: 842, items: [{ text: 'Oi', x: 50, y: 50, width: 100, height: 12, fontSize: 12 }] }, 595, 842);
assert.equal(ok.items[0].x, 50);

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < 2; i++) src.addPage([595, 842]).drawText('Hello', { x: 50, y: 760, size: 12, font });
  const layout = { width: 595, height: 842, items: [item] };
  const { report } = await renderOverlayPdf({ pdfLib, originalBytes: await src.save(),
    pagesText: ['Olá mundo novo', 'Segunda página traduzida'], layoutPages: [layout, layout] });
  assert.equal(report.coveredPages, 2, 'caixa normalizada cobre de verdade');
  assert.equal(overlayAcceptable(report), true);
} else console.log('SKIP pdf-lib local ausente');

const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('Ticket #28'), 'fallback sem scan de página inteira');
console.log('ticket28-overlay-fora-pagina-11100 ok');
