// Campo 13/12/2026 19:44: módulo não carregou porque
// assets/hash.js existia só local (untracked, nunca publicado) e
// basico.js/api.js importam ./hash.js — 404 no Pages derrubava o
// import dinâmico inteiro. Localmente o arquivo existia, então a
// suíte local não via; no checkout do CI (só arquivos versionados)
// este teste barra import para arquivo fora do repositório.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
const refs = new Set();
const scan = (file) => {
  const t = readFileSync(file, 'utf8');
  for (const m of t.matchAll(/(?:from\s+|import\(|import\s+)['"](\.[^'"]+)['"]/g)) {
    const spec = m[1].split('?')[0];
    if (!/\.(js|json|tsv|css)$/.test(spec)) continue;
    refs.add(normalize(join(dirname(file), spec)));
  }
};
for (const f of readdirSync('assets').filter(f => f.endsWith('.js'))) scan('assets/' + f);
scan('index.html');
const sw = readFileSync('sw.js', 'utf8');
const mods = /const MODULES = \[(.*?)\];/s.exec(sw)[1];
for (const m of mods.matchAll(/'([^']+)'/g)) refs.add(`assets/${m[1]}.js`);
const faltando = [...refs].filter(r => !existsSync(r));
assert.deepEqual(faltando, [], 'import para arquivo fora do repo: ' + faltando.join(', '));
assert.ok(refs.has('assets/hash.js'), 'hash.js auditado');
console.log(`imports-existem-11245 ok (${refs.size} referências)`);
