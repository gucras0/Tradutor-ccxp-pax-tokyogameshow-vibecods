// Google 22: rotulos LibreJS — todo assets/*.js na tabela
// jslicense-labels1 e link rel=jslicense na pagina principal.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const page = readFileSync(new URL('licencas-js.html', root), 'utf8');
assert.ok(page.includes('id="jslicense-labels1"'));
for (const f of readdirSync(new URL('assets/', root))
    .filter(n => n.endsWith('.js')))
  assert.ok(page.includes(`assets/${f}`), `fora da tabela: ${f}`);
assert.ok(page.includes('sw.js'));
assert.ok(page.includes('AGPL-3.0'));
const main = readFileSync(new URL('index.html', root), 'utf8');
assert.ok(main.includes('rel="jslicense"'), 'sem link jslicense');
console.log('librejs google22 ok');
