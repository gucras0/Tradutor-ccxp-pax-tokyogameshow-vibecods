import test from 'node:test';
import assert from 'node:assert/strict';
import { isMangaInvariantText, summarizeMangaAudit, placeMangaNote,
  fitMangaPaintBox, mangaAnchorOverlap } from '../assets/manga.js';

// Parcial1 campo v416: 1p/19 baloes, 3 sem traducao eram so
// pontuacao (…!! / !!!) invariante preservado contado como falta;
// fala balao 15 em nota longe da ancora, QC JBC nomeou balao 13
// (indice deslocado pelo filtro), portugues fora do lugar removido.
test('pontuacao sozinha e invariante, nao sem traducao', () => {
  for (const t of ['…!!', '!!!', '……!?', '—']) assert.equal(isMangaInvariantText(t), true, t);
  assert.equal(isMangaInvariantText('危ない!!'), false);
  const bubbles = Array.from({ length: 19 }, (_, i) => ({
    type: 'fala', text: i === 0 ? '…!!' : '日本語の台詞です',
    translation: i === 0 ? '…!!' : 'Fala traduzida aqui',
    invariant: i === 0, redraw: i === 0 ? 'preserve' : 'paint',
    redrawReason: i === 0 ? 'reticencias-ou-sem-texto' : 'balao-plausivel',
    maskApplied: true, page: 1 }));
  bubbles[14].redraw = 'note';
  bubbles[14].redrawReason = 'tipografia-nao-coube-ou-fundo-variado';
  const audit = summarizeMangaAudit({ stats: { pages: 1, bubbles: 19 },
    pageBubbles: [bubbles] });
  assert.ok(!audit.falhas.some(f => f.includes('sem tradução em')),
    audit.falhas.join(' | '));
  assert.ok(audit.falhas.some(f => f.includes('balão 15') &&
    f.includes('fala-em-nota')), audit.falhas.join(' | '));
});

test('nota de fala mora na ancora exata, nao deslocada', () => {
  const bbox = { x0: 80, y0: 1100, x1: 420, y1: 1420 };
  const r = placeMangaNote(bbox, 300, 120, 1179, 1724, [], 180);
  const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  assert.ok(cx >= bbox.x0 && cx <= bbox.x1 && cy >= bbox.y0 && cy <= bbox.y1,
    JSON.stringify(r));
});

test('portugues centrado na ancora do letreiro removido', () => {
  const measure = (t, s) => t.length * s * 0.52;
  const anchor = { x: 300, y: 500, width: 150, height: 320 };
  const box = { x: 300, y: 500, width: 420, height: 320 };
  const fit = fitMangaPaintBox(box,
    'O preco da derrota do pais que lutou para salvar seu filho e indescritivel',
    1179, 1724, [], measure,
    { shape: true, anchor, transparent: true, avoidRects: [] });
  assert.ok(fit, 'nao coube');
  assert.ok(mangaAnchorOverlap(fit.textRect, anchor) >= 0.5,
    JSON.stringify(fit.textRect));
  const cx = fit.textRect.x + fit.textRect.width / 2;
  assert.ok(Math.abs(cx - (anchor.x + anchor.width / 2)) <= anchor.width,
    `centro deslocado ${cx}`);
});

import { planMangaTranslatorJs, mangaBackdropContrastPlan,
  mangaContrastRatio } from '../assets/manga.js';
test('executor ONNX declarado plano, 0 bytes sem escolha', () => {
  const sem = planMangaTranslatorJs({});
  assert.equal(sem.bytesSemEscolha, 0);
  assert.match(sem.executor, /plano-sem-executor/);
  assert.equal(sem.fallback, 'local-balao');
  const com = planMangaTranslatorJs({ modelosBaixados: true });
  assert.equal(com.usar, false);
  assert.match(com.estado, /executor-nao-ligado/);
});
test('contraste texto arte medido', () => {
  assert.ok(mangaContrastRatio(0, 255) > 20);
  for (const lum of [30, 90, 180, 245]) {
    const plan = mangaBackdropContrastPlan(lum);
    assert.ok(plan.ratio >= 3, `${lum}: ${plan.ratio}`);
    assert.equal(plan.legivel, true);
  }
});

import { mangaJapaneseReaderPlan, RECOMPILE_PROVIDERS } from '../assets/manga.js';
test('leitor kanji kana chines rota cascata', () => {
  const plan = mangaJapaneseReaderPlan('世界政府から守り戦うシュリ姫', { detectorRegion: true });
  assert.deepEqual(plan.scripts, { hiragana: true, katakana: true, kanji: true });
  assert.equal(plan.relerRegiao, true);
  assert.match(plan.estado, /nenhum-texto-escondido/);
  assert.ok(plan.rota.includes('tesseract-jpn-vertical-reserva'));
  for (const id of ['tencent-hy-mt3','tencent-wevisone-vl','tencent-youtu-parsing']) {
    const prov = RECOMPILE_PROVIDERS.find(p => p.id === id);
    assert.ok(prov, id); assert.equal(prov.chaveDaPessoa, id !== 'tencent-hy-mt3'); // v423 Hy-MT3 offline sem chave
    assert.match(prov.estado, /medir.*g15/);
    assert.match(prov.estado, id === 'tencent-hy-mt3' ? /apache-2.0-fonte-oficial/ : /conferir/);
  }
});

import { mangaMemoryWorkerPlan } from '../assets/manga.js';
test('memoria auxiliar e workers Moto G15', () => {
  const plan = mangaMemoryWorkerPlan({ deviceMemoryGB: 4, pages: 49 });
  assert.equal(plan.lotePaginas, 20);
  assert.equal(plan.liberarCanvasPorPagina, true);
  assert.deepEqual(plan.workers, ['ocr','detector','desenho']);
  assert.equal(plan.pararResponsivo, true);
  assert.match(plan.cacheModelos, /indexeddb/);
});
test('multithreading nucleos adaptativo', () => {
  const g15 = mangaMemoryWorkerPlan({ cores: 8, webgpu: false });
  assert.equal(g15.workerPool, 7); assert.equal(g15.rotaLocal, 'wasm-worker-celular');
  const pc = mangaMemoryWorkerPlan({ cores: 16, webgpu: true });
  assert.equal(pc.workerPool, 8); assert.equal(pc.rotaLocal, 'webgpu-computador');
});
