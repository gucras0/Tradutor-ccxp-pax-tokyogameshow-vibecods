// Patch externo (Claude, screenshot 02/01/2027) auditado:
// sem QC final, contagem pre-portugues zero (excluindo coberto)
// nao prova residuo zero. Zero so vem do QC final medido;
// contagem positiva do chamador e residuo visto e continua
// valendo. Ausente fica null = NAO_MEDIDO = needs_review.
import assert from 'node:assert/strict';
import { evidencePaginasSaida } from '../assets/evidence-record.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const pagina = extra => evidencePaginasSaida([{
  number: 1, bytes: 10, hash: 'a'.repeat(64),
  regions: [{ id: 'p1-b1', type: 'legenda' }],
  semTraducao: 0, ...extra }], { version: '1.2.175' })[0];

t('pre zero sem QC final: null, needs_review, nunca ok', () => {
  const r = pagina({ residuoJapones: 0 });
  assert.equal(r.qc.provaNegativa.residuoJapones, null);
  assert.equal(r.result, 'needs_review');
  assert.equal(r.denominator.sucessos, 0);
  assert.ok(r.denominator.needsReview >= 1);
});

t('pre positivo sem QC final: residuo visto continua', () => {
  const r = pagina({ residuoJapones: 2 });
  assert.equal(r.qc.provaNegativa.residuoJapones, 2);
  assert.equal(r.result, 'needs_review');
});

t('zero do QC final medido continua zero', () => {
  const r = pagina({ residuoJapones: 0, qcFinalResiduo: 0,
    foraMascaraAlterados: 0, detectorPosRemocao: 0, qcGate: 'PASS' });
  assert.equal(r.qc.provaNegativa.residuoJapones, 0);
  assert.equal(r.result, 'ok');
});

t('pre positivo vence QC final zero (maximo)', () => {
  const r = pagina({ residuoJapones: 5, qcFinalResiduo: 0 });
  assert.equal(r.qc.provaNegativa.residuoJapones, 5);
  assert.equal(r.result, 'needs_review');
});

const limpa = { residuoJapones: 0, qcFinalResiduo: 0,
  foraMascaraAlterados: 0, detectorPosRemocao: 0, qcGate: 'PASS' };
t('A-H: gate/fora/detector ausentes nunca ok', () => {
  for (const extra of [{ ...limpa, qcGate: null },
    { ...limpa, qcGate: 'FAIL' },
    { ...limpa, foraMascaraAlterados: null },
    { ...limpa, detectorPosRemocao: 1 },
    { ...limpa, semTraducao: null }]) {
    const r = pagina(extra);
    assert.equal(r.result, 'needs_review');
    assert.equal(r.denominator.sucessos, 0);
  }
});
t('entrada hostil nunca vira zero', () => {
  for (const v of ['', false, [], '0', 0.5, -1, NaN, Infinity]) {
    const r = pagina({ ...limpa, qcFinalResiduo: v });
    assert.equal(r.result, 'needs_review', String(v));
    assert.equal(r.qc.provaNegativa.residuoJapones, null);
  }
});
t('pagina sem regiao nao e pagina limpa provada', () => {
  const r = pagina({ ...limpa, regions: [] });
  assert.equal(r.result, 'needs_review');
  assert.equal(r.denominator.sucessos, 0);
  assert.equal(r.denominator.total, 0);
});
t('regioesAvaliadas 0 sem QC final', () => {
  const r = pagina({ residuoJapones: 0 });
  assert.equal(r.qc.provaNegativa.regioesAvaliadas, 0);
});
console.log('evidence-qc-ausente ok', ok);
