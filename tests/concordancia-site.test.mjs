import assert from 'node:assert';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
const tipos=readFileSync(new URL('../assets/tipos.js',import.meta.url),'utf8');
const api=readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
const layout=readFileSync(new URL('../assets/layout.js',import.meta.url),'utf8');
// Nenhum plural preguiçoso "(s)" nas mensagens para a pessoa.
for(const [nome,texto] of [['app',app],['tipos',tipos],['api',api],['layout',layout]])
  assert.ok(!/(página|capítulo|fala|referência|coluna|título|núcleo)\(s\)/.test(texto),nome+' sem (s)');
// Concordância de número/gênero nas mensagens dinâmicas.
assert.ok(app.includes("'Mangá pronto':'Quadrinhos prontos'"));
assert.ok(app.includes("plural(degraded,'página degradou','páginas degradaram')"));
assert.ok(app.includes("plural(items.length,'referência importada','referências importadas')"));
assert.ok(api.includes("short === 1 ? 'curta' : 'curtas'"));
// Voz do manifesto nas cenas, sem tocar no manifesto.
assert.ok(app.includes('Quem impõe uma língua só fecha a escola'));
assert.ok(app.includes('sem pedir licença à metrópole'));
assert.ok(app.includes('apartamento de classe média'));
assert.ok(!app.includes('apartamento classe média'));
console.log('concordancia-site.test.mjs OK');
