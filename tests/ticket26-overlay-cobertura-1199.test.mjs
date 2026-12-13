// Ticket #26 (1.1.95 em campo): PDF em inglês. Causa dupla: página
// presa na versão velha do cache (link ?v= novo abria rodapé velho)
// e aceite fraco do overlay (boxes>0: 1 caixa em 83 páginas passava,
// resto inglês descoberto). Correções: cobertura >=80% das páginas
// com texto, escala layout->página, navegação ?v= sem cache velho,
// recarrega uma vez se versão do link != carregada, links de chave
// visíveis na tela principal (não só na Ajuda recolhida).
import assert from 'node:assert'; import fs from 'node:fs';
import { overlayAcceptable, renderOverlayPdf } from '../assets/diagrama.js';

// aceite: maioria coberta passa; esparso reprova; vazio reprova
assert.equal(overlayAcceptable({ boxes: 90, textPages: 83, coveredPages: 83 }), true);
assert.equal(overlayAcceptable({ boxes: 1, textPages: 83, coveredPages: 1 }), false);
assert.equal(overlayAcceptable({ boxes: 0, textPages: 83, coveredPages: 0 }), false);
assert.equal(overlayAcceptable(null), false);
assert.equal(overlayAcceptable({ boxes: 5, textPages: 0, coveredPages: 0 }), false);

// PDF real: layout em escala dobrada (viewport 2x a página) — caixa
// tem que escalar pra dentro da página e contar coberta.
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib) {
  const src = await pdfLib.PDFDocument.create();
  const font = await src.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) {
    const page = src.addPage([595, 842]);
    page.drawText('Hello brave new world', { x: 50, y: 760, size: 12, font });
  }
  const item = { text: 'Hello brave new world', x: 100, y: 140, width: 440, height: 24, fontSize: 24 };
  const layout = { width: 1190, height: 1684, items: [item] };
  const { report } = await renderOverlayPdf({ pdfLib,
    originalBytes: await src.save(),
    pagesText: ['Olá mundo novo', '', 'Terceira página traduzida'],
    layoutPages: [layout, layout, layout] });
  assert.equal(report.textPages, 3);
  assert.equal(report.coveredPages, 2, 'página sem tradução não conta coberta');
  assert.deepEqual(report.uncoveredPages, [2]);
  assert.equal(overlayAcceptable(report), false, '2/3 < 80%: overlay recusado, cai pro diagramado');
} else console.log('SKIP pdf-lib local ausente');

const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('diagramado-sempre'), '1.1.106: overlay aposentado');
assert.ok(basico.includes("tradutor-atualizou-"), 'versão do link != carregada recarrega uma vez');
const sw = fs.readFileSync('sw.js', 'utf8');
assert.ok(sw.includes("searchParams.has('v')"), 'navegação ?v= não serve cache velho');
const guia = fs.readFileSync('assets/guia.js', 'utf8');
for (const need of ['principal-chave-links', 'https://aistudio.google.com/',
  'https://console.groq.com/keys', 'https://cloud.sambanova.ai/',
  'https://openrouter.ai/keys', "getElementById('chave-empresa')"])
  assert.ok(guia.includes(need), 'link de chave visível: ' + need);
console.log('ticket26-overlay-cobertura-1199 ok');
