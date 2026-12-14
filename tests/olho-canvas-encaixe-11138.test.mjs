import assert from 'node:assert/strict';
import { layoutBookPage, comparePageVisual, preflightDocument, createDocument } from '../assets/layout.js';
import { exportPdfBook, inspectPdfPixels } from '../assets/api.js';
const t0 = performance.now();
const measure = (t, s) => String(t).length * s * 0.5;
const denseText = 'Regra de combate densa em caixa lateral com muitos detalhes importantes para caber no retângulo exato sem vazar para o corpo.';
const layBox = layoutBookPage({ width: 595, height: 842, columns: 2, blocks: [
  { type: 'box', text: denseText, box: { x: 310, y: 120, width: 220, height: 64 } },
  { type: 'paragraph', text: 'Texto normal da coluna principal que não pode ser empurrado nem encolhido por causa da caixa ao lado.' }
] }, measure, { minFontSize: 8.5 });
assert.equal(layBox.boxStats.boxed, 1);
assert.equal(layBox.boxStats.fitted, 1, 'caixa densa encaixou');
assert.equal(layBox.fontSize, 10.5, 'corpo manteve 10.5pt');
assert.ok(layBox.placed.filter(l => l.boxFitted).every(l => l.x >= 310 && l.y + l.size <= 185));
const pfNoBox = preflightDocument(createDocument({ kind: 'livro', title: 'Sem caixa',
  pages: [{ width: 595, height: 842, columns: 2, blocks: [{ type: 'paragraph', text: 'Parágrafo simples.' }] }] }), {});
assert.ok(pfNoBox.checks.some(c => c.id === 'encaixe-caixa' && c.level === 'ok' && c.message.includes('fluxo padrão')));
const tiny = layoutBookPage({ width: 595, height: 842, columns: 1, blocks: [
  { type: 'box', text: denseText.repeat(6), box: { x: 40, y: 100, width: 100, height: 24 } }] }, measure, { minFontSize: 8.5 });
assert.equal(tiny.boxStats.overflowed, 1);
assert.ok(comparePageVisual({ width: 595, height: 842, columns: 1 }, tiny, 0)
  .divergences.some(d => d.includes('caixa(s) originais com excedente')));
assert.equal((await inspectPdfPixels(new Uint8Array([1,2,3]), [true])).status, 'nao-executado-sem-canvas');
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib?.PDFDocument) {
  const mk = () => ({ pdfName: 'sintetico.pdf', verifyFix: { ok: true }, targetLanguage: 'português brasileiro',
    pages: ['Texto traduzido completo para conferir renderização por pixel.'],
    parts: [{ start: 1, end: 1, source: 'Original text.',
      translation: '<!-- página 1 -->\nTexto traduzido completo para conferir renderização por pixel.' }] });
  let calls = 0;
  const proj = mk();
  await exportPdfBook(proj, { pdfLib, inspectPage: async () => (++calls === 1
    ? { inkRatio: 0, edgeInkRatio: 0, artCollisionRatio: 0 }
    : { inkRatio: 0.08, edgeInkRatio: 0.05, artCollisionRatio: 0 }) });
  assert.equal(calls, 2, 'exatamente 1 remontagem');
  assert.equal(proj.pdfReal.pixelCheck.recoveries, 1);
  assert.ok(proj.layoutReport.some(l => l.includes('Olho canvas')));
  let persist = 0;
  await assert.rejects(() => exportPdfBook(mk(), { pdfLib,
    inspectPage: async () => { persist++; return { inkRatio: 0, edgeInkRatio: 0, artCollisionRatio: 0 }; } }),
    /Olho visual reprovou o PDF/);
  assert.equal(persist, 2);
}
console.log(`olho-canvas-encaixe-11138 ok (${Math.round(performance.now() - t0)}ms local, nao Android)`);
