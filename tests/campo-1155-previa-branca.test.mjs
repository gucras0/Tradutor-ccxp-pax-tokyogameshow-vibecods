// Campo 1.1.54 (print Android 15:24): prévia visível, retângulo
// branco, nenhuma parte, nenhum motivo. Causa: showWaiting abria o
// quadro antes de setFile (carga/auto-referência no meio), canvas
// vazio nascia visível sobre fundo branco e paint só desenhava com
// parte ativa; falha de render escondia a página calada.
// Agora: canvas nasce escondido, página 1 desenha já no início da
// rodada, e todo estado é dito (preparando/desenhando/pronta/em
// branco no original/falhou com motivo/sem página), pt/en.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previewPageNote, canvasLooksBlank, createPdfPreviewRenderer }
  from '../assets/basico.js';

// Nenhum estado é silêncio, nos dois idiomas do campo.
for (const lang of ['pt', 'en'])
  for (const st of ['preparando', 'desenhando', 'pronta', 'falhou', 'sem-pagina'])
    assert.ok(previewPageNote(st, { page: 3, reason: 'boom' }, lang).length > 10, st + '/' + lang);
assert.match(previewPageNote('preparando', {}, 'en'), /no page drawn yet/);
assert.match(previewPageNote('desenhando', { page: 3 }, 'en'), /drawing page 3/);
assert.match(previewPageNote('pronta', { page: 3, blank: true }, 'pt'), /parece em branco no PDF original/);
assert.match(previewPageNote('falhou', { page: 3, reason: 'boom' }, 'en'),
  /page preview failed \(page 3\): boom — translation continues/);
assert.match(previewPageNote('sem-pagina', {}, 'pt'), /sem imagem de página/);

// PDF real mínimo (bytes válidos, 1 página com texto): o renderer
// pinta e o canvas pintado NÃO é branco; canvas vazio é branco dito.
const pdfText = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
  '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
  '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R' +
  '/Resources<</Font<</F1 5 0 R>>>>>>endobj\n' +
  '4 0 obj<</Length 44>>stream\nBT /F1 24 Tf 72 720 Td (Hello preview) Tj ET\nendstream endobj\n' +
  '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n' +
  'trailer<</Root 1 0 R>>\n%%EOF';
const file = new Blob([pdfText], { type: 'application/pdf' });
assert.equal((await file.text()).slice(0, 5), '%PDF-');
const painted = { width: 0, height: 0, pixels: null,
  getContext() { const self = this; return {
    fillDark() { self.pixels = new Uint8ClampedArray(self.width * 4).fill(0); },
    getImageData(x, y, w) { const d = new Uint8ClampedArray(w * 4).fill(255);
      if (self.pixels) d.set(self.pixels.subarray(0, w * 4)); return { data: d }; } }; } };
assert.equal(canvasLooksBlank(painted), true, 'canvas 0x0 = branco (e agora dito/escondido)');
const loadPdfJsFn = async () => ({ getDocument: () => ({ promise: Promise.resolve({
  numPages: 1, destroy: async () => {},
  getPage: async () => ({ getViewport: ({ scale }) => ({ width: 612 * scale, height: 792 * scale }),
    cleanup() {}, render: ({ canvasContext }) => { canvasContext.fillDark();
      return { promise: Promise.resolve(), cancel() {} }; } }) }) }) });
const r = createPdfPreviewRenderer(file, { loadPdfJsFn });
assert.equal(await r.show(1, painted), true, 'página 1 do PDF real pinta');
assert.ok(painted.width > 0 && painted.height > 0);
assert.equal(canvasLooksBlank(painted), false, 'pintado não é branco');
await r.close();

// Falha de render sobe com motivo (a UI mostra, não esconde calada).
const bad = createPdfPreviewRenderer(file, { loadPdfJsFn: async () => ({
  getDocument: () => ({ promise: Promise.reject(new Error('CDN fora do ar')) }) }) });
await assert.rejects(() => bad.show(1, painted), /CDN fora do ar/);
await bad.close();

// Fiação: nasce escondido, p.1 no início da rodada e no setFile,
// falha vira estado dito, nenhum catch silencioso na prévia.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /pageWrap\.append\(canvas, region\); pageWrap\.hidden = true;/);
assert.match(basico, /pageStatus\.id = 'previa-pagina-estado'/);
assert.match(basico, /preview\.showWaiting\(\);[\s\S]{0,600}\{ const firstBook = files\.find/);
assert.match(basico, /if \(firstBook\) preview\.setFile\(firstBook\);/);
assert.match(basico, /else paintPage\(1\);/);
assert.match(basico, /setPageState\('falhou', page, String\(e\?\.message \|\| e\)\.slice\(0, 140\)/);
assert.match(basico, /canvasLooksBlank\(canvas\)/);
const ui = basico.slice(basico.indexOf('Quadro "máquina virtual"'));
assert.ok(!ui.slice(0, ui.indexOf('const telemetry')).includes('.catch(() => { pageWrap.hidden = true'),
  'falha da prévia nunca mais é silêncio');
console.log('campo-1155 previa-branca ok');
