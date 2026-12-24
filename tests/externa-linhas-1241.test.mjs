import test from 'node:test'; import assert from 'node:assert/strict';
import { medirComFonte, alturaLinhaFonte, validarTermosTravados, matrizSfx, motivoNaoPintado, normalizarMedicao, letteringFit } from '../assets/manga-page-pipeline.js';
test('fonte real measureText, sem ctx null', () => {
  const ctx = { font:'', measureText: t => ({ width: t.length*10, actualBoundingBoxAscent:12, actualBoundingBoxDescent:3 }) };
  assert.equal(medirComFonte(ctx)('abcd',16), 40);
  assert.equal(alturaLinhaFonte(ctx), 15);
  assert.equal(medirComFonte(null), null);
  // metrica real reprova o que len*8 aceitaria
  const fit = letteringFit('palavra grande demais aqui', {x0:0,y0:0,x1:60,y1:40}, { medir: medirComFonte(ctx), piso:10 });
  assert.equal(fit.cabe, false); assert.equal(fit.needsReview, true);
});
test('term locking rejeita troca', () => {
  assert.equal(validarTermosTravados({text:'キルコ',translation:'Kiruko'},[{termo:'キルコ',alvo:'Kiruko'}]).ok, true);
  const bad = validarTermosTravados({text:'キルコ',translation:'Menina'},[{termo:'キルコ',alvo:'Kiruko'}]);
  assert.equal(bad.ok,false); assert.equal(bad.needsReview,true);
});
test('matriz SFX e motivo legenda', () => {
  assert.equal(matrizSfx({text:'ドドド'}).politica,'manter');
  assert.equal(matrizSfx({text:'出口',diegetico:true}).politica,'traduzir');
  assert.equal(matrizSfx({text:'abc'}).needsReview,true);
  assert.match(motivoNaoPintado({tipo:'legenda',translation:'x'}), /^legenda:/);
  assert.equal(motivoNaoPintado({tipo:'legenda',translation:''}), 'legenda:sem-traducao');
});
test('medicao null honesto', () => {
  assert.deepEqual(normalizarMedicao(null), {tokensIn:null,tokensOut:null,prefillMs:null,decodeMs:null});
  assert.equal(normalizarMedicao({prefillMs:12}).prefillMs,12);
});
