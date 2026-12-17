// G0 final (patch externo auditado, adaptado à v1.1.357): entrega não
// ganha "Pronto" antes da última prova física; guardado não é pronto.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertExportedPdfGate, exportedPdfReady, gateParts, pdfArtifactFingerprint } from '../assets/gate.js';
import { downloadOnDemand } from '../assets/basico.js';

const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
const api = await readFile(new URL('../assets/api.js', import.meta.url), 'utf8');

// Lazy: gate físico explícito + artefato, sem optional chaining que pule.
assert.match(basico, /assertExportedPdfGate\(project, bytes, \{ enforceExportGate: true \}\)/);
assert.doesNotMatch(basico, /assertDeliveredExportFiles\?\./);
// Interrupção: guardado, nunca "pronto" prematuro.
assert.match(basico, /suffix: ' \(guardado\)'/);
assert.doesNotMatch(basico, /suffix: ' \(pronto\)'/);
assert.match(basico, /Você parou\. O que já está guardado pode ser baixado/);
assert.doesNotMatch(basico, /O pronto está pra baixar/);
// API expõe a régua; app usa autoridade única (vale p/ PDF e não-PDF).
assert.match(api, /assertExportedPdfGate, exportedPdfReady, assertDeliveredExportFiles/);
assert.match(app, /deliveredExportReady\(state\.project, files, wanted\)/);

// Comportamental: downloadOnDemand com bytes inválidos não dispara download.
let triggered = 0;
await assert.rejects(() => downloadOnDemand(
  { name: 'livro.pdf', type: 'application/pdf', make: async () => new TextEncoder().encode('NOPE') },
  { trigger: () => triggered++, yieldFn: async () => {}, createUrl: () => 'blob:x' }), /PDF|Exportação/);
assert.equal(triggered, 0);

// Adversarial: mesmo header/tamanho não herda o gate (fingerprint amarra).
const pdf = new TextEncoder().encode('%PDF-1.7 resto');
const project = { parts: [{ index: 0, source: 'Hello world.', translation: 'Olá mundo.' }],
  targetLanguage: 'português', sourceLanguage: 'english',
  verifyFix: { ok: true }, suspectParts: [], pendingRepair: [], uncertainParts: [],
  preflight: { ok: true, summary: { errors: 0 }, checks: [] },
  pdfReal: { complete: true, offBoxChars: 0, reopened: true, reopenedPages: 1,
    physicalPages: 1, pages: 1, bytes: pdf.length, fingerprint: pdfArtifactFingerprint(pdf),
    pixelCheck: { status: 'ok', inspected: 1, totalPages: 1, sampled: false,
      blankPages: [], edgeClipPages: [], artCollisionPages: [] } } };
project.gateRecords = gateParts(project.parts, { targetLanguage: 'português', sourceLanguage: 'english' });
project.pdfGate = assertExportedPdfGate(project, pdf, { enforceExportGate: true });
assert.equal(exportedPdfReady(project, pdf), true);
const swapped = new TextEncoder().encode('%PDF-1.7 RESTO');
assert.equal(swapped.length, pdf.length);
assert.equal(exportedPdfReady(project, swapped), false);
console.log('g0-export-gate-final-20261217 OK');
