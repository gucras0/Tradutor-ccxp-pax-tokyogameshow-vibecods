import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  checkpointMetaFields,
  mergeCheckpointMetaFields,
  mergeSuspectParts,
  resumeStateDecision,
  completenessDecision,
  checkpointMetaFor,
} from '../assets/ocr-rota.js';

// Lacunas pós-reparo 17/74×76: a meta separada não pode sumir ao
// reconstruir em memória (gravação, restaurar Cópia e boot), a
// suspeita de marcador não pode ser apagada pela suspeita de cópia,
// marcador duplicado vira suspeita pontual e
// cobertura conhecida que regride não some em silêncio.
const saved = [
  '<!-- página 1 --> um\n<!-- página 2 --> dois',
  '<!-- página 3 --> três\n<!-- página 4 --> quatro',
];
const info = { parts: 2, pages: 4 };
const old = {
  totalParts: 4, totalPages: 8, readyParts: 2, readyPages: 4,
  coveragePages: 4, markerPages: 4,
  readyPagesUnit: 'coverage+markers-separated', usageReconciledTokens: 123,
};

assert.deepEqual(checkpointMetaFields(old), {
  sourceLanguage: '', targetLanguage: '', translationEngine: '', runtimeLocal: '', nGpuLayers: null,
  totalParts: 4, totalPages: 8, readyParts: 2, readyPages: 4,
  coveragePages: 4, markerPages: 4,
  readyPagesUnit: 'coverage+markers-separated', usageReconciledTokens: 123,
}, 'snapshot em memória preserva cobertura/marcadores/unidade');

assert.deepEqual(mergeCheckpointMetaFields({ parts: saved, info, old, incoming: {} }), {
  sourceLanguage: '', targetLanguage: '', translationEngine: '', runtimeLocal: '', nGpuLayers: null,
  totalParts: 4, totalPages: 8, readyParts: 2, readyPages: 4,
  coveragePages: 4, markerPages: 4,
  readyPagesUnit: 'coverage+markers-separated', usageReconciledTokens: 123,
}, 'restaurar/boot sem meta nova não apaga a meta conhecida');

const legacy = mergeCheckpointMetaFields({
  parts: saved, info,
  old: { totalParts: 4, totalPages: 8, readyParts: 2, readyPages: 4 },
  incoming: {},
});
assert.equal(legacy.coveragePages, null, 'legado continua sem cobertura inventada');
assert.equal(legacy.markerPages, 4);
assert.equal(legacy.readyPagesUnit, 'legacy-unknown');

assert.deepEqual(mergeSuspectParts([2, 7], [3, 7], 8), [2, 3, 7],
  'suspeita de marcador sobrevive à lista de cópias idênticas');

const projectParts = [
  { start: 1, end: 2 }, { start: 3, end: 4 },
  { start: 5, end: 6 }, { start: 7, end: 8 },
];
let plan = resumeStateDecision({
  saved: [
    '<!-- página 1 --> um\n<!-- página 1 --> duplicado',
    '<!-- página 3 --> três\n<!-- página 4 --> quatro',
    '<!-- página 5 --> cinco\n<!-- página 6 --> seis',
    '<!-- página 7 --> sete\n<!-- página 8 --> oito',
  ],
  totalParts: 4, totalPages: 8,
  expectedReadyParts: 4, expectedReadyPages: 8, projectParts,
});
assert.equal(plan.blocked, false, 'marcador duplicado não trava o livro inteiro');
assert.equal(plan.onlyRepair, true);
assert.deepEqual(plan.suspectParts, [1], 'duplicado dentro da cobertura vira suspeita');
assert.equal(plan.pageDivergence?.duplicateMarkers, 1);
assert.equal(completenessDecision({
  saved: plan.suspectParts.length ? saved.concat(saved) : saved,
  totalParts: 4, suspectParts: plan.suspectParts,
}).complete, false, 'cobertura completa com suspeita não declara completo');

const regressed = checkpointMetaFor({
  parts: saved.slice(0, 1),
  info: { parts: 1, pages: 2 },
  project: { parts: projectParts, pages: Array.from({ length: 8 }) },
  old,
});
assert.equal(regressed.coveragePages, 4, 'cobertura conhecida não regride em silêncio');
assert.equal(regressed.coverageRegression, 2, 'regressão fica registrada');
assert.equal(regressed.readyPages, 4);

const basico = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /savedCheckpointMeta\.set\(jobKey,\{[\s\S]{0,500}\.\.\.checkpointMetaFields\(merged\)/,
  'writeCheckpointRecords preserva meta separada em memória');
assert.match(basico, /mergeCheckpointMetaFields\(\{parts,info,old,incoming:bm\}\)/,
  'restaurar Cópia preserva meta separada');
assert.match(basico, /mergeCheckpointMetaFields\(\{parts,info,old,incoming:\{\}\}\)/,
  'boot com snapshot preserva meta separada');

const api = fs.readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /reconcileSuspectParts\(project, options\); \/\/ LIC-162, inclui marcador/,
  'api deriva suspeita do texto atual incluindo falta de marcador, sem merge eterno');

console.log('checkpoint lacunas 1.1.244 ok');
