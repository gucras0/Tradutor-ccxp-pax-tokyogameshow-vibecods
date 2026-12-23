import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scriptsJaponeses, planSegundaLeituraRegioes,
  mergeSegundaLeituraBubbles, mangaLeituraCompletaQC }
  from '../assets/manga.js';
import { buildMangaVisionPrompt } from '../assets/vlm-layout.js';

test('scripts hiragana katakana kanji todos contados', () => {
  const s = scriptsJaponeses('あいうアイウ漢字');
  assert.equal(s.hiragana, 3); assert.equal(s.katakana, 3);
  assert.equal(s.kanji, 2); assert.equal(s.total, 8);
});

test('segunda leitura planeja regioes tinta sem balao com margem', () => {
  const missed = [{ bbox: { x: 100, y: 200, width: 80, height: 300 } },
    { bbox: { x: 900, y: 50, width: 60, height: 60 } }];
  const plan = planSegundaLeituraRegioes(missed, 1000, 1400);
  assert.equal(plan.length, 2);
  assert.ok(plan[0].crop.x < 100 && plan[0].crop.y < 200);
  assert.ok(plan[1].crop.x + plan[1].crop.width <= 1000);
  assert.equal(plan[0].motivo, 'tinta-sem-balao-segunda-leitura');
});

test('merge segunda leitura dedup sobreposicao e texto, mantem novo', () => {
  const existentes = [{ text: '行くぞ', bbox: { x0: 100, y0: 100, x1: 200, y1: 300 } }];
  const novos = [
    { text: '行くぞ', bbox: { x0: 105, y0: 105, x1: 195, y1: 295 } },
    { text: '待って', translation: 'Espera', bbox: { x0: 500, y0: 100, x1: 600, y1: 300 } },
    { text: '', bbox: { x0: 700, y0: 100, x1: 760, y1: 200 } }];
  const r = mergeSegundaLeituraBubbles(existentes, novos, 1);
  assert.equal(r.adicionados, 1); assert.equal(r.bubbles.length, 2);
  assert.equal(r.bubbles[1].segundaLeitura, true);
  assert.equal(r.bubbles[1].page, 1);
});

test('QC leitura completa barra regiao nao relida ou sem traducao', () => {
  assert.equal(mangaLeituraCompletaQC({ regioesSemBalao: 2,
    regioesRelidas: 2, baloesNovos: 2, semTraducao: 0 }).ok, true);
  const ruim = mangaLeituraCompletaQC({ regioesSemBalao: 3,
    regioesRelidas: 1, baloesNovos: 1, semTraducao: 1 });
  assert.equal(ruim.ok, false);
  assert.ok(ruim.falhas.some(f => /não lida|nao lida/.test(f)));
});

test('prompt visao manda varrer hiragana katakana kanji sem pular', () => {
  const p = buildMangaVisionPrompt({});
  assert.match(p, /hiragana/i); assert.match(p, /katakana/i);
  assert.match(p, /kanji/i); assert.match(p, /EVERY/);
});

test('tela local simples leve baixar progresso erro nomeado', () => {
  const src = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
  assert.match(src, /modelo-local-baixar/);
  assert.match(src, /modelo-local-progresso/);
  assert.match(src, /filter\(m => m\.id === MODELO_PRINCIPAL_ID\)[\s\S]{0,200}selected/);
});

test('circuito real segunda leitura ligado visao e OCR', () => {
  const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(src, /segundaLeituraVisao/);
  assert.match(src, /segundaLeituraOcr/);
  assert.match(src, /stats\.segundaLeituraRegioes/);
});
