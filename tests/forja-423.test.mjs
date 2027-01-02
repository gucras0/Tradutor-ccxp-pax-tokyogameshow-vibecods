import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('404 swarm: .nojekyll e swarm.html no shell e no rodapé', () => {
  assert.ok(existsSync(new URL('../.nojekyll', import.meta.url)), '.nojekyll existe p/ Pages servir arquivo como está');
  const swarm = read('swarm.html');
  assert.match(swarm, /Swarm Mission Control/);
  assert.match(swarm, /v1.2.165/);
  assert.match(swarm, /forja\.html/);
  assert.match(swarm, /Música sempre/);
  const sw = read('sw.js');
  assert.match(sw, /'swarm\.html'/);
  assert.match(sw, /'forja\.html'/);
  const index = read('index.html');
  assert.match(index, /href="swarm\.html\?v=1.2.165"/);
  assert.match(index, /href="forja\.html\?v=1.2.165"/);
  assert.match(index, /v1.2.165/);
});

test('forja de cápsula: sete vozes, sete níveis, teto, loop lock, pagina', () => {
  const forja = read('forja.html');
  assert.match(forja, /Forja de Cápsula/);
  assert.match(forja, /v1.2.165/);
  for (const v of ['Guardião', 'Trabalhadora', 'Revisora', 'Adversária', 'Bibliotecária', 'Observador', 'Integradora'])
    assert.match(forja, new RegExp(v));
  for (const n of ['Fato', 'Mecanismo', 'Causa', 'Consequência', 'Alternativa', 'Risco', 'Decisão'])
    assert.match(forja, new RegExp(n));
  assert.match(forja, /DECISAO-GUSTAVO/);
  assert.match(forja, /teto/i);
  assert.match(forja, /loop lock/i);
  assert.match(forja, /TRUNCADO/);
  assert.match(forja, /pagina/);
  assert.match(forja, /Música sempre/);
  assert.match(forja, /swarm\.html/);
  assert.doesNotMatch(forja, /sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}/);
  assert.doesNotMatch(forja, /fonts\.googleapis/);
});

test('versão 423 única nos arquivos de código', () => {
  assert.equal(read('versao.txt').trim(), '1.2.165');
  assert.equal(JSON.parse(read('package.json')).version, '1.2.165');
});

import { mangaJapaneseReaderPlan, orderProvidersByProof } from '../assets/manga.js';
test('japonês: Hy-MT3 offline primeiro, opções escondidas', () => {
  for (const t of ['ひらがな', 'カタカナ', '漢字']) {
    const plan = mangaJapaneseReaderPlan(t, { detectorRegion: true });
    assert.equal(plan.rota[0], 'gemini-visao-le-japones', t); assert.match(plan.quemTraduz,/hy-mt3-worker/);
    assert.equal(plan.padrao, 'gemini-le-hy-traduz-worker');
  }
  const ordered = orderProvidersByProof();
  assert.equal(ordered[0].id, 'tencent-hy-mt3');
  assert.equal(ordered[0].offline, true);
  assert.equal(ordered[0].chaveDaPessoa, false);
  const index = read('index.html');
  const main = index.slice(index.indexOf('<main>'), index.indexOf('<footer>'));
  const mais = main.indexOf('id="mais-opcoes"');
  const principal = main.slice(0, mais), recolhido = main.slice(mais);
  for (const id of ['id="livro"', 'id="lingua"', 'id="traduzir"'])
    assert.ok(principal.includes(id), id + ' na tela principal');
  for (const id of ['id="carga"', 'id="chave"', 'id="avancado"'])
    assert.ok(recolhido.includes(id) && !principal.includes(id), id + ' escondido em Mais opções');
  assert.ok(recolhido.includes('tencent-hy-mt3-card') && !principal.includes('tencent-hy-mt3-card'), 'Hy em Mais opcoes');
  assert.ok(principal.includes('id="modelo-local-ui"'), 'Qwen visivel obrigatoria fora de Mais opcoes (#181)');
  assert.match(recolhido, /Hy-MT3 offline/);
});
