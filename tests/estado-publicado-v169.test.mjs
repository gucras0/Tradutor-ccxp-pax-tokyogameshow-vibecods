import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('estado atual: v1.2.170 local, publicada v1.2.169 CI #405 Pages #2027 mesmo commit status NAO LIDO', () => {
  for (const p of ['README.md', 'swarm.html', 'forja.html', 'campo/STATUS.md']) {
    const s = read(p);
    assert.doesNotMatch(s, /v1\.2\.169 local preparada/, p);
    assert.match(s, /1\.2\.170 local/, p);
    assert.match(s, /publicada v1\.2\.169/, p);
    assert.match(s, /CI #405 e Pages #2027 mesmo commit, status final NÃO LIDO/, p);
    assert.match(s, /Pages #2027 mesmo commit/, p);
  }
});
