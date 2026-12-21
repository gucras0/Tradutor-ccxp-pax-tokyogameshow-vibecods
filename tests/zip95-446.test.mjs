import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitMangaSpeechExactAnchor, mangaRectOverlapRatio } from '../assets/manga.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const measure = (t, s) => t.length * s * 0.55;
// ZIP95: balao estreito 117x167, vizinho encostando na borda
// vetava tudo e virava nota com residuo (19 notas em 32p).
const anchor = { x: 300, y: 300, width: 117, height: 167 };
const vizinhoBorda = [{ x: 430, y: 300, width: 200, height: 167 }];
const fit = fitMangaSpeechExactAnchor(
  { x: 300, y: 300, width: 117, height: 167 },
  'Eu nao acredito que voce fez isso comigo de novo, serio mesmo?',
  768, 1024, [], measure, { anchor, avoidRects: vizinhoBorda, minFont: 12 });
ok(fit, 'balao estreito pinta sem nota');
ok(fit.layout.size >= 12, 'fonte fala piso 12');
// invasao de verdade continua vetada pela fracao
ok(mangaRectOverlapRatio({x:0,y:0,width:100,height:100},{x:90,y:0,width:100,height:100}) < 0.25, 'encostar nao veta');
ok(mangaRectOverlapRatio({x:0,y:0,width:100,height:100},{x:10,y:0,width:100,height:100}) > 0.25, 'invadir veta');
// deslocamento vertical foge de pintura colocada
const placed = [{ x: 250, y: 390, width: 300, height: 70 }];
const fit2 = fitMangaSpeechExactAnchor(
  { x: 300, y: 300, width: 94, height: 250 },
  'Tudo bem com voce hoje, meu amigo?',
  768, 1024, placed, measure, { anchor: {x:300,y:300,width:94,height:250}, minFont: 12 });
ok(fit2, 'desloca e pinta sem nota');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(manga.includes('mangaRectOverlapRatio(textRect, r) > 0.25'), 'veto por fracao ligado');
ok(manga.includes('[0, -0.28, 0.28]'), 'deslocamento leve ligado');
console.log(`zip95-446 ${n}/${n}`);
