import assert from 'node:assert/strict';
import { applyPreTranslations } from '../assets/diagrama.js';
import { consolidateAudit } from '../assets/basico.js';

// LIC-242 (campo ZIP traduzidos23, Retomar v1.1.280): parte retomada
// do checkpoint saía evidenceSuspect=1 e holes=5 (despacho/
// respondedor/usage/checkpoint/exportacao) mesmo com gateComplete=1,
// verifyFixOk=1, attempted=0 e calls=0 — Retomar sem regasto provado,
// mas a evidência perdia a procedência: applyPreTranslations não
// marcava resumed/saved, evidenceForProject ignorava o motor do
// projeto e checkpointSaved/exportedAt nunca eram marcados em
// produção. Usage segue buraco honesto (sem usage do provedor,
// NÃO MEDIDO); o resto tem prova localizada.
const project = {
  targetLanguage: 'guarani', sourceLanguage: 'inglês',
  translationEngine: 'llm',
  pages: [{ text: 'Hello world. The blue door is open.' }],
  parts: [{ start: 1, end: 1,
    source: 'Hello world. The blue door is open.', translation: '' }],
  gateRecords: [{ verdict: 'ACEITA', reasons: [] }],
  gateComplete: { complete: true }, verifyFix: { ok: true },
  suspectParts: [], pendingRepair: [], negativeMemory: [],
  metrics: { attempted: 0, firstPassOk: 0, repairCalls: 0, wallMs: 248,
    parts: 1, criticalParts: 0, narrativeParts: 0, noteTerms: [],
    hedges: 0, keyStats: [{ provider: 'gemini', calls: 0 }] },
};
applyPreTranslations(project,
  ["Maitei mundora. Pe oꞌãverã hovy ojejuhu ojepe'a."]);
assert.equal(project.parts[0].resumed, true, 'retomada marcada');
assert.equal(project.parts[0].saved, true, 'guardada marcada');

const audit = consolidateAudit([project],
  { exportedAt: '2026-12-15T11:44:06.317Z' });
assert.equal(audit.metrics.evidenceOk, 1, 'evidência ok no Retomar');
assert.equal(audit.metrics.evidenceSuspect, 0);
assert.deepEqual(audit.metrics.evidenceHoleStages, ['usage'],
  'só usage segue buraco honesto, sem inventar medição');
assert.equal(audit.metrics.partStates.exportada, 1);
console.log('consolidado-242 ok');
