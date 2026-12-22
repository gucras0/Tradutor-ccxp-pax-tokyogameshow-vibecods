// ZIP101 v452 (0 sem traducao, residuo 1 legenda 15x26 nota,
// tinta 1) + diagramacao quadradinhos + tutorial manga v453.
// Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitMangaSpeechExactAnchor, identificarQuadradinhos }
  from '../assets/manga.js';
import { TUTORIALS } from '../assets/guia.js';

let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok', nome); };
const measure = (texto, size) => texto.length * size * 0.55;

t('ZIP101 legenda miuda 15x26 pinta no lugar, sem nota', () => {
  const anchor = { x: 220, y: 592, width: 15, height: 26 };
  const fit = fitMangaSpeechExactAnchor({ ...anchor },
    'Naquela noite, tudo mudou para sempre', 1024, 827, [],
    measure, { anchor, minFont: 10 });
  assert.ok(fit, 'legenda miuda nao coube em nenhuma altura');
  assert.ok(fit.layout.size >= 10);
  const cx = fit.textRect.x + fit.textRect.width / 2;
  assert.ok(cx >= anchor.x - 60 && cx <= anchor.x + anchor.width + 60);
});
t('quadradinhos: todos identificados, nenhum some', () => {
  const cand = [
    { bbox: { x0: 0, y0: 0, x1: 900, y1: 700 }, fill: 0.9,
      inkRatio: 0.05, coreInkRatio: 0.05, inkRuns: { col: 9, row: 9 },
      pageWidth: 1000, pageHeight: 800 },
    { bbox: { x0: 100, y0: 100, x1: 300, y1: 220 }, fill: 0.9,
      inkRatio: 0.08, coreInkRatio: 0.08, inkRuns: { col: 6, row: 5 },
      pageWidth: 1000, pageHeight: 800 },
    { bbox: { x0: 600, y0: 500, x1: 760, y1: 620 }, fill: 0.9,
      inkRatio: 0.08, coreInkRatio: 0.08, inkRuns: { col: 6, row: 5 },
      pageWidth: 1000, pageHeight: 800 },
  ];
  const bubbles = [{ type: 'fala', translation: 'Oi',
    bbox: { x0: 140, y0: 130, x1: 260, y1: 190 } }];
  const q = identificarQuadradinhos(cand, bubbles,
    { pageWidth: 1000, pageHeight: 800, page: 1 });
  assert.equal(q.total, 3);
  assert.equal(q.quadradinhos.length, 3);
  assert.equal(q.completo, true);
  assert.equal(q.quadradinhos[0].classe, 'painel');
  assert.ok(q.semItem >= 1, 'cercado sem item nomeado p/ reler');
  assert.equal(q.itensLidos[0].estado, 'lido-e-traduzido');
});
t('tutorial manga existe e explica quadradinhos', () => {
  const tut = TUTORIALS.find(x => x.id === 'manga');
  assert.ok(tut);
  assert.match(tut.pt.join(' '), /quadradinhos/);
  assert.match(tut.pt.join(' '), /Traduzir - estou com sorte/);
  assert.match(tut.pt.join(' '), /sem fundo branco/);
  const guia = readFileSync(new URL('../assets/guia.js',
    import.meta.url), 'utf8');
  assert.match(guia, /Mangá e quadradinhos/);
});
t('inventario ligado na auditoria e no relatorio', () => {
  const m = readFileSync(new URL('../assets/manga.js',
    import.meta.url), 'utf8');
  assert.match(m, /identificarQuadradinhos\(candidatos, bubbles/);
  assert.match(m, /quadradinhos: stats\.quadradinhos/);
  assert.match(m, /Quadradinhos pagina/);
});
console.log('zip101-453', ok + '/' + ok);
