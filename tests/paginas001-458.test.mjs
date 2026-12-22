// Paginas japones 001-010 (capa/anuncio/poster/ranking/logo):
// editorial nao vira nota sobre arte; camada marca em-nota e
// possivel-repetido; traco prolongamento sai da traducao.
// Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isMangaCoverLikePage, mangaPaginaEditorialDecision,
  planMangaRedraw } from '../assets/manga.js';
import { camadaDiplomatica, limparProlongamento } from '../assets/manga-hibrido.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const W = 1179, H = 1724;
// 006/007 ranking: centenas de rostinhos numerados, quase sem fala
const ranking = Array.from({ length: 120 }, (_, i) => ({
  type: 'legenda', text: String(100 + i), translation: String(100 + i),
  bbox: { x0: (i % 12) * 95, y0: Math.floor(i / 12) * 150,
    x1: (i % 12) * 95 + 70, y1: Math.floor(i / 12) * 150 + 40 } }));
ranking.push({ type: 'titulo', text: 'FINAL RANKINGS', translation: 'Classificacao final',
  bbox: { x0: 100, y0: 800, x1: 1000, y1: 950 } });
t('ranking 006/007 e editorial, nao manga comum', () => {
  const d = mangaPaginaEditorialDecision('006.jpg', ranking, W, H);
  assert.equal(d.tipo, 'ranking-poster');
  assert.ok(isMangaCoverLikePage('006.jpg', ranking, W, H));
  const frag = { type: 'legenda', text: '123', translation: '123',
    bbox: { x0: 100, y0: 100, x1: 170, y1: 140 } };
  assert.notEqual(planMangaRedraw(frag,
    { pageWidth: W, pageHeight: H, cover: true }).action, 'note');
});
// 008 logo sozinho no rodape, pagina quase branca
t('logo 008 e editorial marca preservada', () => {
  const logo = [{ type: 'titulo', text: '週刊少年ジャンプ',
    translation: 'Weekly Shonen Jump',
    bbox: { x0: 650, y0: 1450, x1: 1120, y1: 1650 } }];
  const d = mangaPaginaEditorialDecision('008.jpg', logo, W, H);
  assert.equal(d.tipo, 'logo-pagina');
  assert.ok(isMangaCoverLikePage('008.jpg', logo, W, H));
});
// manga comum com muita fala nao vira editorial (parcial29)
t('manga comum nao vira editorial', () => {
  const manga = Array.from({ length: 40 }, (_, i) => ({
    type: 'fala', text: '待ってくださいお願いします', translation: 'Espera, por favor',
    bbox: { x0: 100, y0: i * 40, x1: 500, y1: i * 40 + 120 } }));
  assert.equal(mangaPaginaEditorialDecision('035.jpg', manga, W, H).editorial, false);
  assert.equal(isMangaCoverLikePage('035.jpg', manga, W, H), false);
});
// camada diplomatica: em-nota + possivel-repetido, nada some
t('camada marca em-nota e possivel-repetido', () => {
  const b = { page: 3, text: '降臨', translation: 'Descida', redraw: 'note' };
  const dup = { page: 1, text: '待って…あのっ…！', translation: 'Espera' };
  const r = camadaDiplomatica([b, dup, { ...dup, translation: 'Espere' },
    { ...dup, page: 2 }]);
  assert.ok(r.registros[0].marcas.includes('em-nota'));
  assert.ok(r.registros[1].marcas.includes('possivel-repetido'));
  assert.ok(r.registros[2].marcas.includes('possivel-repetido'));
  assert.ok(!r.registros[3].marcas.includes('possivel-repetido'));
  assert.equal(r.total, 4);
});
t('traco solto sai, japones fica, manga.js usa', () => {
  assert.equal(limparProlongamento('Uouー! Vem!'), 'Uou! Vem!');
  assert.equal(limparProlongamento('うおおー'), 'うおおー');
  const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(s, /limparProlongamento\(/);
});
console.log(`paginas001-458 ${ok}/5`);
