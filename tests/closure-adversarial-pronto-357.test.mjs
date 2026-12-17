// Closure adversarial do "Pronto!" (auditoria ChatGPT 17/12/2026):
// carimbo pdfGate antigo NÃO manda na última porta. Se o estado
// semântico ou físico mudar depois do gate, exportedPdfReady
// revalida os dois portões e barra. Mock/local: campo NÃO PROVADO.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertExportedPdfGate, exportedPdfReady, gateParts,
  pdfArtifactFingerprint } from '../assets/gate.js';

const pdf = new TextEncoder().encode('%PDF-1.7 closure adversarial');
function baseProject() {
  const project = {
    parts: [{ index: 0, source: 'Hello world.', translation: 'Maitei mundo.' }],
    targetLanguage: 'guarani', sourceLanguage: 'english',
    verifyFix: { ok: true }, preflight: { ok: true, checks: [] },
    suspectParts: [], pendingRepair: [], uncertainParts: [],
    pdfReal: { complete: true, reopened: true, reopenedPages: 1,
      physicalPages: 1, bytes: pdf.length,
      fingerprint: pdfArtifactFingerprint(pdf), offBoxChars: 0,
      pixelCheck: { status: 'ok', inspected: 1, totalPages: 1,
        sampled: false, blankPages: [], edgeClipPages: [],
        artCollisionPages: [] } } };
  project.gateRecords = gateParts(project.parts,
    { targetLanguage: 'guarani', sourceLanguage: 'english' });
  project.pdfGate = assertExportedPdfGate(project, pdf);
  return project;
}
assert.equal(exportedPdfReady(baseProject(), pdf), true,
  'estado íntegro permite Pronto');

// Cada mutação posterior ao gate barra, mesmo com carimbo antigo.
const attacks = [
  ['verifyFix reprovado depois', p => { p.verifyFix = { ok: false, issues: ['falha depois do PDF'] }; }],
  ['verifyFix some depois', p => { delete p.verifyFix; }],
  ['gateComplete cai depois', p => { p.gateComplete = false; }],
  ['suspeita nasce depois', p => { p.suspectParts = [1]; }],
  ['reparo pendente nasce depois', p => { p.pendingRepair = [1]; }],
  ['incerteza nasce depois', p => { p.uncertainParts = [1]; }],
  ['preflight reprova depois', p => { p.preflight = { ok: false,
    checks: [{ id: 'adv', level: 'erro', message: 'depois' }] }; }],
  ['tradução esvazia depois', p => { p.parts[0].translation = ''; }],
  ['tradução vira cópia depois', p => { p.parts[0].translation = 'Hello world.'; }],
  ['offBox aparece depois', p => { p.pdfReal.offBoxChars = 1; }],
  ['offBox some (NÃO MEDIDO)', p => { delete p.pdfReal.offBoxChars; }],
  ['complete cai depois', p => { p.pdfReal.complete = false; }],
  ['reabertura some depois', p => { p.pdfReal.reopened = false; }],
  ['páginas reabertas divergem', p => { p.pdfReal.reopenedPages = 2; }],
  ['páginas físicas somem', p => { delete p.pdfReal.physicalPages; }],
  ['fingerprint troca depois', p => { p.pdfReal.fingerprint = 'troca'; }],
  ['bytes declarados trocam', p => { p.pdfReal.bytes = pdf.length + 1; }],
  ['página branca no olho depois', p => { p.pdfReal.pixelCheck.blankPages = [1]; }],
  ['colisão com arte depois', p => { p.pdfReal.pixelCheck.artCollisionPages = [1]; }],
  ['pdfGate falsificado + verifyFix falso', p => {
    p.pdfGate = { allowed: true, diagnostic: false };
    p.verifyFix = { ok: false, issues: ['falsificação'] }; }],
  ['pdfGate diagnóstico não é pronto', p => {
    p.pdfGate = { allowed: true, diagnostic: true }; }],
  ['pdfGate some', p => { delete p.pdfGate; }],
];
for (const [name, mutate] of attacks) {
  const project = baseProject(); mutate(project);
  assert.equal(exportedPdfReady(project, pdf), false, name);
}
// Bytes trocados mesmo tamanho/cabeçalho não herdam o gate.
const swapped = new TextEncoder().encode('%PDF-1.7 closure adversaria!');
assert.equal(swapped.length, pdf.length);
assert.equal(exportedPdfReady(baseProject(), swapped), false,
  'PDF trocado não herda Pronto');
assert.equal(exportedPdfReady(baseProject(), new Uint8Array()), false);
assert.equal(exportedPdfReady(baseProject(), null), false);
assert.equal(exportedPdfReady({}, pdf), false);

// Trava estrutural: UI subordinada e última porta revalidando.
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const gate = await readFile(new URL('../assets/gate.js', import.meta.url), 'utf8');
assert.match(basico,
  /completion\.complete && exportedPdfReady\(project, pdfBytes\) \? 'Pronto!'/);
const readyFn = gate.slice(gate.indexOf('export function exportedPdfReady'));
assert.match(readyFn, /assertProjectExportAllowed/,
  'última porta revalida o estado semântico atual');
assert.match(readyFn, /assertExportedPdfGate/,
  'última porta revalida o artefato físico');
assert.match(readyFn, /catch \{ return false; \}/,
  'exceção na última porta nunca vira Pronto');
console.log('closure-adversarial-pronto-357 OK');
