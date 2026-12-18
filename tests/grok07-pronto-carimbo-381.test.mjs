// Grok-07 (circuito parte 7 de 8): saída sem .project não herda
// Pronto sem carimbo da geração; ZIP sem unidade nomeia o ignored.
import assert from 'node:assert/strict';
import { createZip } from '../assets/zip.js';
const PK_REAL = createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'},{name:'p001.jpg',data:new Uint8Array([0xff,0xd8,0xff,0xd9])}]);
import { readFile } from 'node:fs/promises';
import { finalReadyDecision, stampDeliveredArtifacts }
  from '../assets/gate.js';
import { expandZipBooks } from '../assets/manga.js';

const cbz = PK_REAL;
const manga = { name: 'cap.cbz', data: cbz, mangaAudit: { complete: true } };
assert.equal(finalReadyDecision({ outs: [manga], failures: [] }).ready,
  false, 'CBZ completo sem carimbo não é Pronto');
assert.match(finalReadyDecision({ outs: [manga], failures: [] })
  .reasons.join(' '), /carimbo/, 'razão nomeia a falta do carimbo');
stampDeliveredArtifacts(manga, [manga]);
assert.equal(finalReadyDecision({ outs: [manga], failures: [] }).ready,
  true, 'CBZ carimbado na geração pode dizer Pronto');
const swapped = { ...manga, data: PK_REAL.slice(0,-1) };
assert.equal(finalReadyDecision({ outs: [swapped], failures: [] }).ready,
  false, 'byte trocado depois do carimbo não herda Pronto');

const epub = { name: 'livro.epub', data: PK_REAL };
assert.equal(finalReadyDecision({ outs: [epub], failures: [] }).ready,
  false, 'EPUB sem project e sem carimbo não é Pronto');

const sub = { name: 'legenda.srt',
  data: new TextEncoder().encode('1\n00:00:00,000 --> 00:00:01,000\nOi'), failed: 0 };
assert.equal(finalReadyDecision({ outs: [sub], failures: [] }).ready,
  false, 'legenda sem carimbo não é Pronto');
stampDeliveredArtifacts(sub, [sub]);
assert.equal(finalReadyDecision({ outs: [sub], failures: [] }).ready,
  true, 'legenda carimbada e sem falha pode dizer Pronto');

// ZIP só com caminho inseguro: não entra na fila, aviso nomeia.
const said = [];
const fakeZip = new File([PK_REAL], 'so-inseguro.zip');
const fakeJsZip = { loadAsync: async () => ({ files: {
  '../a.jpg': { name: '../a.jpg', dir: false,
    _data: { uncompressedSize: 3, compressedSize: 3,
      compression: { magic: '\0\0' } },
    async: async () => new Blob([new Uint8Array([255, 216, 255])]) } } }) };
const result = await expandZipBooks([fakeZip], m => said.push(m),
  { loadJsZip: async () => fakeJsZip });
assert.equal(result.files.length, 0,
  'ZIP sem unidade não entra na fila fingindo capítulo');
assert.match(said.join(' '), /caminho inseguro/,
  'aviso nomeia o que ficou fora');

// Estrutural: geração carimba nas rotas sem project.
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(basico, /stampDeliveredArtifacts\((subOut|mangaOut), \[\1\]\)/,
  'basico carimba legenda/mangá na geração');
assert.match(app, /stampDeliveredArtifacts\(o,\[o\]\)/,
  'app carimba legenda/mangá na geração');
console.log('grok07-pronto-carimbo-381 OK');
