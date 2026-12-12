// Nemotron checkpoint RAM-first: saver que pula por outra aba ativa
// resolvia como sucesso (onProgress logava checkpoint, sem incerta).
// E writeCheckpointRecords mexia na RAM no get.onsuccess, antes do
// tx.oncomplete confirmar — abort deixava RAM à frente do disco.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkpointSaverDecision } from '../assets/basico.js';

assert.equal(checkpointSaverDecision({ missionOn: false, currentJobKey: 'j', otherTab: true }), 'outra-aba');
assert.equal(checkpointSaverDecision({ missionOn: true, currentJobKey: 'j', otherTab: true }), 'missao');
assert.equal(checkpointSaverDecision({ missionOn: false, currentJobKey: '', otherTab: false }), 'sem-job');
assert.equal(checkpointSaverDecision({ missionOn: false, currentJobKey: 'j', otherTab: false }), 'gravar');

const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// outra aba: rejeita (incerta), nunca resolve fingindo checkpoint
assert.match(src, /checkpointSaverDecision\(\{missionOn,currentJobKey,otherTab:otherTabActive\(\)\}\)/);
assert.match(src, /d==='outra-aba'[\s\S]{0,200}throw Object\.assign\(new Error/);
// RAM do merge só entra no tx.oncomplete, não no get.onsuccess
const write = src.slice(src.indexOf('const writeCheckpointRecords'), src.indexOf('const deleteCheckpoints'));
assert.ok(write.indexOf('savedParts.set(jobKey,merged.parts') > write.indexOf('tx.oncomplete'),
  'savedParts.set depois do tx.oncomplete');
console.log('ok auditoria-nemotron-checkpoint-11233');
