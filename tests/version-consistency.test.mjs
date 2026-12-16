// Consistência de versão — fechamento 1.1 final (08/12/2026, decisão do
// Gustavo: "fechamos o produto"). Nenhum ?v= divergente no código, nenhum
// doc de estado atual declarando desenvolvimento/build interno, README nas
// 37 línguas declarando 1.1 final. Histórico (diário/CHANGELOG antigo) fica.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const V=JSON.parse(readFileSync('package.json','utf8')).version;assert.ok(index.includes('?v='+V), 'index sem ?v='+V);
assert.ok(index.includes('v'+V), 'index sem declaração v'+V);
for (const dir of ['assets', '.']) {
  for (const f of readdirSync(dir)) {
    if (!/\.(js|html)$/.test(f)) continue;
    const text = readFileSync(dir + '/' + f, 'utf8');
    for (const x of text.matchAll(/\?v=([0-9][A-Za-z0-9.]*)/g))
      assert.equal(x[1], V, `${dir}/${f} cita ?v=${x[1]}`);
  }
}
for (const f of readdirSync('.').filter(f => /^README(\..+)?\.md$/.test(f))) {
  const text = readFileSync(f, 'utf8');
  assert.ok(text.includes('1.1'), `${f} sem 1.1`);
  assert.ok(!/labs\d+/.test(text), `${f} ainda cita build interno`);
}
for (const f of ['docs/README.md','docs/especificacao.md','docs/API.md','docs/AUDITORIA.md','desktop/README.md','docs/ROADMAP.md','CHANGELOG.md']) {
  const text = readFileSync(f, 'utf8');
  assert.ok(text.includes('1.1 final') || text.includes('1.1 Final'), `${f} sem 1.1 final`);
}
console.log('versão '+V+': código, READMEs 37 e docs consistentes');
