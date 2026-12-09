// 1.1.66: defeito achado pela máquina de treino — id copySnippet
// duplicado em agpl.html/licenca.html (segundo botão morto, primeiro
// com dois handlers). Segundo vira copySnippetRodape com handler próprio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const nome of ['agpl.html', 'licenca.html', 'conformidade-agpl.html']) {
  const html = readFileSync(nome, 'utf8');
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual([...new Set(dup)], [], nome + ' com id duplicado: ' + dup);
}
for (const nome of ['agpl.html', 'licenca.html']) {
  const html = readFileSync(nome, 'utf8');
  assert.equal((html.match(/id="copySnippet"/g) || []).length, 1, nome + ' copySnippet único');
  assert.equal((html.match(/id="copySnippetRodape"/g) || []).length, 1, nome + ' copySnippetRodape único');
  assert.ok(html.includes('getElementById("copySnippet")'), nome + ' handler do snippet fonte');
  assert.ok(html.includes("on('copySnippetRodape'"), nome + ' handler do snippet rodapé');
  assert.ok(!html.includes("on('copySnippet',"), nome + ' handler duplicado no primeiro botão');
}
assert.equal(readFileSync('agpl.html', 'utf8'), readFileSync('licenca.html', 'utf8'), 'agpl e licenca idênticas');
console.log('1.1.66 copySnippet: sem id duplicado, os dois botões com handler próprio');
