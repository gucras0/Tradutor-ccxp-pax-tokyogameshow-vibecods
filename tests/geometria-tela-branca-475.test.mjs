import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaJapaneseCoverRects, mangaCoverRectsSemPintura,
  mangaResiduoFinalNosBaloes, cleanMangaLetteringRegions }
  from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// 1 tela branca: sem intersecao com mascara, nunca retangulo inteiro
ok(mangaJapaneseCoverRects({ bbox: { x0: 100, y0: 100, x1: 300, y1: 200 } },
  [{ x: 500, y: 500, width: 50, height: 50 }]).length === 0,
  'sem fallback tela branca inteira');
// 2 cobertura so nas linhas do letreiro, nao na uniao do bbox
const b = { text: 'あいう', bbox: { x0: 100, y0: 100, x1: 300, y1: 220 },
  lineBoxes: [{ x0: 120, y0: 110, x1: 180, y1: 130 },
    { x0: 120, y0: 180, x1: 180, y1: 200 }] };
const cov = mangaJapaneseCoverRects(b, [{ x: 90, y: 90, width: 220, height: 140 }]);
ok(cov.length === 2 && cov.every(r => r.width <= 66 && r.height <= 26),
  'cobertura so linhas: ' + JSON.stringify(cov));
ok(!cov.some(r => r.y > 135 && r.y < 175), 'arte entre linhas visivel');
// 3 cobertura nao apaga portugues ja pintado do vizinho
const sem = mangaCoverRectsSemPintura(
  [{ x: 0, y: 0, width: 100, height: 40 }],
  [{ x: 40, y: 0, width: 20, height: 40 }]);
ok(sem.length === 2 && sem.every(r => r.x + r.width <= 40 || r.x >= 60),
  'cobertura recorta pintura vizinha');
// 4 japones vivo dentro do balao na imagem final barra (nao isento)
const W = 200, H = 200, px = new Uint8ClampedArray(W * H * 4).fill(255);
for (let y = 60; y < 90; y++) for (let x = 130; x < 160; x++) {
  const i = (y * W + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
const res = mangaResiduoFinalNosBaloes(px, W, H,
  [{ type: 'fala', text: 'あ', translation: 'Oi',
     bbox: { x0: 40, y0: 40, x1: 180, y1: 120 } }],
  [{ x: 50, y: 60, width: 60, height: 30 }]);
ok(res.ok === false && res.sobrou.length >= 1, 'japones vivo no balao nomeado');
// 5 onomatopeia preservada nao vira residuo de fala
const sfx = mangaResiduoFinalNosBaloes(px, W, H,
  [{ type: 'onomatopeia', text: 'ドン', translation: 'Bum',
     bbox: { x0: 40, y0: 40, x1: 180, y1: 120 } }], []);
ok(sfx.ok === true, 'sfx preservado isento');
// 6 traco de arte encostado no texto sobrevive a limpeza
const pg = new Uint8ClampedArray(80 * 80 * 4).fill(255);
for (let y = 0; y < 80; y++) { const i = (y * 80 + 20) * 4;
  pg[i] = pg[i + 1] = pg[i + 2] = 0; }
for (let y = 35; y < 45; y++) for (let x = 35; x < 42; x++) {
  const i = (y * 80 + x) * 4; pg[i] = pg[i + 1] = pg[i + 2] = 0; }
const reg = cleanMangaLetteringRegions(pg, 80, 80,
  [{ x: 10, y: 25, width: 50, height: 30 }]);
ok(reg && reg.data[((40 - reg.y) * reg.width + (20 - reg.x)) * 4] < 90,
  'traco de arte sobrevive');
// 7 fiacao: QC final e cobertura usam as funcoes novas
const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
ok((src.match(/mangaCoverRectsSemPintura\(/g) || []).length >= 3, 'cobertura sem pintura ligada');
ok(src.includes('mangaResiduoFinalNosBaloesAsync(finalPx.data'), 'qc final ligado');
console.log(`geometria-tela-branca-475: ${n}/${n} ok`);
