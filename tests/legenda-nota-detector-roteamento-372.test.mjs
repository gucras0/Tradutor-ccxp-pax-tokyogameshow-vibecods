// Auditoria Google da página piloto 35 (v1.1.369): a nota da placa
// era chamada de balão, o detector sombra contava região já coberta
// por legenda e o roteamento pós-leitura fingia economia executada.
import assert from 'node:assert/strict';
import { classifyMangaNoteAudit, summarizeMangaAudit } from '../assets/manga.js';
import { compareDetectorCoverage, planMangaHybridRouting }
  from '../assets/manga-hibrido.js';

// Legenda/placa sobre arte é nomeada como legenda, não como balão.
// A regra anterior do ZIP70 continua: nota ao lado do original não
// é reconstrução completa; só a atribuição fica honesta.
const notes = classifyMangaNoteAudit([
  { type: 'legenda', redraw: 'note' },
  { type: 'titulo', redraw: 'note' },
  { type: 'fala', redraw: 'note' },
  { type: 'manuscrito', redraw: 'note' },
  { type: 'onomatopeia', redraw: 'note',
    redrawReason: 'onomatopeia-asterisco-rodape' },
]);
assert.equal(notes.speechNotes, 2);
assert.equal(notes.artNotes, 2);
assert.equal(notes.shouldMarkIncomplete, true);
assert.ok(notes.falhas.some(f => /legenda\(s\)\/placa/.test(f)));
assert.ok(notes.falhas.some(f => /balão\(ões\) de fala/.test(f)));

const audit = summarizeMangaAudit({
  stats: { pages: 1, outputPages: 1, bubbles: 2,
    pageCoverage: ['visao-guardada'], visionCachedPages: 1 },
  pageBubbles: [[
    { text: '展望露天風呂', translation: 'Banho panorâmico',
      type: 'legenda', redraw: 'note', page: 1, vision: true,
      orientation: 'horizontal', confidence: 95,
      bbox: { x0: 400, y0: 100, x1: 520, y1: 150 } },
    { text: '35', translation: '35', type: 'legenda', invariant: true,
      redraw: 'preserve', page: 1, vision: true,
      orientation: 'horizontal', confidence: 99,
      bbox: { x0: 450, y0: 1300, x1: 480, y1: 1330 } },
  ]],
});
assert.equal(audit.complete, false,
  'nota ao lado do original continua incompleta (ZIP70)');
assert.ok(audit.falhas.some(f => /legenda\(s\)\/placa/.test(f)));
assert.ok(!audit.falhas.some(f => /balão\(ões\) traduzido/.test(f)),
  'legenda não é chamada de balão');
assert.equal(audit.metricas.notasLegendaArte, 1);
assert.equal(audit.metricas.notasFala, 0);
assert.equal(audit.metricas.roteamentoHibrido.executado, false);
assert.equal(audit.metricas.roteamentoHibrido.momento,
  'pos-leitura-auditoria');
assert.equal(audit.metricas.roteamentoHibrido.economiaChamadas,
  'nao-medida');
assert.equal(audit.metricas.roteamentoHibrido.counts['ja-lido-visao'], 2);

// Detector: candidato que cerca a legenda já detectada casa com ela,
// mesmo quando a caixa do letreiro é bem menor que o interior claro.
const signCandidate = { bbox: { x0: 380, y0: 80, x1: 560, y1: 180 },
  fill: 0.82, inkRatio: 0.05, coreInkRatio: 0.04,
  pageWidth: 959, pageHeight: 1400 };
const covered = compareDetectorCoverage([signCandidate], [{
  type: 'legenda', bbox: { x0: 430, y0: 115, x1: 510, y1: 145 },
}]);
assert.equal(covered.matched, 1);
assert.equal(covered.missed.length, 0);

// Região clara enorme/irregular de painel não vira alerta forte;
// fica contada como fraca, sem esconder a medição.
const panel = { bbox: { x0: 20, y0: 20, x1: 920, y1: 520 },
  fill: 0.46, inkRatio: 0.01, coreInkRatio: 0.002,
  pageWidth: 959, pageHeight: 1400 };
const weak = compareDetectorCoverage([panel], []);
assert.equal(weak.missed.length, 0);
assert.equal(weak.weakMissed.length, 1);
assert.ok(weak.weakMissed[0].shadowReasons.length > 0);

// Candidato plausível sem item correspondente continua alerta forte.
const lostSpeech = { bbox: { x0: 650, y0: 200, x1: 850, y1: 480 },
  fill: 0.78, inkRatio: 0.06, coreInkRatio: 0.05,
  pageWidth: 959, pageHeight: 1400 };
const lost = compareDetectorCoverage([lostSpeech], []);
assert.equal(lost.missed.length, 1);
assert.equal(lost.weakMissed.length, 0);

// Roteamento: origem manda. Quem a visão já leu não vira "local";
// OCR vertical restrito não vira sucesso local; confiança ausente
// não é confiança medida.
const routing = planMangaHybridRouting([
  { text: '縦', orientation: 'vertical', confidence: 95, page: 1,
    vision: true, source: 'visao-ia' },
  { text: 'hello', orientation: 'horizontal', confidence: 95, page: 1 },
  { text: 'sem confianca', orientation: 'horizontal',
    confidence: null, page: 1 },
  { text: '縦', orientation: 'vertical', confidence: 95, page: 1 },
], { secondOpinionBudget: 1 });
assert.deepEqual(routing.routes.map(r => r.route),
  ['ja-lido-visao', 'local', 'segunda-opiniao', 'visao-nuvem']);
assert.equal(routing.executed, false);
assert.equal(routing.economiaChamadas, 'nao-medida');

const restricted = planMangaHybridRouting([
  { text: '縦', orientation: 'vertical', confidence: 95, page: 1 },
], { restricted: true });
assert.equal(restricted.routes[0].route, 'local-revisar');
assert.equal(restricted.routes[0].reason,
  'vertical-restrito-ocr-local-fraco');

console.log('legenda-nota-detector-roteamento-372: ok');
