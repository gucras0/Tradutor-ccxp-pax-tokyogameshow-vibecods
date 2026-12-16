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
// Campo 16/12/2026 ticket #127: arquivo existia, mas o export nomeado
// não — api.js (frente v1.1.327) importava alignSegmentsToOcrBlocks de
// layout.js ainda v1.1.326 no snapshot publicado; o módulo inteiro
// morria no aparelho. Arquivo existir não basta: todo import nomeado
// entre assets precisa ter export correspondente na mesma árvore.
const exportsDe = new Map();
for (const f of readdirSync('assets').filter(f => f.endsWith('.js'))) {
  const t = readFileSync('assets/' + f, 'utf8');
  const s = new Set();
  for (const m of t.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) s.add(m[1]);
  for (const m of t.matchAll(/export\s*\{([^}]+)\}/g))
    for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop().trim(); if (n) s.add(n); }
  if (/export\s+default/.test(t)) s.add('default');
  exportsDe.set('assets/' + f, s);
}
const semExport = [];
for (const f of readdirSync('assets').filter(f => f.endsWith('.js'))) {
  const t = readFileSync('assets/' + f, 'utf8');
  for (const m of t.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const alvo = normalize(join('assets', m[2].split('?')[0]));
    if (!exportsDe.has(alvo)) continue;
    for (const part of m[1].split(',')) {
      const nome = part.trim().split(/\s+as\s+/)[0].trim();
      if (nome && !exportsDe.get(alvo).has(nome)) semExport.push(`${f} importa ${nome} de ${alvo} sem export`);
    }
  }
}
assert.deepEqual(semExport, [], semExport.join('; '));
assert.ok(exportsDe.get('assets/layout.js').has('alignSegmentsToOcrBlocks'), 'alignSegmentsToOcrBlocks exportado (ticket #127)');
console.log(`imports-existem-11245 ok (${refs.size} referências, exports nomeados conferidos)`);
