import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMangaPageSampler, mangaDrawnPageIdentity,
  mangaDrawnCheckpointValido } from '../assets/manga.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');

test('167 identidade do desenho muda com traducao e nao reaproveita errado', () => {
  const page = { name: 'p4.jpg', blob: { size: 12345 } };
  const bubbles = [{ text: 'a', translation: 'A', type: 'fala',
    bbox: { x0: 1, y0: 2, x1: 30, y1: 40 } }];
  const opts = { appVersion: '1.1.486', targetLanguage: 'inglês',
    cacheScope: 'job1' };
  const id1 = mangaDrawnPageIdentity(page, bubbles, opts);
  const id2 = mangaDrawnPageIdentity(page,
    [{ ...bubbles[0], translation: 'B' }], opts);
  assert.notEqual(id1.hash, id2.hash);
  const hit = { schema: 2, qc: { qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true, residuoJapones: 0, redeBalaoReleitura: 'ligada', japonesAvaliado: true, gate: 'PASS' }, identity: id1, width: 800, height: 1200,
    data: new Uint8Array([1, 2, 3]), bubbles: [{ redraw: 'paint' }],
    reportPage: ['## Página 4'], statsDelta: {} };
  assert.equal(mangaDrawnCheckpointValido(hit, id1, 1), true);
  assert.equal(mangaDrawnCheckpointValido(hit, id2, 1), false);
  assert.equal(mangaDrawnCheckpointValido({ ...hit, data: new Uint8Array() }, id1, 1), false);
  assert.equal(mangaDrawnCheckpointValido(hit, id1, 2), false);
});

test('167 sampler libera snapshot da pagina inteira', () => {
  const ctx = { canvas: { width: 2, height: 2 },
    getImageData: () => ({ data: new Uint8ClampedArray(16).fill(255) }) };
  const sampler = createMangaPageSampler(ctx);
  assert.ok(sampler.pixels());
  sampler.liberar();
  assert.equal(sampler.pixels(), null);
});

test('167 checkpoint antes do canvas, grava aguardado, respiro e long-task nomeado', () => {
  const loop = manga.slice(manga.indexOf('const outPages = []'));
  assert.ok(loop.indexOf('drawnPageCache?.get') >= 0);
  assert.ok(loop.indexOf('drawnPageCache?.get') < loop.indexOf('await pageCanvas(page)'));
  assert.match(loop, /await mangaGravarCheckpointDesenho\(\s*options\.drawnPageCache/);
  assert.match(loop, /desenhoPaginas/);
  assert.match(loop, /longTaskDesenho/);
  assert.match(loop, /sampler\.liberar\(\)/);
  assert.match(loop, /page\.canvas = null/);
  assert.match(basico, /drawnPageCache:/);
  assert.match(basico, /desenho:/);
});
