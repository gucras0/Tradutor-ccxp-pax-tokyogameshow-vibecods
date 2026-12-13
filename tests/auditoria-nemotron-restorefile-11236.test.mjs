// Nemotron restoreFile: arquivo ruim lançando em fileFromRecord
// derrubava boot inteiro (training/form/paintRetomar) e a chave
// entrava em persistedFiles antes do sucesso.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { restoreOneFile } from '../assets/ocr-rota.js';

const make = rec => {
  if (rec.name === 'ruim.pdf') throw new Error('bytes ruins');
  return rec.data ? { name: rec.name } : null;
};
const load = async key => key === 'ausente' ? null : new Blob(['x']);
const errors = [];
const onError = e => errors.push(e.message);
const persisted = new Set();
const out = [];
for (const rec of [
  { name: 'bom1.pdf', key: 'k1' },
  { name: 'ruim.pdf', key: 'k2' },
  { name: 'sumiu.pdf', key: 'ausente' },
  { name: 'bom2.pdf', data: new Blob(['y']) },
]) {
  const r = await restoreOneFile(rec, load, make, onError);
  if (r.key) persisted.add(r.key);
  if (r.file) out.push(r.file.name);
}
assert.deepEqual(out, ['bom1.pdf', 'bom2.pdf']); // ruim isolado, resto entra
assert.deepEqual([...persisted], ['k1']); // chave só após sucesso
assert.deepEqual(errors, ['bytes ruins']); // erro visível, não engolido
assert.deepEqual(await restoreOneFile(null, load, make, onError), { file: null, key: null });
assert.deepEqual(await restoreOneFile({ name: 'x.pdf' }, load, make, onError), { file: null, key: null });
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(src, /restoreOneFile\(rec/);
assert.match(src, /restore-file-falhou/);
assert.doesNotMatch(src, /persistedFiles\.add\(rec\.key\);\s*return fileFromRecord/);
console.log('ok auditoria-nemotron-restorefile-11236');
