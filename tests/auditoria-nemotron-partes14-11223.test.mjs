// Nemotron partes 1-4: mergeCheckpointRecords somava usageUnknown
// cumulativo (existing+incoming derivados do mesmo meta) e concatenava
// timeHistory duplicado a cada gravação: 2->4->8->16 sem chamada nova.
import assert from 'node:assert/strict';
import { mergeCheckpointRecords } from '../assets/ocr-rota.js';
let r = { jobKey:'j', parts:['a'], usageUnknown:2,
  timeHistory:[{provider:'gemini',model:'m',jobHash:'h',msPerPart:1000}] };
for (let i=0;i<3;i++) r = mergeCheckpointRecords(r, { ...r });
assert.equal(r.usageUnknown, 2, 'usageUnknown cumulativo não dobra no merge');
assert.equal(r.timeHistory.length, 1, 'timeHistory não duplica no merge');
// incoming com contagem maior (chamada nova de verdade) manda:
const r2 = mergeCheckpointRecords(r, { ...r, usageUnknown:3,
  timeHistory:[...r.timeHistory,{provider:'gemini',model:'m',jobHash:'h',msPerPart:2000}] });
assert.equal(r2.usageUnknown, 3);
assert.equal(r2.timeHistory.length, 2);
console.log('auditoria-nemotron-partes14-11223 ok');
import { readFileSync } from 'node:fs';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /serviceWorker\.register[\s\S]{0,400}logError\('offline \(service worker\)/, 'falha SW visível no log');
