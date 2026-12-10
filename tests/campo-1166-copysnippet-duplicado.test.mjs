// 1.1.66 defeito copySnippet duplicado; 1.1.73 paginas reconstruidas
// removidas. O que fica: nenhum id duplicado nas paginas AGPL e
// agpl.html == licenca.html.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
for (const nome of ['agpl.html', 'licenca.html', 'conformidade-agpl.html']) {
  const html = readFileSync(nome, 'utf8');
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual([...new Set(dup)], [], nome + ' com id duplicado: ' + dup);
}
assert.equal(readFileSync('agpl.html', 'utf8'), readFileSync('licenca.html', 'utf8'));
console.log('sem id duplicado nas paginas AGPL: ok');
