// Revisão externa (labs38): crash cena 4, pack sem projeto, IA Labs,
// corrida do agentEvent, blob do caderno e versão única.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('cena 4 sem tipo escolhido não quebra nem duplica hint', () => {
  assert.ok(!app.includes("else c.append(el('div',TYPES[state.type].hint,'card'))"));
  assert.ok(app.includes("else if(state.type==='manga'||state.type==='comic')c.append(el('div',TYPES[state.type].hint,'card'))"));
});

test('exportar pack sem projeto avisa e para', () => {
  assert.ok(app.includes("if(!state.project){showStatus('Traduza um livro ou carregue um projeto primeiro para exportar o pack comunitário.');return}"));
});

test('render sincroniza #iaLabsOn com state.matchOn', () => {
  assert.ok(app.includes("const ia=$('iaLabsOn');if(ia)ia.checked=!!state.matchOn;"));
});

test('agentEvent espera bgStartFromBook antes do matchEvent', () => {
  const i = app.indexOf('const apply=async()=>');
  assert.ok(i > 0);
  const trecho = app.slice(i, i + 400);
  assert.ok(trecho.indexOf('await bgStartFromBook()') < trecho.indexOf('matchEvent(state.match'));
  assert.ok(trecho.includes('if(!state.matchOn||!state.match)return;'));
});

test('caderno A4 revoga o blob depois de abrir', () => {
  assert.ok(app.includes('setTimeout(()=>URL.revokeObjectURL(url),60000)'));
});

test('versão labs38 casada index x app', () => {
  assert.ok(idx.includes('assets/app.css?v=labs38'));
  assert.ok(idx.includes("import('./assets/app.js?v=labs38')"));
  assert.ok(!app.includes('?v=labs33'));
});
