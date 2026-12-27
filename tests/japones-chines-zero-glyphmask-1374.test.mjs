import test from 'node:test'; import assert from 'node:assert/strict';
import { planoPaginaManga, checklistP0Pagina, provaZeroJapones,
  provaContornoProtegido, validarJaponesZeroBalao } from '../assets/manga-page-pipeline.js';
// Segunda/terceira analises japones/chines zero auditadas, sem copiar
// codigo externo: bbox localiza, glyphMask autoriza; Han compartilhado.
test('plano guarda transform, glyphMask e qc null honesto', () => {
  const p = planoPaginaManga([{ text:'あ', translation:'a', type:'fala',
    bbox:{x0:0,y0:0,x1:40,y1:40}, caixaGlifos:{x0:10,y0:10,x1:20,y1:20} }], 1,
    { transform:{ sourceWidth:100, sourceHeight:200, workingWidth:400,
      workingHeight:800, rotation:0 } });
  assert.equal(p.transform.scaleX, 4); assert.equal(p.transform.scaleY, 4);
  assert.deepEqual(p.regioes[0].glyphMask, [{x0:10,y0:10,x1:20,y1:20}]);
  assert.equal(p.regioes[0].qc.afterJapanese, null);
  assert.equal(p.regioes[0].qc.outsideMaskChanged, null);
});
test('transform invalido nao inventa escala', () => {
  const p = planoPaginaManga([], 1, { transform:{ sourceWidth:0 } });
  assert.equal(p.transform.scaleX, null); assert.equal(p.transform.ok, false);
});
test('contorno protegido conta dentro, nao fora', () => {
  const antes = new Uint8ClampedArray(4*4*4).fill(0);
  const dentro = Uint8ClampedArray.from(antes); dentro[(1*4+1)*4] = 9;
  const fora = Uint8ClampedArray.from(antes); fora[0] = 9;
  const mascaraProtegida = [{x0:1,y0:1,x1:3,y1:3}];
  assert.equal(provaContornoProtegido({antes, depois:dentro, largura:4, mascaraProtegida}).contornoAlterado, 1);
  assert.equal(provaContornoProtegido({antes, depois:fora, largura:4, mascaraProtegida}).contornoAlterado, 0);
  assert.equal(provaContornoProtegido({}).contornoAlterado, null);
});
test('prova zero: null nao vira zero, denominador menor 5 nao medido', () => {
  const bom = { ocrDepois:0, detectorDepois:0, foraMascaraAlterados:0,
    contornoAlterado:0, coberturaMascara:true, denominador:5 };
  assert.equal(provaZeroJapones(bom).ok, true);
  assert.equal(provaZeroJapones({...bom, contornoAlterado:null}).ok, false);
  assert.equal(provaZeroJapones({...bom, coberturaMascara:false}).ok, false);
  const pouco = provaZeroJapones({...bom, denominador:4});
  assert.equal(pouco.ok, false); assert.equal(pouco.amostragem, 'nao-medido');
});
test('checklist barra fora/contorno/cobertura/denominador nao medidos', () => {
  const b = Array.from({length:5}, (_,i)=>({ id_regiao:'r'+i, text:'x',
    translation:'y', destino:'balao' }));
  const base = { glossarioCheckpoint:true, painelSpreadRtl:true,
    qcFinalResiduo:0, detectorPosRemocao:0 };
  const sem = checklistP0Pagina(b, base);
  assert.equal(sem.pronto, false);
  assert.ok(sem.motivos.includes('pagina:pixel-fora-mascara-nao-medido'));
  assert.ok(sem.motivos.includes('pagina:contorno-nao-medido'));
  assert.ok(sem.motivos.includes('pagina:cobertura-mascara-nao-medida'));
  const bom = checklistP0Pagina(b, {...base, foraMascaraAlterados:0,
    contornoAlterado:0, coberturaMascara:true, denominador:5 });
  assert.equal(bom.pronto, true);
});
test('chines Han: origem chinesa condena, sem evidencia revisa', () => {
  const px = { ok:true, foraMascaraAlterados:0 };
  assert.equal(validarJaponesZeroBalao({ ocrDepois:'漢字', pixel:px,
    origemCjk:'zh' }).motivo, 'balao:cjk-residual');
  assert.equal(validarJaponesZeroBalao({ ocrDepois:'漢字', pixel:px,
    origemCjk:'ja' }).motivo, 'balao:japones-residual');
  assert.equal(validarJaponesZeroBalao({ ocrDepois:'漢字', pixel:px }).needsReview, true);
});
