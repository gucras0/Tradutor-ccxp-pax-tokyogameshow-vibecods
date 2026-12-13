// Nemotron restore/boot: snap corrompido (tipos errados) lançava em
// progressSnapshot/cleanForm antes de collectCheckpoints — boot caía
// no catch e o checkpoint bom nem entrava na RAM/Retomar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { restoreSnapshot, mergeSavedParts } from '../assets/basico.js';

// corrompido não lança: vira snap limpo vazio ou null, nunca exceção
for (const bad of [
  { v: 2, done: 'x', books: 42, training: {}, form: { chosenCodes: 'abc' } },
  { v: 1, done: [null, 7], books: [null], parts: 'abc' },
  { v: 2, parts: { job: 'texto solto', outro: ['ok', 5, null] } },
]) {
  const snap = restoreSnapshot(bad);
  assert.ok(snap === null || typeof snap === 'object');
  if (snap) {
    assert.ok(Array.isArray(snap.done) && Array.isArray(snap.books));
    for (const v of Object.values(snap.parts || {})) assert.ok(Array.isArray(v));
  }
}
// parts não-array não contamina merge (char a char) nem some a boa
const snap = restoreSnapshot({ v: 2, parts: { job: 'abc', outro: ['pronta'] } });
assert.deepEqual(snap.parts.outro, ['pronta']);
assert.ok(!snap.parts.job || Array.isArray(snap.parts.job));
// merge legado->checkpoint é por índice, sem duplicar/anexar
assert.deepEqual(mergeSavedParts(['a'], ['a', 'b']), ['a', 'b']);
assert.equal(mergeSavedParts(['a', 'b'], ['a']).length, 2);
// boot: catch existe e running reseta no finally com paintRetomar
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(src, /Não consegui restaurar o guardado/);
assert.match(src, /running = false, resumeMode = false[\s\S]{0,300}paintRetomar\(\)/);
console.log('ok auditoria-nemotron-restore-boot-11235');
