// ZIP107 campo v463 (1 pagina, 7 baloes, 7 traduzidos, 0 sem
// traducao, Gemini trabalhou, Smol 135 escolhido nao usado,
// Pronto barrado pela nota balao 6): visual nao Pronto —
// cobertura branca opaca sobre arte variada (baloes 2/5, residuo
// era tinta da arte na mascara), nota da legenda gigante sobre
// o rosto do painel vizinho, e "Na-\nru" com hifen sem QC
// renderizado ligado na auditoria.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaCoverDecision, placeMangaNote,
  summarizeMangaAudit } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('cobertura opaca so interior refinado ou fundo uniforme', () => {
  assert.equal(mangaCoverDecision({ refinedBox: true, spread: 200 }).cover, true);
  assert.equal(mangaCoverDecision({ refinedBox: false, spread: 40 }).cover, true);
  const arte = mangaCoverDecision({ refinedBox: false, spread: 200 });
  assert.equal(arte.cover, false);
  assert.equal(arte.estado, 'sem-cobertura-sobre-arte-variada');
});
t('nota de caixa gigante nao nasce no centro sobre arte', () => {
  const r = placeMangaNote({ x0: 408, y0: 1129, x1: 956, y1: 1640 },
    340, 60, 1179, 1724, []);
  assert.ok(r.y >= 1640, `nota abaixo da caixa, nao no centro: ${JSON.stringify(r)}`);
});
t('balao pequeno mantem nota na ancora', () => {
  const r = placeMangaNote({ x0: 400, y0: 400, x1: 600, y1: 600 },
    200, 50, 1179, 1724, []);
  assert.equal(r.x, 400); assert.equal(r.y, 475);
});
t('QC renderizado ligado: hifen meio palavra barra auditoria', () => {
  const audit = summarizeMangaAudit({ stats: { pages: 1, outputPages: 1 },
    pageBubbles: [[{ text: 'なーる', translation: 'Na-\nru', type: 'fala',
      redraw: 'paint', redrawReason: 'balao-plausivel' }]] });
  assert.equal(audit.complete, false);
  assert.ok(audit.falhas.some(f => f.includes('hifen-meio-palavra')));
});
t('desenho usa a decisao de cobertura nos dois ramos', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok((manga.match(/mangaCoverDecision\(/g) || []).length >= 3);
});
console.log(`zip107-465 ${ok}/${ok}`);
