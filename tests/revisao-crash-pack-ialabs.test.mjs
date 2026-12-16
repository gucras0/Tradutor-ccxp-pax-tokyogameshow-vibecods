// Revisão externa (labs41): crash cena 4, pack sem projeto, IA Labs,
// corrida do agentEvent, blob do caderno e versão única.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

test('cena 4 sem tipo escolhido não quebra nem duplica hint', () => {
  assert.ok(!app.includes("else c.append(el('div',TYPES[state.type].hint,'card'))"));
  assert.ok(app.includes("else if(state.type==='manga'||state.type==='comic')c.append(el('div',TYPES[state.type].hint,'card'))"));
});

test('exportar pack sem projeto avisa e para', () => {
  assert.ok(app.includes("if(!state.project){showStatus('Traduza um livro ou carregue um projeto primeiro para exportar o pack comunitário.');return}"));
});


test('caderno A4 revoga o blob depois de abrir', () => {
  assert.ok(app.includes('setTimeout(()=>URL.revokeObjectURL(url),60000)'));
});

test('versão casada index x package.json', () => {
  assert.ok(idx.includes('assets/basico.js?v=' + V));
  assert.ok(!idx.includes('assets/app.js'),'app gigante fora da abertura básica');
  assert.ok(!app.includes('?v=labs33'));
});
