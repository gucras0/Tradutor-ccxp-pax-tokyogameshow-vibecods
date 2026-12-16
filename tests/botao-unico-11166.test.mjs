// 1.1.174 (Gustavo): um botão só — Começar → Parar → Retomar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const index = read('index.html'), basico = read('assets/basico.js');
assert.ok(index.includes('<button id="traduzir" aria-label="Traduzir - estou com sorte: começar a traduzir o livro">▶ Traduzir - estou com sorte</button>'));
assert.ok(!index.includes('id="retomar"'), 'sem botão Retomar duplicado');
assert.ok(!index.includes('id="parar"'), 'sem botão Parar duplicado');
assert.match(basico, /▶ Retomar a tradução — \$\{info\.pages\} página\(s\) guardadas/);
assert.match(basico, /⏸ Parar — o pronto fica guardado/);
assert.match(basico, /if \(running\) \{ await stopNow\(\); return; \}/);
assert.match(basico, /resumeMode = true; \/\/ mesmo botão retoma/);
assert.ok(!basico.includes('Traduzir do zero apaga'), 'clicar nunca apaga guardado');
assert.ok(!basico.includes("$('parar')") && !basico.includes("$('retomar')"));
console.log('botão único Começar/Parar/Retomar 1.1.174 ok');
