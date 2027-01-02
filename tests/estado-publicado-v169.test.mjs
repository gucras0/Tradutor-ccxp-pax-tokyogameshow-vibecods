import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('estado atual: v1.2.174 local, publicada v1.2.173 CI415 conclusão não lida Pages2037 verde', () => {
  for (const p of ['README.md', 'swarm.html', 'forja.html', 'campo/STATUS.md']) {
    const s = read(p);
    assert.doesNotMatch(s, /v1\.2\.170 local preparada/, p);
    assert.match(s, /1\.2\.174 local/, p);
    assert.match(s, /publicada v1\.2\.173/, p);
    assert.match(s, /CI #415 conclusão NÃO LIDA, Pages #2037 verde no mesmo commit/, p);
    assert.match(s, /publicada v1\.2\.173 1f82d73/, p);
  }
});
