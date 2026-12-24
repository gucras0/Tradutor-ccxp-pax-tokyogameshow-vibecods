// FIM-DIAGRAMA 1.1.106: overlay (original de fundo + caixas),
// worker/background com fallback, rodapé 1 botão de ticket,
// tutorial 3 passos.
import assert from 'node:assert'; import fs from 'node:fs';
import { groupTextBlocks, planOverlayPage, wrapText, renderOverlayPdf }
  from '../assets/diagrama.js';
const items = [
  { text: 'Hello brave', x: 50, y: 60, width: 200, height: 12, fontSize: 12 },
  { text: 'new world', x: 50, y: 76, width: 200, height: 12, fontSize: 12 },
  { text: 'Second column', x: 330, y: 60, width: 200, height: 12, fontSize: 12 },
  { text: 'lives here', x: 330, y: 76, width: 200, height: 12, fontSize: 12 },
];
const blocks = groupTextBlocks(items, 595);
assert.equal(blocks.length, 2, 'duas colunas viram dois blocos');
const plan = planOverlayPage({ width: 595, height: 842, items },
  'Olá mundo novo e corajoso, bem-vindo.\n\nSegunda coluna mora aqui também.');
assert.equal(plan.boxes.length, 2, 'uma caixa por bloco');
assert.ok(plan.boxes.every(b => b.lines.length >= 1 && b.fontSize >= 5));
assert.ok(wrapText('um dois tres quatro cinco', 7).every(l => l.length <= 7));
// PDF real: original com arte (retângulo) + texto; overlay mantém a
// página e desenha caixa branca + tradução por cima.
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const page = src.addPage([595, 842]);
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  page.drawRectangle({ x: 40, y: 700, width: 515, height: 100, color: pdfLib.rgb(0.9, 0.8, 0.5) });
  page.drawText('Hello brave new world', { x: 50, y: 760, size: 12, font });
  const originalBytes = await src.save();
  const { data, report } = await renderOverlayPdf({ pdfLib, originalBytes,
    pagesText: ['Olá mundo novo e corajoso'],
    layoutPages: [{ width: 595, height: 842, items: items.slice(0, 2) }] });
  assert.equal(report.pages, 1); assert.ok(report.boxes >= 1);
  assert.ok(data.length > 500 && new TextDecoder().decode(data.slice(0, 5)) === '%PDF-');
  const reopened = await pdfLib.PDFDocument.load(data);
  assert.equal(reopened.getPageCount(), 1, 'página original preservada como fundo');
} else console.log('SKIP pdf-lib local ausente: plano conferido, render não');
// fiação: worker + fallback + rodapé + tutorial
const basico = fs.readFileSync('assets/basico.js', 'utf8');
const worker = fs.readFileSync('assets/cpu-worker.js', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
assert.ok(worker.includes("type === 'diagrama'") && worker.includes('renderOverlayPdf'), 'overlay no worker');
assert.ok(basico.includes('diagramado-sempre'), '1.1.106: PDF sempre diagramado, sem overlay');
assert.ok(basico.includes("foot.id = 'relatar-problema'"), 'rodapé: um botão de ticket só');
assert.ok(!basico.includes('relatar-problema-erro'), 'sem segundo botão de ticket');
// Tutorial 3 passos virou o próprio formulário KISS em ordem
// (arquivo -> chave -> Traduzir) + linha do assistente com a
// sequência; texto 1)/2)/3) separado saiu do index enxuto.
const steps = ['Adicionar o arquivo', 'id="lingua"', 'Traduzir - estou com sorte']; // v1.2.20 KISS: basico manga/anime/livro, Hy em Mais opcoes
for (const step of steps)
  assert.ok(index.includes(step), 'tutorial 3 passos: ' + step);
assert.ok(index.indexOf(steps[0]) < index.indexOf(steps[1])
  && index.indexOf(steps[1]) < index.indexOf(steps[2]),
  'tutorial 3 passos na ordem da tela');
assert.ok(index.includes('Mangá, anime e livros p/ português'), 'assistente diz o basico KISS');
console.log('fim-diagrama-1193 ok');
