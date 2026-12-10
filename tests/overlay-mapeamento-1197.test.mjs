// 1.1.101 campo: PDF overlay em inglês — mapeamento parte->página.
import assert from 'node:assert'; import fs from 'node:fs';
import { mapPartsToPages, planOverlayPage, renderOverlayPdf } from '../assets/diagrama.js';
import { translatedPages } from '../assets/api.js';
// sem marcador nenhum: parte de 1 página
let pages = mapPartsToPages({ pages: ['Hello world'], parts: [
  { start: 1, end: 1, translation: 'Olá mundo' }] });
assert.deepEqual(pages, ['Olá mundo']);
// sem marcador: parte de 3 páginas distribui, nenhuma vazia
pages = mapPartsToPages({ pages: ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100)],
  parts: [{ start: 1, end: 3, translation:
    'Primeira página traduzida aqui.\n\nSegunda página traduzida aqui.\n\nTerceira página traduzida aqui.' }] });
assert.equal(pages.length, 3);
assert.ok(pages.every(p => p.trim().length > 0), JSON.stringify(pages));
// marcador fora da faixa prende na página da parte, não some
pages = mapPartsToPages({ pages: ['x', 'y'], parts: [
  { start: 2, end: 2, translation: '<!-- página 9 -->\nTexto da página dois' }] });
assert.equal(pages[1], 'Texto da página dois');
// marcador certo continua mandando
pages = translatedPages({ pages: ['x', 'y'], parts: [
  { start: 1, end: 2, translation: '<!-- página 1 -->\nUm\n\n<!-- página 2 -->\nDois' }] });
assert.deepEqual(pages, ['Um', 'Dois']);
// página sem tradução: caixa cobre e avisa, inglês não fica descoberto
const plan = planOverlayPage({ width: 595, height: 842, items: [
  { text: 'Hello', x: 50, y: 60, width: 200, height: 12, fontSize: 12 }] }, '');
assert.equal(plan.boxes.length, 1);
assert.match(plan.boxes[0].lines[0], /sem tradução/);
// PDF real: tradução sem marcador entra no overlay (caixas > 0)
let pdfLib = null;
for (const c of ['/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  const page = src.addPage([595, 842]);
  page.drawText('Hello brave new world', { x: 50, y: 760, size: 12, font });
  const project = { pages: ['Hello brave new world'], parts: [
    { start: 1, end: 1, translation: 'Olá mundo novo e corajoso' }] };
  const { report } = await renderOverlayPdf({ pdfLib,
    originalBytes: await src.save(), pagesText: mapPartsToPages(project),
    layoutPages: [{ width: 595, height: 842, items: [
      { text: 'Hello brave new world', x: 50, y: 70, width: 220, height: 12, fontSize: 12 }] }] });
  assert.ok(report.boxes >= 1, 'overlay desenhou a tradução');
  assert.deepEqual(report.overflowPages, []);
} else console.log('SKIP pdf-lib local ausente');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('mapPartsToPages(project)'), 'overlay usa mapeamento por partes');
assert.ok(basico.includes('overlayAcceptable(result.report)'), 'overlay sem cobertura cai pro render de sempre (ticket #26)');
console.log('overlay-mapeamento-1197 ok');
