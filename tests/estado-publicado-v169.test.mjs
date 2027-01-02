import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('estado atual: v1.2.173 local, publicada v1.2.170 Actions\/Pages mesmo commit CI409 vermelho Pages2031 verde', () => {
  for (const p of ['README.md', 'swarm.html', 'forja.html', 'campo/STATUS.md']) {
    const s = read(p);
    assert.doesNotMatch(s, /v1\.2\.170 local preparada/, p);
    assert.match(s, /1\.2\.173 local/, p);
    assert.match(s, /publicada v1\.2\.172/, p);
    assert.match(s, /Actions\/Pages mesmo commit status final NÃO LIDO/, p);
    assert.match(s, /publicada v1\.2\.172 609f99f/, p);
  }
});
