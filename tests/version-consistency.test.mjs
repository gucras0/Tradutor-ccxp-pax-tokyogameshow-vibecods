// Consistência de versão (labs65): a Grok apontou labs44 × labs64 e
// propôs voltar pra labs44. Conferido no código, os imports já estavam
// todos em labs64 (raw antigo na leitura dela); quem divergia era a
// documentação de estado atual declarando labs44. Este teste trava as
// duas frentes: nenhum ?v=labsN divergente no código e nenhum doc de
// estado atual declarando build diferente do index. Entradas
// históricas (diário/CHANGELOG/roadmap antigo) ficam como estão —
// só as declarações de estado atual entram na trava.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const index = readFileSync('index.html', 'utf8');
const m = index.match(/\?v=(labs\d+)/);
assert.ok(m, 'index sem ?v=labsN');
const v = m[1];

// 1) código: todo ?v=labsN em assets/*.js e *.html da raiz é o do index
for (const dir of ['assets', '.']) {
  for (const f of readdirSync(dir)) {
    if (!/\.(js|html)$/.test(f)) continue;
    const text = readFileSync(dir + '/' + f, 'utf8');
    for (const x of text.matchAll(/\?v=(labs\d+)/g))
      assert.equal(x[1], v, `${dir}/${f} cita ${x[1]}, index é ${v}`);
  }
}

// 2) estado atual declarado = build do index (pt/en; histórico fora)
const declared = [
  ['README.md', /build interno `?(labs\d+)`?\)/g],
  ['README.en.md', /internal build `?(labs\d+)`?\)/g],
  ['docs/README.md', /build interno `(labs\d+)`/g],
  ['docs/especificacao.md', /build interno `(labs\d+)`/g],
  ['docs/API.md', /build interno `(labs\d+)`/g],
  ['docs/AUDITORIA.md', /build interno `(labs\d+)`/g],
  ['docs/diario-de-desenvolvimento.md', /(?:hoje build interno|today internal build) `(labs\d+)`/g],
  ['desktop/README.md', /(?:site build interno|site internal build) `(labs\d+)`/g],
];
for (const [file, re] of declared) {
  const text = readFileSync(file, 'utf8');
  const hits = [...text.matchAll(re)].map(x => x[1]);
  assert.ok(hits.length, `${file} sem declaração de build atual`);
  for (const h of hits) assert.equal(h, v, `${file} declara ${h}, index é ${v}`);
}

// 3) roadmap declara o build atual no topo
const roadmap = readFileSync('docs/ROADMAP.md', 'utf8');
assert.ok(roadmap.includes(`## Build atual (08/12/2026, ${v})`) || roadmap.match(new RegExp(`## Build atual \\([^)]*, ${v}\\)`)),
  'roadmap sem build atual no topo');

console.log(`versão única ${v}: código e docs de estado atual consistentes`);
