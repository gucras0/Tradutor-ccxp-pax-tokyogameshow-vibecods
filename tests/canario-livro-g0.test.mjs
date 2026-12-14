// Livro canário G0 (14/12/2026): fixture mínima de 1 página passa
// pelo caminho real de entrega (gate ligado), o PDF é reaberto com
// pdf-lib e a geometria básica é conferida. Não prova campo/G0:
// prova que o artefato gerado local abre e tem caixa sã.
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { exportBookFormats } from '../assets/api.js';

let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local presente');

// Canário positivo em texto WinAnsi: sem fontkit/fonte Unicode no
// ambiente local de teste, o caminho guarani (ẽ) barra a entrega —
// isso é conferido como canário negativo logo abaixo, não fingido.
const project = {
  pdfName: 'canario.pdf', targetLanguage: 'português brasileiro',
  pages: ['Hello world. The blue door is open.'],
  parts: [{ source: 'Hello world. The blue door is open.',
    translation: 'Ola mundo. A porta azul esta aberta.', start: 1, end: 1 }],
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  verifyFix: { ok: true },
};
const files = await exportBookFormats(project, ['pdf'],
  { pdfLib, enforceExportGate: true });
assert.equal(files.length, 1, 'um arquivo entregue');
const bytes = files[0].data;
assert.ok(bytes.length > 500, 'PDF com corpo: ' + bytes.length);
assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), '%PDF-');
assert.equal(project.pdfReal.complete, true, 'pdfReal completo');
assert.equal(project.pdfReal.offBoxChars, 0, 'nada fora da caixa');
assert.equal(project.preflight.ok, true, 'preflight ok');
// Camada 3: IR conferido antes do layout, manifest registrado.
assert.equal(project.documentIR?.chapters?.length, 1, 'DocumentIR 1 capítulo');
assert.equal(project.documentManifest?.chapters, 1, 'manifest 1 capítulo');
assert.match(project.documentManifest?.documentHash || '', /^[0-9a-f]{8}$/, 'manifest hash');

// Reabre o artefato entregue, como um leitor faria.
const doc = await pdfLib.PDFDocument.load(bytes);
assert.equal(doc.getPageCount(), 1, 'uma página');
const page = doc.getPage(0);
const { width, height } = page.getSize();
assert.ok(width > 200 && width < 2000, 'largura sã: ' + width);
assert.ok(height > 200 && height < 3000, 'altura sã: ' + height);
assert.equal(page.getRotation().angle % 360, 0, 'sem rotação');
// Caixa visível dentro da caixa da página (integridade geométrica).
const media = page.getMediaBox(), crop = page.getCropBox();
for (const [box, nome] of [[media, 'media'], [crop, 'crop']]) {
  assert.ok(box.width > 0 && box.height > 0, nome + ' com área');
  assert.ok(box.x >= -1 && box.y >= -1, nome + ' origem sã');
  assert.ok(box.x + box.width <= width + 1, nome + ' dentro da largura');
  assert.ok(box.y + box.height <= height + 1, nome + ' dentro da altura');
}
// Texto traduzido presente nos streams (não o inglês do original).
const raw = Buffer.from(bytes).toString('latin1');
let texto = '';
for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
  try { texto += zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); }
  catch { texto += m[1]; }
}
for (const h of texto.matchAll(/<([0-9A-Fa-f]{4,})>\s*Tj/g))
  texto += '\n' + Buffer.from(h[1], 'hex').toString('latin1');
assert.ok(/Ola mundo|porta azul/i.test(texto),
  'tradução canário nos bytes do PDF');
assert.ok(!/blue door is open/i.test(texto),
  'inglês do original não vaza no PDF entregue');
// Canário negativo: guarani com ẽ sem fonte Unicode local não entrega
// PDF corrompido com '?' — barra com motivo observável.
const guarani = { ...project, targetLanguage: 'guarani',
  parts: [{ ...project.parts[0],
    translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a." }] };
await assert.rejects(
  () => exportBookFormats(guarani, ['pdf'], { pdfLib, enforceExportGate: true }),
  /Fonte Unicode|corrompido/i, 'guarani sem fonte barra, não corrompe');
console.log('canario-livro-g0 ok bytes=' + bytes.length +
  ' pagina=' + Math.round(width) + 'x' + Math.round(height));
