// Campo 16/12/2026 (screenshot 17:43, CBZ de 52 páginas): "Não deu.
// Nada terminou. ... .cbz → português brasileiro: isArchiveName is
// not defined". manga.js usava isArchiveName e expandArchiveFile
// (assets/arquivos.js) sem importar — ReferenceError na primeira
// chamada, antes de qualquer OCR/tradução. Import nomeado existente
// não basta (ticket #127): quem usa precisa importar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manga = await import('../assets/manga.js');

// Comportamento: não-compactado devolve null/entregue inteiro, sem
// ReferenceError; compactado não pode quebrar por nome não definido.
assert.equal(await manga.innerDocumentsFromZip({ name: 'livro.pdf' }), null);
assert.equal(await manga.innerDocumentsFromZip(null), null);
const avisos = [];
const r = await manga.expandZipBooks([{ name: 'pagina.jpg' }], m => avisos.push(m));
assert.deepEqual(r.files.map(f => f.name), ['pagina.jpg']);
assert.deepEqual(avisos, []);

// Fiação: os dois nomes usados em manga.js vêm de arquivos.js.
const fonte = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(fonte,
  /import\s*\{[^}]*\bisArchiveName\b[^}]*\bexpandArchiveFile\b[^}]*\}\s*from\s*['"]\.\/arquivos\.js/,
  'manga.js importa isArchiveName e expandArchiveFile de arquivos.js');
console.log('campo-cbz-isarchivename-334 ok');
