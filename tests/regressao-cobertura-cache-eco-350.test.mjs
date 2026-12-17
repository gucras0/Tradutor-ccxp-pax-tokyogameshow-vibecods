// Campo 16/12 23:09 (ZIP v1.1.348, CBZ 52 páginas): regressão.
// A chave do cache da visão mudou (v2->v3) e o guardado bom foi
// ignorado: 46 páginas relidas, 4 falharam com JSON inválido sem
// retry e caíram no OCR local (51 balões sem tradução), e os
// rejeitados saltaram de 3 para 74 (eco 69, caixa-gigante 4).
// Eco e caixa gigante são recuperáveis: eco vai para o lote de
// tradução de texto; caixa gigante vira nota com arte intacta.
// Descartar candidato válido é buraco de cobertura.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateMangaVisionBubbles, visionRetryWaitMs,
  buildMangaVisionPrompt,
} from '../assets/vlm-layout.js';
import { planMangaRedraw, summarizeMangaAudit } from '../assets/manga.js';

const W = 1350, H = 1920;
const cand = over => ({
  text: '行くぞ', translation: 'Vamos lá', type: 'fala',
  x: 600, y: 100, w: 180, h: 220, order: 1, confidence: 0.92,
  orientation: 'vertical', ...over,
});
const validate = bubbles => validateMangaVisionBubbles(
  JSON.stringify({ bubbles, noText: false }), W, H,
  { targetLanguage: 'português brasileiro' });

// Eco: modelo devolveu a transcrição como "tradução". O balão não
// some: entra marcado para o lote de texto traduzir, sem pintar eco.
{
  const r = validate([cand({ translation: '行くぞ' })]);
  assert.equal(r.bubbles.length, 1, 'eco não descarta o balão');
  assert.equal(r.rejected, 0, 'eco recuperado não é rejeitado');
  assert.equal(r.bubbles[0].needsTranslation, true);
  assert.equal(r.salvagedReasons?.eco, 1, 'eco recuperado é contado');
  const plan = planMangaRedraw(
    { ...r.bubbles[0], untranslated: true },
    { pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'preserve', 'eco nunca pinta sobre a arte');
}
// Tradução ainda em japonês (diferente da transcrição): mesmo resgate.
{
  const r = validate([cand({ translation: '行きます' })]);
  assert.equal(r.bubbles.length, 1);
  assert.equal(r.bubbles[0].needsTranslation, true);
  assert.equal(r.salvagedReasons?.['traducao-eco-origem'], 1);
}
// Caixa gigante com tradução de verdade: entra e vira nota, arte intacta.
{
  const r = validate([cand({ x: 40, y: 40, w: 920, h: 760 })]);
  assert.equal(r.bubbles.length, 1, 'caixa gigante não descarta a fala');
  assert.equal(r.rejected, 0);
  assert.equal(r.bubbles[0].giantBox, true);
  assert.equal(r.salvagedReasons?.['caixa-gigante'], 1);
  const plan = planMangaRedraw(r.bubbles[0],
    { pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'note', 'caixa gigante vira nota');
  assert.deepEqual(plan.maskRects, [], 'arte fica intacta');
}
// Candidatos além do teto de leitura são contados, não somem calados.
{
  const many = Array.from({ length: 70 }, (_, i) => cand({
    text: `セリフ${i}`, translation: `fala número ${i}`,
    x: (i % 8) * 120, y: Math.floor(i / 8) * 110, w: 90, h: 90,
    order: i + 1 }));
  const r = validate(many);
  assert.equal(r.bubbles.length + r.rejected, 70,
    'contabilidade: nenhum candidato some sem contagem');
  assert.ok(r.rejectedReasons['excedente-leitura'] >= 6);
}
// JSON inválido/truncado: reparo local antes de derrubar a página.
{
  const good = JSON.stringify({ bubbles: [cand({})], noText: false });
  const truncated = good.slice(0, good.length - 30);
  const r1 = validateMangaVisionBubbles(truncated, W, H,
    { targetLanguage: 'português brasileiro' });
  assert.equal(r1.bubbles.length, 1, 'JSON truncado no fim é reparado');
  const trailing = '{"bubbles":[{"text":"行くぞ","translation":"Vamos lá","type":"fala","x":600,"y":100,"w":180,"h":220,"order":1,"confidence":0.92,},],"noText":false,}';
  const r2 = validateMangaVisionBubbles(trailing, W, H,
    { targetLanguage: 'português brasileiro' });
  assert.equal(r2.bubbles.length, 1, 'vírgula sobrando é reparada');
}
// JSON inválido de verdade é tentado de novo (outra chave), não cai
// direto para o OCR local como nas páginas 10/27/30/32 do campo.
assert.ok(visionRetryWaitMs({ code: 'json_invalido' }, 0) != null,
  'json_invalido tem retry');
assert.ok(visionRetryWaitMs({ code: 'schema_sem_bubbles' }, 0) != null,
  'schema_sem_bubbles tem retry');
// Prompt proíbe copiar o original como tradução (origem dos 69 ecos).
assert.match(buildMangaVisionPrompt({ targetLanguage: 'português brasileiro' }),
  /never copy the original/i);
// Cache: guardado da chave antiga (v2 e formato 343) continua
// valendo; mudar prompt/schema não obriga reler o capítulo inteiro.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /manga-visao:v2/, 'lê o guardado v2');
assert.match(basico, /visionCache/, 'cache da visão ligado');
// Cobertura: página que caiu para OCR de reserva entra em
// paginasParaRevisao, não fica invisível com complete mentindo.
{
  const audit = summarizeMangaAudit({
    stats: { pages: 2, outputPages: 2, bubbles: 1, visionFailures: 1,
      pageCoverage: ['visao', 'ocr-guardado'] },
    pageBubbles: [[{ text: '行くぞ', translation: 'Vamos lá', page: 1 }],
      [{ text: '待て', translation: '待て', page: 2,
        untranslated: true, untranslatedReason: 'sem-traducao' }]],
    ocrFailures: [] });
  assert.deepEqual(audit.metricas.paginasParaRevisao, [2],
    'página OCR de reserva é para revisar');
  assert.equal(audit.complete, false);
}
console.log('regressao-cobertura-cache-eco-350 ok');
