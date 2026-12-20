import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planMangaRedraw, mangaLeituraCompletaQC, mangaMaskUnionDecision }
  from '../assets/manga.js';
const W = 1179, H = 1724;
test('parcial19 balao1 titulo coluna vertical estreita pinta lugar exato', () => {
  const b = { type: 'titulo', vision: true,
    text: 'すえながゆうきせんせいアンドもうえたかまさせんせいのまんががよめるのはしゅうかんしょうねんジャンプだけ!!',
    translation: 'Ler o mangá dos professores só na Weekly Shonen Jump!! Apoio caloroso!!',
    bbox: { x0: 1037.52, y0: 137.92, x1: 1084.68, y1: 1611.94 },
    lineBoxes: [{ x0: 1037.52, y0: 137.92, x1: 1084.68, y1: 1611.94 }] };
  const plan = planMangaRedraw(b, { pageWidth: W, pageHeight: H,
    targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'paint', plan.reason);
  assert.ok(plan.maskRects.length >= 1);
  for (const r of plan.maskRects) assert.ok(r.width <= W * 0.12, 'mascara so coluna');
  assert.ok(plan.box.x >= b.bbox.x0 - 30 && plan.box.x + plan.box.width <= W);
  // painel largo continua nota
  const largo = planMangaRedraw({ ...b, bbox: { x0: 100, y0: 100, x1: 1000, y1: 1500 },
    lineBoxes: [{ x0: 100, y0: 100, x1: 1000, y1: 1500 }] },
    { pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });
  assert.equal(largo.action, 'note');
});
test('leitura nao declara completa com residuo ou fraco sem correspondente', () => {
  const r = mangaLeituraCompletaQC({ regioesSemBalao: 0, regioesRelidas: 0,
    baloesNovos: 0, semTraducao: 0, residuo: 1, fracosSemCorrespondente: 1 });
  assert.equal(r.ok, false);
  assert.equal(r.estado, 'leitura-incompleta');
  assert.ok(r.falhas.some(f => /resíduo|residuo/i.test(f)));
  assert.equal(mangaLeituraCompletaQC({}).estado, 'leitura-completa');
});
test('mascara coluna titulo nao e gigante, painel sim', () => {
  assert.equal(mangaMaskUnionDecision(
    { x: 1015, y: 120, width: 90, height: 1500 }, W, H).paint, true);
  assert.equal(mangaMaskUnionDecision(
    { x: 0, y: 0, width: 900, height: 900 }, W, H).paint, false);
});
import { mangaVerticalMarginLayout, layoutMangaLegendText } from '../assets/manga.js';
import { readFileSync } from 'node:fs';
test('margem vertical horizontal faixa lateral palavra inteira sem hifen', () => {
  const measure = (t, s) => t.length * s * 0.55;
  const l = mangaVerticalMarginLayout('Apoio caloroso por favor', { x: 959, y: 137, width: 220, height: 1474 }, measure);
  assert.equal(l.fits, true); assert.equal(l.hifen, false);
  assert.ok(l.lines.every(x => !x.endsWith('-')));
  const estreita = layoutMangaLegendText('caloroso', { x: 0, y: 0, width: 50, height: 400 }, measure);
  assert.ok(estreita.lines.every(x => !x.endsWith('-')));
});
test('log nominal visivel e cabecalho frio honesto', () => {
  const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(src, /logUnified\('quem-trabalhou'/);
  assert.match(src, /nao-medida-navegador/);
  assert.match(src, /parcial-sem-prova-fria/);
});
