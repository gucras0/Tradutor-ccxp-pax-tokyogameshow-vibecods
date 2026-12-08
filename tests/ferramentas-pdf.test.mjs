// Caixa de ferramentas de PDF (experimental): cada ferramenta com
// PDF sintético de verdade via pdf-lib local (/tmp, mesmo padrão do
// layout.test). Sem a cópia local, só a lógica pura roda — e o teste
// diz isso, sem fingir que testou o resto.
import assert from 'node:assert';
import {
  parsePageRanges, parseSplitGroups, mergePdfs, splitPdf, extractPages,
  removePages, reorderPages, rotatePages, cropMargins, watermarkPdf,
  numberPages, readMetadata, editMetadata, repairPdf, compressLight,
  compressStrong, lightenPdf, imagesToPdf, pdfToImages, comparePageTexts,
  redactPdf, unlockOwnPdf, formatBytes
} from '../assets/ferramentas-pdf.js';

// Lógica pura: intervalos.
assert.deepEqual(parsePageRanges('1-3, 5, 8-', 10), [0, 1, 2, 4, 7, 8, 9]);
assert.deepEqual(parsePageRanges('3,1,3', 5), [2, 0]);
assert.throws(() => parsePageRanges('99', 5), /fora do documento/);
assert.throws(() => parsePageRanges('abc', 5), /não entendido/);
assert.deepEqual(parseSplitGroups('1-2; 4', 5).map(g => g.indices), [[0, 1], [3]]);

// Comparar: linhas que saem/entram por página.
const cmp = comparePageTexts(['alfa\nbeta', 'igual'], ['alfa\ngama', 'igual']);
assert.equal(cmp.changed, 1);
assert.deepEqual(cmp.pages[0].removed, ['beta']);
assert.deepEqual(cmp.pages[0].added, ['gama']);
assert.equal(cmp.pages[1].same, true);
assert.match(formatBytes(2048), /KB/);

let pdfLib = null;
try { pdfLib = await import('/tmp/pdf-lib.esm.min.js'); } catch { /* sem cópia local */ }
if (!pdfLib) { console.log('ferramentas-pdf.test.mjs OK (só lógica pura; pdf-lib local ausente em /tmp)'); process.exit(0); }

const { PDFDocument, StandardFonts } = pdfLib;
async function syntheticPdf(texts, meta = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  texts.forEach((t, i) => {
    const p = doc.addPage([595, 842]);
    p.drawText(t, { x: 50, y: 780, size: 14, font });
    p.drawText(`pagina ${i + 1}`, { x: 50, y: 750, size: 10, font });
  });
  if (meta.title) doc.setTitle(meta.title);
  if (meta.author) doc.setAuthor(meta.author);
  return doc.save();
}
const a = await syntheticPdf(['alfa segredo', 'beta', 'gama'], { title: 'Livro A', author: 'Autora' });
const b = await syntheticPdf(['delta', 'epsilon']);
const pageCount = async bytes => (await PDFDocument.load(bytes)).getPageCount();

// Juntar na ordem da lista.
const merged = await mergePdfs(pdfLib, [{ name: 'a.pdf', bytes: a }, { name: 'b.pdf', bytes: b }]);
assert.equal(merged.pages, 5);
assert.equal(await pageCount(merged.bytes), 5);

// Dividir em grupos e página por página.
const split = await splitPdf(pdfLib, merged.bytes, { groupsText: '1-2; 3-5', name: 'livro.pdf' });
assert.equal(split.files.length, 2);
assert.equal(await pageCount(split.files[0].bytes), 2);
assert.equal(await pageCount(split.files[1].bytes), 3);
const splitAll = await splitPdf(pdfLib, a, { name: 'a.pdf' });
assert.equal(splitAll.files.length, 3);

// Extrair, remover, organizar, inverter.
assert.equal((await extractPages(pdfLib, a, '1,3')).pages, 2);
const removed = await removePages(pdfLib, a, '2');
assert.equal(removed.pages, 2); assert.equal(removed.removed, 1);
await assert.rejects(() => removePages(pdfLib, a, '1-3'), /todas as páginas/);
assert.equal((await reorderPages(pdfLib, a, { orderText: '3,1,2' })).pages, 3);
assert.equal((await reorderPages(pdfLib, a, { reverse: true })).pages, 3);

// Girar e recortar.
const rotated = await rotatePages(pdfLib, a, { degrees: 90, rangesText: '1' });
assert.equal((await PDFDocument.load(rotated.bytes)).getPage(0).getRotation().angle, 90);
assert.equal((await PDFDocument.load(rotated.bytes)).getPage(1).getRotation().angle, 0);
const cropped = await cropMargins(pdfLib, a, { mm: 10 });
const cropBox = (await PDFDocument.load(cropped.bytes)).getPage(0).getCropBox();
assert.ok(cropBox.width < 595 && cropBox.x > 20);
await assert.rejects(() => cropMargins(pdfLib, a, { mm: 200 }), /grande demais/);

// Marca d'água e numeração geram PDF válido do mesmo tamanho de páginas.
assert.equal(await pageCount((await watermarkPdf(pdfLib, a, { text: 'RASCUNHO' })).bytes), 3);
assert.equal(await pageCount((await numberPages(pdfLib, a, { start: 7, format: '{n}/{total}' })).bytes), 3);

// Metadados: ler, editar, remover.
const meta = await readMetadata(pdfLib, a);
assert.equal(meta.title, 'Livro A'); assert.equal(meta.author, 'Autora'); assert.equal(meta.pages, 3);
const edited = await editMetadata(pdfLib, a, { title: 'Livro B', keywords: 'rpg, traducao' });
assert.equal(edited.metadata.title, 'Livro B');
const wiped = await editMetadata(pdfLib, a, { remove: true });
assert.equal(wiped.metadata.title, ''); assert.equal(wiped.metadata.author, '');

// Reparar e comprimir leve: PDF válido, tamanhos ditos.
const repaired = await repairPdf(pdfLib, a);
assert.equal(repaired.pages, 3); assert.ok(repaired.after > 0);
const light = await compressLight(pdfLib, a);
assert.equal(light.mode, 'leve'); assert.equal(light.before, a.length);

// JPEG 1x1 válido para render sintético (comprimir forte/imagem/redigir).
const jpeg1x1 = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q=='), c => c.charCodeAt(0));
const renderPage = async () => ({ bytes: jpeg1x1, ext: 'jpg' });
const strong = await compressStrong(pdfLib, a, { renderPage, quality: 0.7 });
assert.equal(strong.mode, 'forte'); assert.equal(await pageCount(strong.bytes), 3);

// Imagem -> PDF e PDF -> imagens.
const fromImages = await imagesToPdf(pdfLib, [{ name: 'x.jpg', type: 'image/jpeg', bytes: jpeg1x1 }, { name: 'y.jpg', type: 'image/jpeg', bytes: jpeg1x1 }]);
assert.equal(fromImages.pages, 2);
const toImages = await pdfToImages(a, { renderPage, pageCount: 3, name: 'livro.pdf' });
assert.equal(toImages.files.length, 3);
assert.match(toImages.files[0].name, /pagina-001\.jpg/);

// Redigir: página com o termo vira imagem+tarja, sem camada de texto;
// termo ausente é erro dito, nada alterado.
const redacted = await redactPdf(pdfLib, a, {
  terms: ['segredo'],
  findBoxes: async i => i === 0 ? [{ x: 90, y: 776, width: 60, height: 16 }] : [],
  renderPage
});
assert.equal(redacted.redactedPages, 1); assert.equal(redacted.boxes, 1);
assert.equal(await pageCount(redacted.bytes), 3);
await assert.rejects(() => redactPdf(pdfLib, a, { terms: ['inexistente'], findBoxes: async () => [], renderPage }), /Nenhum dos termos/);

// Desbloquear o próprio: senha conferida antes; errada não abre.
const unlocked = await unlockOwnPdf(pdfLib, a, { password: 'minha', verifyPassword: async (bytes, pw) => pw === 'minha' });
assert.equal(unlocked.pages, 3);
await assert.rejects(() => unlockOwnPdf(pdfLib, a, { password: 'errada', verifyPassword: async () => false }), /Senha não confere/);

// Parar no meio: aborta sem entregar arquivo pela metade.
const ctrl = new AbortController(); ctrl.abort();
await assert.rejects(() => mergePdfs(pdfLib, [{ name: 'a.pdf', bytes: a }], { signal: ctrl.signal }), /Parado por você/);

console.log('ferramentas-pdf.test.mjs OK — juntar/dividir/extrair/remover/organizar/girar/recortar/marca/numeração/metadados/reparar/comprimir/imagem/comparar/redigir/desbloquear com PDF sintético');

// Deixar bem leve reduz de verdade (renderPage simulado devolve JPEG
// minúsculo; o PDF de origem carrega imagem pesada quando há fixture).
if (pdfLib) {
  const fs2 = await import('node:fs');
  let src;
  if (fs2.existsSync('/tmp/noise.jpg')) {
    const d = await pdfLib.PDFDocument.create();
    const img = await d.embedJpg(fs2.readFileSync('/tmp/noise.jpg'));
    d.addPage([595, 842]).drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
    src = await d.save();
  } else src = a;
  const tiny = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==', 'base64');
  const light = await lightenPdf(pdfLib, src, { level: 'bemleve', grayscale: true,
    renderPage: async () => ({ bytes: new Uint8Array(tiny) }) });
  assert.ok(light.after < light.before, `bem leve reduziu ${light.before} -> ${light.after}`);
  assert.match(light.loss, /tons de cinza/);
}
