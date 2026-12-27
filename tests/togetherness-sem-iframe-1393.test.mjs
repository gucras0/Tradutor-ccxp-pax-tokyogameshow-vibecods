import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Print v1.2.141: sjbrown recusou a conexao dentro do iframe.
// Correcao: sem iframe; botoes diretos abrem a mesa em aba nova.
// Auditoria no fork (234c8d4): registry.json single_poker_card
// suit 1-4 rank 1-13 = 52 cartas, sem coringa; dice_sw_* sao
// dados de Star Wars (ability/boost/challenge/difficulty/force/
// proficiency/setback), nao Savage Worlds; tray_explode rola de
// novo num alvo ajustavel, nao no maximo de cada dado; dado
// selvagem ausente. Mesa Livre ja tem baralho de 54 com curingas.
const pagina = readFileSync(new URL('../togetherness.html',
  import.meta.url), 'utf8');
test('sem iframe que recusa conexao; botoes diretos', () => {
  assert.doesNotMatch(pagina, /<iframe/);
  assert.match(pagina, /recusou a conexão|recusou a conexao/);
  assert.match(pagina,
    /href="https:\/\/gucras0\.github\.io\/togetherness\/index\.html" target="_blank"/);
  assert.match(pagina,
    /href="https:\/\/sjbrown\.github\.io\/togetherness\/index\.html" target="_blank"/);
});
test('auditoria baralho dados explosao nomeada', () => {
  assert.match(pagina, /52 cartas, sem coringa/);
  assert.match(pagina, /Star Wars/);
  assert.match(pagina, /alvo ajustável/);
  assert.match(pagina, /dado selvagem/);
  assert.match(pagina, /54 cartas com 2 curingas/);
});
console.log('togetherness sem iframe ok');
