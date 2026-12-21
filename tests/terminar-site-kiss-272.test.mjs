// LIC-272: terminar o site no método do Gustavo — PDF, carga/glossário,
// chaves da pessoa, um botão Traduzir/Retomar; resto em Mais opções.
import assert from 'node:assert'; import fs from 'node:fs';
const index = fs.readFileSync('index.html', 'utf8');
const main = index.slice(index.indexOf('<main>'), index.indexOf('<footer>'));
const mais = main.indexOf('id="mais-opcoes"');
assert.ok(mais > 0, 'existe Mais opções');
const principal = main.slice(0, mais);
const recolhido = main.slice(mais);
// v423 Gustavo: excesso de opcao; padrao so offline Hy-MT3 visivel,
// v448: Smol leve tambem visivel (Gustavo nao achou em Mais opcoes),
// carga/chave escondidas em Mais opcoes.
for (const id of ['id="livro"', 'id="lingua"', 'id="traduzir"', 'tencent-hy-mt3-card', 'id="modelo-local-ui"'])
  assert.ok(principal.includes(id), id + ' na tela principal');
assert.ok(principal.indexOf('id="livro"') < principal.indexOf('tencent-hy-mt3-card'), 'arquivo antes do Hy-MT3 offline');
assert.ok(principal.indexOf('tencent-hy-mt3-card') < principal.indexOf('id="traduzir"'), 'Hy-MT3 offline antes do botão');
for (const id of ['id="carga"', 'id="chave"', 'id="neuro-ui"', 'id="juramentado"', 'id="diplomatico"', 'id="avancado"'])
  assert.ok(recolhido.includes(id) && !principal.includes(id), id + ' só em Mais opções');
assert.ok((main.match(/id="traduzir"/g) || []).length === 1, 'um botão só');
const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('Retomar a tradução'), 'botão vira Retomar');
assert.ok(basico.includes('Parar — o pronto fica guardado'), 'botão vira Parar guardando o pronto');
console.log('terminar-site-kiss-272 ok');
