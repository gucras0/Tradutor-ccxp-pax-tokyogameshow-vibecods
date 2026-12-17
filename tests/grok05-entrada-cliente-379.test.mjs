// SWARM-GROK-05 (17/12/2026), pergunta 1/5 conferida no código:
// um arquivo de mais de 100 MB dentro do pacote derrubava o pacote
// inteiro (budgetError), perdendo os outros documentos do cliente.
// Limite duro continua: o arquivo grande fica fora NOMEADO em
// ignored e o resto do pacote resolve; sozinho, zero unidades com
// a falta nomeada, sem gastar fichinha. Nota .txt junto de imagem
// segue decisão do Gustavo (não aplicada, ver teste Grok-04).
import assert from 'node:assert/strict';
import { expandArchiveFile } from '../assets/arquivos.js';

const MB = 1024 * 1024;
const entry = (size, data = 'x') => ({
  dir: false,
  _data: { uncompressedSize: size, compressedSize: size,
    compression: { magic: '\0\0' } },
  async: async () => new Blob([data]),
});
const zipFile = files => ({
  name: 'pacote.zip', size: 1024,
  slice: () => new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]),
  arrayBuffer: async () => new ArrayBuffer(4),
  _files: files,
});
const fakeJsZip = files => ({ loadAsync: async () => ({ files }) });

// ZIP: livro grande demais + página traduzível no mesmo pacote.
const mixed = zipFile({
  'livro-enorme.pdf': entry(101 * MB),
  '001.jpg': entry(4, 'fake'),
});
const found = await expandArchiveFile(mixed,
  { loadJsZip: async () => fakeJsZip(mixed._files) });
assert.ok(found.files.length >= 1,
  'o resto do pacote tinha de resolver, não derrubar tudo');
assert.ok(found.ignored.some(n => n.includes('livro-enorme.pdf') && /100 MB/.test(n)),
  `arquivo >100 MB tinha de ficar nomeado fora: ${found.ignored.join(' | ')}`);

// ZIP só com o arquivo grande: zero unidades, falta nomeada.
const only = zipFile({ 'livro-enorme.pdf': entry(101 * MB) });
const onlyFound = await expandArchiveFile(only,
  { loadJsZip: async () => fakeJsZip(only._files) });
assert.equal(onlyFound.files.length, 0);
assert.ok(onlyFound.ignored.some(n => n.includes('livro-enorme.pdf')),
  onlyFound.ignored.join(' | '));

// RAR/7z (libarchive): mesma régua, resto do pacote resolve.
const rar = {
  name: 'pacote.cbr', size: 1024,
  slice: () => new Blob([new Uint8Array([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00])]),
  arrayBuffer: async () => new ArrayBuffer(8),
};
const fakeWasm = { extractAll: () => ([
  { type: 'FILE', path: 'livro-enorme.pdf', size: 101 * MB, data: new Uint8Array(4) },
  { type: 'FILE', path: '001.jpg', size: 4, data: new TextEncoder().encode('fake') },
]) };
const rarFound = await expandArchiveFile(rar,
  { loadArchiveWasm: async () => fakeWasm });
assert.ok(rarFound.files.length >= 1, 'CBR: resto do pacote resolve');
assert.ok(rarFound.ignored.some(n => n.includes('livro-enorme.pdf') && /100 MB/.test(n)),
  rarFound.ignored.join(' | '));

console.log('grok05-entrada-cliente-379 ok');
