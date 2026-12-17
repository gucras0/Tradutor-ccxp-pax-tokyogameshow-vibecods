// Merge mangá 17/12/2026 (auditoria Swarm Qwen-34): EPUB de imagens
// na ordem do spine vira capítulo CBZ; EPUB de texto é recusado;
// tira webtoon alta fatia em faixas com corte em linha de pouca tinta.
// Ideia do leitor EPUB: Mangit (Apache-2.0) lido; fatiamento 1D:
// ideia geral do Kites (GPL-3.0) reimplementada do zero, sem código.
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { expandArchiveFile, epubImageOrder, isArchiveName }
  from '../assets/arquivos.js';
import { planWebtoonTiles, imageDimensionsFromHeader }
  from '../assets/manga-hibrido.js';

const loaders = { loadJsZip: async () => JSZip };
async function zipFile(name, entries) {
  const zip = new JSZip();
  for (const [path, data] of entries) zip.file(path, data);
  return new File([await zip.generateAsync({ type: 'nodebuffer' })], name);
}
const CONTAINER = `<?xml version="1.0"?><container><rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles></container>`;

// EPUB fixed-layout: nomes fora de ordem alfabética, spine manda.
const opf = `<?xml version="1.0"?><package><metadata>
<meta property="rendition:layout">pre-paginated</meta></metadata>
<manifest>
<item id="p2" href="Text/pagina-b.xhtml" media-type="application/xhtml+xml"/>
<item id="p1" href="Text/pagina-a.xhtml" media-type="application/xhtml+xml"/>
<item id="i2" href="Images/z-final.jpg" media-type="image/jpeg"/>
<item id="i1" href="Images/a-capa.jpg" media-type="image/jpeg"/>
</manifest><spine><itemref idref="p1"/><itemref idref="p2"/></spine></package>`;
const order = epubImageOrder({ containerXml: CONTAINER, files: new Map([
  ['OEBPS/content.opf', opf],
  ['OEBPS/Text/pagina-a.xhtml', '<html><body><img src="../Images/a-capa.jpg"/></body></html>'],
  ['OEBPS/Text/pagina-b.xhtml', '<html><body><svg><image xlink:href="../Images/z-final.jpg"/></svg></body></html>'],
]) });
assert.equal(order.fixedLayout, true);
assert.deepEqual(order.images, ['OEBPS/Images/a-capa.jpg', 'OEBPS/Images/z-final.jpg']);

const mangaEpub = await zipFile('capitulo.epub', [
  ['mimetype', 'application/epub+zip'],
  ['META-INF/container.xml', CONTAINER],
  ['OEBPS/content.opf', opf],
  ['OEBPS/Text/pagina-a.xhtml', '<html><body><img src="../Images/a-capa.jpg"/></body></html>'],
  ['OEBPS/Text/pagina-b.xhtml', '<html><body><img src="../Images/z-final.jpg"/></body></html>'],
  ['OEBPS/Images/z-final.jpg', 'fake-jpeg-final'],
  ['OEBPS/Images/a-capa.jpg', 'fake-jpeg-capa'],
]);
assert.ok(isArchiveName('capitulo.epub'));
const found = await expandArchiveFile(mangaEpub, loaders);
assert.equal(found.files.length, 1);
assert.ok(found.files[0].name.endsWith('.cbz'), found.files[0].name);
const cbz = await JSZip.loadAsync(await found.files[0].arrayBuffer());
const pageNames = Object.keys(cbz.files).filter(n => !cbz.files[n].dir).sort();
assert.deepEqual(pageNames, ['p000.jpg', 'p001.jpg']);
assert.equal(await cbz.files['p000.jpg'].async('string'), 'fake-jpeg-capa');
assert.equal(await cbz.files['p001.jpg'].async('string'), 'fake-jpeg-final');
assert.ok(found.ignored.some(n => /EPUB de imagens/.test(n)), found.ignored.join());

// EPUB de texto (novel com capa): continua livro, não vira CBZ.
const textOpf = `<?xml version="1.0"?><package><manifest>
<item id="c1" href="Text/cap1.xhtml" media-type="application/xhtml+xml"/>
<item id="capa" href="Images/capa.jpg" media-type="image/jpeg"/>
</manifest><spine><itemref idref="c1"/></spine></package>`;
const novel = await zipFile('romance.epub', [
  ['mimetype', 'application/epub+zip'],
  ['META-INF/container.xml', CONTAINER],
  ['OEBPS/content.opf', textOpf],
  ['OEBPS/Text/cap1.xhtml', '<html><body><p>Era uma vez.</p></body></html>'],
  ['OEBPS/Images/capa.jpg', 'fake-capa'],
]);
await assert.rejects(() => expandArchiveFile(novel, loaders),
  /EPUB de texto/, 'romance não vira mangá da capa');

// EPUB de mangá dentro de ZIP do cliente: resolve igual.
const outer = await zipFile('pacote.zip', [
  ['capitulo.epub', new Uint8Array(await mangaEpub.arrayBuffer())],
]);
const outerFound = await expandArchiveFile(outer, loaders);
assert.equal(outerFound.files.length, 1);
assert.ok(outerFound.files[0].name.endsWith('.cbz'), outerFound.files[0].name);

// Webtoon 1200x16000: faixas <= 4096, cobertura total, corte na
// linha de pouca tinta perto do alvo (não no meio do balão).
const rowInk = new Float32Array(16000).fill(0.4);
rowInk[3700] = 0.0; rowInk[3699] = 0.01; rowInk[3701] = 0.01;
const tiles = planWebtoonTiles(1200, 16000, { rowInk });
assert.ok(tiles.length >= 4, JSON.stringify(tiles));
assert.equal(tiles[0].y0, 0);
assert.equal(tiles[tiles.length - 1].y1, 16000);
for (const t of tiles) assert.ok(t.y1 - t.y0 <= 4096, JSON.stringify(t));
for (let i = 1; i < tiles.length; i++)
  assert.ok(tiles[i].y0 < tiles[i - 1].y1, 'sobreposição entre faixas');
assert.ok(Math.abs(tiles[1].y0 - 3700) <= 2, JSON.stringify(tiles[1]));
// página normal não fatia
assert.deepEqual(planWebtoonTiles(1350, 1920), [{ y0: 0, y1: 1920 }]);

// Dimensões pelo cabeçalho, sem decodificar a página inteira.
const png = new Uint8Array(24);
png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
new DataView(png.buffer).setUint32(16, 1200);
new DataView(png.buffer).setUint32(20, 16000);
assert.deepEqual(imageDimensionsFromHeader(png), { width: 1200, height: 16000 });
assert.equal(imageDimensionsFromHeader(new Uint8Array([1, 2, 3])), null);
console.log('merge-manga-epub-webtoon-370 ok');
