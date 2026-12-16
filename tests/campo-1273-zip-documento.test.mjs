// LIC-221 campo v1.1.273: ZIP sem imagens (ex.: traduzidos.zip com PDF
// dentro) caía na rota mangá e morria "Nenhuma página de mangá".
// O documento de dentro tem que ser achado e reroteado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const tipos = await import('../assets/tipos.js');
assert.equal(typeof tipos.pickZipInnerDocument, 'function', 'pickZipInnerDocument existe');
// ZIP de saída do próprio Tradutor: PDF + epub + txt etc, sem imagem
assert.equal(tipos.pickZipInnerDocument([
  'livro-traduzido.pdf', 'livro-traduzido.epub', 'auditoria.json',
  'livro-traduzido-pedra-roseta.md', 'relatorio.txt']), 'livro-traduzido.pdf');
// mangá de verdade (tem imagem) não reroteia
assert.equal(tipos.pickZipInnerDocument(['001.jpg', '002.jpg', 'notas.txt']), null);
// só texto/legenda dentro
assert.equal(tipos.pickZipInnerDocument(['capitulo.txt']), 'capitulo.txt');
assert.equal(tipos.pickZipInnerDocument(['filme.srt']), 'filme.srt');
// nada traduzível
assert.equal(tipos.pickZipInnerDocument(['auditoria.json', 'x.bin']), null);
assert.equal(tipos.pickZipInnerDocument([]), null);
// pasta interna e maiúsculas
assert.equal(tipos.pickZipInnerDocument(['pasta/Livro.PDF']), 'pasta/Livro.PDF');
// vários PDFs: o primeiro em ordem natural, determinístico
assert.equal(tipos.pickZipInnerDocument(['b.pdf', 'a.pdf']), 'a.pdf');

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /innerDocumentsFromZip/, 'basico reroteia ZIP com documentos (plural desde o campo 16/12/2026: todos, um por um)');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /export async function innerDocumentsFromZip/, 'manga exporta innerDocumentsFromZip (plural)');
assert.match(manga, /export async function innerDocumentFromZip/, 'singular segue como compatibilidade');
console.log('campo-1273-zip-documento ok');
