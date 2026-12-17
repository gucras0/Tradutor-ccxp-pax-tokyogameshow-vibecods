import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertExportedPdfGate, exportedPdfReady, gateParts, pdfArtifactFingerprint } from '../assets/gate.js';

const pdf = new TextEncoder().encode('%PDF-1.7 artefato conferido');
// Fixture semanticamente completa: a última porta revalida o
// estado atual, carimbo físico sozinho não diz Pronto.
const project = { parts: [{ source: 'Hello world.', translation: 'Maitei mundo.' }],
  targetLanguage: 'guarani', sourceLanguage: 'english',
  verifyFix: { ok: true }, suspectParts: [], pendingRepair: [],
  preflight: { ok: true, checks: [] },
  pdfReal: { complete: true, offBoxChars: 0, reopened: true, reopenedPages: 1, physicalPages: 1,
    pages: 1, bytes: pdf.length, fingerprint: pdfArtifactFingerprint(pdf) } };
project.gateRecords = gateParts(project.parts,
  { targetLanguage: 'guarani', sourceLanguage: 'english' });
project.pdfGate = assertExportedPdfGate(project, pdf);
assert.equal(project.pdfGate.allowed, true);
assert.equal(exportedPdfReady(project, pdf), true);
// Mesmo cabeçalho e mesmo tamanho não bastam: bytes trocados não herdam o gate.
const swapped = new TextEncoder().encode('%PDF-1.7 artefato trocado!!');
assert.equal(swapped.length, pdf.length);
assert.throws(() => assertExportedPdfGate(project, swapped), /identidade|bytes.*gate|fingerprint/i);
assert.equal(exportedPdfReady(project, swapped), false);
// Estado bom sem identidade do artefato também não entrega como pronto.
const noIdentity = structuredClone(project); delete noIdentity.pdfReal.fingerprint;
assert.throws(() => assertExportedPdfGate(noIdentity, pdf), /identidade|fingerprint/i);

const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /completion\.complete && exportedPdfReady\(project, pdfBytes\) \? 'Pronto!'/,
  'Pronto exige o mesmo PDF que passou pelo gate');
assert.match(basico, /finalReadyDecision\(\{ outs, failures \}\)/,
  'fila final consulta a autoridade única do Pronto');
assert.doesNotMatch(basico,
  /onStage\(failures\.length \? 'Terminei os que deram[^']*' : 'Pronto — baixa aí embaixo\.', 100\)/,
  'etapa final antiga ignorava parcial');
console.log('familias-pronto-gate-355 OK');
assert.match(basico, /out\.mangaAudit\?\.complete === false/,
  'mangá incompleto não entra no doneCache como completo');
assert.match(basico, /failed: out\.failed/,
  'legenda com lote falhado carrega a incompletude');
