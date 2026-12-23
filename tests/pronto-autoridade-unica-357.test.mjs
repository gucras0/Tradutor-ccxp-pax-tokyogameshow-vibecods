// Autoridade única do "Pronto" (auditoria ChatGPT 17/12/2026):
// done/fila terminada/100% não dizem Pronto. Só a decisão final do
// gate, com completude e artefato conferido, autoriza a palavra.
import assert from 'node:assert/strict';
import { createZip } from '../assets/zip.js';
const PK_REAL = createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'},{name:'p001.jpg',data:new Uint8Array([0xff,0xd8,0xff,0xd9])}]);
import { readFile } from 'node:fs/promises';
import { assertExportedPdfGate, deliveredExportReady,
  finalReadyDecision, gateParts, pdfArtifactFingerprint,
  stampDeliveredArtifacts } from '../assets/gate.js';
import { nextStep } from '../assets/basico.js';

const pdf = new TextEncoder().encode('%PDF-1.7 autoridade unica');
function bookProject() {
  const project = {
    parts: [{ source: 'Hello world.', translation: 'Maitei mundo.' }],
    targetLanguage: 'guarani', sourceLanguage: 'english',
    verifyFix: { ok: true }, preflight: { ok: true, checks: [] },
    suspectParts: [], pendingRepair: [], uncertainParts: [],
    completion: { complete: true },
    pdfReal: { complete: true, reopened: true, reopenedPages: 1,
      physicalPages: 1, bytes: pdf.length,
      fingerprint: pdfArtifactFingerprint(pdf), offBoxChars: 0,
      pixelCheck: { status: 'ok', inspected: 1, totalPages: 1,
        sampled: false, blankPages: [], edgeClipPages: [],
        artCollisionPages: [] } } };
  project.gateRecords = gateParts(project.parts,
    { targetLanguage: 'guarani', sourceLanguage: 'english' });
  project.pdfGate = assertExportedPdfGate(project, pdf);
  stampDeliveredArtifacts(project, [
    { name: 'livro.pdf', data: pdf },
    { name: 'livro-traduzido.pdf', data: pdf },
    { name: 'livro.epub', data: PK_REAL }]);
  return project;
}

// nextStep: done sozinho não é prova; ready vem da decisão final.
assert.doesNotMatch(nextStep({ done: true }), /Pronto/,
  'done=true sozinho não pode dizer Pronto');
assert.match(nextStep({ done: true, ready: true }), /Pronto/,
  'ready da decisão final pode dizer Pronto');
assert.doesNotMatch(nextStep({ ready: true }), /Pronto/,
  'ready sem done também não anuncia entrega');

// Fila: cada saída precisa de completude + artefato conferido.
const book = bookProject();
assert.equal(finalReadyDecision({ outs: [
  { name: 'livro.pdf', data: pdf, project: book }], failures: [] }).ready,
  true, 'livro completo com PDF gateado pode dizer Pronto');
assert.equal(finalReadyDecision({ outs: [
  { name: 'livro.pdf', make: async () => pdf, project: book }],
  failures: [] }).ready, false,
  'PDF sob demanda ainda não gerado não é Pronto');
const partial = bookProject(); partial.completion = { complete: false };
assert.equal(finalReadyDecision({ outs: [
  { name: 'livro.pdf', data: pdf, project: partial }],
  failures: [] }).ready, false, 'projeto parcial não é Pronto');
const mangaOut = { name: 'cap.cbz', data: PK_REAL,
  mangaAudit: { complete: true } };
stampDeliveredArtifacts(mangaOut, [mangaOut]); // Grok-07
assert.equal(finalReadyDecision({ outs: [mangaOut], failures: [] }).ready,
  true, 'mangá completo com CBZ carimbado pode dizer Pronto');
assert.equal(finalReadyDecision({ outs: [
  { name: 'cap.cbz', data: PK_REAL,
    mangaAudit: { complete: false } }], failures: [] }).ready, false,
  'mangá incompleto não é Pronto');
const subOut = { name: 'legenda.srt',
  data: new TextEncoder().encode('1\n00:00:00,000 --> 00:00:01,000\nOi'), failed: 0 };
stampDeliveredArtifacts(subOut, [subOut]); // Grok-07
assert.equal(finalReadyDecision({ outs: [subOut], failures: [] }).ready,
  true, 'legenda sem falha e carimbada pode dizer Pronto');
assert.equal(finalReadyDecision({ outs: [
  { name: 'legenda.srt', data: new TextEncoder().encode('1\n00:00:00,000 --> 00:00:01,000\nOi'),
    failed: 1 }], failures: [] }).ready, false,
  'legenda com lote falhado não é Pronto');
assert.equal(finalReadyDecision({ outs: [
  { name: 'cap.cbz', data: PK_REAL,
    mangaAudit: { complete: true } }],
  failures: ['outro arquivo falhou'] }).ready, false,
  'failure na fila barra o Pronto geral');
assert.equal(finalReadyDecision({ outs: [], failures: [] }).ready, false,
  'fila vazia não é Pronto');

// Entrega já gerada (retomado/reexportar/makeBook): mesma autoridade.
assert.equal(deliveredExportReady(book,
  [{ name: 'livro-traduzido.pdf', data: pdf }], ['pdf']), true);
const swapped = new TextEncoder().encode('%PDF-1.7 autoridade unic!');
assert.equal(swapped.length, pdf.length);
assert.equal(deliveredExportReady(book,
  [{ name: 'livro-traduzido.pdf', data: swapped }], ['pdf']), false,
  'PDF trocado não herda Pronto');
assert.equal(deliveredExportReady(book,
  [{ name: 'livro.epub', data: PK_REAL }],
  ['epub']), true, 'formato sem PDF usa gate semântico + artefato');
const suspect = bookProject(); suspect.suspectParts = [1];
assert.equal(deliveredExportReady(suspect,
  [{ name: 'livro.epub', data: PK_REAL }],
  ['epub']), false, 'suspeita barra Pronto também sem PDF');

// Estrutural: nenhuma rota final inventa a própria autoridade.
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(basico, /finalReadyDecision\(\{ outs, failures \}\)/,
  'fila final consulta a decisão única');
assert.doesNotMatch(basico, /nextStep\(\{ done: true \}\)/,
  'nextStep não recebe done sem ready da decisão');
assert.doesNotMatch(basico,
  /partialOuts\.length \? 'Parcial pronto[^']*' : 'Pronto — baixa aí embaixo\.'/,
  'onStage final não decide Pronto por ausência de parcial');
assert.match(app, /deliveredExportReady\(state\.project, files, wanted\)/,
  'projeto retomado consulta a decisão única antes do Pronto');
assert.match(app, /deliveredExportReady\(project, deliveredExports, wantedFormats\)/,
  'makeBook consulta a decisão única antes de Livro pronto');
assert.match(app, /finalReadyDecision\(\{outs:subtitleOuts/,
  'legenda consulta a decisão única');
assert.match(app, /finalReadyDecision\(\{outs,failures:\[\]\}\)/,
  'mangá em lote consulta a decisão única por lote');
assert.match(app, /finalReadyDecision\(\{outs:mangaOuts,failures:\[\]\}\)/,
  'mangá único consulta a decisão única');
console.log('pronto-autoridade-unica-357 OK');
