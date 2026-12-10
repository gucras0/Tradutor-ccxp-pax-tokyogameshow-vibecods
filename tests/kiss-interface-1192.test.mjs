// 1.1.94 KISS: ajuda uma vez só, sem botão/texto duplicado,
// avançado recolhido, acessibilidade mantida.
import assert from 'node:assert'; import fs from 'node:fs';
const index = fs.readFileSync('index.html', 'utf8');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
const guia = fs.readFileSync('assets/guia.js', 'utf8');
const a11y = fs.readFileSync('assets/acessibilidade.js', 'utf8');
// tela principal: arquivo + chave + língua + Traduzir
for (const id of ['livro', 'chave', 'lingua', 'traduzir'])
  assert.ok(index.includes(`id="${id}"`), id + ' visível');
assert.ok(index.includes('<details id="avancado"><summary>Avançado</summary>'), 'avançado recolhido');
assert.ok(!index.includes('O que é tradução juramentada?'), 'explicação duplicada fora da tela');
assert.ok(!index.includes('<summary>Dúvida?</summary>'), 'dúvida duplicada fora');
assert.ok(index.includes('<summary>Mais links</summary>'), 'links secundários recolhidos');
// ajuda única: sem 12 "Como faz?" nem explicação duplicada
assert.ok(guia.includes("details('ajuda', 'Ajuda (como faz)'"), 'ajuda única recolhida');
assert.ok(!guia.includes("'Como faz?', 'How does it work?'"), 'sem Como faz repetido');
assert.ok(!guia.includes('avancado-explicacao'), 'sem explicação duplicada do Avançado');
assert.ok(guia.includes('help.append(bar)'), 'barra GitHub dentro da Ajuda, não no topo');
assert.ok(guia.includes('help.append(entrar)'), 'entrar GitHub dentro da Ajuda');
// ticket: um botão só + banner contextual no erro
assert.ok(basico.includes("[['relatar-problema', 'footer']]"), 'um botão de ticket só');
assert.ok(!basico.includes('relatar-problema-erro'), 'sem segundo botão igual');
// telemetria e formatos recolhidos
assert.ok(basico.includes("createElement('details'); box.id = 'cluster-telemetria'"), 'telemetria recolhida');
assert.ok(basico.includes("formatos.id = 'outros-formatos'"), 'formatos um por vez recolhidos');
// acessibilidade: foco visível, toque 48px, reduced-motion
assert.ok(a11y.includes(':focus-visible{outline:3px'), 'foco visível');
assert.ok(a11y.includes('summary,.check{min-height:48px'), 'toque 48px');
assert.ok(a11y.includes('prefers-reduced-motion'), 'reduced-motion');
assert.ok(index.includes('aria-live="polite"') && index.includes('role="alert"'), 'aria-live/alerta');
console.log('kiss-interface-1192 ok');
