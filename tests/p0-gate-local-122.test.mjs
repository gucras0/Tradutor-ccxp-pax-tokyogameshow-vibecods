// LIC-122 P0: hidratação antes gate/doc, verifyFix ausente barra
// entrega, pós-PDF barra, Pronto só depois arquivos validados.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertProjectExportAllowed, assertExportedPdfGate, pdfArtifactFingerprint } from '../assets/gate.js';

const okRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }];
const base = () => ({ parts: [{ source: 'Hello world. The blue door is open.',
  translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a.", start: 1, end: 1 }],
  pages: ['Hello world. The blue door is open.'], gateRecords: okRecords,
  verifyFix: { ok: true }, targetLanguage: 'guarani' });
const entrega = { enforceExportGate: true };

// verifyFix ausente barra entrega (antes passava sem registro/sinal)
{ const p = base(); delete p.verifyFix;
  assert.throws(() => assertProjectExportAllowed(p, entrega), /verifyFix|não foi executada|VERIFY_NOT_RUN/i); }
{ const p = base(); delete p.gateRecords; delete p.verifyFix;
  assert.throws(() => assertProjectExportAllowed(p, entrega), /verifyFix|não foi executada/i); }
// faltando / pendente / suspeita / verifyFix falso barram
{ const p = base(); p.parts[0].translation = '';
  assert.throws(() => assertProjectExportAllowed(p, entrega), /faltando|sem tradução|não avaliada|suspeita/i); }
assert.throws(() => assertProjectExportAllowed({ ...base(), pendingRepair: [1] }, entrega), /pendente|reparo/i);
assert.throws(() => assertProjectExportAllowed({ ...base(), suspectParts: [1] }, entrega), /suspeita/i);
assert.throws(() => assertProjectExportAllowed({ ...base(), verifyFix: { ok: false } }, entrega), /verifyFix/i);
assert.equal(assertProjectExportAllowed(base(), entrega).allowed, true);
// LIC-145: conteúdo e carimbo barram sempre, enforce ou não
assert.throws(() => assertProjectExportAllowed(
  { parts: [{ source: 'Hello world.', translation: 'Hello world.' }],
    targetLanguage: 'guarani' }, { enforceExportGate: false }),
  /suspeita|VERIFY_NOT_RUN/i);
assert.throws(() => assertProjectExportAllowed(
  { parts: [{ source: 'Hello world.', translation: 'Maitei mundora.' }],
    targetLanguage: 'guarani' }), /VERIFY_NOT_RUN/);

// pós-PDF: header, preflight, complete, offBox
const pdfOk = new TextEncoder().encode('%PDF-1.7 resto');
const projOk = { preflight: { ok: true, summary: { errors: 0 }, checks: [] },
  pdfReal: { complete: true, offBoxChars: 0, reopened: true, reopenedPages: 1, physicalPages: 1, pages: 1,
    bytes: pdfOk.length, fingerprint: pdfArtifactFingerprint(pdfOk) } };
assert.equal(assertExportedPdfGate(projOk, pdfOk, entrega).allowed, true);
assert.throws(() => assertExportedPdfGate(projOk, new TextEncoder().encode('NOPE!'), entrega), /PDF válido|cabeçalho/i);
assert.throws(() => assertExportedPdfGate({ ...projOk, preflight: { ok: false, summary: { errors: 1 }, checks: [] } }, pdfOk, entrega), /preflight/i);
assert.throws(() => assertExportedPdfGate({ ...projOk, pdfReal: { complete: false, offBoxChars: 0 } }, pdfOk, entrega), /incompleto|complete/i);
assert.throws(() => assertExportedPdfGate({ ...projOk, pdfReal: { complete: true, offBoxChars: 3 } }, pdfOk, entrega), /fora da área|offBox/i);
assert.throws(() => assertExportedPdfGate({ ...projOk, pdfReal: { complete: true, offBoxChars: 0 } }, pdfOk, entrega), /reaberto|reabertura/i); // LIC-180
assert.equal(assertExportedPdfGate({}, new Uint8Array(), { diagnostic: true }).diagnostic, true);

// integração: hidratação antes gate/doc — guardado entra, txt sai com ele
const { exportBookFormats } = await import('../assets/api.js');
const p = base(); p.parts[0].translation = '';
p.savedTranslations = ["<!-- página 1 -->\nMaitei mundora. Pe oga rokẽ hovy ojepe'a."];
const files = await exportBookFormats(p, ['txt'], entrega);
assert.ok(new TextDecoder().decode(files[0].data).includes('Maitei mundora'),
  'hidratação antes do documento');
await assert.rejects(() => exportBookFormats({ ...base(), verifyFix: undefined }, ['txt'], entrega),
  /verifyFix|não foi executada/i);

// rotas reais de entrega pedem gate; Pronto depois download
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.equal((app.match(/enforceExportGate:\s*true/g) || []).length >= 2, true,
  'reexportar e retomado com enforceExportGate');
const retomado = app.slice(app.indexOf('Exportando o livro já traduzido'));
assert.ok(retomado.indexOf('exportBookFormats') < retomado.indexOf('download('));
assert.ok(retomado.indexOf('deliveredExportReady') < retomado.indexOf('download('), 'decisão final antes do download');
assert.ok(retomado.indexOf('deliverGatedFiles') > retomado.indexOf('deliveredExportReady'), 'entrega governada depois da decisão');
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes('enforceExportGate: true'), 'basico entrega com gate');

console.log('p0-gate-local-122 OK');
