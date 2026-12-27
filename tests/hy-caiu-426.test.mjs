import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { barreiraMemoriaHyMt3, marcadorCargaHyMt3 } from '../assets/modelo-local.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Campo 14:24: Chrome "Ah, nao!" pagina caiu apos Hy no G15 4GB.
test('perfil memoria sem barreira G15: n_ctx 1024, KV q8_0, sem warmup', () => {
  const b = barreiraMemoriaHyMt3({ deviceMemory: 4 });
  assert.equal(b.ok, true); assert.equal(b.nCtx, 1024);
  assert.equal(b.nBatch, 64); assert.equal(b.cacheTypeK, 'q8_0');
  assert.equal(b.warmup, false); assert.equal(b.nParallel, 1);
  assert.match(b.texto, /sem barreira/); assert.equal(b.nGpuLayers, 0);
  const desconhecido = barreiraMemoriaHyMt3({});
  assert.equal(desconhecido.nCtx, 1024);
});
test('apos queda reduz n_ctx 512; 2GB sem barreira perfil minimo', () => {
  assert.equal(barreiraMemoriaHyMt3({ deviceMemory: 4, caiuAntes: true }).nCtx, 512);
  const fraco = barreiraMemoriaHyMt3({ deviceMemory: 2 });
  assert.equal(fraco.ok, true); assert.equal(fraco.nCtx, 512);
  assert.match(fraco.texto, /sem barreira.*NAO PROVADOS/);
  const store = { getItem: () => JSON.stringify({ versao: '1.1.425', nCtx: 8192 }) };
  assert.equal(marcadorCargaHyMt3(store).nCtx, 8192);
});
test('worker carrega com perfil, cache reusado, versao 426', () => {
  const w = read('assets/hy-mt3-worker.js');
  assert.match(w, /cache_type_k: pf\.cacheTypeK/);
  assert.match(w, /warmup: false/);
  assert.match(w, /ja-baixado-conferindo-hash/);
  assert.doesNotMatch(w, /n_ctx: pinos\.nCtx/);
  const m = read('assets/modelo-local.js');
  assert.match(m, /tradutor-hy-mt3-carregando/);
  assert.match(m, /quant menor oficial|Quant menor oficial/);
  assert.equal(read('versao.txt').trim(), '1.2.138');
  assert.match(read('swarm.html'), /v1.2.138/);
  assert.match(read('forja.html'), /v1.2.138/);
});
import { isMangaInvariantText } from '../assets/manga-invariante.js';
import { planoLocalLeveG15 } from '../assets/modelo-local.js';
test('parcial14: simbolo da arte e invariante, nao sem traducao', () => {
  for (const t of ['⑦','⑧','⑨','④','ー','SS','N','k','/ ⑦'.replace('/ ','')])
    assert.equal(isMangaInvariantText(t), true, t);
  assert.equal(isMangaInvariantText('おい'), false);
});
test('local leve G15: Qwen3 0.6B GGUF primeiro, wllama CPU sem WebGPU', () => {
  const p = planoLocalLeveG15({ deviceMemory: 4 });
  assert.equal(p.modeloId, 'qwen3-0.6b-gguf');
  assert.match(planoLocalLeveG15({ deviceMemory: 4, webgpuOk: false }).texto, /wllama CPU sem WebGPU/);
});
import { ARTE_PRESERVADA_REASONS, isArtePreservada, gerarMaskRects } from '../assets/manga.js';
test('externo auditado: arte preservada e maskRects fallback bbox padding 12', () => {
  assert.ok(ARTE_PRESERVADA_REASONS.includes('titulo-arte-preservada'));
  assert.equal(isArtePreservada('onomatopeia-asterisco-rodape'), true);
  assert.equal(isArtePreservada({ redrawReason: 'balao-plausivel' }), false);
  const r = gerarMaskRects({ bbox: { x0: 100, y0: 100, x1: 200, y1: 160 } }, 1000, 1400);
  assert.deepEqual(r, [{ x: 88, y: 88, width: 124, height: 84 }]);
  assert.deepEqual(gerarMaskRects({}, 1000, 1400), []);
});
import { qcResiduoJapones } from '../assets/manga.js';
test('qcResiduoJapones: isenta arte/invariante/mascara, barra residuo real', () => {
  assert.equal(qcResiduoJapones([{ text: 'ドドド', type: 'onomatopeia', translation: 'Tum' }]).ok, true);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: 'Ei', maskApplied: true }]).ok, true);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: 'Ei', redrawReason: 'titulo-arte-preservada' }]).ok, true);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: '' }]).ok, false);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: 'おい', maskApplied: true }]).ok, false);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: 'Ei', action: 'note' }]).ok, false);
  assert.equal(qcResiduoJapones([{ text: 'おい', translation: 'Ei' }]).ok, false);
});
import { qcJbc } from '../assets/manga.js';
test('qcJbc arte preservada nao barra, fala vazia barra', () => {
  assert.equal(qcJbc([{ text: 'ONE PIECE', type: 'titulo', translation: 'ONE PIECE', action: 'note', redrawReason: 'titulo-arte-preservada' }]).ok, true);
  assert.equal(qcJbc([{ text: 'ドド', type: 'onomatopeia', translation: 'Tum', rodapeNota: true, redrawReason: 'onomatopeia-asterisco-rodape' }]).ok, true);
  assert.equal(qcJbc([{ text: 'おい', type: 'fala', translation: '', action: 'note' }]).ok, false);
});
import { qcRecompilada } from '../assets/manga.js';
test('qcRecompilada: overlay sem mascara barra, arte preservada passa', () => {
  assert.equal(qcRecompilada([{ text: '待て', translation: 'Espera' }]).ok, false);
  assert.equal(qcRecompilada([{ text: '待て', translation: 'Espera', maskApplied: true }]).ok, true);
  assert.equal(qcRecompilada([{ text: 'ドン', type: 'sfx', preserved: true }]).ok, true);
  assert.equal(qcRecompilada([{ text: '題', type: 'titulo', translation: 'T', redrawReason: 'titulo-arte-preservada' }]).ok, true);
});
import { qcPixels } from '../assets/manga.js';
test('qcPixels: zona conhecida isenta, sombra revisao, tinta real barra', () => {
  const W = 100, H = 100, data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 10; y < 30; y++) for (let x = 10; x < 20; x++) {
    const i = (y * W + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0;
  }
  assert.equal(qcPixels(data, W, H, {}).ok, false);
  assert.equal(qcPixels(data, W, H, { regioesConhecidas: [{ x: 0, y: 0, width: 40, height: 40 }] }).ok, true);
  const sombra = qcPixels(data, W, H, { regioesConhecidas: [{ x: 0, y: 0, width: 40, height: 40 }],
    detectorSombra: [{ x: 50, y: 50, width: 10, height: 10 }] });
  assert.equal(sombra.ok, false);
  assert.equal(sombra.estado, 'revisao-detector-sombra');
});
import { decidirRedraw } from '../assets/manga.js';
test('decidirRedraw titulo/adaptar/nota, nota fala barra JBC', () => {
  const titulo = decidirRedraw({ text: 'ONE PIECE', type: 'titulo', translation: 'ONE PIECE', bbox: { x0: 0, y0: 0, x1: 200, y1: 60 } });
  assert.equal(titulo.decisao, 'titulo-preservado');
  const nota = decidirRedraw({ text: 'ドド', type: 'onomatopeia', translation: 'Tum', bbox: { x0: 0, y0: 0, x1: 80, y1: 80 } });
  assert.equal(nota.decisao, 'nota'); assert.equal(nota.barraJbc, false);
  const falaNota = { text: 'おい', type: 'fala', translation: 'Ei', action: 'note' };
  assert.equal(qcJbc([falaNota]).ok, false);
});
import { qcOk } from '../assets/manga.js';
test('qcOk: detector revisao metadado, sem balao barra Pronto', () => {
  const base = { residuo: { ok: true }, jbc: { ok: true }, recompilada: { ok: true } };
  assert.equal(qcOk({ ...base, detectorRevisao: [{ pagina: 1 }], detectorFracos: 2 }).ok, true);
  assert.equal(qcOk({ ...base, detectorSemBalao: 1 }).ok, false);
  assert.equal(qcOk({ ...base, jbc: { ok: false } }).ok, false);
  assert.equal(qcOk({}).ok, false);
});
test('arte preservada QCs: legenda/fala nota barra, paint sem mascara barra', () => {
  assert.equal(qcJbc([{ text: '危険', type: 'legenda', translation: 'Perigo', action: 'note', redrawReason: 'titulo-arte-preservada' }]).ok, false);
  assert.equal(qcJbc([{ text: 'おい', type: 'fala', translation: 'Ei', action: 'note', redrawReason: 'titulo-arte-preservada' }]).ok, false);
  assert.equal(qcRecompilada([{ text: '待て', type: 'fala', translation: 'Espera', action: 'paint' }]).ok, false);
});
import { mangaNoteBox } from '../assets/manga.js';
test('baloes 1,2,35,36: onomatopeia preservada passa, tipografia fala barra, noteBox na pagina', () => {
  assert.equal(isArtePreservada('ocr-confianca-baixa'), true);
  assert.equal(qcJbc([{ text: 'る', type: 'onomatopeia', translation: 'ru', rodapeNota: true, redrawReason: 'ocr-confianca-baixa' }]).ok, true);
  assert.equal(qcJbc([{ text: 'ア お み わ', type: 'fala', translation: 'a', action: 'note', redrawReason: 'tipografia-nao-coube-ou-fundo-variado' }]).ok, false);
  const nb = mangaNoteBox({ bbox: { x0: 900, y0: 1300, x1: 980, y1: 1380 } }, 1000, 1400);
  assert.ok(nb.x + nb.width <= 1000 && nb.y + nb.height <= 1400);
});
