// LIC-272: terminar o site no método do Gustavo — PDF, carga/glossário,
// chaves da pessoa, um botão Traduzir/Retomar; resto em Mais opções.
import assert from 'node:assert'; import fs from 'node:fs';
const index = fs.readFileSync('index.html', 'utf8');
const main = index.slice(index.indexOf('<main>'), index.indexOf('<footer>'));
const mais = main.indexOf('id="mais-opcoes"');
assert.ok(mais > 0, 'existe Mais opções');
const principal = main.slice(0, mais);
const recolhido = main.slice(mais);
for (const id of ['id="livro"', 'id="carga"', 'id="chave"', 'id="lingua"', 'id="traduzir"'])
  assert.ok(principal.includes(id), id + ' na tela principal');
assert.ok(principal.includes('Carga de treinamento'), 'carga nomeada pelo método dele');
assert.ok(principal.indexOf('id="livro"') < principal.indexOf('id="carga"'), 'PDF antes da carga');
assert.ok(principal.indexOf('id="carga"') < principal.indexOf('id="chave"'), 'carga antes das chaves');
assert.ok(principal.indexOf('id="chave"') < principal.indexOf('id="traduzir"'), 'chaves antes do botão');
for (const id of ['id="modelo-local-ui"', 'id="neuro-ui"', 'id="juramentado"', 'id="diplomatico"', 'id="avancado"'])
  assert.ok(recolhido.includes(id) && !principal.includes(id), id + ' só em Mais opções');
assert.ok((main.match(/id="traduzir"/g) || []).length === 1, 'um botão só');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('Retomar a tradução'), 'botão vira Retomar');
assert.ok(basico.includes('Parar — o pronto fica guardado'), 'botão vira Parar guardando o pronto');
console.log('terminar-site-kiss-272 ok');
