import test from 'node:test'; import assert from 'node:assert/strict';
import { provaPixelCompleta, checklistP0Pagina, resumoCampoPagina, validarJaponesZeroBalao } from '../assets/manga-page-pipeline.js';
// Analise externa japones zero 26/12 auditada: OCR sozinho nao prova;
// sem pixel comparavel nao passa; medicao ausente nao vira zero.
test('prova pixel sem pixels nao passa', () => {
  const p = provaPixelCompleta({ regioes: [] });
  assert.equal(p.ok, false); assert.ok(p.motivos.includes('pagina:pixel-qc-nao-medido'));
  assert.equal(p.foraMascaraAlterados, null);
});
test('checklist sem QC medido nao fica pronto', () => {
  const b = [{ id_regiao: 'a', text: 'x', translation: 'y', destino: 'balao' }];
  const c = checklistP0Pagina(b, { glossarioCheckpoint: true, painelSpreadRtl: true });
  assert.equal(c.pronto, false);
  assert.ok(c.motivos.includes('pagina:qc-final-nao-medido'));
  assert.ok(c.motivos.includes('pagina:detector-pos-remocao-nao-medido'));
  const bom = checklistP0Pagina(b, { glossarioCheckpoint: true, painelSpreadRtl: true, qcFinalResiduo: 0, detectorPosRemocao: 0, foraMascaraAlterados: 0, contornoAlterado: 0, coberturaMascara: true, denominador: 5 });
  assert.equal(bom.pronto, true);
});
test('resumo sem QC medido nao fica pronto', () => {
  const r = resumoCampoPagina([{ text: 'x', redraw: 'paint' }]);
  assert.equal(r.pronto, false); assert.equal(r.qcFinalResiduo, null);
});
test('japones zero exige script e pixel; han sozinho nao condena', () => {
  const px = { ok: true, foraMascaraAlterados: 0 };
  assert.equal(validarJaponesZeroBalao({ ocrDepois: 'Ola', pixel: px }).ok, true);
  assert.equal(validarJaponesZeroBalao({ ocrDepois: 'こんにちは', pixel: px }).motivo, 'balao:japones-residual');
  assert.equal(validarJaponesZeroBalao({ ocrDepois: 'Ola', pixel: null }).motivo, 'balao:pixel-qc-nao-medido');
  const han = validarJaponesZeroBalao({ ocrDepois: '漢字', pixel: px });
  assert.equal(han.ok, false); assert.equal(han.motivo, 'balao:han-sem-evidencia-japonesa');
  assert.equal(validarJaponesZeroBalao({ ocrDepois: '漢字', pixel: px, regiaoJaponesa: true }).motivo, 'balao:japones-residual');
  const sfx = validarJaponesZeroBalao({ tipo: 'onomatopeia', politicaSfx: 'legenda', ocrDepois: 'ドン', pixel: px });
  assert.equal(sfx.ok, true); assert.equal(sfx.preservada, true);
  assert.equal(validarJaponesZeroBalao({ tipo: 'onomatopeia', ocrDepois: 'ドン', pixel: px }).motivo, 'balao:sfx-sem-politica');
});
