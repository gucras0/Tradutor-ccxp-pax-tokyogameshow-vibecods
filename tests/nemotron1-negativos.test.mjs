// Nemotron fila 1/6 (14/12/2026): testes negativos baratos.
// Porta lateral: EPUB/MOBI de entrega com parte faltando tem que
// barrar igual ao PDF. Geometria: offBox barra pós-PDF. Vazio:
// capítulo só de espaços barra no DocumentIR. Não prova campo/G0.
import assert from 'node:assert/strict';
import { exportEbookFormat } from '../assets/api.js';
import { assertExportedPdfGate } from '../assets/gate.js';
import { normalizeBook, validateDocument } from '../assets/document-ir.js';

const faltando = {
  targetLanguage: 'guarani',
  pages: ['Hello world.'],
  parts: [{ source: 'Hello world.', translation: '', start: 1, end: 1 }],
  verifyFix: { ok: true },
};
assert.throws(
  () => exportEbookFormat(faltando, 'epub',
    { language: 'guarani', enforceExportGate: true }),
  /faltando|gate/i, 'EPUB com parte faltando barra na entrega');

const semVerify = { ...faltando,
  parts: [{ source: 'Hello world.', translation: 'Maitei mundo.', start: 1, end: 1 }],
  verifyFix: undefined };
assert.throws(
  () => exportEbookFormat(semVerify, 'mobi',
    { language: 'guarani', enforceExportGate: true }),
  /VERIFY_NOT_RUN|gate/i, 'MOBI sem verifyFix barra na entrega');

assert.throws(() => assertExportedPdfGate(
  { preflight: { ok: true }, pdfReal: { complete: true, offBoxChars: 3 } },
  new TextEncoder().encode('%PDF-1.7'), { enforceExportGate: true }),
  /fora da área|offBox/i, 'overflow fora da caixa barra pós-PDF');

const vazio = validateDocument(normalizeBook({
  pages: ['   '],
  parts: [{ source: '   ', translation: '   ', start: 1, end: 1 }],
}));
assert.equal(vazio.ok, false, 'capítulo só de espaços não passa no IR');

console.log('nemotron1-negativos: ok');
