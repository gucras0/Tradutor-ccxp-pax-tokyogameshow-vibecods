// Evidence pipeline fiado (v1.2.167): fila consome e retorna gate,
// promocao incompleta bloqueada sem apagar, evidence.json
// sanitizado p/ ZIP e replay A reexecuta B de verdade.
// Sintetico local; nao prova campo, nao fecha ticket, sem
// nome/manga/chave reais.
import assert from 'node:assert/strict';
import { criarEvidenceRecord, fecharEvidenceRecord,
  validarEvidenceRecordCompleto, validarGenealogiaEvidence,
  contextoOrigemEvidence, avaliarConsumoEvidence,
  exportarEvidenceJson, reexecutarReplayEvidence }
  from '../assets/evidence-record.js';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';
import { classifyDownload, evidenceParaZip } from '../assets/saidas.js';
import { createZip, verifyZipEntries } from '../assets/zip.js';

const qcZero = { regioesAvaliadas: 1, foraMascaraAlterados: 0,
  contornoAlterado: 0, residuoJapones: 0, regioesPerdidas: 0,
  baloesVazios: 0 };
const contextoCompleto = { version: '1.2.167', commit: 'abcdef1',
  runId: 'run-a', engineRev: 165, device: 'aparelho-teste',
  runtime: { name: 'browser', version: 'test' },
  model: { id: 'm-ev', version: '1', sha256: 'c'.repeat(64) },
  backend: { requested: 'cpu' }, origemEvidencia: 'produzida' };
const paginaSintetica = async item => ({ ...item, hash: 'd'.repeat(64),
  bytes: 10, regioes: [{ id: 'r1', status: 'qc' }], qc: qcZero,
  backend: { executed: 'cpu' } });

// Contexto de origem: campo real fica, ausente e null nomeado,
// lixo (chave/nome/texto) nao entra.
const ctx = contextoOrigemEvidence({ version: '1.2.167',
  runId: 'upscale-seis', origemEvidencia: 'produzida',
  apiKey: 'SEGREDO', fileName: 'livro.cbz', texto: 'fala do balao' });
assert.equal(ctx.version, '1.2.167');
assert.equal(ctx.commit, null);
assert.equal(ctx.device, null);
assert.deepEqual(ctx.runtime, { name: null, version: null });
assert.deepEqual(ctx.model, { id: null, version: null, bytes: null,
  sha256: null, license: null });
assert.deepEqual(ctx.backend, { requested: null, tried: null,
  executed: null });
assert.equal(ctx.replay.generation, null);
assert.ok(!JSON.stringify(ctx).includes('SEGREDO'));
assert.ok(!('apiKey' in ctx) && !('fileName' in ctx) && !('texto' in ctx));

// Fila consome: onEvidence recebe (registro, gate) e o retorno da
// janela traz registros + gate agregado. Completa sem replay/
// decisao: completude PASS, promocao ainda bloqueada nomeada.
const recebidos = [];
const rOk = await executarJanelaPaginas(
  [{ id: 'upscale-p1', indice: 0, hash: 'b'.repeat(64) }],
  { total: 1, janela: 6, evidence: contextoCompleto,
    onEvidence: async (e, gate) => recebidos.push({ e, gate }),
    checkpoint: async () => {},
    preparar: async i => i, pesada: paginaSintetica });
assert.equal(recebidos.length, 1);
assert.equal(recebidos[0].gate.evidenceId, recebidos[0].e.evidenceId);
assert.equal(recebidos[0].gate.completude.gate, 'PASS');
assert.equal(recebidos[0].gate.podePromover, false);
assert.ok(recebidos[0].gate.promocao.problemas
  .some(p => p.eixo === 'replay'));
assert.equal(rOk.evidenceRecords.length, 1);
assert.equal(rOk.evidenceGate.gate, 'PASS');
assert.equal(rOk.evidenceGate.podePromover, false);
assert.equal(rOk.evidenceGate.saidaPromovida, false);
assert.equal(rOk.evidenceGate.limparDados, false);
assert.equal(rOk.evidenceGate.evidenciaPreservada, true);
assert.equal(rOk.evidenceGate.ticketFechado, false);

// Incompleta (contexto real do chamador): promocao bloqueada com
// faltantes nomeados, mas pagina conta, checkpoint confirma e a
// evidencia fica preservada (sem apagar).
const checkpoints = [], pushPobre = [];
const rPobre = await executarJanelaPaginas(
  [{ id: 'upscale-p1', indice: 0 }],
  { total: 1, janela: 6,
    evidence: { version: '1.2.167', runId: 'upscale-seis',
      origemEvidencia: 'produzida' },
    onEvidence: async e => { pushPobre.push(e); },
    checkpoint: async c => checkpoints.push(c),
    preparar: async i => i, pesada: async i => i });
assert.equal(rPobre.sucessos, 1);
assert.deepEqual(rPobre.concluidasIds, ['upscale-p1']);
assert.ok(checkpoints.some(c => c.estadoTransacional === 'confirmado'));
assert.equal(pushPobre.length, 1);
assert.equal(rPobre.evidenceRecords.length, 1);
assert.equal(rPobre.evidenceGate.gate, 'BLOCKED');
assert.equal(rPobre.evidenceGate.podePromover, false);
for (const f of ['commit', 'device', 'input.hash', 'model.sha256',
    'backend.executed', 'output.hash', 'qc.provaNegativa'])
  assert.ok(rPobre.evidenceGate.bloqueados[0].faltantes.includes(f), f);
assert.equal(rPobre.evidenceRecords[0].proofStatus, 'NAO_PROVADO_CAMPO');
assert.equal(rPobre.evidenceGate.limparDados, false);

// onEvidence que explode nao derruba a fila nem apaga evidencia.
const rExplode = await executarJanelaPaginas(
  [{ id: 'upscale-p1', indice: 0, hash: 'b'.repeat(64) }],
  { total: 1, janela: 6, evidence: contextoCompleto,
    onEvidence: async () => { throw new Error('quota'); },
    preparar: async i => i, pesada: paginaSintetica });
assert.equal(rExplode.sucessos, 1);
assert.equal(rExplode.evidenceRecords.length, 1);
assert.equal(rExplode.evidenceGates.length, 1);

// Lote de duas: consumidor agregado usa denominador final do lote
// (snapshot da primeira pagina ainda nao fecha), sem mutar registro.
const rLote = await executarJanelaPaginas(
  [{ id: 'p1', indice: 0, hash: 'b'.repeat(64) },
   { id: 'p2', indice: 1, hash: 'b'.repeat(64) }],
  { total: 2, janela: 6, evidence: contextoCompleto,
    onEvidence: async () => {},
    preparar: async i => i, pesada: paginaSintetica });
assert.equal(rLote.evidenceRecords.length, 2);
assert.equal(rLote.evidenceGate.gate, 'PASS',
  JSON.stringify(rLote.evidenceGate.bloqueados));
assert.equal(rLote.evidenceGate.completos, 2);
assert.equal(rLote.evidenceGate.denominador.pendentes, 0);

// Export sanitizado puro: allowlist, sem chave/nome/texto, status
// forjado rebaixado, entrada pronta p/ ZIP como diagnostico.
const completo = rOk.evidenceRecords[0];
const sujo = { ...completo, apiKey: 'SEGREDO', fileName: 'livro.cbz',
  texto: 'fala do balao', proofStatus: 'PROVADO_CAMPO',
  error: 'falha token=SEGREDO em /caminho/livro.cbz',
  regions: [{ id: 'r1', type: null, bbox: null, status: 'qc',
    texto: 'fala do balao' }] };
const antes = JSON.stringify(sujo);
const entrada = exportarEvidenceJson([sujo]);
assert.equal(JSON.stringify(sujo), antes, 'funcao pura nao muta');
assert.equal(entrada.name, 'evidence.json');
assert.equal(entrada.data, exportarEvidenceJson([sujo]).data,
  'deterministico');
assert.ok(!entrada.data.includes('SEGREDO'));
assert.ok(!entrada.data.includes('livro.cbz'));
assert.ok(!entrada.data.includes('fala do balao'));
const pacote = JSON.parse(entrada.data);
assert.equal(pacote.schema, 'evidence-export/1');
assert.equal(pacote.total, 1);
assert.equal(pacote.records[0].proofStatus, 'NAO_PROVADO_CAMPO');
assert.equal(pacote.records[0].error, 'erro-omitido-sanitizado');
assert.equal(pacote.ticketFechado, false);
assert.equal(validarGenealogiaEvidence(pacote.records).gate, 'PASS');
// Registro limpo completo sobrevive ao round-trip e revalida.
const entradaOk = exportarEvidenceJson([completo]);
assert.equal(entradaOk.gate, 'PASS');
const pacoteOk = JSON.parse(entradaOk.data);
assert.equal(validarEvidenceRecordCompleto(pacoteOk.records[0]).gate,
  'PASS');
assert.equal(exportarEvidenceJson([]).gate, 'BLOCKED');
assert.equal(JSON.parse(exportarEvidenceJson([]).data).total, 0);

// saidas: evidence e diagnostico (sem selo Pronto) e entra no ZIP.
assert.equal(classifyDownload('evidence'), 'diagnostico');
const zipEntry = evidenceParaZip([completo]);
assert.equal(zipEntry.name, 'evidence.json');
assert.equal(zipEntry.pronto, false);
assert.equal(zipEntry.classe, 'diagnostico');
const zip = createZip([zipEntry]);
assert.deepEqual(verifyZipEntries(zip, ['evidence.json']),
  ['evidence.json']);
assert.ok(new TextDecoder().decode(zip).includes('evidence-export/1'));

// Replay executavel: helper chama executor B com contexto real/
// null nomeado e compara; B parcial precisa produzir o seu.
let chamadasB = 0, contextoB = null;
const replay = await reexecutarReplayEvidence(completo, async c => {
  chamadasB++; contextoB = c;
  return { ok: true, regions: [{ id: 'r1', status: 'qc' }],
    runtime: { name: 'browser', version: 'test' },
    model: { id: 'm-ev', version: '1', sha256: 'c'.repeat(64) },
    backend: { executed: 'cpu' },
    checkpoint: { beforeHeavy: true, after: 'upscale-p1',
      state: 'confirmado' },
    denominator: { total: 1, processadas: 1, sucessos: 1 },
    output: { hash: 'd'.repeat(64), bytes: 10 }, qc: qcZero };
}, { runIdB: 'run-b' });
assert.equal(chamadasB, 1);
assert.equal(contextoB.parentEvidenceId, completo.evidenceId);
assert.equal(contextoB.runId, 'run-b');
assert.equal(contextoB.replay.generation, completo.replay.generation);
assert.equal(contextoB.input.hash, 'b'.repeat(64));
assert.equal(contextoB.page.number, 1);
assert.equal(replay.gate, 'PASS', JSON.stringify(replay.divergencias));
assert.equal(replay.status, 'REPLAY_EQUIVALENTE');
assert.equal(replay.executouB, true);
assert.equal(replay.reproduzida.parentEvidenceId, completo.evidenceId);
assert.equal(replay.reproduzida.runId, 'run-b');
assert.notEqual(replay.reproduzida.evidenceId, completo.evidenceId);
assert.equal(replay.saidaPromovida, false);

// Com replay + decisao ligados, consumidor libera podePromover
// (quem promove e o pipeline; gate nao promove nem fecha ticket).
const consumo = avaliarConsumoEvidence(completo,
  { registros: [completo], replay, decisao: { promover: true } });
assert.equal(consumo.gate, 'PASS');
assert.equal(consumo.podePromover, true);
assert.equal(consumo.saidaPromovida, false);
assert.equal(consumo.ticketFechado, false);

// B divergente, B que explode e A incompleto: BLOCKED nomeado,
// evidencia preservada; preflight incompleto nem chama B.
const divergente = await reexecutarReplayEvidence(completo, async () => ({
  ok: true, regions: [{ id: 'r1', status: 'qc' }],
  runtime: { name: 'browser', version: 'test' },
  model: { id: 'm-ev', version: '1', sha256: 'c'.repeat(64) },
  backend: { executed: 'cpu' },
  checkpoint: { beforeHeavy: true, after: 'upscale-p1',
    state: 'confirmado' },
  denominator: { total: 1, processadas: 1, sucessos: 1 },
  output: { hash: 'e'.repeat(64), bytes: 10 }, qc: qcZero }),
  { runIdB: 'run-b' });
assert.equal(divergente.gate, 'BLOCKED');
assert.ok(divergente.divergencias.some(d => d.campo === 'output.hash'));
const explodiu = await reexecutarReplayEvidence(completo,
  async () => { throw new Error('ERR_B_FALHOU'); }, { runIdB: 'run-b' });
assert.equal(explodiu.gate, 'BLOCKED');
assert.equal(explodiu.executouB, true);
assert.equal(explodiu.reproduzida, null);
assert.equal(explodiu.evidenciaPreservada, true);
let chamouIncompleto = 0;
const incompleto = fecharEvidenceRecord(criarEvidenceRecord(
  { version: '1.2.167', runId: 'run-a', page: { number: 1 } }),
  { ok: true });
const preflight = await reexecutarReplayEvidence(incompleto,
  async () => { chamouIncompleto++; return {}; }, { runIdB: 'run-b' });
assert.equal(chamouIncompleto, 0);
assert.equal(preflight.gate, 'BLOCKED');
assert.equal(preflight.executouB, false);
for (const f of ['replay.generation', 'input.hash', 'output.hash',
    'commit', 'model.sha256'])
  assert.ok(preflight.faltantes.includes(f), f);
const semRunB = await reexecutarReplayEvidence(completo,
  async () => { chamouIncompleto++; return {}; }, {});
assert.equal(chamouIncompleto, 0);
assert.ok(semRunB.faltantes.includes('runIdB'));

// Replay A->B pela fila de verdade: executor B roda a janela de
// novo com o contexto recebido e devolve o resultado da janela.
const replayFila = await reexecutarReplayEvidence(completo, async c =>
  executarJanelaPaginas(
    [{ id: 'upscale-p1', indice: 0, hash: c.input.hash }],
    { total: 1, janela: 6,
      evidence: { ...c, parentEvidenceId: c.parentEvidenceId },
      onEvidence: async () => {}, checkpoint: async () => {},
      preparar: async i => i, pesada: paginaSintetica }),
  { runIdB: 'run-b-fila' });
assert.equal(replayFila.gate, 'PASS',
  JSON.stringify(replayFila.divergencias));
assert.equal(replayFila.reproduzida.runId, 'run-b-fila');
assert.equal(replayFila.reproduzida.parentEvidenceId,
  completo.evidenceId);

console.log('evidence-pipeline-zip-replay-165 ok');
