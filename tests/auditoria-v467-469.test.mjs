// v469: documento de auditoria v467 conferido no codigo.
// FATO auditoria: 89 baloes, 31 preserve, 15 note, detectorBox 4,
// refinedBox 5, residuo null em note/preserve, 0 chamadas com 89
// traducoes (visao guardada). Causas provadas no clone:
// marca so por geometria (titulo display alto virava logo),
// placa editorial larga-e-baixa barrada so pela largura,
// residuo contava fundo preto da placa como tinta, hifen com
// quebra na traducao, fonte das traducoes sem nome na metrica.
import assert from 'node:assert/strict';
import { mangaCapaSemRetanguloDecision, planMangaRedraw,
  mangaResiduoAposLimpeza, mangaAnchorRecord, limparProlongamento,
  summarizeMangaAudit } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const W = 1179, H = 1724;
t('titulo display alto nao e marca-logo; vira nota nomeada', () => {
  const titulo = { type: 'titulo', text: 'あいうえおかきくけこさし',
    translation: 'Titulo grande traduzido!!', confidence: 95,
    bbox: { x0: 72, y0: 117, x1: 1055, y1: 476 } };
  assert.equal(mangaCapaSemRetanguloDecision(titulo,
    { cover: true, pageWidth: W, pageHeight: H }).marca, false);
  const plan = planMangaRedraw(titulo,
    { pageWidth: W, pageHeight: H, cover: true });
  assert.notEqual(plan.reason, 'marca-logo-diff-zero-preservar');
  assert.equal(plan.action, 'note');
});
t('masthead baixo e largo segue marca preservada', () => {
  const marca = { type: 'titulo', text: 'あいうえおかきくけ',
    translation: 'Revista Semanal', confidence: 95,
    bbox: { x0: 0, y0: 0, x1: 700, y1: 200 } };
  assert.equal(mangaCapaSemRetanguloDecision(marca,
    { cover: true, pageWidth: W, pageHeight: H }).marca, true);
});
t('placa editorial larga e baixa tenta pintar no lugar', () => {
  for (const [type, bbox] of [
    ['titulo', { x0: 55, y0: 1160, x1: 574, y1: 1253 }],
    ['legenda', { x0: 46, y0: 241, x1: 791, y1: 372 }],
    ['fala', { x0: 329, y0: 538, x1: 900, y1: 636 }]]) {
    const plan = planMangaRedraw({ type, text: 'あいうえおかきくけこ',
      translation: 'Texto editorial traduzido', confidence: 95, bbox,
      lineBoxes: [bbox] }, { pageWidth: W, pageHeight: H, cover: true });
    assert.equal(plan.action, 'paint', type + ' ' + plan.reason);
    assert.ok(plan.maskRects.length > 0);
  }
});
t('residuo: fundo preto limpo nao e tinta; glifo claro barra', () => {
  const w = 100, h = 100;
  const preto = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < preto.length; i += 4) preto[i + 3] = 255;
  const limpo = mangaResiduoAposLimpeza(preto, w, h,
    [{ x: 0, y: 0, width: w, height: h }], null, { fundoEscuro: true });
  assert.equal(limpo.ok, true);
  assert.equal(limpo.fundoEscuro, true);
  for (let y = 10; y < 60; y++) for (let x = 10; x < 60; x++) {
    const i = (y * w + x) * 4;
    preto[i] = preto[i + 1] = preto[i + 2] = 255;
  }
  const sujo = mangaResiduoAposLimpeza(preto, w, h,
    [{ x: 0, y: 0, width: w, height: h }], null, { fundoEscuro: true });
  assert.equal(sujo.ok, false);
  // fundo claro segue contando tinta escura
  const branco = new Uint8ClampedArray(w * h * 4).fill(255);
  assert.equal(mangaResiduoAposLimpeza(branco, w, h,
    [{ x: 0, y: 0, width: w, height: h }], null).ok, true);
});
t('ancora note/preserve com JP traduzivel nomeia residuo', () => {
  const nota = mangaAnchorRecord({ type: 'legenda', text: 'あいう',
    translation: 'Oi', redraw: 'note',
    redrawReason: 'tipografia-nao-coube',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 50 } }, 1, 0);
  assert.equal(nota.residuoAposLimpeza.ok, false);
  assert.equal(nota.residuoAposLimpeza.estado, 'note-sem-cobertura');
  const pres = mangaAnchorRecord({ type: 'titulo', text: 'あいう',
    translation: 'Oi', redraw: 'preserve',
    redrawReason: 'capa-chamada-preservada-nomeada',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 50 } }, 1, 1);
  assert.equal(pres.residuoAposLimpeza.estado, 'preserve-jp-traduzivel');
  const sfx = mangaAnchorRecord({ type: 'onomatopeia', text: 'ドン',
    translation: 'tum', redraw: 'note',
    redrawReason: 'onomatopeia-asterisco-rodape',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 50 } }, 1, 2);
  assert.equal(sfx.residuoAposLimpeza, null);
});
t('hifen com quebra na traducao junta sem cortar palavra', () => {
  assert.equal(limparProlongamento('Palavra-\n-chave'), 'Palavra-chave');
  assert.equal(limparProlongamento('informa-\nção'), 'informação');
  assert.equal(limparProlongamento('Uouー!'), 'Uou!');
});
t('0 chamadas com traducoes nomeia visao guardada', () => {
  const audit = summarizeMangaAudit({
    stats: { pages: 1, bubbles: 1, aiCalls: 0, visionCalls: 0,
      visionCachedPages: 1, cached: 0 },
    pageBubbles: [[{ type: 'fala', text: 'あい', translation: 'Oi',
      redraw: 'paint', bbox: { x0: 0, y0: 0, x1: 100, y1: 50 } }]],
    targetLanguage: 'portugues' });
  const fonte = audit.metricas.fonteTraducao;
  assert.equal(fonte.paginasVisaoGuardadas, 1);
  assert.equal(fonte.estado, 'visao-guardada-sem-regastar');
});
console.log(`auditoria-v467-469 ${ok}/${ok}`);
