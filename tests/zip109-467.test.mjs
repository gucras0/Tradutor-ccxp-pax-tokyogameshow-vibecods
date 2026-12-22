// ZIP109 campo v466 (4 paginas, 89 baloes, 89 traduzidos, 0 sem
// traducao, Gemini trabalhou, Smol 135 escolhido nao usado, visao
// 15 chamadas, segunda leitura 8 regioes/4 baloes novos/1 falha,
// Pronto barrado com 38 residuo): visual nao Pronto — paginas
// editoriais 1-3 japones vivo com portugues por cima da arte e
// pagina 4 balao cortado. Causas provadas no clone: (1) a decisao
// de cobertura da v465 recusava cobertura opaca sempre que o anel
// amostrado variava (spread>110), mas anel de placa/faixa/balao
// varia por construcao (banner preto, borda, reticula) — legenda/
// titulo nunca recompilavam a placa e fala de letreiro plausivel
// ficava com japones vivo sob o portugues, contra a ordem do
// Gustavo de cobrir o balao todo de branco quando traduziu tudo;
// (2) QC de cobertura comparava coverRects (bbox+8 do letreiro)
// com a mascara inteira expandida, entao cobertura pintada que
// cobria o letreiro inteiro (titulo pag1, fala pag4) seguia
// barrada como residuo-pixel — falsa barra por regiao errada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaCoverDecision, mangaJapaneseResidueQC }
  from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
t('legenda/titulo recompila placa mesmo com anel variado', () => {
  assert.equal(mangaCoverDecision(
    { type: 'legenda', refinedBox: false, spread: 200 }).cover, true);
  assert.equal(mangaCoverDecision(
    { type: 'titulo', refinedBox: false, spread: 200 }).cover, true);
});
t('fala de letreiro plausivel cobre balao todo', () => {
  // ZIP109 pag2 balao5: bbox 347x213 em pagina 1179x1724 = 3,6%
  assert.equal(mangaCoverDecision({ type: 'fala', refinedBox: false,
    spread: 200, areaRatio: 0.036 }).cover, true);
  // ZIP107 baloes 2/5: bbox gigante sobre rosto/arte = 5,8%/5,5%
  assert.equal(mangaCoverDecision({ type: 'fala', refinedBox: false,
    spread: 200, areaRatio: 0.058 }).cover, false);
  // sem area medida, regra antiga vale (nao afrouxa no escuro)
  assert.equal(mangaCoverDecision(
    { type: 'fala', refinedBox: false, spread: 200 }).cover, false);
});
t('QC: cobertura do letreiro inteiro isenta, mascara maior nao condena', () => {
  // ZIP109 pag1 titulo: cover 375x236 cobre bbox 359x220; mascara
  // expandida 403x274 maior que a cobertura nao e residuo.
  const titulo = mangaJapaneseResidueQC([{
    text: '航海の軌跡', type: 'titulo', translation: 'Trilha',
    action: 'paint', residuoCoberto: true,
    residuoAposLimpeza: { ok: false, tinta: 4427 },
    bbox: { x0: 747, y0: 24, x1: 1107, y1: 245 },
    maskRects: [{ x: 725, y: 0, width: 404, height: 275 }],
    coverRects: [{ x: 739, y: 16, width: 376, height: 237 }] }]);
  assert.equal(titulo.ok, true, JSON.stringify(titulo.sobrou));
  // cobertura curta que nao cobre o letreiro segue barrando
  const curta = mangaJapaneseResidueQC([{
    text: 'なんて', type: 'fala', translation: 'Que!',
    action: 'paint', residuoCoberto: true,
    residuoAposLimpeza: { ok: false, tinta: 3236 },
    bbox: { x0: 363, y0: 83, x1: 473, y1: 207 },
    maskRects: [{ x: 341, y: 53, width: 210, height: 184 }],
    coverRects: [{ x: 355, y: 75, width: 80, height: 140 }] }]);
  assert.equal(curta.ok, false);
  assert.equal(curta.sobrou[0].motivo, 'residuo-pixel-apos-limpeza');
  // coluna fora do bbox na caixa do detector: cobertura so do
  // bbox nao isenta a coluna viva (ZIP108 nao regride)
  const coluna = mangaJapaneseResidueQC([{
    text: 'なんて無防備な表情', type: 'fala', translation: 'Que!',
    action: 'paint', residuoCoberto: true,
    residuoAposLimpeza: { ok: false, tinta: 3236 },
    bbox: { x0: 363, y0: 83, x1: 473, y1: 207 },
    detectorBox: { x0: 363, y0: 51, x1: 552, y1: 264 },
    maskRects: [{ x: 341, y: 53, width: 210, height: 184 }],
    coverRects: [{ x: 355, y: 75, width: 126, height: 140 }] }]);
  assert.equal(coluna.ok, false);
});
t('desenho passa tipo e area para a decisao de cobertura', () => {
  const manga = readFileSync('assets/manga.js', 'utf8');
  assert.ok((manga.match(/manga(?:Residuo)?CoverDecision\(\{[\s\S]{0,300}?type:/g) || [])
    .length >= 3, 'tres ramos com tipo');
  assert.ok(manga.includes('areaRatio'));
});
console.log(`zip109-467 ${ok}/${ok}`);
