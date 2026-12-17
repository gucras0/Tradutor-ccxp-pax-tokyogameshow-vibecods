// Patches Google SWARM-29 (17/12/2026), conferidos no código:
// 1) detector sombra: tinta dos cantos fora do oval não é letreiro;
// 2) EPUB de livro ilustrado não vira mangá perdendo a prosa, e
//    caminho com caixa diferente não some em silêncio;
// 3) ring do retângulo inscrito: painel branco sem borda recusado.
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { detectMangaBubbleCandidates, shadowCandidateWeakness }
  from '../assets/manga-hibrido.js';
import { expandArchiveFile, epubImageOrder } from '../assets/arquivos.js';
import { refineMangaBubbleBox } from '../assets/manga.js';

function page(W, H, fill) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = fill(x, y), i = (y * W + x) * 4;
    data[i] = c; data[i + 1] = c; data[i + 2] = c; data[i + 3] = 255;
  }
  return data;
}

// 1a) Oval branco VAZIO cercado de preto: cantos do retângulo são
// arte/borda fora do balão, não tinta de letreiro -> 0 candidatos.
const emptyOval = page(200, 300, (x, y) => {
  const dx = (x - 100) / 45, dy = (y - 150) / 70;
  return dx * dx + dy * dy <= 1 ? 250 : 15;
});
assert.equal(detectMangaBubbleCandidates(emptyOval, 200, 300).length, 0,
  'oval vazio: canto preto fora da elipse não vira texto');

// 1b) Mesmo oval COM coluna vertical de letreiro: candidato existe
// e a tinta medida é a do miolo, sem inflar pelos cantos.
const textOval = page(200, 300, (x, y) => {
  if (x >= 94 && x <= 105 && y >= 100 && y <= 200) return 20;
  const dx = (x - 100) / 45, dy = (y - 150) / 70;
  return dx * dx + dy * dy <= 1 ? 250 : 15;
});
const found = detectMangaBubbleCandidates(textOval, 200, 300);
assert.equal(found.length, 1, JSON.stringify(found));
assert.equal(found[0].orientation, 'vertical');
assert.ok(found[0].inkRatio < 0.2,
  `inkRatio inflado pelos cantos: ${found[0].inkRatio}`);

// 1c) Teto da fraqueza sombra alinhado ao detector (0.42, não 0.5).
assert.ok(shadowCandidateWeakness({
  bbox: { x0: 0, y0: 0, x1: 100, y1: 100 }, pageWidth: 1000,
  pageHeight: 1000, fill: 0.8, coreInkRatio: 0.05, inkRatio: 0.45,
}).includes('tinta-fora-da-faixa-de-letreiro'));

// 2a) EPUB reflowable de livro ilustrado: prosa medida bloqueia o
// mangá (antes: 1 imagem por capítulo virava CBZ e a prosa sumia).
const prose = 'Texto corrido de livro ilustrado com história. '.repeat(20);
const bookFiles = new Map([
  ['OEBPS/content.opf', `<package><manifest>
    <item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="c2.xhtml" media-type="application/xhtml+xml"/>
    </manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`],
  ['OEBPS/c1.xhtml', `<html><head><title>Cap 1</title></head><body><img src="ornamento.jpg"/><p>${prose}</p></body></html>`],
  ['OEBPS/c2.xhtml', `<html><body><img src="ornamento2.jpg"/><p>${prose}</p></body></html>`],
]);
const bookOrder = epubImageOrder({
  containerXml: '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>',
  files: bookFiles,
});
assert.equal(bookOrder.hasProseText, true,
  `livro ilustrado devia medir prosa: ${JSON.stringify(bookOrder)}`);
assert.ok(bookOrder.proseChars > 400);

const loaders = { loadJsZip: async () => JSZip };
async function zipFile(name, entries) {
  const zip = new JSZip();
  for (const [path, data] of entries) zip.file(path, data);
  return new File([await zip.generateAsync({ type: 'nodebuffer' })], name);
}
const illustratedBook = await zipFile('romance-ilustrado.epub', [
  ['mimetype', 'application/epub+zip'],
  ['META-INF/container.xml', '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>'],
  ['OEBPS/content.opf', bookFiles.get('OEBPS/content.opf')],
  ['OEBPS/c1.xhtml', bookFiles.get('OEBPS/c1.xhtml')],
  ['OEBPS/c2.xhtml', bookFiles.get('OEBPS/c2.xhtml')],
  ['OEBPS/ornamento.jpg', 'fake-ornamento-1'],
  ['OEBPS/ornamento2.jpg', 'fake-ornamento-2'],
]);
await assert.rejects(() => expandArchiveFile(illustratedBook, loaders),
  /EPUB de texto/, 'livro ilustrado não vira CBZ de ornamentos');

// 2b) Caixa diferente (Windows): OPF aponta Images/P01.jpg, o ZIP
// guarda images/p01.jpg; container/OPF também com caixa trocada.
// Página não pode sumir em silêncio.
const caseEpub = await zipFile('capitulo-caixa.epub', [
  ['mimetype', 'application/epub+zip'],
  ['meta-inf/CONTAINER.XML', '<container><rootfiles><rootfile full-path="OEBPS/CONTENT.OPF"/></rootfiles></container>'],
  ['oebps/content.opf', `<package><metadata>
    <meta property="rendition:layout">pre-paginated</meta></metadata>
    <manifest><item id="p1" href="Text/Pagina1.xhtml" media-type="application/xhtml+xml"/></manifest>
    <spine><itemref idref="p1"/></spine></package>`],
  ['oebps/text/pagina1.xhtml', '<html><body><img src="../Images/P01.jpg"/></body></html>'],
  ['oebps/images/p01.jpg', 'fake-pagina-caixa'],
]);
const caseFound = await expandArchiveFile(caseEpub, loaders);
assert.equal(caseFound.files.length, 1, JSON.stringify(caseFound.ignored));
const caseCbz = await JSZip.loadAsync(await caseFound.files[0].arrayBuffer());
assert.equal(await caseCbz.files['p000.jpg'].async('string'),
  'fake-pagina-caixa');

// 3) Painel branco sem borda (letreiro solto em página branca, arte
// escura longe na janela): expansão bate no teto, anel branco ->
// sem refinamento inscrito inventado.
const panel = page(900, 1100, (x, y) => {
  if (x >= 440 && x <= 455 && y >= 420 && y <= 620) return 20; // coluna
  if (y >= 60 && y <= 200) return 30; // arte longe, dentro da janela
  return 252;
});
const refined = refineMangaBubbleBox(panel, 900, 1100,
  { x0: 430, y0: 410, x1: 466, y1: 630 });
assert.equal(refined, null,
  `painel sem borda não refina: ${JSON.stringify(refined)}`);

console.log('google-detector-epub-ring-373 ok');
