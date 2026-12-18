// Arquivo/carga gigante (200-250 MB, campo 08/12/2026: aba do Chrome
// caiu "Ah, não!" com carga de ~250 MB). Nada de copiar o arquivo
// inteiro pra memória: Blob direto, snapshot só com metadados,
// glossário em pedaços com teto, carga um livro por vez.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as basico from '../assets/basico.js';
import * as api from '../assets/api.js';
const MB = 1048576;

// fileRecord não copia bytes: o próprio Blob vai pro IndexedDB.
const book = new File(['%PDF-fake'], 'livro.pdf');
const rec = await basico.fileRecord(book);
assert.equal(rec.data, book, 'fileRecord copiou os bytes');
assert.equal(await basico.fileFromRecord(rec).text(), '%PDF-fake');

// Snapshot leva metadados (chave), não o livro; saída grande não regrava.
const snap = basico.progressSnapshot({
  books: [{ name: 'grande.pdf', size: 250 * MB, key: 'arquivo:grande' }],
  done: [{ cacheKey: 'k', name: 'p.pdf', type: 'application/pdf', data: new Uint8Array(30 * MB) }]
});
assert.ok(JSON.stringify(snap).length < 1000, 'snapshot inchado com arquivo grande');
assert.equal(snap.done[0].data, null);
assert.equal(snap.done[0].bytes, 30 * MB);
assert.ok(basico.snapshotBytes(snap) >= 250 * MB);
assert.ok(basico.largeFileWarning({ size: 250 * MB }).includes('250 MB'));
assert.equal(basico.largeFileWarning({ size: MB }), '');
assert.ok(basico.PERSIST_MAX_BYTES <= 100 * MB, 'original gigante não vai pro IndexedDB');

// Carga grande em pedaços: termos certos, deduplicados, com teto.
const line = 'Seasoned,Experiente\nSmite,Ferir\n';
const block = line.repeat(Math.ceil(MB / line.length));
const carga = new File(Array(32).fill(block), 'carga.csv'); // ~32 MB
let stages = 0;
const terms = await basico.glossaryFromTraining(api, carga, () => stages++);
assert.deepEqual(terms.map(t => t.original), ['Seasoned', 'Smite']);
assert.ok(stages > 1, 'progresso da carga em pedaços');

// Dois livros de carga: merge sem duplicar.
const a = await basico.glossaryFromTraining(api, new File(['Vampire,Vampiro\n'], 'a.csv'));
const b = await basico.glossaryFromTraining(api, new File(['Mage,Mago\nVampire,Vampiro\n'], 'b.csv'));
assert.deepEqual(basico.mergeGlossaries([a, b]).map(t => t.original), ['Vampire', 'Mage']);

// PDF de carga página a página, sem juntar o livro numa string.
const fake = { parseGlossary: api.parseGlossary,
  extractPdfDocument: async (file, o) => {
    assert.equal(o.collectPages, false);
    o.onPage('Glossário\nVampire,Vampiro\nWerewolf,Lobisomem');
    return { pages: [] };
  } };
assert.equal((await basico.glossaryFromTraining(fake, new File(['x'], 'livro.pdf'))).length, 2);

// Código: streaming no PDF, carga sequencial, sem Promise.all na carga.
const basicoSrc = readFileSync('assets/basico.js', 'utf8');
const apiSrc = readFileSync('assets/api.js', 'utf8');
assert.ok(apiSrc.includes('openPdfBlob') && apiSrc.includes('pdf-grande-rota-nuvem'),
  'PDF grande sem leitura em fluxo/faixas');
assert.ok(!basicoSrc.includes('Promise.all(trainingFiles'), 'carga em paralelo estoura memória');
assert.ok(basicoSrc.includes('Carga ${i + 1} de ${trainingFiles.length}'));
assert.ok(basicoSrc.includes('store.put(file, key)'), 'original como Blob, uma vez só');
console.log('arquivo/carga gigante (250 MB): sem cópia inteira, glossário em partes OK');
