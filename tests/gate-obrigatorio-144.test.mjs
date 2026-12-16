// LIC-144: gate OBRIGATÓRIO em toda saída de entrega.
// enforceExportGate ausente ou false NÃO desliga; só diagnóstico
// marcado passa, nunca como pronto. Negativo em todas as saídas.
import assert from 'node:assert/strict';
import { assertProjectExportAllowed, assertExportedPdfGate } from '../assets/gate.js';
import { exportDocument } from '../assets/exportar.js';
const api = await import('../assets/api.js');

const src = 'Hello world. The blue door is open.';
// Projeto suspeito: inglês como guarani, verifyFix ok (isola o gate)
const suspeito = () => ({ parts: [{ source: src, translation: src, start: 1, end: 1 }],
  pages: [src], targetLanguage: 'guarani', verifyFix: { ok: true },
  suspectParts: [1] });
// Sem verifyFix: barra mesmo com tradução boa
const semVerify = () => ({ parts: [{ source: src,
  translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a.", start: 1, end: 1 }],
  pages: [src], targetLanguage: 'guarani' });

// 1) gate direto: ausente e false barram igual
assert.throws(() => assertProjectExportAllowed(suspeito()), /suspeita/i);
assert.throws(() => assertProjectExportAllowed(suspeito(),
  { enforceExportGate: false }), /suspeita/i);
assert.throws(() => assertProjectExportAllowed(semVerify(),
  { enforceExportGate: true }), /VERIFY_NOT_RUN/);
// LIC-145: sem carimbo, mesmo conteúdo limpo barra sem enforce
assert.throws(() => assertProjectExportAllowed(semVerify()), /VERIFY_NOT_RUN/);
assert.throws(() => assertProjectExportAllowed(semVerify(),
  { enforceExportGate: false }), /VERIFY_NOT_RUN/);
assert.throws(() => assertExportedPdfGate({}, new Uint8Array([1, 2, 3]),
  { enforceExportGate: false }), /PDF válido/);
// diagnóstico marcado passa, declarado diagnóstico
assert.equal(assertProjectExportAllowed(suspeito(),
  { diagnostic: true }).diagnostic, true);

// 2) todas as saídas do api.js barram o suspeito sem enforce
await assert.rejects(() => api.exportPdfBook(suspeito()), /suspeita/i, 'pdf');
await assert.rejects(() => api.exportPdfBook(suspeito(),
  { enforceExportGate: false }), /suspeita/i, 'pdf false');
for (const fmt of ['pdf', 'markdown', 'txt', 'html', 'docx', 'epub', 'mobi'])
  await assert.rejects(() => api.exportBookFormats(suspeito(), [fmt]),
    /suspeita/i, 'formatos ' + fmt);
assert.throws(() => api.exportEbookFormat(suspeito(), 'epub'), /suspeita/i);
assert.throws(() => api.exportEbookFormat(suspeito(), 'mobi',
  { enforceExportGate: false }), /suspeita/i);
await assert.rejects(() => api.exportEbooksSerialized(suspeito()), /suspeita/i);
assert.throws(() => api.exportEbooks(suspeito()), /suspeita/i);
assert.throws(() => api.exportMarkdownZip(suspeito()), /suspeita/i);
assert.throws(() => api.exportSingleFileHtml(suspeito()), /suspeita/i);
assert.throws(() => api.exportTmxBook(suspeito()), /suspeita/i);

// 3) exportDocument direto: doc sem gate/verify barra; suspeito barra
const docSuspeito = api.buildBookDocument(suspeito());
for (const fmt of ['txt', 'html', 'docx', 'epub', 'mobi', 'markdown'])
  assert.throws(() => exportDocument(docSuspeito, fmt), /suspeita/i, fmt);
const docSemGate = { title: 'T', pages: [{ number: 1,
  blocks: [{ type: 'paragraph', text: 'Texto qualquer aqui.' }] }] };
assert.throws(() => exportDocument(docSemGate, 'txt'), /não avaliada|VERIFY_NOT_RUN/);

// 4) positivo: guarani provado + verifyFix sai em txt/epub sem enforce
const bom = semVerify(); bom.verifyFix = { ok: true };
const txt = await api.exportBookFormats(bom, ['txt']);
assert.ok(new TextDecoder().decode(txt[0].data).includes('Maitei mundora'));
assert.ok(api.exportEbookFormat(bom, 'epub').data.length > 100);

// 5) diagnóstico layoutOnly continua separado e marcado
assert.equal(assertExportedPdfGate(suspeito(), new Uint8Array(),
  { diagnostic: true }).diagnostic, true);

console.log('gate-obrigatorio-144 OK');
