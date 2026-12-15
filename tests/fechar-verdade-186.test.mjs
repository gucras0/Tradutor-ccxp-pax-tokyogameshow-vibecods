import assert from 'node:assert/strict';
import { assertProjectExportAllowed, gateParts } from '../assets/gate.js';
import { magicGate } from '../assets/magic-gate.js';
import { exportDocument } from '../assets/exportar.js';
import { mergeCheckpointRecords, completenessDecision } from '../assets/ocr-rota.js';
import { finalizeLocalProject } from '../assets/basico.js';
import { buildEvidence } from '../assets/evidence.js';

const en = 'Hello world. The blue door is open.';
const gn = 'Maitei mundora. Pe rokẽ hovy ojepe\'a.';
const part = translation => ({ source: en, translation, targetLanguage: 'guarani' });

// F2: NEUTRA/ACEITA velha sem hash não amarra texto novo em inglês.
for (const verdict of ['ACEITA', 'NEUTRA']) {
  assert.throws(() => assertProjectExportAllowed({
    parts: [part(en)], targetLanguage: 'guarani', verifyFix: { ok: true },
    gateRecords: [{ index: 1, verdict, reasons: [] }],
  }), /suspeita|gate/i, `${verdict} velha não pode liberar inglês atual`);
  assert.equal(magicGate({
    parts: [part(en)], targetLanguage: 'guarani', verifyFix: { ok: true },
    gateRecords: [{ index: 1, verdict, reasons: [] }],
  }).allowed, false, `magic-gate ${verdict} velha`);
}
// NEUTRA com hash do texto atual continua valendo (declaração amarrada).
const [rec] = gateParts([{ source: '123', translation: '123' }], { targetLanguage: 'guarani' });
assert.equal(rec.verdict, 'NEUTRA');
assert.ok(rec.textHash, 'registro carrega hash do texto avaliado');
assert.doesNotThrow(() => assertProjectExportAllowed({
  parts: [{ source: '123', translation: '123' }], targetLanguage: 'guarani',
  verifyFix: { ok: true }, gateRecords: [rec],
}));

// F2: exportDocument direto reavalia o texto do documento.
const doc = { title: 'x', totalParts: 1, verifyFix: { ok: true },
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  parts: [part(en)], targetLanguage: 'guarani',
  pages: [{ number: 1, blocks: [{ type: 'paragraph', text: en }] }] };
assert.throws(() => exportDocument(doc, 'txt'), /suspeita|gate/i);

// F3: rota local SUSPEITA não completa nem some da lista.
const project = { targetLanguage: 'guarani', parts: [part(en)] };
finalizeLocalProject({ gateParts, qaTranslation: () => ({ ok: false, issues: ['resíduo em inglês'], report: 'resíduo' }) }, project, { language: 'guarani' });
assert.deepEqual(project.suspectParts, [1]);
assert.deepEqual(project.pendingRepair, [1]);
assert.equal(project.verifyFix.ok, false);
assert.equal(completenessDecision({ parts: project.parts, totalParts: 1,
  pendingRepair: project.pendingRepair, suspectParts: project.suspectParts }).complete, false);

// F3: merge igual — registro novo manda; stale não apaga suspeita nova,
// e reparo aceito novo não ressuscita suspeita velha.
const base = { parts: [gn], totalParts: 1, readyParts: 1 };
const stale = { ...base, savedAt: 1000, pendingRepair: [], suspectParts: [] };
const novo = { ...base, savedAt: 2000, pendingRepair: [1], suspectParts: [1] };
assert.deepEqual(mergeCheckpointRecords(stale, novo).suspectParts, [1]);
assert.deepEqual(mergeCheckpointRecords(novo, stale).suspectParts, [1], 'stale incoming não apaga');
const aceito = { ...base, savedAt: 3000, pendingRepair: [], suspectParts: [] };
assert.deepEqual(mergeCheckpointRecords(novo, aceito).suspectParts, [], 'aceito novo limpa');
// Sem carimbo de tempo: união segura, suspeita nunca some em silêncio.
assert.deepEqual(mergeCheckpointRecords(
  { ...base, suspectParts: [1] }, { ...base, suspectParts: [] }).suspectParts, [1]);

// F6: evidência calcula hash local sem carregar texto/chave.
const ev = buildEvidence({ source: en, translation: gn, targetLanguage: 'guarani', engine: 'local' });
assert.ok(ev.sourceHash && ev.translationHash && ev.sourceHash !== ev.translationHash);
assert.ok(!JSON.stringify(ev).includes(en));

console.log('fechar-verdade-186 ok');
