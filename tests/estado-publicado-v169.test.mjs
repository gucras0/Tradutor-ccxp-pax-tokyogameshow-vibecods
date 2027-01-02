import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('estado atual: v1.2.175 local, publicada v1.2.174 CI417 Pages2039 conclusão não lida', () => {
  for (const p of ['README.md', 'swarm.html', 'forja.html', 'campo/STATUS.md']) {
    const s = read(p);
    assert.doesNotMatch(s, /v1\.2\.170 local preparada/, p);
    assert.match(s, /1\.2\.175 local/, p);
    assert.match(s, /publicada v1\.2\.174/, p);
    assert.match(s, /CI #417 e Pages #2039 conclusão NÃO LIDA/, p);
    assert.match(s, /publicada v1\.2\.174 1b01eab/, p);
  }
});
