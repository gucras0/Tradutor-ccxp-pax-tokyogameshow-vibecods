// SWARM-GROK-04 (17/12/2026): entrada do cliente como veio.
// 1) CBZ STORE puro acima de ~95 MB não pode seguir inteiro para a
//    fila (limite duro de 100 MB/arquivo): extrai e fatia em partes.
// 2) Página do spine EPUB sem arquivo no ZIP não some em silêncio:
//    fica nomeada em ignored; se nenhuma página existe, erro nomeado.
// 3) Pacote sem nenhuma unidade traduzível não volta para a fila
//    fingindo capítulo: aviso nomeia o que ficou fora.
// Achado 3 da Grok (nota .txt junto de capítulo de imagem) é decisão
// do Gustavo e NÃO é aplicado aqui: sem PDF, texto segue traduzível.
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { expandArchiveFile } from '../assets/arquivos.js';
import { expandZipBooks, innerDocumentsFromZip } from '../assets/manga.js';

const loaders = { loadJsZip: async () => JSZip };
const MB = 1024 * 1024;

// --- 1) CBZ STORE puro > 95 MB fatia em partes <= 95 MB ---
// JSZip falso: metadados STORE de 2 páginas de 48 MB; o blob de cada
// página devolve os bytes compartilhados (sem montar 96 MB de ZIP).
const pageBytes = new Uint8Array(48 * MB);
const fakeEntry = () => ({
  dir: false,
  _data: { uncompressedSize: 48 * MB, compressedSize: 48 * MB,
    compression: { magic: '\0\0' } },
  async: async () => ({ size: 48 * MB, type: 'image/jpeg',
    arrayBuffer: async () => pageBytes.buffer }),
});
const fakeJsZip = { loadAsync: async () => ({
  files: { '001.jpg': fakeEntry(), '002.jpg': fakeEntry() } }) };
const bigCbz = {
  name: 'capitulo-grande.cbz', type: 'application/vnd.comicbook+zip',
  size: 96 * MB + 512,
  slice: () => new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]),
  arrayBuffer: async () => new ArrayBuffer(4),
};
const bigFound = await expandArchiveFile(bigCbz,
  { loadJsZip: async () => fakeJsZip });
assert.ok(bigFound.files.length >= 2,
  `CBZ puro de 96 MB tinha de fatiar, veio ${bigFound.files.length} unidade(s)`);
for (const part of bigFound.files) {
  assert.ok(part.size <= 95 * MB, `${part.name} com ${part.size} bytes passa de 95 MB`);
  assert.ok(part.name.endsWith('.cbz'), part.name);
}

// CBZ puro pequeno continua seguindo inteiro, sem reempacotar.
const smallZip = new JSZip();
smallZip.file('001.jpg', 'fake-1', { compression: 'STORE' });
smallZip.file('002.jpg', 'fake-2', { compression: 'STORE' });
const smallCbz = new File(
  [await smallZip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })],
  'capitulo.cbz');
const smallFound = await expandArchiveFile(smallCbz, loaders);
assert.equal(smallFound.files.length, 1);
assert.equal(smallFound.files[0], smallCbz, 'capítulo puro pequeno segue o arquivo original');

// --- 2) EPUB: página do spine sem arquivo fica nomeada ---
const CONTAINER = `<?xml version="1.0"?><container><rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles></container>`;
async function epubFile(name, opf, extra) {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip');
  zip.file('META-INF/container.xml', CONTAINER);
  zip.file('OEBPS/content.opf', opf);
  for (const [path, data] of extra) zip.file(path, data);
  return new File([await zip.generateAsync({ type: 'nodebuffer' })], name);
}
const opfMissing = `<?xml version="1.0"?><package><metadata>
<meta property="rendition:layout">pre-paginated</meta></metadata>
<manifest>
<item id="i1" href="Images/a.jpg" media-type="image/jpeg"/>
<item id="i2" href="Images/b.jpg" media-type="image/jpeg"/>
</manifest><spine><itemref idref="i1"/><itemref idref="i2"/></spine></package>`;
const epubMissing = await epubFile('faltando.epub', opfMissing,
  [['OEBPS/Images/a.jpg', 'fake-a']]);
const epubFound = await expandArchiveFile(epubMissing, loaders);
assert.equal(epubFound.files.length, 1, 'página que existe vira capítulo');
assert.ok(epubFound.ignored.some(n => n.includes('b.jpg') && /spine/.test(n)),
  `página do spine sem arquivo tinha de ser nomeada: ${epubFound.ignored.join(' | ')}`);

// Nenhuma página do spine existe: erro nomeado, não "EPUB de texto".
const epubEmpty = await epubFile('vazio.epub', opfMissing, []);
await assert.rejects(() => expandArchiveFile(epubEmpty, loaders),
  /spine sem arquivo/, 'EPUB de imagens sem nenhuma página nomeia a falta');

// --- 3) Pacote sem unidade traduzível não volta para a fila ---
const onlyNote = new JSZip();
onlyNote.file('leia-me.xyz', 'nota em formato que não traduzo');
onlyNote.file('capa.bmp.bak', 'outro resto');
const noteZip = new File(
  [await onlyNote.generateAsync({ type: 'nodebuffer' })], 'pacote.zip');
await assert.rejects(() => innerDocumentsFromZip(noteZip, loaders),
  e => e?.code === 'pacote-sem-unidade' && /leia-me\.xyz/.test(e.message),
  'pacote sem unidade é erro nomeado, não null de capítulo puro');
const warnings = [];
const queued = await expandZipBooks([noteZip], m => warnings.push(m), loaders);
assert.equal(queued.files.length, 0, 'pacote sem unidade não entra na fila');
assert.ok(warnings.some(w => w.includes('leia-me.xyz')),
  `aviso nomeia o que ficou fora: ${warnings.join(' | ')}`);

// Nota .txt junto de capítulo de imagem: comportamento atual mantido
// (decisão do Gustavo pendente, achado 3 da Grok-04 não aplicado).
const noteChapter = new JSZip();
noteChapter.file('001.jpg', 'fake-1');
noteChapter.file('leia.txt', 'nota do capítulo');
const noteChapterFile = new File(
  [await noteChapter.generateAsync({ type: 'nodebuffer' })], 'capitulo.zip');
const noteFound = await expandArchiveFile(noteChapterFile, loaders);
assert.ok(noteFound.files.some(f => f.name.endsWith('.txt')),
  'sem decisão do Gustavo, texto sem PDF continua entrando');

console.log('grok04-entrada-cliente-379 ok');
