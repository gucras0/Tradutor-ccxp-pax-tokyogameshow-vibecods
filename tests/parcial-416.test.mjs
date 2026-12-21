import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanMangaLetteringRegions, fitMangaPaintBox,
  mangaBackdropFillStyle, mangaFalaTransparenteDecision,
  MANGA_ENGINES, RECOMPILE_PROVIDERS, orderProvidersByProof,
  planMangaTranslatorJs }
  from '../assets/manga.js';

// Parcial campo v415: 1 pagina, 15 baloes, falas 9 e 11 em nota
// (tipografia-nao-coube-ou-fundo-variado), residuo japones/JBC
// fala fora do balao, QC pixels 4 tintas sem balao. Fala sem
// interior refinado sobre fundo variado virava nota mesmo com
// transparencia+halo (ordem Gustavo: arte visivel embaixo).
test('parcial fala fundo variado pinta transparente, nao nota', () => {
  const d = mangaFalaTransparenteDecision({ type: 'fala',
    refinedBox: false, boxSpread: 180, maskSpread: 160,
    borderChecked: true });
  assert.equal(d.paint, true);
  assert.equal(d.backdrop, 'semitransparente-halo');
  // Sem regua de borda conferida, nao pinta as cegas sobre arte.
  assert.equal(mangaFalaTransparenteDecision({ type: 'fala',
    refinedBox: false, boxSpread: 180, maskSpread: 160,
    borderChecked: false }).paint, false);
  // Interior refinado segue caminho proprio do balao.
  assert.equal(mangaFalaTransparenteDecision({ type: 'fala',
    refinedBox: true, boxSpread: 180, maskSpread: 10,
    borderChecked: true }).backdrop, 'interior-refinado');
});

test('parcial pixel: limpa letreiro e arte segue visivel sob alpha', () => {
  const W = 360, H = 280;
  const data = new Uint8ClampedArray(W * H * 4);
  // Arte variada: reticula/diagonal clara e escura.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4;
    const v = ((x + y) % 28 < 14) ? 235 : 150;
    data[p] = data[p + 1] = data[p + 2] = v; data[p + 3] = 255;
  }
  const ink = (x, y, w, h) => { for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) { const p = (j * W + i) * 4;
      data[p] = data[p + 1] = data[p + 2] = 0; } };
  // Letreiro japones-like vertical no centro.
  for (let gy = 40; gy < 240; gy += 44) {
    ink(160, gy, 34, 6); ink(174, gy, 6, 32); ink(160, gy + 26, 34, 6);
  }
  // Interior do balao claro; arte variada fica fora da mascara.
  for (let y = 20; y < 260; y++) for (let x = 120; x < 240; x++) {
    const p = (y * W + x) * 4;
    if (data[p] > 0) { data[p] = data[p + 1] = data[p + 2] = 245; }
  }
  const rect = { x: 120, y: 20, width: 120, height: 240 };
  const region = cleanMangaLetteringRegions(data, W, H, [rect]);
  assert.ok(region, 'limpeza retornou null');
  const at = (x, y) => region.data[((y - region.y) * region.width +
    x - region.x) * 4];
  assert.ok(at(165, 43) > 100, `glifo sobrou: ${at(165, 43)}`);
  // Transparencia: alpha 0.32 sobre arte escura nao vira branco opaco.
  const style = mangaBackdropFillStyle({ type: 'fala', refinedBox: false },
    { css: 'rgb(255,255,255)', dark: false });
  assert.equal(style.opaque, false);
  assert.equal(style.alpha, 0); // v448 sem fundo branco, so halo
  const composto = Math.round(150 * (1 - style.alpha) + 255 * style.alpha);
  assert.ok(composto < 220, 'arte sumiu sob caixa opaca');
});

test('parcial fala cabe sem invadir vizinho', () => {
  const measure = (t, s) => t.length * s * 0.52;
  const box = { x: 180, y: 900, width: 110, height: 300 };
  const neighbor = { x: 420, y: 900, width: 260, height: 300 };
  const fit = fitMangaPaintBox(box,
    'Como poderiam ser pareo para o Grande Chefe?!',
    1179, 1724, [], measure,
    { shape: true, anchor: { ...box }, transparent: true,
      avoidRects: [neighbor] });
  assert.ok(fit, 'fala nao coube em lugar nenhum');
  for (const c of fit.candidates)
    assert.ok(c.box.x + c.box.width <= neighbor.x + 1 ||
      c.box.x >= neighbor.x + neighbor.width - 1,
      `candidata invadiu vizinho: ${JSON.stringify(c.box)}`);
});

// Gustavo 04:02: modulo JS vukidrock/manga-translator (MIT,
// vanilla JS, ONNX Runtime Web RT-DETR v2 deteccao balao,
// Tesseract.js OCR, LaMa manga inpainting, Transformers.js;
// modelos ~11MB deteccao + ~60MB inpainting). Opcao da cascata
// com licenca/credito, download SO por escolha da pessoa,
// nunca baixa sozinho no Moto G15, prova de campo pendente.
test('manga-translator JS: opcao cascata opt-in com credito', () => {
  const engine = MANGA_ENGINES.find(e => e.id === 'vukidrock-manga-translator');
  assert.ok(engine, 'engine nao registrada');
  assert.equal(engine.licenca, 'MIT');
  assert.match(engine.uso, /RT-DETR/);
  assert.match(engine.uso, /LaMa/);
  assert.equal(engine.downloadSoPorEscolha, true);
  assert.equal(engine.baixaSozinhoMotoG15, false);
  assert.match(engine.modelos, /11MB/);
  assert.match(engine.modelos, /60MB/);
  const prov = RECOMPILE_PROVIDERS.find(p => p.id === 'manga-translator-js');
  assert.ok(prov, 'provedor nao esta na cascata');
  assert.equal(prov.chaveDaPessoa, false);
  assert.match(prov.estado, /download-escolha/);
  assert.match(prov.custo, /gratis/);
  // Gustavo 04:13: modulo JS entra como PADRAO, primeiro da
  // cascata; sem modelos baixados nao trava: avisa tamanho,
  // pede escolha e cai para o local gratis.
  const ordered = orderProvidersByProof();
  assert.equal(ordered[0].id, 'tencent-hy-mt3'); // Gustavo 06:19 Tencent primeiro
  assert.equal(ordered[1].id, 'local-balao'); // v423 so offline
  assert.equal(ordered[2].id, 'manga-translator-js');
  const semModelo = planMangaTranslatorJs({});
  assert.equal(semModelo.usar, false);
  assert.equal(semModelo.fallback, 'local-balao');
  assert.equal(semModelo.travar, false);
  assert.match(semModelo.aviso, /71MB|11MB/);
  const comModelo = planMangaTranslatorJs({ modelosBaixados: true });
  assert.equal(comModelo.usar, false); // Coin v416: executor ONNX so plano, declarado
  assert.equal(comModelo.motor, 'onnx-rt-detr-lama');
});
