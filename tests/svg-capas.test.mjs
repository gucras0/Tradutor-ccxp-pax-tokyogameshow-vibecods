import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildDiagram, diagramSvg, escXml } from '../assets/diagramas.js';
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

// XSS no diagrama: título de conceito vindo do livro/da IA nunca vira
// marcação — nem na tela (innerHTML) nem no SVG exportado aberto direto.
assert.equal(escXml(`<a>&"'`), '&lt;a&gt;&amp;&quot;&apos;');
assert.equal(escXml('a\u0000b\u001fc'), 'abc', 'controle inválido em XML sai');
const evil = '<img src=x onerror=alert(1)>';
const quoted = `"><script>alert('x')</script>`;
const d = buildDiagram({
  graph: { nodes: [{ id: '1', title: evil }, { id: '2', title: quoted }], edges: [{ from: '1', to: '2', label: evil }] },
  topic: quoted, goal: evil, type: 'mapa'
});
const svg = diagramSvg(d);
assert.ok(!svg.includes('<img'), 'sem <img> injetado');
assert.ok(!svg.includes('<script'), 'sem <script> injetado');
assert.ok(!/onerror\s*=/.test(svg.replace(/&lt;[^&]*?&gt;/g, '')), 'onerror só como texto escapado');
assert.ok(svg.includes('&lt;img'), 'payload aparece escapado, legível');
assert.ok(svg.includes('&apos;'), 'aspa simples escapada');
assert.match(svg, /aria-label="[^"]*&quot;/, 'aria-label não quebra o atributo');

// Capas dos CDs embutidas no próprio repo (WebP data URI em capas.js),
// sem hotlink Deezer, módulo preguiçoso no pré-cache offline.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const priv = readFileSync(new URL('../docs/privacidade-lgpd.md', import.meta.url), 'utf8');
assert.ok(!app.includes('dzcdn'), 'sem CDN da Deezer no app');
assert.ok(app.includes("import('./capas.js?v=" + V + "')"), 'capas locais, módulo preguiçoso');
assert.ok(sw.includes("'capas'"), 'capas no pré-cache offline (MODULES)');
assert.ok(priv.includes('Capas dos CDs'), 'privacidade documenta as capas locais');
const { CAPAS } = await import('../assets/capas.js');
assert.equal(CAPAS.length, 5);
let total = 0;
for (const uri of CAPAS) {
  assert.ok(uri.startsWith('data:image/webp;base64,'));
  const bytes = Buffer.from(uri.split(',')[1], 'base64');
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
  total += bytes.length;
}
assert.ok(total < 250_000, `capas leves no total (${total} bytes)`);
console.log('svg-capas ok');
