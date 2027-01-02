// P0 adversarial (externa cadeia de prova): Evidence parcialmente
// verdadeira ou forjada a mao NAO pode passar completude, replay
// nem gate. Sintetico local; nao prova campo, nao fecha ticket.
import assert from 'node:assert/strict';
import { criarEvidenceRecord, fecharEvidenceRecord,
  validarEvidenceRecordCompleto, validarGenealogiaEvidence,
  validarReplayEvidence, gatePromocaoEvidence }
  from '../assets/evidence-record.js';

const qcOk = { regioesAvaliadas: 2, foraMascaraAlterados: 0,
  contornoAlterado: 0, residuoJapones: 0, regioesPerdidas: 0,
  baloesVazios: 0 };
const mk = (id, runId = 'run-a') => fecharEvidenceRecord(
  criarEvidenceRecord({ evidenceId: id, version: '1.2.167',
    commit: 'abcdef1', engineRev: 165, runId,
    device: 'aparelho-teste', page: { id: 'p3', number: 3, hash: 'a'.repeat(64) },
    input: { hash: 'b'.repeat(64) }, runtime: { name: 'browser', version: 'test' },
    model: { id: 'model-p0', version: '1', sha256: 'c'.repeat(64) },
    backend: { executed: 'cpu' }, regions: [{ id: 'r1', type: 'balao' }],
    denominator: { total: 1, processadas: 1, sucessos: 1 } }),
  { ok: true, output: { hash: 'd'.repeat(64), bytes: 10 }, qc: qcOk,
    checkpoint: { beforeHeavy: true, after: 'page-3', state: 'confirmado' } });
const base = mk('ev-a'), rep = mk('ev-b', 'run-b');
assert.equal(validarEvidenceRecordCompleto(base).gate, 'PASS');
assert.equal(validarReplayEvidence(base, rep).gate, 'PASS');

// Mutacoes de completude: cada uma BLOCKED nomeada.
for (const [nome, mut, faltante] of [
  ['sem-output-hash', r => ({ ...r, output: { ...r.output, hash: null } }), 'output.hash'],
  ['sem-input-hash', r => ({ ...r, input: { ...r.input, hash: null } }), 'input.hash'],
  ['sem-page-hash', r => ({ ...r, page: { ...r.page, hash: null } }), 'page.hash'],
  ['denominador-zero', r => ({ ...r, denominator: { total: 0, fecha: true } }), 'denominator.fecha'],
  ['denominador-forjado', r => ({ ...r, denominator:
    { total: 1, processadas: 0, sucessos: 0, falhas: 0, needsReview: 0,
      retomadas: 0, fecha: true } }), 'denominator.fecha'],
  ['qc-zero-sem-medicao', r => ({ ...r, qc: { provaNegativa:
    { ok: true, estado: 'zero-medido' } } }), 'qc.provaNegativa.zero-medido'],
  ['qc-contagem-ausente', r => ({ ...r, qc: { provaNegativa:
    { ...r.qc.provaNegativa, residuoJapones: null } } }),
    'qc.provaNegativa.zero-medido'],
  ['checkpoint-sem-qc', r => ({ ...r, qc: null }), 'qc.provaNegativa'],
  ['checkpoint-inventado', r => ({ ...r, checkpoint:
    { ...r.checkpoint, state: 'complete' } }), 'checkpoint.state-confirmado'],
  ['regiao-sem-id', r => ({ ...r, regions: [{ id: null }] }), 'regions'],
  ['proofStatus-campo-forjado', r => ({ ...r, proofStatus: 'PROVADO_CAMPO' }),
    'proofStatus-nao-campo'],
  ['temperatura-inventada', r => ({ ...r, temperature: 36 }),
    'temperature-sem-sensor'],
]) {
  const g = validarEvidenceRecordCompleto(mut(base));
  assert.equal(g.gate, 'BLOCKED', nome);
  assert.ok(g.faltantes.includes(faltante), nome + ' ' + g.faltantes);
  assert.equal(g.saidaPromovida, false, nome);
  assert.equal(g.limparDados, false, nome);
}

// Mutacoes de replay: divergencia ou forja dos dois lados BLOCKED.
const qcForjado = r => ({ ...r, qc: { provaNegativa:
  { ok: true, estado: 'zero-medido' } } });
assert.equal(validarReplayEvidence(qcForjado(base), qcForjado(rep)).gate,
  'BLOCKED', 'qc forjado dos dois lados');
for (const [nome, mut] of [
  ['page-hash', r => ({ ...r, page: { ...r.page, hash: 'outra' } })],
  ['regiao-alterada', r => ({ ...r, regions: [{ id: 'r9', type: 'balao' }] })],
  ['model-sha', r => ({ ...r, model: { ...r.model, sha256: 'outro' } })],
  ['checkpoint-inventado', r => ({ ...r, checkpoint:
    { ...r.checkpoint, state: 'complete' } })],
  ['denominador-forjado', r => ({ ...r, denominator:
    { total: 1, processadas: 0, sucessos: 0, fecha: true } })],
]) {
  const r = validarReplayEvidence(base, mut(rep));
  assert.equal(r.gate, 'BLOCKED', nome);
  assert.equal(r.saidaPromovida, false, nome);
}
// Genealogia quebrada: orfao e ciclo ja bloqueiam; gate nao aceita
// genealogia/replay rasos {ok:true} sem ligacao estrutural.
const genealogia = validarGenealogiaEvidence([base]);
const replay = validarReplayEvidence(base, rep);
for (const [nome, args] of [
  ['sem-decisao', { evidence: base, genealogia, replay }],
  ['decisao-negativa', { evidence: base, genealogia, replay,
    decisao: { promover: false } }],
  ['genealogia-rasa', { evidence: base, genealogia: { ok: true }, replay,
    decisao: { promover: true } }],
  ['replay-raso', { evidence: base, genealogia,
    replay: { ok: true, originalEvidenceId: base.evidenceId },
    decisao: { promover: true } }],
  ['evidence-mutada', { evidence: qcForjado(base), genealogia, replay,
    decisao: { promover: true } }],
]) {
  const g = gatePromocaoEvidence(args);
  assert.equal(g.gate, 'BLOCKED', nome);
  assert.equal(g.podePromover, false, nome);
  assert.equal(g.ticketFechado, false, nome);
  assert.equal(g.saidaPromovida, false, nome);
}
const okGate = gatePromocaoEvidence({ evidence: base, genealogia, replay,
  decisao: { promover: true } });
assert.equal(okGate.gate, 'PASS');
assert.equal(okGate.ticketFechado, false);
assert.equal(okGate.saidaPromovida, false);
console.log('evidence-adversarial-p0-165 ok');
