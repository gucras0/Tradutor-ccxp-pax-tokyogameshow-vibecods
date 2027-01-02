// Fila leve: timeout nomeado, contador monotonico, id duplicado
// sem colisao, checkpoint seguro, uma pesada, seis de rede.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarFilaLeve } from '../assets/manga-fila-leve.js';

test('contador concluidas/total monotonico via onProgresso', async () => {
  const vistos = [];
  const fila = criarFilaLeve({ onProgresso: p => vistos.push({ ...p }) });
  await Promise.all([1, 2, 3].map(n =>
    fila.rede({ id: 'r' + n, executar: async () => n })));
  for (let i = 1; i < vistos.length; i++)
    assert.ok(vistos[i].concluidas >= vistos[i - 1].concluidas);
  assert.deepEqual(fila.progresso(), { total: 3, processadas: 3, sucessos: 3,
    concluidas: 3, falhas: 0, needsReview: 0, retomadas: 0 });
});

test('timeout em toda etapa vira erro nomeado, fila continua', async () => {
  const fila = criarFilaLeve({ timeoutMs: 30 });
  const r = await fila.paginaPesada({
    id: 'p1', etapa: 'upscale',
    executar: () => new Promise(r => setTimeout(r, 200)),
  });
  assert.equal(r.ok, false);
  assert.match(r.erro, /ERR_FILA_TIMEOUT:upscale/);
  const r2 = await fila.paginaPesada({ id: 'p2', executar: async () => 'ok' });
  assert.equal(r2.ok, true);
});

test('id duplicado nao colide', async () => {
  const fila = criarFilaLeve();
  const [a, b] = await Promise.all([
    fila.rede({ id: 'mesmo', executar: async () => 1 }),
    fila.rede({ id: 'mesmo', executar: async () => 2 }),
  ]);
  assert.notEqual(a.id, b.id);
  assert.ok(a.ok && b.ok);
});

test('checkpoint que falha nao derruba a fila', async () => {
  const fila = criarFilaLeve({
    checkpoint: async () => { throw new Error('quota'); },
  });
  const r = await fila.rede({ id: 'c1', executar: async () => 7 });
  assert.equal(r.ok, true);
  assert.equal(r.resultado, 7);
});

test('uma pagina pesada por vez, ate seis de rede', async () => {
  const fila = criarFilaLeve();
  let pesadas = 0, maxPesadas = 0, redes = 0, maxRedes = 0;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  await Promise.all([
    ...[1, 2, 3].map(n => fila.paginaPesada({
      id: 'p' + n,
      executar: async () => { maxPesadas = Math.max(maxPesadas, ++pesadas); await espera(20); pesadas--; },
    })),
    ...Array.from({ length: 10 }, (_, n) => fila.rede({
      id: 'n' + n,
      executar: async () => { maxRedes = Math.max(maxRedes, ++redes); await espera(20); redes--; },
    })),
  ]);
  assert.equal(maxPesadas, 1);
  assert.ok(maxRedes <= 6, 'rede max ' + maxRedes);
});

// P0-B/C caminho real: fila produz EvidenceRecord; contexto
// completo passa completude, contexto pobre bloqueia nomeado.
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';
import { validarEvidenceRecordCompleto } from '../assets/evidence-record.js';

const qcZero = { regioesAvaliadas: 1, foraMascaraAlterados: 0,
  contornoAlterado: 0, residuoJapones: 0, regioesPerdidas: 0,
  baloesVazios: 0 };
const paginaSintetica = async item => ({ ...item, hash: 'd'.repeat(64),
  bytes: 10, regioes: [{ id: 'r1', status: 'qc' }], qc: qcZero,
  backend: { executed: 'cpu' } });

test('P0 fila: contexto completo -> evidencia completa PASS', async () => {
  const evs = [];
  await executarJanelaPaginas(
    [{ id: 'upscale-p1', indice: 0, hash: 'b'.repeat(64) }],
    { total: 1, janela: 6,
      evidence: { version: '1.2.167', commit: 'abcdef1', runId: 'run-p0',
        engineRev: 165, device: 'Moto G15',
        runtime: { name: 'browser', version: 'test' },
        model: { id: 'm-p0', sha256: 'c'.repeat(64) },
        backend: { requested: 'cpu' }, origemEvidencia: 'produzida' },
      onEvidence: async e => evs.push(e),
      preparar: async i => i, pesada: paginaSintetica });
  assert.equal(evs.length, 1);
  assert.equal(evs[0].page.number, 1);
  assert.equal(evs[0].checkpoint.state, 'confirmado');
  assert.equal(evs[0].checkpoint.after, 'upscale-p1');
  const gate = validarEvidenceRecordCompleto(evs[0]);
  assert.equal(gate.ok, true, JSON.stringify(gate.faltantes));
  assert.equal(evs[0].proofStatus, 'PROVADO_LOCAL');
});

test('P0 fila: contexto pobre (chamador real) bloqueia nomeado', async () => {
  const evs = [];
  await executarJanelaPaginas([{ id: 'upscale-p1', indice: 0 }],
    { total: 1, janela: 6,
      evidence: { version: '1.2.167', runId: 'upscale-seis',
        origemEvidencia: 'produzida' },
      onEvidence: async e => evs.push(e),
      preparar: async i => i, pesada: async i => i });
  const gate = validarEvidenceRecordCompleto(evs[0]);
  assert.equal(gate.ok, false);
  for (const f of ['commit', 'device', 'input.hash', 'model.sha256',
      'backend.executed', 'output.hash', 'qc.provaNegativa'])
    assert.ok(gate.faltantes.includes(f), f);
  assert.equal(evs[0].proofStatus, 'NAO_PROVADO_CAMPO');
});
