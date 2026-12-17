// Fechamento do "Pronto" na UI: o Export Gate prova a entrega;
// esta porta prova o artefato que voltou para a tela. Lista vazia,
// contagem divergente, arquivo vazio/sem nome ou PDF sem assinatura
// não baixam e não viram "Pronto".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertDeliveredExportFiles } from '../assets/gate.js';

const pdf = new TextEncoder().encode('%PDF-1.7\nconteudo');
const txt = new TextEncoder().encode('texto traduzido');

assert.deepEqual(
  assertDeliveredExportFiles([
    { name: 'livro-traduzido.pdf', data: pdf, mime: 'application/pdf' },
    { name: 'livro-traduzido.txt', data: txt, mime: 'text/plain' },
  ], 2).map(f => f.name),
  ['livro-traduzido.pdf', 'livro-traduzido.txt'],
);
// Tipos que a exportação pode devolver continuam aceitos sem fingir
// tamanho: string, ArrayBuffer e view com offset.
assert.equal(assertDeliveredExportFiles([
  { name: 'a.txt', data: 'abc' },
  { name: 'b.pdf', data: pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) },
  { name: 'c.pdf', data: new Uint8Array([0, ...pdf]).subarray(1) },
], 3).length, 3);

assert.throws(() => assertDeliveredExportFiles([], 1),
  /nenhum arquivo validado/i);
assert.throws(() => assertDeliveredExportFiles(null, 1),
  /nenhum arquivo validado/i);
assert.throws(() => assertDeliveredExportFiles([
  { name: 'livro-traduzido.pdf', data: pdf },
], 2), /1 de 2 arquivo/i);
assert.throws(() => assertDeliveredExportFiles([
  { name: '', data: txt },
], 1), /vazio ou sem nome/i);
assert.throws(() => assertDeliveredExportFiles([
  { name: 'livro-traduzido.txt', data: new Uint8Array() },
], 1), /vazio ou sem nome/i);
assert.throws(() => assertDeliveredExportFiles([
  { name: 'livro-traduzido.pdf', data: new TextEncoder().encode('NOPE!') },
], 1), /PDF retornado inválido/i);
assert.throws(() => assertDeliveredExportFiles([
  { name: 'livro-traduzido.pdf', data: { length: 12 } },
], 1), /PDF retornado inválido/i);

// A mesma porta sai pelo api.js e fecha exportBookFormats: pedido
// sem formato não retorna lista vazia para a UI chamar de pronto.
const api = await import('../assets/api.js');
assert.equal(typeof api.assertDeliveredExportFiles, 'function');
assert.throws(() => api.assertDeliveredExportFiles([], 1),
  /nenhum arquivo validado/i);
const project = {
  parts: [{ source: 'Hello world. The blue door is open.',
    translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a.",
    start: 1, end: 1 }],
  pages: ['Hello world. The blue door is open.'],
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  verifyFix: { ok: true },
  targetLanguage: 'guarani',
};
await assert.rejects(
  () => api.exportBookFormats(project, [], { enforceExportGate: true }),
  /nenhum arquivo validado/i,
);
const files = await api.exportBookFormats(project, ['txt'],
  { enforceExportGate: true });
assert.equal(assertDeliveredExportFiles(files, 1), files);

// UI: reexportar, livro já traduzido e makeBook conferem o retorno
// antes de baixar, marcar fila como feita ou anunciar pronto.
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok((app.match(/assertDeliveredExportFiles\(/g) || []).length >= 3,
  'três rotas da UI conferem o artefato retornado');

const reexport = app.slice(app.indexOf("button('Reexportar nos formatos marcados'"));
assert.ok(reexport.indexOf('assertDeliveredExportFiles') <
  reexport.indexOf('download(f.name,f.data,f.mime)'));
assert.ok(reexport.indexOf('download(f.name,f.data,f.mime)') <
  reexport.indexOf('Reexportado:'));

const resumed = app.slice(app.indexOf('Exportando o livro já traduzido'));
assert.ok(resumed.indexOf('assertDeliveredExportFiles') <
  resumed.indexOf('download(f.name,f.data,f.mime)'));
assert.ok(resumed.indexOf('deliveredExportReady(state.project, files, wanted)') <
  resumed.indexOf('download(f.name,f.data,f.mime)'));
assert.ok(resumed.indexOf('download(f.name,f.data,f.mime)') <
  resumed.indexOf("ready?'Pronto':'Exportado para conferir'"));

const main = app.slice(app.indexOf('const result=await makeBook(project'));
assert.ok(main.indexOf('assertDeliveredExportFiles(result.exports') >= 0);
assert.ok(main.indexOf('assertDeliveredExportFiles(result.exports') <
  main.indexOf('download(file.name,file.data,file.mime)'));
assert.ok(main.indexOf('assertDeliveredExportFiles(result.exports') <
  main.indexOf('queueStore.markDone'));
assert.ok(main.indexOf('deliveredExportReady(project, deliveredExports, wantedFormats)') <
  main.indexOf('download(file.name,file.data,file.mime)'));
assert.ok(main.indexOf('download(file.name,file.data,file.mime)') <
  main.indexOf("deliveredReady?'Livro pronto':'Livro exportado para conferir'"));

console.log('pronto-ui-artefato-356 OK');
