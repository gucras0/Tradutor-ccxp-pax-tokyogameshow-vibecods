// SWARM-GOOGLE-35: EPUB no seletor de mangá, densidade de prosa,
// tabela fora do pareamento geométrico, métrica de caixas derivadas,
// nota de rodapé acima do fólio e teto antes de ler o compactado.
import assert from 'node:assert/strict';
import { isMangaFile, TYPES } from '../assets/tipos.js';
import { epubImageOrder, expandArchiveFile } from '../assets/arquivos.js';
import { layoutBookPage, diagramacaoOriginalCheck,
  exactLayoutDocumentScore } from '../assets/layout.js';

// 1) EPUB entra no modo mangá/comic (seletor e classificação).
assert.equal(isMangaFile({ name: 'capitulo.epub' }), true);
assert.match(TYPES.manga.accept, /\.epub/);
assert.match(TYPES.comic.accept, /\.epub/);

// 2) EPUB reflowable longo com rótulo "p. N" por página é mangá;
// livro ilustrado com prosa de verdade segue recusado como texto.
const files120 = new Map([['OEBPS/c.opf', `<package><manifest>${
  Array.from({ length: 120 }, (_, i) =>
    `<item id="p${i}" href="p${i}.xhtml" media-type="application/xhtml+xml"/><item id="i${i}" href="i${i}.jpg" media-type="image/jpeg"/>`).join('')
}</manifest><spine>${
  Array.from({ length: 120 }, (_, i) => `<itemref idref="p${i}"/>`).join('')
}</spine></package>`]]);
for (let i = 0; i < 120; i++)
  files120.set(`OEBPS/p${i}.xhtml`,
    `<html><body><span>p. ${i + 1}</span><img src="i${i}.jpg"/></body></html>`);
const epubManga = epubImageOrder({
  containerXml: '<container><rootfiles><rootfile full-path="OEBPS/c.opf"/></rootfiles></container>',
  files: files120 });
assert.equal(epubManga.hasProseText, false);
assert.equal(epubManga.images.length, 120);

const bookFiles = new Map([
  ['OEBPS/c.opf', '<package><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>'],
  ['OEBPS/c1.xhtml', `<html><body><img src="cap1.jpg"/><p>${'Texto narrativo de livro ilustrado. '.repeat(12)}</p></body></html>`],
]);
assert.equal(epubImageOrder({
  containerXml: '<container><rootfiles><rootfile full-path="OEBPS/c.opf"/></rootfiles></container>',
  files: bookFiles }).hasProseText, true);

// 3) Compactado acima do teto total é recusado antes de materializar.
await assert.rejects(() => expandArchiveFile({
  name: 'grande.cbz', size: 350 * 1024 * 1024,
  arrayBuffer: () => { throw new Error('nao-deveria-ler'); },
  slice: () => { throw new Error('nao-deveria-ler'); },
}), /limite seguro/);

// 4) Tabela não consome cluster nem ganha caixa; parágrafo seguinte
// casa no lugar dele e a métrica enxerga as caixas derivadas.
const measure = (t, s) => String(t).length * s * 0.5;
const page = {
  width: 595, height: 842, columns: 1,
  originalItems: [
    { text: 'Titulo', x: 50, y: 80, width: 120, height: 14, fontSize: 14 },
    { text: 'Paragrafo final medido na folha.', x: 50, y: 300, width: 320, height: 11, fontSize: 11 },
  ],
  blocks: [
    { type: 'heading', level: 1, text: 'Titulo' },
    { type: 'table', rows: [['Col A', 'Col B'], ['1', '2']] },
    { type: 'paragraph', text: 'Paragrafo final medido na folha.' },
  ],
};
const lay = layoutBookPage(page, measure);
assert.equal(lay.effectiveBlocks[1].box, undefined);
assert.ok(lay.effectiveBlocks[2].box &&
  Math.abs(lay.effectiveBlocks[2].box.y - 300) < 2);
const chk = diagramacaoOriginalCheck(page, lay, 0);
assert.equal(chk.divergences.some(d => /fora do lugar/.test(d)), false);

const expected = [{ ...page, blocks: lay.effectiveBlocks }];
const exact = exactLayoutDocumentScore({ pages: [page] }, { measure }, expected);
assert.equal(exact.metrics.textBoxesCandidate, 2);

// 5) Nota de rodapé reserva piso acima do fólio: corpo não desce
// até onde o filete da nota vai subir.
const notePage = {
  width: 595, height: 842, columns: 1, margin: 30,
  blocks: [
    ...Array.from({ length: 40 }, (_, i) => ({
      type: 'paragraph',
      text: `Linha de corpo numero ${i + 1} para encher a pagina ate perto do rodape com texto corrido.` })),
    { type: 'footnote', text: 'Nota curta de rodape.' },
  ],
};
const noteLay = layoutBookPage(notePage, measure);
const bodyLines = (noteLay.placed || []).filter(l => l.text &&
  !/Nota curta/.test(l.text));
assert.ok(bodyLines.length > 0);
const lastBodyY = Math.max(...bodyLines.map(l => l.y));
assert.ok(lastBodyY < 842 - 50,
  `corpo desceu demais: ultima linha em y=${lastBodyY}`);

console.log('google-epub-tabela-nota-377: ok');
