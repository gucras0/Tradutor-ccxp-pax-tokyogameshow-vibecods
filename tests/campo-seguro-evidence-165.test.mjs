import assert from 'node:assert/strict';
import { criarEvidenceRecord, fecharEvidenceRecord,
  validarEvidenceRecordCompleto, validarGenealogiaEvidence,
  validarReplayEvidence, gatePromocaoEvidence,
  validarContextoExecucaoEvidence } from '../assets/evidence-record.js';

// TESTE DE CAMPO SEGURO (patch externo auditado e adaptado):
// NAO afirma que o Moto G15 foi testado. Prepara o contrato que o
// ensaio fisico de UMA pagina fria devera preencher via variaveis
// FIELD_*. Sem contexto real: PREPARADO, nao executado, exit 0.
// Temperatura/backend/modelo nunca inventados: null honesto.
// Adaptacoes a completude real: denominador 1/1, regions pela
// contagem medida, engineRev p/ geracao e SEGUNDA execucao
// comparada de verdade (flag sozinha nao e replay).
const env = process.env;
const numEnv = nome => {
  const v = env[nome];
  return v == null || v === '' || !Number.isFinite(Number(v))
    ? null : Number(v);
};
const contexto = {
  version: env.FIELD_VERSION || '1.2.167',
  commit: env.FIELD_COMMIT || null,
  engineRev: numEnv('FIELD_ENGINE_REV'),
  runId: env.FIELD_RUN_ID || 'campo-seguro-pendente',
  device: env.FIELD_DEVICE || 'Moto G15',
  origemEvidencia: 'produzida',
  versaoProduzida: env.FIELD_VERSION || '1.2.167',
  runtime: { name: env.FIELD_RUNTIME_NAME || null,
    version: env.FIELD_RUNTIME_VERSION || null },
  model: { id: env.FIELD_MODEL_ID || null,
    version: env.FIELD_MODEL_VERSION || null,
    sha256: env.FIELD_MODEL_SHA256 || null },
  backend: { requested: env.FIELD_BACKEND_REQUESTED || null,
    tried: env.FIELD_BACKEND_TRIED || null,
    executed: env.FIELD_BACKEND_EXECUTED || null },
};
const base = criarEvidenceRecord({ ...contexto,
  page: { id: 'campo-pagina-1', number: 1,
    hash: env.FIELD_PAGE_SHA256 || null },
  input: { hash: env.FIELD_INPUT_SHA256 || null } });
// Ausencia de prova nao vira zero nem PASS.
assert.equal(base.temperature, null);
assert.equal(base.proofStatus, 'NAO_PROVADO_CAMPO');
assert.equal(validarEvidenceRecordCompleto(base).ok, false);
if (env.FIELD_EXECUTION_READY !== '1') {
  const ctx = validarContextoExecucaoEvidence(contexto);
  console.log('campo-seguro: PREPARADO, nao executado; ' +
    'contexto=' + ctx.gate + ' faltantes=' + ctx.faltantes.join(','));
  process.exit(0);
}
// Execucao fisica declarada: tudo precisa existir de verdade.
// Numero ausente/invalido = null = BLOCKED nomeado, nunca zero.
const regioes = numEnv('FIELD_REGIONS');
const mkEvidencia = (runId, sufixo) => fecharEvidenceRecord(
  criarEvidenceRecord({ ...contexto, runId,
    page: { id: 'campo-pagina-1', number: 1,
      hash: env.FIELD_PAGE_SHA256 || null },
    input: { hash: env.FIELD_INPUT_SHA256 || null },
    regions: regioes > 0
      ? Array.from({ length: regioes },
          (_, i) => ({ id: 'regiao-' + (i + 1), status: 'ok' }))
      : [],
    denominator: { total: 1, processadas: 1, sucessos: 1 },
    checkpoint: { beforeHeavy: true } }),
  { ok: env['FIELD_RESULT' + sufixo] === 'ok',
    needsReview: env['FIELD_RESULT' + sufixo] === 'needs_review',
    durationMs: numEnv('FIELD_DURATION_MS' + sufixo),
    output: { hash: env['FIELD_OUTPUT_SHA256' + sufixo] || null },
    qc: { regioesAvaliadas: regioes,
      foraMascaraAlterados: numEnv('FIELD_OUTSIDE_MASK' + sufixo),
      contornoAlterado: numEnv('FIELD_CONTOUR' + sufixo),
      residuoJapones: numEnv('FIELD_JAPANESE' + sufixo),
      regioesPerdidas: numEnv('FIELD_LOST_REGIONS' + sufixo),
      baloesVazios: numEnv('FIELD_EMPTY_BALLOONS' + sufixo) },
    checkpoint: { beforeHeavy: true,
      after: env['FIELD_CHECKPOINT_ID' + sufixo] || null,
      state: env['FIELD_CHECKPOINT_STATE' + sufixo] || null } });
const ev = mkEvidencia(contexto.runId, '');
const completude = validarEvidenceRecordCompleto(ev);
assert.equal(completude.ok, true, JSON.stringify(completude, null, 2));
assert.equal(validarGenealogiaEvidence([ev]).ok, true);
// Replay fisico = segunda execucao real (sufixo _2), comparada.
assert.ok(env.FIELD_REPLAY_EXECUTION === '1' && env.FIELD_RUN_ID_2,
  'segunda execucao fisica ainda nao registrada');
const ev2 = mkEvidencia(env.FIELD_RUN_ID_2, '_2');
assert.equal(validarEvidenceRecordCompleto(ev2).ok, true,
  JSON.stringify(validarEvidenceRecordCompleto(ev2), null, 2));
const replay = validarReplayEvidence(ev, ev2);
assert.equal(replay.ok, true, JSON.stringify(replay, null, 2));
const promocao = gatePromocaoEvidence({ evidence: ev,
  genealogia: validarGenealogiaEvidence([ev]), replay,
  decisao: { promover: env.FIELD_PROMOVER === '1' } });
assert.equal(promocao.ok, true, JSON.stringify(promocao, null, 2));
console.log('campo-seguro: EvidenceRecord completo + replay A-B');
console.log(JSON.stringify({ version: ev.version, commit: ev.commit,
  runId: ev.runId, runId2: ev2.runId, device: ev.device,
  page: ev.page.number, backend: ev.backend.executed,
  result: ev.result, qc: ev.qc?.provaNegativa,
  checkpoint: ev.checkpoint, proofStatus: ev.proofStatus }, null, 2));
