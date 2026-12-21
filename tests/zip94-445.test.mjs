import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitMangaSpeechExactAnchor, fitMangaPaintBox } from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const measure = (t, s) => t.length * s * 0.55;
// ZIP94: balao alto estreito (95x405) com vizinho embaixo: altura
// menor cabe sem virar nota com residuo.
const anchor = { x: 28, y: 323, width: 95, height: 405 };
const placed = [{ x: 0, y: 700, width: 300, height: 200 }];
const fit = fitMangaSpeechExactAnchor(
  { x: 28, y: 323, width: 95, height: 405 },
  'Eu nao vou deixar voce ir embora assim, entendeu bem?',
  768, 1024, placed, measure, { anchor, minFont: 12 });
ok(fit, 'balao alto pinta no lugar sem nota');
ok(fit.layout.size >= 12, 'fonte fala piso 12');
// calor: busca leve ainda encaixa e nao explode combinacoes
const leve = fitMangaPaintBox({ x: 300, y: 300, width: 160, height: 220 },
  'Tudo bem com voce?', 768, 1024, [], measure,
  { shape: true, leve: true, anchor: { x: 300, y: 300, width: 160, height: 220 } });
ok(leve, 'busca leve encaixa');
ok(leve.candidates.length <= 8, 'busca leve teto 8 candidatas');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(manga.includes('leve: mangaOcrWeakDevice()'), 'fraco usa busca leve');
ok(manga.includes('[1, 0.8, 0.65, 0.5, 1.25, 1.5, 1.9]'), 'altura menor segunda chance');
console.log(`zip94-445 ${n}/${n}`);
