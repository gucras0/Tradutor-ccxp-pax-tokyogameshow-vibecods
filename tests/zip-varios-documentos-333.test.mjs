// Campo 16/12/2026 (v1.1.332): Gustavo mandou o ZIP de testes inteiro
// (6 PDFs + notas .md/.txt) e só o 01-hello saiu traduzido, sem aviso
// de que os outros 5 ficaram fora. ZIP com vários documentos tem que
// avisar e processar TODOS, um por um — nunca só o primeiro em silêncio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const tipos = await import('../assets/tipos.js');
assert.equal(typeof tipos.zipInnerDocuments, 'function', 'zipInnerDocuments existe');

// O ZIP real do campo: 6 PDFs em pdfs/ + 3 notas .md + SHA256.txt
const pacote = [
  '00-LEIA-PRIMEIRO.md', 'previas-oficiais-shonen-jump.md',
  'FONTE-E-LICENCA.md', 'SHA256.txt',
  'pdfs/01-teste-rapido-hello.pdf', 'pdfs/02-teste-livro-com-foto.pdf',
  'pdfs/03-teste-manga-sintetico.pdf',
  'pdfs/04-manga-oficial-kyoto-11-paginas.pdf',
  'pdfs/05-manga-oficial-ministerio-japao-cap1.pdf',
  'pdfs/06-hokusai-dominio-publico-ocr-4-paginas.pdf'];
const r = tipos.zipInnerDocuments(pacote);
assert.deepEqual(r.documents, pacote.slice(4),
  'todos os 6 PDFs entram, em ordem natural — não só o primeiro');
assert.deepEqual(r.ignored,
  ['00-LEIA-PRIMEIRO.md', 'FONTE-E-LICENCA.md',
   'previas-oficiais-shonen-jump.md', 'SHA256.txt'],
  'notas .md/.txt ficam fora, nomeadas para o aviso');

// Mangá de verdade (imagens) não expande: segue rota mangá/CBZ
assert.equal(tipos.zipInnerDocuments(['001.jpg', '002.jpg', 'notas.txt']), null);
assert.equal(tipos.zipInnerDocuments(['p1.png', 'livro.pdf']), null);

// Só texto: todos os capítulos entram
assert.deepEqual(
  tipos.zipInnerDocuments(['cap2.txt', 'cap1.txt', 'cap10.md']).documents,
  ['cap1.txt', 'cap2.txt', 'cap10.md']);
// Só legenda: todas entram
assert.deepEqual(
  tipos.zipInnerDocuments(['ep2.srt', 'ep1.srt']).documents,
  ['ep1.srt', 'ep2.srt']);
// Um documento só: continua um, com o resto nomeado como fora
const um = tipos.zipInnerDocuments(['livro.pdf', 'leia.md']);
assert.deepEqual(um.documents, ['livro.pdf']);
assert.deepEqual(um.ignored, ['leia.md']);
// Saída do Tradutor: artefatos (roseta/arca/auditoria/tmx) não são fonte
// nem entram no aviso de ignorados; o PDF fonte segue achado (LIC-221/294)
const saida = tipos.zipInnerDocuments([
  'livro.pdf', 'auditoria.json', 'livro-pedra-roseta.md',
  'livro-arca-linguas.json', 'livro-memoria.tmx']);
assert.deepEqual(saida.documents, ['livro.pdf']);
assert.deepEqual(saida.ignored, []);
// Nada traduzível / vazio
assert.equal(tipos.zipInnerDocuments(['auditoria.json', 'x.bin']), null);
assert.equal(tipos.zipInnerDocuments([]), null);
// Pastas com mesmo nome de arquivo: caminhos distintos preservados
assert.deepEqual(
  tipos.zipInnerDocuments(['b/livro.pdf', 'a/livro.pdf']).documents,
  ['a/livro.pdf', 'b/livro.pdf']);
// Compatibilidade: o singular continua devolvendo o primeiro
assert.equal(tipos.pickZipInnerDocument(pacote), 'pdfs/01-teste-rapido-hello.pdf');

// Fiação: manga extrai todos; basico avisa e enfileira todos na adição
// e também processa todos no ZIP restaurado (rota mangá do Traduzir)
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /export async function innerDocumentsFromZip/,
  'manga exporta innerDocumentsFromZip (plural)');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /innerDocumentsFromZip/, 'basico usa o plural');
assert.match(manga, /todas entraram na fila/,
  'aviso na adição: todas as unidades entraram na fila, uma por uma');
assert.match(manga, /ficaram fora/,
  'aviso nomeia o que ficou fora do arquivo');
console.log('zip-varios-documentos-333 ok');
