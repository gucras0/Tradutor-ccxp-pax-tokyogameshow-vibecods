// ZIP108 campo v465 (1 pagina, 14 baloes, 14 traduzidos, 0 sem
// traducao, Gemini trabalhou, Smol 135 escolhido nao usado, visao
// 6 chamadas, segunda leitura 6 regioes 2 baloes novos 0 falhas,
// Pronto barrado so por 2 regioes fracas): visual nao Pronto —
// balao 2 coluna japonesa viva a direita do portugues (bbox da
// visao cortou a coluna, cobertura branca recortada bbox+8 nao
// alcancou, QC residuo disse ok isento por residuoCoberto),
// balao 3 portugues vazando sobre cabelo, campoFrio parcial sem
// prova fria. Fracas: detector do desenho contou 5, segunda
// leitura confirmou 3 de outra contagem — subtracao entre
// contagens diferentes barrava Pronto para sempre.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDetectorBoxDoBalao, mangaJapaneseCoverRects,
  mangaJapaneseResidueQC, planMangaCleanRects,
  summarizeMangaAudit } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const balao2 = { text: 'なんて\n無防備な\n表情', type: 'fala',
  translation: 'Que expressão tão descuidada!',
  bbox: { x0: 363, y0: 83, x1: 473, y1: 207 } };
const cand = { bbox: { x0: 363, y0: 51, x1: 552, y1: 264 },
  shape: 'oval', fill: 0.72, inkRatio: 0.09, coreInkRatio: 0.07,
  inkRuns: { col: 6, row: 8 }, pageWidth: 1179, pageHeight: 1724 };
t('caixa do detector casada alcanca a coluna fora do bbox', () => {
  assert.deepEqual(mangaDetectorBoxDoBalao([cand], balao2), cand.bbox);
  // candidata fraca (arte provavel) nao vira caixa de limpeza
  assert.equal(mangaDetectorBoxDoBalao(
    [{ ...cand, fill: 0.45 }], balao2), null);
  // candidata que nao passa do bbox nao muda nada
  assert.equal(mangaDetectorBoxDoBalao(
    [{ ...cand, bbox: { x0: 360, y0: 80, x1: 476, y1: 210 } }],
    balao2), null);
  // candidata gigante de painel nao entra
  assert.equal(mangaDetectorBoxDoBalao(
    [{ ...cand, bbox: { x0: 0, y0: 0, x1: 1100, y1: 900 } }],
    balao2), null);
  // onomatopeia preserva arte, sem caixa de limpeza
  assert.equal(mangaDetectorBoxDoBalao([cand],
    { ...balao2, type: 'onomatopeia' }), null);
});
t('limpeza e cobertura alcancam a caixa do detector', () => {
  const bubble = { ...balao2, detectorBox: cand.bbox };
  const clean = planMangaCleanRects(bubble,
    { maskRects: [{ x: 341, y: 53, width: 154, height: 184 }] },
    1179, 1724);
  assert.ok(clean.some(r => r.x + r.width >= 530),
    `limpeza alcanca coluna: ${JSON.stringify(clean)}`);
  const cover = mangaJapaneseCoverRects(bubble, clean);
  assert.ok(cover.some(r => r.x + r.width >= 530),
    `cobertura alcanca coluna: ${JSON.stringify(cover)}`);
  // sem detectorBox, cobertura segue recortada no letreiro
  const sem = mangaJapaneseCoverRects(balao2,
    [{ x: 341, y: 53, width: 154, height: 184 }]);
  assert.ok(sem.every(r => r.x + r.width <= 481));
});
t('QC: cobertura que nao cobre a mascara nao isenta residuo', () => {
  const base = { text: 'なんて', type: 'fala', translation: 'Que!',
    action: 'paint', residuoCoberto: true,
    residuoAposLimpeza: { ok: false, tinta: 3236 },
    maskRects: [{ x: 341, y: 53, width: 210, height: 184 }] };
  const curta = mangaJapaneseResidueQC([{ ...base,
    coverRects: [{ x: 355, y: 75, width: 126, height: 140 }] }]);
  assert.equal(curta.ok, false);
  assert.equal(curta.sobrou[0].motivo, 'residuo-pixel-apos-limpeza');
  const inteira = mangaJapaneseResidueQC([{ ...base,
    coverRects: [{ x: 341, y: 53, width: 210, height: 184 }] }]);
  assert.equal(inteira.ok, true);
});
t('fracas confirmadas na segunda leitura nao barram para sempre', () => {
  const audit = summarizeMangaAudit({
    stats: { pages: 1, outputPages: 1, detectorFracos: 5,
      segundaLeituraRegioes: 6, segundaLeituraBaloes: 2,
      segundaLeituraConfirmadas: 6,
      segundaLeituraFracasPlanejadas: 3,
      segundaLeituraFracasConfirmadas: 3 },
    pageBubbles: [[{ text: 'なんて', translation: 'Que!',
      type: 'fala', redraw: 'paint',
      redrawReason: 'balao-plausivel' }]] });
  assert.ok(!audit.falhas.some(f => f.includes('fraca')),
    audit.falhas.join(' | '));
  const pendente = summarizeMangaAudit({
    stats: { pages: 1, outputPages: 1, detectorFracos: 5,
      segundaLeituraRegioes: 6, segundaLeituraBaloes: 2,
      segundaLeituraConfirmadas: 4,
      segundaLeituraFracasPlanejadas: 5,
      segundaLeituraFracasConfirmadas: 3 },
    pageBubbles: [[{ text: 'なんて', translation: 'Que!',
      type: 'fala', redraw: 'paint',
      redrawReason: 'balao-plausivel' }]] });
  assert.ok(pendente.falhas.some(f =>
    f.includes('2 região(ões) fraca(s)')));
});
t('desenho liga detectorBox e contagem de fracas planejadas', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok(manga.includes('bubble.detectorBox ='));
  assert.ok((manga.match(/segundaLeituraFracasPlanejadas \+=/g) || [])
    .length >= 2);
  assert.ok(manga.includes('coverRects: bubble.coverRects'));
});
console.log(`zip108-466 ${ok}/${ok}`);
