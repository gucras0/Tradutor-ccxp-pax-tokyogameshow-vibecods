import assert from 'node:assert/strict';
import { opfsCheckpoint, opfsClear, mergeRestoreMeta,
  finalizeLocalProject, consolidateAudit } from '../assets/basico.js';
import { gateParts } from '../assets/gate.js';

// LIC-187 F7: Modo Missão não grava OPFS; apagar guardado limpa OPFS.
let wrote = 0, removed = [];
const fakeNav = { storage: { getDirectory: async () => ({
  getFileHandle: async () => ({ createWritable: async () => ({
    write: async () => { wrote++; }, close: async () => {} }) }),
  removeEntry: async name => { removed.push(name); },
}) } };
assert.equal(await opfsCheckpoint(['texto'], fakeNav, { mission: true }), false,
  'Missão: OPFS não pode gravar texto traduzido em disco');
assert.equal(wrote, 0, 'Missão: zero escrita OPFS');
assert.equal(await opfsCheckpoint(['texto'], fakeNav), true, 'sem Missão grava');
assert.equal(wrote, 1);
assert.equal(await opfsClear(fakeNav), true, 'apagar limpa OPFS');
assert.deepEqual(removed, ['tradutor-checkpoint.json']);
assert.equal(await opfsClear(null), false, 'sem OPFS não finge limpeza');

// LIC-187 F7: restaurar a mesma Cópia 2× não dobra usageUnknown/tempo.
const meta = { usageUnknown: 3, timeHistory: [{ ms: 100 }, { ms: 200 }] };
const once = mergeRestoreMeta({}, meta);
const twice = mergeRestoreMeta(once, meta);
assert.equal(twice.usageUnknown, 3, 'usageUnknown não dobra no restore repetido');
assert.equal(twice.timeHistory.length, 2, 'timeHistory não dobra');
const other = mergeRestoreMeta(once, { usageUnknown: 5, timeHistory: [{ ms: 300 }] });
assert.equal(other.usageUnknown, 5, 'máximo vence, nunca soma cega');
assert.equal(other.timeHistory.length, 3, 'amostra nova entra');

// LIC-187 F6: evidência da rota local ganha QA/gate e consumidor.
const en = 'Hello world. The blue door is open.';
const gn = "Maitei mundora. Pe rokẽ hovy ojepe'a.";
const api = {
  qaTranslation: part => part.translation === en
    ? { ok: false, issues: ['cópia do original'], report: 'cópia' }
    : { ok: true, issues: [], report: '' },
  gateParts,
};
const project = { targetLanguage: 'guarani', glossary: [], parts: [
  { source: en, translation: gn, targetLanguage: 'guarani',
    translationEngine: 'neural', translationModel: 'nllb' },
  { source: en, translation: en, targetLanguage: 'guarani',
    translationEngine: 'neural', translationModel: 'nllb' },
] };
finalizeLocalProject(api, project, { language: 'guarani' });
assert.equal(project.parts[0].evidence?.gateVerdict, 'ACEITA',
  'evidência carrega veredito do gate, não null');
assert.equal(project.parts[0].evidence?.qa?.ok, true, 'evidência carrega QA');
assert.equal(project.parts[0].evidence?.swarmVerdict, null,
  'Swarm não ligado segue null honesto');
assert.equal(project.parts[1].evidence?.status, 'suspect');
assert.ok(project.parts[1].evidence?.reasons?.length, 'suspeita nomeia motivo');
const audit = consolidateAudit([project]);
assert.equal(audit.metrics.evidenceOk, 1, 'auditoria consome evidência ok');
assert.equal(audit.metrics.evidenceSuspect, 1, 'auditoria consome suspeita');
console.log('pode-fazer-187 ok');
