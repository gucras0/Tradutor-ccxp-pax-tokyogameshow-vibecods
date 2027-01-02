import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('estado atual: v1.2.169 local, publicada v1.2.168 CI #403, Pages a conferir', () => {
  for (const p of ['README.md', 'swarm.html', 'forja.html', 'campo/STATUS.md']) {
    const s = read(p);
    assert.doesNotMatch(s, /publicada segue v1\.2\.167|v1\.2\.168 local|1\.2\.168 local/, p);
    assert.match(s, /1\.2\.169 local/, p);
    assert.match(s, /publicada v?1\.2\.168|publicada 1\.2\.168|Publicada v1\.2\.168/, p);
    assert.match(s, /CI #403 sucesso/, p);
    assert.match(s, /Pages mesmo commit a conferir/, p);
  }
});
