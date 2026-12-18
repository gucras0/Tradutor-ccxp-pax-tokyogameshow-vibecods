// Grok-08 (circuito parte 8 de 8): fecho honesto conferido no código.
// (1) ZIP sem unidade: expandZipBooks já diz o aviso nomeado (erro
// pacote-sem-unidade com o ignored) e a tela não repete o aviso nem
// perde no retorno cedo. (2) setParameters obrigatório do Tesseract
// não é engolido: falha vira erro nomeado, segunda passada sem PSM 6
// não roda com PSM desconhecido e restaurar PSM 11 falhando encerra
// o worker. (3) Reexportar passa pela última porta antes de baixar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expandZipBooks, makeOcrWorker, createMangaOcrSession }
  from '../assets/manga.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');

// (1) ZIP só com caminho inseguro: aviso nomeado, zero unidade.
const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
const fakeJsZip = { loadAsync: async () => ({ files: {
  '../a.jpg': { dir: false, _data: { uncompressedSize: 4, compressedSize: 4,
    compression: { magic: '\0\0' } },
    async: async () => new Blob(['fake']) } } }) };
const said = [];
const expanded = await expandZipBooks(
  [new File([zipBytes], 'pacote.zip')], m => said.push(m), { loadJsZip: async () => fakeJsZip });
assert.equal(expanded.files.length, 0, 'zero unidade não entra na fila');
assert.ok(said.some(m => /caminho inseguro/.test(m)),
  `aviso nomeia o ignored: ${said.join(' | ')}`);
assert.ok(!/zipWarnings\.forEach\(say\)/.test(basico),
  'tela não repete aviso que expandZipBooks já disse (nem perde no retorno cedo)');

// (2) setParameters obrigatório falhando: erro nomeado, sem OCR cego.
await assert.rejects(
  makeOcrWorker(async () => ({
    setParameters: async () => { throw new Error('PSM indisponível'); },
    terminate: async () => {},
  }), null, 5000),
  e => e?.code === 'ocr-configuracao-falhou',
  'configuração obrigatória falhando não é engolida');
const session = createMangaOcrSession({
  createWorker: async () => ({
    setParameters: async () => { throw new Error('PSM indisponível'); },
    recognize: async () => ({ data: { text: '', blocks: [] } }),
    terminate: async () => {},
  }),
});
await assert.rejects(session.ensure(),
  e => e?.code === 'ocr-configuracao-falhou',
  'sessão de mangá sem PSM 11 aplicado não finge pronta');
assert.ok(!/setParameters\(\{ tessedit_pageseg_mode: '6' \}\)\.catch\(\(\) => \{\}\)/.test(manga),
  'segunda passada não roda com PSM desconhecido engolindo a falha');

// (3) Reexportar: última porta antes do download.
const reexport = app.slice(app.indexOf('Reexportar nos formatos marcados'));
assert.ok(/deliveredExportReady\(project, files, wanted\)/.test(reexport.slice(0, 900)),
  'reexportar confere deliveredExportReady antes de baixar');

console.log('grok08-fecho-circuito-382: ok');
