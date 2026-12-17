// Campo 16/12/2026: o cliente manda o pacote como ele é — ZIP cheio de
// ZIPs, PDFs, CBR, CB7, RAR, 7z, TAR dentro. Tudo que dá para traduzir
// entra um por um; o resto fica nomeado. Fixtures reais: RAR4 guardado
// (store) e 7z gerados e conferidos no archive-wasm; TAR ustar montado
// aqui. Extensão mentindo (CBR que é ZIP) decide pela assinatura.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import * as archiveWasm from 'archive-wasm';
import { expandArchiveFile, sniffArchiveFormat, isArchiveName }
  from '../assets/arquivos.js';

const loaders = { loadJsZip: async () => JSZip, loadArchiveWasm: async () => archiveWasm };
const b64 = s => Buffer.from(s, 'base64');
const RAR_IMAGES = b64('UmFyIRoHAM+QcwAADQAAAAAAAABNo3QAgCcACwAAAAsAAAADkSe9ZQAAAAAUMAcApIEAADAwMS5qcGdmYWtlLWpwZWctMbVwdACAJwALAAAACwAAAAMrdrT8AAAAABQwBwCkgQAAMDAyLmpwZ2Zha2UtanBlZy0yBLB7AAAHAA==');
const RAR_BOOKS = b64('UmFyIRoHAM+QcwAADQAAAAAAAAC3xXQAgC0ACgAAAAoAAAAD+yoDYgAAAAAUMA0ApIEAAGEvbGl2cm8tYS5wZGYlUERGLTEuNCBBsfZ0AIAtAAoAAAAKAAAAA0F7CvsAAAAAFDANAKSBAABiL2xpdnJvLWIucGRmJVBERi0xLjQgQgSwewAABwA=');
const SEVEN_IMAGES = b64('N3q8ryccAAQ4EmKwqQAAAAAAAAAWAAAAAAAAAECMZsjgACEAH10AMxhJt9tDiA1GtVp3rF1jzae5XFMehihEwKSU/csvRADgAKAAel0AAIEzB64P0Hif/J85EJxt+2pcRsiMI2VEGiB3SPRzQi442Nq4V3oqHHAvB6M6TbPF5kJkoVrKyScRbmydqd5jszaorzc9hyMwU9lQ7rua5YL3+CFTK53JBBxSEd9lgIxi3eErRaQKuG/OUQruJyPCyf3tTs6S92wAAAAAFwYnAQmAggAHCwEAASEhARgMgKEAAA==');
const SEVEN_BOOKS = b64('N3q8ryccAATTu5Z9kQAAAAAAAAAVAAAAAAAAAPKwC8PgABMAEV0AEpQEhHCtpMcnhWxchik/MAAA4ACQAHBdAACBMweuD8+SbmAP1GpefeXX3jQ80nbLYhU/kNGk13/T0XGFrGL6CpwO+atWsEYy4lFaGl35ex+UA5AcPTHzuEMFBQErt8GT3JESkCF5BRQP8Pb5YSQ7WuwJkZ3drU32aqZ0RhTBnaCzdQQ6Az0AAAAAFwYZAQl4AAcLAQABISEBGAyAkQAA');
const PDF = Buffer.from('%PDF-1.4 fake');

function tarFile(entries) {
  const blocks = [];
  for (const [name, data] of entries) {
    const header = Buffer.alloc(512);
    header.write(name, 0, 100);
    header.write('0000644\0', 100);
    header.write('0000000\0', 108); header.write('0000000\0', 116);
    header.write(data.length.toString(8).padStart(11, '0') + '\0', 124);
    header.write('00000000000\0', 136);
    header.write('        ', 148);
    header.write('0', 156);
    header.write('ustar\0', 257); header.write('00', 263);
    let sum = 0; for (const byte of header) sum += byte;
    header.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
    blocks.push(header, data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) blocks.push(Buffer.alloc(pad));
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}
async function zipFile(name, entries) {
  const zip = new JSZip();
  for (const [path, data] of entries) zip.file(path, data);
  return new File([await zip.generateAsync({ type: 'nodebuffer' })], name);
}
const names = found => found.files.map(f => f.name);

// Assinatura manda, extensão não.
assert.equal(sniffArchiveFormat(RAR_IMAGES), 'rar');
assert.equal(sniffArchiveFormat(SEVEN_IMAGES), '7z');
assert.equal(sniffArchiveFormat(tarFile([['001.jpg', Buffer.from('x')]])), 'tar');
assert.ok(isArchiveName('cap.cbr') && isArchiveName('cap.cb7') && isArchiveName('cap.cbt')
  && isArchiveName('pacote.tar.gz') && isArchiveName('livro.epub')); // 370: EPUB de imagens vira CBZ, de texto segue livro

// CBR/RAR e CB7/7z de imagens viram capítulo CBZ nosso.
for (const [fileName, bytes] of [['cap1.cbr', RAR_IMAGES], ['cap2.cb7', SEVEN_IMAGES],
    ['cap3.rar', RAR_IMAGES], ['cap4.7z', SEVEN_IMAGES],
    ['cap5.cbt', tarFile([['001.jpg', Buffer.from('fake-jpeg-1')], ['002.jpg', Buffer.from('fake-jpeg-2')]])]]) {
  const found = await expandArchiveFile(new File([bytes], fileName), loaders);
  assert.equal(found.files.length, 1, fileName);
  assert.ok(found.files[0].name.endsWith('.cbz'), `${fileName} -> ${found.files[0].name}`);
  const pages = Object.keys((await JSZip.loadAsync(await found.files[0].arrayBuffer())).files)
    .filter(n => n.endsWith('.jpg'));
  assert.equal(pages.length, 2, fileName);
}
// Extensão mentindo: .cbz com RAR dentro e .cbr com ZIP dentro abrem.
assert.ok((await expandArchiveFile(new File([RAR_IMAGES], 'mentira.cbz'), loaders))
  .files[0].name.endsWith('.cbz'));
const zipChapter = await zipFile('mentira.cbr', [['001.jpg', 'fake'], ['002.jpg', 'fake']]);
assert.equal((await expandArchiveFile(zipChapter, loaders)).files.length, 1);
// RAR/7z de livros: todos os PDFs, um por um.
assert.deepEqual(names(await expandArchiveFile(new File([RAR_BOOKS], 'livros.rar'), loaders)),
  ['a__livro-a.pdf', 'b__livro-b.pdf']);
assert.deepEqual(names(await expandArchiveFile(new File([SEVEN_BOOKS], 'livros.7z'), loaders)),
  ['a__livro-a.pdf', 'b__livro-b.pdf']);

// O pacote do cliente: ZIP com ZIPs, CBR, CB7, CBT, PDFs e nota dentro.
const innerChapter = await (await zipFile('x.zip', [['001.jpg', 'fake'], ['002.jpg', 'fake']])).arrayBuffer();
const innerBooks = await (await zipFile('y.zip', [['dentro.pdf', PDF]])).arrayBuffer();
const pacote = await zipFile('pacote-do-cliente.zip', [
  ['capitulo-zip.cbz', innerChapter],
  ['capitulo-rar.cbr', RAR_IMAGES],
  ['capitulo-7z.cb7', SEVEN_IMAGES],
  ['capitulo-tar.cbt', tarFile([['001.jpg', Buffer.from('fake')]])],
  ['livros-aninhados.zip', innerBooks],
  ['solto-1.pdf', PDF], ['solto-2.pdf', PDF],
  ['nota.md', '# nota'], ['nao-entra.epub', PDF],
]);
const found = await expandArchiveFile(pacote, loaders);
assert.equal(found.files.length, 7, names(found).join(', '));
assert.equal(found.files.filter(f => f.name.endsWith('.cbz')).length, 4, names(found).join(', '));
assert.equal(found.files.filter(f => f.name.endsWith('.pdf')).length, 3, names(found).join(', '));
assert.ok(found.ignored.some(n => n.includes('nota.md')), found.ignored.join(', '));
assert.ok(found.ignored.some(n => n.includes('nao-entra.epub')), found.ignored.join(', '));
assert.ok(found.archives.length >= 6, 'abriu os aninhados');

// Misto no mesmo nível: imagens + PDF + RAR de livros — nada some.
const misto = await zipFile('misto.zip', [
  ['001.jpg', 'fake'], ['002.jpg', 'fake'], ['livro.pdf', PDF], ['mais.rar', RAR_BOOKS]]);
const mistoFound = await expandArchiveFile(misto, loaders);
assert.equal(mistoFound.files.length, 4, names(mistoFound).join(', '));
assert.equal(mistoFound.files.filter(f => f.name.endsWith('.cbz')).length, 1);
assert.equal(mistoFound.files.filter(f => f.name.endsWith('.pdf')).length, 3);

// Capítulos em pastas viram capítulos separados.
const pastas = await zipFile('pastas.rar', []); // nome só; conteúdo abaixo é ZIP
const pastasZip = await zipFile('pastas.zip', [
  ['cap1/001.jpg', 'fake'], ['cap2/001.jpg', 'fake']]);
assert.equal((await expandArchiveFile(pastasZip, loaders)).files.length, 2);
void pastas;

// Saída do Tradutor aninhada não vira fonte; no topo, erro nomeado.
const saida = await (await zipFile('s.zip', [
  ['livro-pedra-roseta.md', 'x'], ['auditoria.json', '{}']])).arrayBuffer();
const comSaida = await zipFile('com-saida.zip', [['traduzidos.zip', saida], ['ok.pdf', PDF]]);
const saidaFound = await expandArchiveFile(comSaida, loaders);
assert.deepEqual(names(saidaFound), ['ok.pdf']);
assert.ok(saidaFound.ignored.some(n => n.includes('saída do Tradutor')));
await assert.rejects(expandArchiveFile(new File([saida], 'traduzidos.zip'), loaders),
  /saída do Tradutor/);

// Caminho que escapa não vira arquivo da fila.
const tarMau = tarFile([['../evil.pdf', PDF], ['ok.pdf', PDF]]);
const tarFound = await expandArchiveFile(new File([tarMau], 'mau.tar'), loaders);
assert.deepEqual(names(tarFound), ['ok.pdf']);
assert.ok(tarFound.ignored.some(n => n.includes('inseguro')), tarFound.ignored.join(', '));

// Profundidade tem teto nomeado (arquivo-bomba não trava o aparelho).
let fundo = await zipFile('fundo.zip', [['livro.pdf', PDF]]);
for (let i = 0; i < 6; i++)
  fundo = await zipFile(`fundo-${i}.zip`, [['dentro.zip', await fundo.arrayBuffer()]]);
await assert.rejects(expandArchiveFile(fundo, loaders), /limite seguro/);

// Volume seguinte de RAR partido: erro honesto, sem fingir.
await assert.rejects(
  expandArchiveFile(new File([RAR_BOOKS], 'livro.part2.rar'), loaders), /volume/);

// Fiação: tela, detecção, tipos, mangá e service worker conhecem tudo.
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [index, basico, tipos, manga, app, sw, cdn] = await Promise.all(
  ['index.html', 'assets/basico.js', 'assets/tipos.js', 'assets/manga.js',
   'assets/app.js', 'sw.js', 'assets/cdn.js'].map(read));
for (const ext of ['.cbr', '.rar', '.cb7', '.7z', '.cbt', '.tar'])
  assert.ok(index.includes(ext) && basico.includes(ext.slice(1)) &&
    tipos.includes(ext) && app.includes(ext), ext);
assert.ok(manga.includes('expandArchiveFile') && manga.includes('expandArchiveChapters'));
assert.ok(sw.includes("'arquivos'"));
assert.ok(cdn.includes('loadArchiveWasm') && cdn.includes('archive-wasm@2.1.0'));
console.log('arquivos-aninhados-333: ZIP/RAR/7z/TAR/CBR/CB7/CBT e aninhados OK');
