import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitMangaSpeechExactAnchor, mangaAnchorOverlap,
  mangaRectsOverlap, RECOMPILE_PROVIDERS } from '../assets/manga.js';
import { estadoBotaoHyMt3 } from '../assets/modelo-local.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Parcial3 v418: 18 baloes, 0 sem traducao, fala 11 em nota com
// residuo japones. Caixa do letreiro 96x87, traducao longa; a
// segunda chance transparente mora na ancora exata, sem vizinho.
test('balao 11 parcial3 cabe transparente na ancora exata', () => {
  const anchor = { x: 484.561, y: 577.265, width: 95.697, height: 87.399 };
  const box = { x: 478.561, y: 571.265, width: 107.697, height: 99.399 };
  const vizinho = [{ x: 612.157, y: 434.837, width: 88.102, height: 110.058 },
    { x: 318.99, y: 585.897, width: 48.608, height: 62.581 }];
  const fit = fitMangaSpeechExactAnchor(box,
    'Será que você esqueceu do festival de fogos que você chamou?',
    1519, 1079, [], (t, s) => t.length * s * 0.58,
    { anchor, avoidRects: vizinho });
  assert.ok(fit, 'sem fit na ancora');
  assert.ok(fit.layout.size >= 12, 'fonte legivel');
  assert.ok(mangaAnchorOverlap(fit.textRect, anchor) >= 0.5,
    JSON.stringify(fit.textRect));
  assert.equal(vizinho.some(r => mangaRectsOverlap(fit.textRect, r)), false);
  assert.match(fit.estado, /ancora-exata-transparente/);
});

test('Hy-MT3 primeiro visivel, sem small escondido', () => {
  assert.equal(RECOMPILE_PROVIDERS[0].id, 'tencent-hy-mt3');
  assert.match(RECOMPILE_PROVIDERS[0].nome, /Tencent Hy-MT3/);
  const index = read('index.html');
  const card = index.indexOf('Tencent Hy-MT3');
  assert.ok(card > 0 && index.indexOf('modelo-local-ui') < index.indexOf('id="mais-opcoes"'), 'Qwen visivel antes de Mais opcoes (#181)');
  assert.match(index, /id="tencent-hy-mt3-botao"/);
  assert.match(index, /id="tencent-hy-mt3-estado"[^>]*aria-live/);
  assert.match(index, /Não funcionou\? Clique aqui/);
  assert.doesNotMatch(index.slice(card, card + 900), /small|SmolLM/i);
});

test('botao Hy-MT3 responde na hora e nunca fica em silencio', () => {
  for (const acao of ['toque', 'baixando', 'rodando', 'erro', 'desligado']) {
    const e = estadoBotaoHyMt3(acao, { erro: 'sem endpoint' });
    assert.ok(e.texto.length > 10, acao);
    assert.ok(e.estado, acao);
    assert.equal(e.silencio, false, acao);
  }
  assert.match(estadoBotaoHyMt3('toque').texto, /Hy-MT3/);
  assert.match(estadoBotaoHyMt3('baixando').texto, /baixando/i);
  assert.match(estadoBotaoHyMt3('rodando').texto, /rodando/i);
  const erro = estadoBotaoHyMt3('erro', { erro: 'sem endpoint' });
  assert.match(erro.texto, /sem endpoint/);
  assert.equal(erro.ticket, 'Não funcionou? Clique aqui');
  const basico = read('assets/basico.js');
  assert.match(basico, /tencent-hy-mt3-botao/);
  assert.match(basico, /acionarHyMt3/);
  assert.match(read('assets/modelo-local.js'), /estadoBotaoHyMt3\('toque'\)/);
});
