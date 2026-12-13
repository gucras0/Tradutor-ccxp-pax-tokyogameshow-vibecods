// FIM-GEOMETRIA (1.1.109): cobertura por interseção de área,
// página parcial/inclinada/descoberta reprova a sobreposição
// (inglês selecionável não passa) e cai pro diagramado traduzido.
// Carimbo do nome tem que bater com a versão do rodapé.
import assert from 'node:assert'; import fs from 'node:fs';
import { rectIntersectionArea, clipRectToPage, isTiltedItem,
  overlayAcceptable, renderOverlayPdf } from '../assets/diagrama.js';
import { APP_VERSION, stampedPdfName } from '../assets/basico.js';

assert.equal(rectIntersectionArea({x:0,y:0,width:100,height:10},
  {x:50,y:0,width:100,height:10}), 500);
assert.equal(rectIntersectionArea({x:0,y:0,width:10,height:10},
  {x:50,y:50,width:10,height:10}), 0);
assert.deepEqual(clipRectToPage({x:-20,y:0,width:100,height:10},595,842),
  {x:0,y:0,width:80,height:10});
assert.equal(isTiltedItem({angle:0}), false);
assert.equal(isTiltedItem({angle:2}), false);
assert.equal(isTiltedItem({angle:-12}), true, 'sumário inclinado');
assert.equal(isTiltedItem({}), false, 'layout velho sem ângulo não inventa inclinação');

// Aceite estrito: qualquer descoberta reprova.
const full = { boxes: 10, textPages: 3, coveredPages: 3,
  uncoveredPages: [], partialPages: [], tiltedPages: [], overflowPages: [] };
assert.equal(overlayAcceptable(full), true);
assert.equal(overlayAcceptable({ ...full, coveredPages: 2, uncoveredPages: [3] }), false);
assert.equal(overlayAcceptable({ ...full, partialPages: [2] }), false, 'parcial reprova');
assert.equal(overlayAcceptable({ ...full, tiltedPages: [1] }), false, 'inclinada reprova');
assert.equal(overlayAcceptable({ ...full, overflowPages: [1] }), false, 'overflow reprova');

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++)
    src.addPage([595, 842]).drawText('Hello', { x: 50, y: 760, size: 12, font });
  const item = { text: 'Hello brave new world', x: 50, y: 60, width: 300, height: 14, fontSize: 12 };
  const straight = { width: 595, height: 842, items: [item] };
  const tilted = { width: 595, height: 842, items: [{ ...item, angle: -12 }] };
  const { report } = await renderOverlayPdf({ pdfLib,
    originalBytes: await src.save(),
    pagesText: ['Olá mundo novo', 'Página inclinada traduzida', ''],
    layoutPages: [straight, tilted, straight] });
  assert.deepEqual(report.tiltedPages, [2], 'inclinada contada');
  assert.deepEqual(report.uncoveredPages, [2, 3], 'inclinada e sem tradução descobertas');
  assert.equal(report.coveredPages, 1);
  assert.equal(overlayAcceptable(report), false, 'cai pro diagramado');
  // Tradução sem layout (scan): descoberta, não some da conta.
  const scan = await renderOverlayPdf({ pdfLib, originalBytes: await src.save(),
    pagesText: ['Só tradução, sem layout', '', ''],
    layoutPages: [{ width: 595, height: 842, items: [] }] });
  assert.deepEqual(scan.report.uncoveredPages, [1]);
  assert.equal(overlayAcceptable(scan.report), false);
} else console.log('SKIP pdf-lib local ausente');

// Carimbo bate com a versão declarada.
const name = stampedPdfName('livro-traduzido.pdf');
assert.ok(name.includes('-v' + APP_VERSION + '-'), 'nome carimbado com a versão atual');
const index = fs.readFileSync('index.html', 'utf8');
assert.ok(index.includes('v' + APP_VERSION), 'rodapé declara a mesma versão do carimbo');
const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok((api.match(/angle: Math\.atan2/g) || []).length >= 2,
  'extração guarda o ângulo nos dois caminhos');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes("kind: 'diagramado-sempre'"),
  '1.1.106: sem sobreposição nunca, PDF sempre diagramado');
console.log('fim-geometria-11102 ok');
