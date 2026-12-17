// Cópia progresso do mangá (campo 16/12/2026, 23:33): a cópia
// baixada durante "desenhando — página 13 de 52" veio vazia
// (parts:{}) porque os balões lidos pela visão moram no IndexedDB
// (manga-visao:/manga-ocr:) e a Cópia só levava partes de livro.
// A Cópia tem que levar e restaurar esses balões, sem chave e sem
// bytes do livro, e apagar guardado tem que apagar esse cache também.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressBackup, parseProgressBackup, cleanMangaProgressCache } from '../assets/basico.js';

const visao = JSON.stringify({ schema: 3, bubbles: [{ text: '行く', translation: 'Vamos', x: 1, y: 2, w: 3, h: 4 }], noText: false });
const ocr = JSON.stringify([{ text: '行く', x: 1, y: 2, w: 3, h: 4 }]);
const entries = [
  ['manga-visao:v3:job|japonês:português:gemini:modelo:normal:g0-7:13', visao],
  ['manga-ocr:job|japonês:13', ocr],
  ['partes:job', { parts: ['x'] }],
  ['arquivo:job', { bytes: 'NAO-VAI' }],
  ['manga-visao:v3:job:14', 'nao-e-json'],
  ['manga-visao:v3:job:15', 42],
];
const manga = cleanMangaProgressCache(entries);
assert.deepEqual(Object.keys(manga).sort(), [
  'manga-ocr:job|japonês:13',
  'manga-visao:v3:job|japonês:português:gemini:modelo:normal:g0-7:13',
], 'só balões de visão/OCR do mangá, JSON válido, sem arquivo nem partes');
assert.equal(manga['manga-visao:v3:job|japonês:português:gemini:modelo:normal:g0-7:13'], visao);

const backup = progressBackup({ parts: {}, manga, fileNames: ['capitulo.cbz'] });
assert.equal(backup.v, 2, 'cópia com mangá é v2');
const restored = parseProgressBackup(JSON.stringify(backup));
assert.deepEqual(restored.manga, manga, 'restaurar devolve os balões da visão');

// Cópia antiga v1 sem mangá continua restaurando.
const antiga = parseProgressBackup(JSON.stringify(progressBackup({ parts: { job: ['a'] } })));
assert.deepEqual(antiga.manga, {});

// Cópia suja não injeta chave estranha nem valor não-JSON.
const suja = parseProgressBackup(JSON.stringify({ tipo: 'tradutor-progresso', v: 2, parts: {},
  manga: { 'arquivo:x': 'y', 'manga-visao:v3:j:1': visao, 'manga-ocr:j:2': 'lixo' } }));
assert.deepEqual(Object.keys(suja.manga), ['manga-visao:v3:j:1']);

// Fiação: exportar lê o IDB do mangá, restaurar grava, apagar apaga.
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(src, /cleanMangaProgressCache\(/, 'export usa o saneador');
assert.match(src, /r\.manga/, 'restaurar grava os balões do mangá');
assert.match(src, /manga-visao\|manga-ocr/, 'apagar guardado apaga visão/OCR do mangá');
console.log('copia-progresso-manga-visao-351: ok');
