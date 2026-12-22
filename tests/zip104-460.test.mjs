// ZIP104 v459 (1 pagina, 9 baloes, 9 traduzidos, 0 sem traducao,
// Gemini trabalhou, Smol 360 escolhido nao usado, visao 8 chamadas,
// segunda leitura 3 regioes 0 baloes novos 0 falhas): Pronto barrado
// por detector/QC pixels na mesma regiao de rosto/chapeu ja relida e
// confirmada sem texto; quadradinhos dizia semItem=1 fracos=2 mas
// todo estado era casado-com-item; balao 6 refinado vazou para
// ceu/telhado (safe x1=1115, bbox x1=950) e o portugues vazou do
// balao com coluna japonesa visivel. Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarizeMangaAudit, mangaRefinamentoVazouDecision }
  from '../assets/manga.js';
import { identificarQuadradinhos } from '../assets/manga-hibrido.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const forte = { bbox: { x0: 303, y0: 294, x1: 591, y1: 513 }, fill: 0.569,
  inkRatio: 0.0903, coreInkRatio: 0.0775, inkRunsCol: 9, inkRunsRow: 3 };
const fraco = { bbox: { x0: 321, y0: 1302, x1: 477, y1: 1389 }, fill: 0.4,
  inkRatio: 0.02, coreInkRatio: 0.01, inkRunsCol: 2, inkRunsRow: 2 };
const casado = { bbox: { x0: 793, y0: 24, x1: 1008, y1: 272 }, fill: 0.9,
  inkRatio: 0.08, coreInkRatio: 0.06, inkRunsCol: 6, inkRunsRow: 4 };
t('quadradinhos estado nomeia sem-item e fraco, nao tudo casado', () => {
  const q = identificarQuadradinhos([casado, forte, fraco],
    [{ bbox: { x0: 793, y0: 24, x1: 1008, y1: 272 } }],
    { pageWidth: 1179, pageHeight: 1724 });
  assert.equal(q.semItem, 1);
  assert.equal(q.fracos, 1);
  assert.deepEqual(q.quadradinhos.map(x => x.estado),
    ['casado-com-item', 'sem-item-reler', 'fraco-arte-provavel']);
});
const bolha = { type: 'fala', text: 'x', translation: 'Oi',
  redraw: 'paint', bbox: { x0: 100, y0: 100, x1: 300, y1: 300 } };
t('detector forte relido e confirmado sem texto nao barra para sempre', () => {
  const a = summarizeMangaAudit({
    stats: { pages: 1, outputPages: 1, bubbles: 1,
      detectorSemBalao: 1, detectorFracas: 2,
      detectorRevisao: [{ pagina: 1, bbox: { ...forte.bbox } }],
      segundaLeituraRegioes: 3, segundaLeituraConfirmadas: 3,
      segundaLeituraFracasConfirmadas: 2, segundaLeituraFalhas: 0,
      pixelQc: [{ pagina: 1, ok: false,
        sobrou: [{ bbox: { x0: 303, y0: 294, x1: 591, y1: 513 } }] }] },
    pageBubbles: [[bolha]] });
  assert.equal(a.metricas.detectorSemModelo.confirmadoSegundaLeitura, 1);
  assert.equal(a.metricas.detectorSemModelo.semBalaoNaoConfirmado, 0);
  assert.ok(!a.falhas.some(f => f.includes('Detector sombra')));
  assert.ok(!a.falhas.some(f => f.includes('QC pixels')));
  assert.equal(a.complete, true);
});
t('detector forte sem confirmacao segue barrando Pronto', () => {
  const a = summarizeMangaAudit({
    stats: { pages: 1, outputPages: 1, bubbles: 1,
      detectorSemBalao: 1, segundaLeituraConfirmadas: 0,
      segundaLeituraFracasConfirmadas: 0 },
    pageBubbles: [[bolha]] });
  assert.equal(a.metricas.detectorSemModelo.semBalaoNaoConfirmado, 1);
  assert.equal(a.complete, false);
  assert.ok(a.falhas.some(f => f.includes('Detector sombra')));
});
t('refinamento que vaza lateral p/ ceu e recusado, legitimo fica', () => {
  const b6 = mangaRefinamentoVazouDecision(
    { x0: 735.696, y0: 910.272, x1: 950.274, y1: 1177.492 },
    { x0: 703, y0: 846, x1: 1115, y1: 1186 });
  assert.equal(b6.vazou, true);
  const b4 = mangaRefinamentoVazouDecision(
    { x0: 846.522, y0: 570.644, x1: 966.78, y1: 710.288 },
    { x0: 775, y0: 531, x1: 955, y1: 749 });
  assert.equal(b4.vazou, false);
  const b3 = mangaRefinamentoVazouDecision(
    { x0: 123.795, y0: 94.82, x1: 275.886, y1: 313.768 },
    { x0: 121, y0: 84.4, x1: 289, y1: 445.6 });
  assert.equal(b3.vazou, false);
  // letreiro estreito em balao largo cresce dos dois lados: fica
  const estreito = mangaRefinamentoVazouDecision(
    { x0: 445, y0: 255, x1: 535, y1: 475 },
    { x0: 330, y0: 230, x1: 600, y1: 530 });
  assert.equal(estreito.vazou, false);
});
t('recusa e residuo pos-limpeza entram na ancora da auditoria', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes("refinamentoRecusado: bubble.refinamentoRecusado"));
  assert.ok(manga.includes('residuoAposLimpeza: bubble.residuoAposLimpeza'));
  assert.ok(manga.includes("bubble.refinamentoRecusado = 'refinamento-vazou-lateral'"));
});
console.log(`zip104-460 ${ok}/${ok}`);
