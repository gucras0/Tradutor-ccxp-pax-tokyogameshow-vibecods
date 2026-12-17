// 1.1.76: pagina AGPL reconstruida de HTML truncado foi REMOVIDA e
// substituida por pagina minima verificada (decisao do Gustavo:
// reconstrucao nao fica no produto). Painel de conformidade, que
// chegou inteiro, fica.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const licenca = readFileSync('licenca.html', 'utf8');
const painel = readFileSync('conformidade-agpl.html', 'utf8');
const index = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
assert.equal(readFileSync('agpl.html','utf8'), licenca, 'agpl e licenca identicas');
for (const [nome, html] of [['licenca', licenca], ['conformidade', painel]]) {
  assert.ok(html.includes('AGPL permite vender'), nome + ' sem esclarecimento');
  assert.ok(html.includes('não vender é decisão nossa, não cláusula'), nome + ' sem decisão');
  assert.ok(!html.includes('cdn.jsdelivr.net'), nome + ' com CDN externa');
  assert.ok(html.includes('Content-Security-Policy'), nome + ' sem CSP');
  assert.ok(html.trimEnd().endsWith('</html>'), nome + ' truncada');
}
assert.ok(licenca.includes('/tree/main'), 'fonte correspondente atual');
assert.ok(licenca.includes('reconstrução'), 'remocao da reconstrucao declarada');
assert.ok(Buffer.byteLength(licenca) < 6000, 'pagina enxuta com inventario offline, sem enchimento'); // 1.1.374: medido 5223 com tabela de terceiros visivel offline
assert.ok(painel.includes('Q-051 · Fixar oferta de fonte'), 'painel sem Q-051');
assert.ok(index.includes('href="agpl.html"'), 'index sem link agpl.html');
assert.ok(index.includes('/tree/main">Fonte AGPL'), 'index sem fonte');
assert.ok(Buffer.byteLength(index) < 11950, 'index acima do teto'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
assert.ok(sw.includes("'licenca.html'") && sw.includes("'conformidade-agpl.html'"), 'SW sem páginas AGPL');
assert.ok(sw.includes("'THIRD-PARTY-LICENSES.md'") && sw.includes("'LICENSE'"), 'SW sem licenças offline');
assert.ok(existsSync('agpl.html'));
console.log('paginas AGPL minimas verificadas: ok');
