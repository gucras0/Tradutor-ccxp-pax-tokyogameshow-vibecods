// Veredito externo v408 (19/12/2026): brechas entre vlm-layout e
// manga.js, invariante estreito, mês com pontuação, duplicata só
// prev, OCR sem subfase nomeada e ritmo misturando cache.
import assert from 'node:assert/strict';
import { isMangaTitleInvariant, isMangaInvariantText,
  mangaDuplicateSuffix, fixMangaMonthTranslation, planMangaRedraw,
  summarizeMangaAudit, planMangaEspelhoOnu, mangaInnerFrame, mangaCleanerChoice, mangaJapaneseResidueQC, mangaRecompiledPageQC, planNanoBananaRecompile, qcNanoBananaRecompile, AUTOAUDITORIA_PERMANENTE, RECOMPILE_PROVIDERS, providerTicketRecord, SWARM_BOARD_RULES, orderProvidersByProof, runProviderCascade, VIDEO_PROVIDERS, mangaJbcQc, COLORIZE_OPTION } from '../assets/manga.js';
import { validateMangaVisionBubbles } from '../assets/vlm-layout.js';
import { ocrLiveText, ocrLongDocNotice } from '../assets/instantaneo.js';

// Título/placa não depende só de type=titulo.
assert.equal(isMangaTitleInvariant({ text: 'ONE PIECE', type: 'legenda' }), true);
assert.equal(isMangaTitleInvariant({ text: 'EXIT', type: 'legenda' }), false); // v415 veredito v414: placa traduzivel traduz
assert.equal(isMangaTitleInvariant({ text: 'Vamos embora agora', type: 'legenda' }), false);
assert.equal(isMangaTitleInvariant({ text: 'ONE PIECE', type: 'fala' }), false);
// Códigos razoáveis, sem liberar fala comum.
for (const code of ['2-B', 'ROOM 204', 'B-12F', '3P', 'A1'])
  assert.equal(isMangaInvariantText(code), true, code);
for (const fala of ['tenho 2 gatos', 'capítulo 12 começa', 'oi'])
  assert.equal(isMangaInvariantText(fala), false, fala);
// Mês com pontuação ao redor.
assert.equal(fixMangaMonthTranslation('9月。', '9 de Setembro.'), 'Setembro.');
assert.equal(fixMangaMonthTranslation(' 9月 ', '9 de setembro!'), 'Setembro!');
// Duplicata: sufixo curto e tradução sem repetir o fim exato.
assert.equal(mangaDuplicateSuffix(
  { text: '「好きな奴お前だもん」', translation: 'A pessoa que eu gosto é você, ué' },
  { text: 'お前だもん」', translation: 'é você, ué」' }), true);
assert.equal(mangaDuplicateSuffix(
  { text: '行くぞ', translation: 'Vamos' },
  { text: '行くぞ', translation: 'Vamos' }), false, 'fala repetida legítima não some');
// vlm-layout alinhado: ONE PIECE/2-B invariant na visão.
const vis = validateMangaVisionBubbles({ bubbles: [
  { text: 'ONE PIECE', translation: 'ONE PIECE', type: 'legenda', x: 10, y: 10, w: 200, h: 40, confidence: 0.95 },
  { text: '2-B', translation: '2-B', type: 'legenda', x: 10, y: 100, w: 60, h: 40, confidence: 0.95 },
  { text: 'ROOM 204', translation: 'ROOM 204', type: 'legenda', x: 10, y: 200, w: 120, h: 40, confidence: 0.95 },
] }, 1000, 1400, { targetLanguage: 'português' });
assert.equal(vis.bubbles.length, 3);
assert.ok(vis.bubbles.every(b => b.invariant === true && !b.needsTranslation),
  JSON.stringify(vis.bubbles));
// Integração plan+audit: invariante preservado não derruba complete.
const bubbles = vis.bubbles.map(b => {
  const plan = planMangaRedraw(b, { pageWidth: 1000, pageHeight: 1400 });
  return { ...b, page: 1, redraw: plan.action, redrawReason: plan.reason };
});
assert.equal(summarizeMangaAudit({ stats: { pages: 1, outputPages: 1, bubbles: 3 },
  pageBubbles: [bubbles] }).complete, true);
// OCR subfases nomeadas, nunca "lendo" antes de ler.
for (const [phase, needle] of [['baixando-motor', 'baixando o motor'],
  ['carregando-motor', 'baixando o motor'], ['renderizando-pagina', 'renderizando a página 7'],
  ['renderizando', 'renderizando a página 7'], ['preprocessando', 'preparando a página 7'],
  ['salvando', 'guardando a página 7'], ['cache', 'guardado'],
  ['parando', 'Parando']]) {
  const t = ocrLiveText({ phase, page: 7, done: 0, total: 287,
    elapsedMs: 40000, sinceProgressMs: 40000 });
  assert.ok(t.includes(needle), phase + ': ' + t);
  assert.ok(!t.includes('continuo lendo'), phase + ' não finge leitura: ' + t);
}
// Ritmo só páginas novas desta rodada.
const ritmo = ocrLiveText({ phase: 'reconhecendo', page: 100, done: 100,
  total: 287, elapsedMs: 60000, freshDone: 2 });
assert.ok(ritmo.includes('ritmo medido 2 páginas/min'), ritmo);
assert.ok(ocrLiveText({ phase: 'reconhecendo', page: 100, done: 100,
  total: 287, elapsedMs: 60000, freshDone: 0 }).includes('sem-amostra'));
// Aviso documento longo: lotes/pausas/persist nomeados, sem estimativa inventada.
const aviso = ocrLongDocNotice({ total: 287, persisted: false });
assert.ok(aviso.includes('287') && aviso.includes('60') && aviso.includes('pausa'), aviso);
assert.ok(aviso.includes('persist'), aviso);
assert.equal(ocrLongDocNotice({ total: 10, persisted: true }), '');
// Espelho ONU bilíngue: original intacto, tradução ao lado mesmo tamanho.
const esp = planMangaEspelhoOnu({ bbox: { x0: 100, y0: 50, x1: 180, y1: 200 } },
  { pageWidth: 1000, pageHeight: 1400 });
assert.equal(esp.action, 'espelho');
assert.equal(esp.originalPreserved, true);
assert.deepEqual(esp.maskRects, []);
assert.deepEqual(esp.anchor, { x: 100, y: 50, width: 80, height: 150 });
assert.equal(esp.box.width, 80); assert.equal(esp.box.height, 150);
assert.ok(esp.box.x >= 188, 'tradução ao lado, sem apagar original');
const semEspaco = planMangaEspelhoOnu({ bbox: { x0: 0, y0: 0, x1: 1000, y1: 200 } },
  { pageWidth: 1000, pageHeight: 1400 });
assert.equal(semEspaco.action, 'espelho-margem');
// Modo normal: caixa contida no retângulo original+respiro, sem vazar.
const normal = planMangaRedraw({ text: '待て', translation: 'Espera, não lute!!!',
  type: 'fala', vision: true, bbox: { x0: 100, y0: 50, x1: 140, y1: 200 },
  lineBoxes: [{ x0: 100, y0: 50, x1: 140, y1: 200 }] },
  { pageWidth: 1000, pageHeight: 1400 });
assert.ok(normal.box.x >= 76 && normal.box.x + normal.box.width <= 164,
  JSON.stringify(normal.box));
const quadro = mangaInnerFrame({ x0: 0, y0: 0, x1: 100, y1: 200 });
assert.equal(quadro.width, 90); assert.equal(quadro.height, 180);
assert.equal(mangaCleanerChoice({ background: 'flat' }), 'flat-fill');
assert.equal(mangaCleanerChoice({ artBehind: true }), 'inpaint-so-na-arte');
const qc = mangaJapaneseResidueQC([
  { text: '待て', translation: 'Espera', type: 'fala' },
  { text: '出口', translation: '', type: 'placa', bbox: { x0: 1, y0: 2, x1: 3, y1: 4 } },
  { text: 'ドン', type: 'sfx', preserved: true },
  { text: 'ONE PIECE', type: 'titulo', invariant: true }]);
assert.equal(qc.ok, false); assert.equal(qc.sobrou.length, 1);
assert.equal(qc.sobrou[0].tipo, 'placa');
assert.equal(mangaJapaneseResidueQC([{ text: '待て', translation: 'Espera' }]).ok, true);
assert.equal(mangaRecompiledPageQC([{ text: '待て', translation: 'Espera' }]).ok, false);
assert.equal(mangaRecompiledPageQC([{ text: '待て', translation: 'Espera',
  maskRects: [{ x: 0, y: 0, width: 10, height: 10 }] }]).ok, true);
assert.equal(mangaRecompiledPageQC([{ text: 'ドン', type: 'sfx', preserved: true }]).ok, true);
assert.equal(planNanoBananaRecompile({}).ok, false);
assert.equal(planNanoBananaRecompile({ hasKey: true, teto: 0 }).ok, false);
const nb = planNanoBananaRecompile({ hasKey: true, teto: 10, gasto: 1, width: 800, height: 1200 });
assert.equal(nb.ok, true); assert.match(nb.prompt, /título\/logo/);
assert.equal(qcNanoBananaRecompile({ width: 800, height: 1200, outWidth: 801, outHeight: 1200 }).ok, false);
assert.equal(qcNanoBananaRecompile({ width: 800, height: 1200, outWidth: 800, outHeight: 1200, arteMudou: true }).ok, false);
assert.equal(qcNanoBananaRecompile({ width: 800, height: 1200, outWidth: 800, outHeight: 1200 }).ok, true);
assert.equal(AUTOAUDITORIA_PERMANENTE.perfeitoSoComPalavraDele, true);
assert.deepEqual(RECOMPILE_PROVIDERS.map(p => p.id),
  ['tencent-hy-mt3','tencent-wevisone-vl','tencent-youtu-parsing','manga-translator-js','local-balao','gemma','nano-banana','qwen-image-edit','flux-klein']);
assert.equal(RECOMPILE_PROVIDERS[0].id, 'tencent-hy-mt3'); // Gustavo 06:19 Tencent primeiro
const rec = providerTicketRecord({ provider: 'nano-banana', modo: 'recompilar',
  erro: 'falha chave abcdefghijklmnopqrstuvwxyz123456' });
assert.ok(!rec.erroSanitizado.includes('abcdefghijklmnopqrstuvwxyz'));
assert.equal(SWARM_BOARD_RULES.coordenadorExecuta, false);
assert.equal(SWARM_BOARD_RULES.codigoGoogleCopiado, false);
assert.equal(orderProvidersByProof()[0].id, 'tencent-hy-mt3');
assert.equal(orderProvidersByProof()[1].id, 'local-balao'); // v423 so offline
assert.equal(orderProvidersByProof()[2].id, 'manga-translator-js');
const casc = await runProviderCascade([
  { id: 'a', run: async () => { throw new Error('429 quota'); } },
  { id: 'b', run: async () => 'ok' }]);
assert.equal(casc.ok, true); assert.equal(casc.id, 'b');
assert.equal(casc.registro[0].estado, 'cota-pausa-sem-retry-proximo');
const esgot = await runProviderCascade([{ id: 'a', run: async () => { throw new Error('x'); } }]);
assert.equal(esgot.estado, 'cascata-esgotada-ticket');
assert.deepEqual(VIDEO_PROVIDERS.map(p => p.id), ['gemini-omni-flash','happyone']);
assert.ok(VIDEO_PROVIDERS.every(p => p.estado.includes('fora-da-cascata')));
const jbc = mangaJbcQc([{ text: '待て', translation: 'Espera', action: 'note' },
  { text: 'ドン', type: 'sfx', preserved: true },
  { text: '行く', translation: '', sobreArte: true }]);
assert.equal(jbc.ok, false); assert.equal(jbc.problemas.length, 4);
assert.equal(mangaJbcQc([{ text: '待て', translation: 'Espera', action: 'paint' },
  { text: 'ドン', type: 'sfx', preserved: true, rodapeNota: '* estrondo' }]).ok, true);
assert.equal(COLORIZE_OPTION.preservaOriginalPB, true);
console.log('veredito-v408-409 ok');
