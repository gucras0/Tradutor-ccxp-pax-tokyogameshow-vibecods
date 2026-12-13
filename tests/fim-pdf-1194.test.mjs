// FIM-PDF 1.1.106: bounding box exato, fonte com piso legível,
// stream página por página com progresso, rodapé KISS.
import assert from 'node:assert'; import fs from 'node:fs';
import { groupTextBlocks, planOverlayPage, renderOverlayPdf, MIN_FONT_PT }
  from '../assets/diagrama.js';
assert.equal(MIN_FONT_PT, 6);
// bbox exato: min/max reais dos itens, sem folga
const items = [
  { text: 'abc', x: 60, y: 100, width: 120, height: 12, fontSize: 12 },
  { text: 'def', x: 50, y: 116, width: 200, height: 12, fontSize: 12 },
];
const [block] = groupTextBlocks(items, 595);
assert.deepEqual({ x: block.x, y: block.y, width: block.width, height: block.height },
  { x: 50, y: 100, width: 200, height: 28 }, 'bounding box exato do bloco');
// fonte encolhe até o piso e para; excedente é overflow dito
const long = 'palavra '.repeat(120).trim();
const plan = planOverlayPage({ width: 595, height: 842, items }, long);
assert.ok(plan.boxes[0].fontSize >= MIN_FONT_PT, 'nunca abaixo do piso');
assert.ok(plan.overflow.length > 0, 'excedente nomeado, não some');
assert.ok(plan.boxes[0].lines.length * plan.boxes[0].fontSize * 1.18
  <= plan.boxes[0].height + plan.boxes[0].fontSize * 0.4 + 0.01,
  'linhas cabem na caixa exata');
// stream: progresso página por página, em ordem, 3 páginas
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) {
    const page = src.addPage([595, 842]);
    page.drawText('Page ' + (i + 1), { x: 50, y: 760, size: 12, font });
  }
  const seen = [];
  const { data, report } = await renderOverlayPdf({ pdfLib,
    originalBytes: await src.save(),
    pagesText: ['Página um', 'Página dois', 'Página três'],
    layoutPages: [0, 1, 2].map(() => ({ width: 595, height: 842,
      items: [{ text: 'Page', x: 50, y: 70, width: 200, height: 12, fontSize: 12 }] })),
    onProgress: p => seen.push(p.done + '/' + p.total) });
  assert.deepEqual(seen, ['1/3', '2/3', '3/3'], 'progresso página por página');
  assert.equal(report.pages, 3);
  const reopened = await pdfLib.PDFDocument.load(data);
  assert.equal(reopened.getPageCount(), 3);
} else console.log('SKIP pdf-lib local ausente');
// rodapé KISS: um botão de ticket só, links secundários recolhidos
const basico = fs.readFileSync('assets/basico.js', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
assert.ok(basico.includes("foot.id = 'relatar-problema'"));
assert.ok(!basico.includes('relatar-problema-erro'));
assert.ok(!index.includes('Mais links'), 'rodapé sempre expandido');
const diagrama = fs.readFileSync('assets/diagrama.js', 'utf8');
assert.ok(diagrama.includes('bounding box EXATO'), 'caixa exata, sem pad');
assert.ok(diagrama.includes('copyPages(src, [i])'), 'stream 1 página por vez');
console.log('fim-pdf-1194 ok');
