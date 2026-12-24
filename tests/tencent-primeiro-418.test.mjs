import test from 'node:test';
import assert from 'node:assert/strict';
import { RECOMPILE_PROVIDERS, orderProvidersByProof,
  mangaJapaneseReaderPlan, runProviderCascade,
  mangaMaskUnionDecision, placeMangaNote,
  mangaBackdropContrastPlan, mangaRectsOverlap } from '../assets/manga.js';

// Gustavo 06:19: Tencent primeiro nas opcoes da cascata do leitor
// japones, com RAM Boost/multithreading; escolha da pessoa,
// aviso de download, fallback sem travar, nada baixa sozinho.
test('Tencent primeiro visivel nas opcoes e na cascata', () => {
  assert.deepEqual(RECOMPILE_PROVIDERS.slice(0, 3).map(p => p.id),
    ['tencent-hy-mt3', 'tencent-wevisone-vl', 'tencent-youtu-parsing']);
  const ordered = orderProvidersByProof();
  // v423 Gustavo: padrao so offline; Hy-MT3 primeiro, local depois,
  // resto escondido em Mais opcoes.
  assert.deepEqual(ordered.slice(0, 3).map(p => p.id),
    ['tencent-hy-mt3', 'local-balao', 'manga-translator-js']);
  for (const p of RECOMPILE_PROVIDERS.slice(0, 3)) {
    assert.equal(p.primeiroNasOpcoes, true, p.id);
    assert.equal(p.escolhaDaPessoa, true, p.id);
    assert.equal(p.downloadSoPorEscolha, true, p.id);
    assert.equal(p.baixaSozinhoMotoG15, false, p.id);
    assert.match(p.avisoDownload, /escolha|RAM Boost/i, p.id);
    assert.equal(p.fallback, 'local-balao', p.id);
    assert.equal(p.travar, false, p.id);
    assert.match(p.estado, /nao-provado/, p.id);
  }
});

test('leitor japones comeca pela Tencent e nao esconde texto', () => {
  const plan = mangaJapaneseReaderPlan('世界政府から守り戦うシュリ姫',
    { detectorRegion: true });
  assert.equal(plan.rota[0], 'gemini-visao-le-japones');
  assert.equal(plan.relerRegiao, true);
  assert.match(plan.estado, /nenhum-texto-escondido/);
});

test('falha Tencent cai no proximo sem travar nem perder guardado', async () => {
  const r = await runProviderCascade([
    { id: 'tencent-hy-mt3', run: async () => { throw new Error('sem endpoint'); } },
    { id: 'local-balao', run: async () => 'ok' }]);
  assert.equal(r.ok, true);
  assert.equal(r.id, 'local-balao');
  assert.equal(r.guardadoPreservado, true);
  assert.equal(r.registro[0].estado, 'falhou-proximo');
});

// Parcial2 v416 balao 15: mascara 395x412 numa pagina 1179x1724
// passava 161px2 do teto de 8% e a fala virava nota com residuo,
// mesmo cabendo na ancora 351x352. Mascara da propria ancora
// pinta transparente no lugar; gigante de verdade segue barrada.
test('balao 15 parcial2 cabe no lugar sem residuo', () => {
  const d = mangaMaskUnionDecision({ width: 395.342, height: 411.696 },
    1179, 1724, { refinedBox: false });
  assert.equal(d.paint, true);
  assert.match(d.estado, /ancora/);
  const gigante = mangaMaskUnionDecision({ width: 700, height: 700 },
    1179, 1724, { refinedBox: false });
  assert.equal(gigante.paint, false);
});

// Coin v417 + Gustavo: Hy-MT3 nem estava no negocio visivel.
// Card nomeado primeiro em Mais opcoes, nao escondido no catalogo;
// nota com vizinho obstaculo nao vazio nao sobrepoe; contraste
// com luminancia real amostrada da pagina parcial2 (branco do
// balao 15 e preto do chapeu); credito Tencent licenca conferir.
test('card Tencent Hy-MT3 visivel primeiro nas opcoes', async () => {
  const { readFileSync } = await import('node:fs');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const card = index.indexOf('Tencent Hy-MT3');
  assert.ok(card > 0, 'Hy-MT3 nao aparece na tela');
  assert.ok(index.indexOf('modelo-local-ui') < index.indexOf('id="mais-opcoes"'), 'Qwen visivel obrigatoria (#181)');
  assert.match(index, /id="?tencent-hy-mt3-card/);
  assert.match(index, /RAM Boost/);
  const credits = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8');
  assert.match(credits, /Tencent Hy-MT3/);
  assert.match(credits, /Apache-2\.0 conferida na fonte oficial/);
  assert.match(credits, /licenca conferir/);
});
test('nota nao sobrepoe vizinho obstaculo', () => {
  const bbox = { x0: 65, y0: 1152, x1: 416, y1: 1503 };
  const vizinho = [{ x: 65, y: 1152, width: 351, height: 351 }];
  const r = placeMangaNote(bbox, 300, 120, 1179, 1724, vizinho, 180);
  assert.equal(mangaRectsOverlap(r, vizinho[0]), false, JSON.stringify(r));
});
test('contraste pixel real parcial2 legivel', () => {
  for (const lum of [255, 17]) {
    const plan = mangaBackdropContrastPlan(lum);
    assert.ok(plan.ratio >= 3, `${lum}: ${plan.ratio}`);
    assert.equal(plan.legivel, true);
  }
});
