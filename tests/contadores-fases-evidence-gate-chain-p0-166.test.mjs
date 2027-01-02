import assert from 'node:assert/strict';
import { contadoresFasesManga } from '../assets/terminal.js';
import { avaliarConsumoEvidence, validarCadeiaEvidenceArtefato }
  from '../assets/evidence-record.js';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';

// Externa percentual/QC: barra geral e estimativa; contadores por
// fase sao a verdade semantica. Guardado conta lido+reutilizado,
// segunda chance/reparo nao vira progresso novo.
const c = contadoresFasesManga({ total: 55, lidas: 55,
  reutilizadas: 54, traduzidas: 52, desenhadas: 48, qc: 45,
  empacotadas: 0, reparo: 1 });
assert.equal(c.texto,
  'lidas 55/55 · reutilizadas 54/55 · traduzidas 52/55 · ' +
  'desenhadas 48/55 · QC 45/55 · empacotadas 0/55 · reparo 1');
assert.equal(c.prontas, 0, 'empacotadas/QC nao viram prontas sozinhas');
assert.deepEqual(contadoresFasesManga({ total: 55, lidas: 99,
  reutilizadas: 99, traduzidas: -2 }).lidas, 55);
assert.equal(contadoresFasesManga({ total: 55, lidas: 1,
  reutilizadas: 54 }).reutilizadas, 1, 'reutilizada e subconjunto lida');

// Evidence gate chain: artefato precisa corresponder a ESTA
// evidencia (pagina + output hash + checkpoint), nao basta existir.
const qcZero = { regioesAvaliadas: 1, foraMascaraAlterados: 0,
  contornoAlterado: 0, residuoJapones: 0, regioesPerdidas: 0,
  baloesVazios: 0 };
const r = await executarJanelaPaginas(
  [{ id: 'p30', indice: 29, hash: 'b'.repeat(64) }],
  { total: 1, janela: 6,
    evidence: { version: '1.2.167', commit: 'abcdef1', runId: 'run-a',
      engineRev: 165, device: 'aparelho-teste',
      runtime: { name: 'browser', version: 'test' },
      model: { id: 'm-ev', version: '1', sha256: 'c'.repeat(64) },
      backend: { requested: 'cpu' }, origemEvidencia: 'produzida' },
    checkpoint: async () => {}, preparar: async i => i,
    pesada: async item => ({ ...item, hash: 'd'.repeat(64), bytes: 10,
      regioes: [{ id: 'r1', status: 'qc' }], qc: qcZero,
      backend: { executed: 'cpu' } }) });
const ev = r.evidenceRecords[0];
const artefatoOk = { pageId: 'p30', pageNumber: 30,
  outputHash: 'd'.repeat(64), checkpointAfter: 'p30' };
assert.equal(validarCadeiaEvidenceArtefato(ev, artefatoOk).gate, 'PASS');
for (const [nome, art] of [
  ['sem-artefato', null],
  ['pagina-31', { ...artefatoOk, pageId: 'p31', pageNumber: 31 }],
  ['hash-outro', { ...artefatoOk, outputHash: 'e'.repeat(64) }],
  ['checkpoint-outro', { ...artefatoOk, checkpointAfter: 'p31' }],
]) {
  const v = validarCadeiaEvidenceArtefato(ev, art);
  assert.equal(v.gate, 'BLOCKED', nome);
  assert.equal(v.podePromover, false, nome);
  assert.equal(v.ticketFechado, false, nome);
  assert.equal(v.evidenciaPreservada, true, nome);
}
// Consumidor: artefato divergente derruba gate mesmo com Evidence
// completa; sem artefato informado, comportamento anterior preservado.
const consumoDivergente = avaliarConsumoEvidence(ev,
  { registros: [ev], artefato: { ...artefatoOk, outputHash: 'x' } });
assert.equal(consumoDivergente.gate, 'BLOCKED');
assert.equal(consumoDivergente.cadeiaArtefato.gate, 'BLOCKED');
assert.equal(avaliarConsumoEvidence(ev, { registros: [ev] }).gate, 'PASS');
console.log('contadores-fases-evidence-gate-chain-p0-166 ok');
