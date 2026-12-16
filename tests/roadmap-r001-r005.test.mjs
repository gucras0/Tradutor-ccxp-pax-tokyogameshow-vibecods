// 1.1.50 — R-001..R-005 (IA convidada, resposta JSON ao roadmap).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { clusterTelemetry, telemetryPanelText, missionBlocksWrite,
  appStorageKeys, forensicClear, APP_IDB_DBS } from '../assets/basico.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// R-004: schema fechado — chave crua/texto do livro NUNCA entram.
const t = clusterTelemetry({
  ts: 123, activeConcurrency: 3, throughputPpm: 12.5,
  rawKey: 'sk-SEGREDO', bookText: 'texto secreto do livro',
  keys: [{ idx: 0, provider: 'gemini', model: 'gemini-x', role: 'critica',
    state: 'streaming', inflight: 2, aimd: 3.5, emaMs: 900, calls: 7, failures: 1,
    apiKey: 'AIzaSEGREDO', source: 'texto secreto do livro' },
   { idx: 1, provider: 'sk-vazou', model: 'Bearer abc', state: 'inventado' }],
  queue: { total: 10, interactiveDone: 2, lptPending: 5, hedgedRuns: 1 } });
const json = JSON.stringify(t);
for (const bad of ['sk-', 'AIza', 'bearer', 'Bearer', 'SEGREDO', 'texto secreto'])
  assert.ok(!json.includes(bad), 'telemetria vazou: ' + bad);
assert.deepEqual(Object.keys(t).sort(),
  ['active_concurrency', 'keys', 'queue', 'throughput_ppm', 'ts']);
assert.deepEqual(Object.keys(t.keys[0]).sort(),
  ['aimd_limit', 'calls_fail', 'calls_ok', 'ema_ttfct_ms', 'idx',
   'inflight', 'model', 'provider', 'role', 'state']);
assert.equal(t.keys[1].provider, '', 'nome com cara de chave é descartado');
assert.equal(t.keys[1].state, 'idle', 'estado fora da lista vira idle');
assert.equal(t.queue.lpt_pending, 5);
assert.ok(telemetryPanelText(t, 'pt').includes('cluster: 3 ativa'));
assert.ok(telemetryPanelText(t, 'en').includes('3 active'));
assert.ok(!telemetryPanelText(t).includes('SEGREDO'));

// R-005: Modo Missão bloqueia escrita, não leitura; desligado não bloqueia.
assert.equal(missionBlocksWrite(true, 'readwrite'), true);
assert.equal(missionBlocksWrite(true, 'readonly'), false);
assert.equal(missionBlocksWrite(false, 'readwrite'), false);
assert.deepEqual(appStorageKeys(['tradutor-chaves-salvas', 'sala-x', 'stats:counters:v1', 'outro']),
  ['tradutor-chaves-salvas', 'stats:counters:v1']);
// Destruição forense: só o que é do app (Sala vizinha intacta).
const mkStorage = init => { const m = new Map(Object.entries(init)); return {
  get length() { return m.size; }, key: i => [...m.keys()][i],
  removeItem: k => m.delete(k), has: k => m.has(k) }; };
const local = mkStorage({ 'tradutor-chaves-salvas': 'x', 'tradutor-idioma': 'pt', 'sala-de-agentes': 'fica' });
const session = mkStorage({ 'tradutor-temp': 'x', 'outro': 'fica' });
const deletedDbs = [];
const caches = new Map([['tradutor-livros-rpg-1.1.50', 1], ['tradutor-runtime-1.1.50', 1], ['sala-cache', 1]]);
const done = await forensicClear({ local, session,
  deleteDb: async n => deletedDbs.push(n),
  cacheStorage: { keys: async () => [...caches.keys()], delete: async k => caches.delete(k) } });
assert.equal(done.local, 2); assert.equal(done.session, 1);
assert.ok(local.has('sala-de-agentes') && session.has('outro'), 'vizinho intacto');
assert.deepEqual(deletedDbs, APP_IDB_DBS);
assert.deepEqual([...caches.keys()], ['sala-cache']);

// Código: guardas do Modo Missão nos pontos de escrita.
const basico = read('assets/basico.js');
for (const need of ['missionBlocksWrite(missionOn, mode)', "box.id = 'modo-missao'",
  "destroy.id = 'destruicao-forense'", 'LMK', 'clusterTelemetry',
  "box.id = 'cluster-telemetria'", 'audit.telemetriaCluster'])
  assert.ok(basico.includes(need), 'basico sem ' + need);
assert.ok(basico.includes("checked && !missionOn"), 'chave não salva em missão');

// R-001/R-002/R-003: docs pt/en + rodapé offline + template.
for (const f of ['docs/termos-e-privacidade.md', 'docs/termos-e-privacidade.en.md',
  'docs/suporte-sla.md', 'docs/suporte-sla.en.md',
  'docs/roteiro-5min-banca-onu.md', 'docs/roteiro-5min-banca-onu.en.md',
  '.github/ISSUE_TEMPLATE/bug.yml', '.github/ISSUE_TEMPLATE/seguranca.md'])
  assert.ok(existsSync(new URL('../' + f, import.meta.url)), 'falta ' + f);
const termos = read('docs/termos-e-privacidade.md');
for (const need of ['13.709', '14.195', 'TPIC', 'não é parecer jurídico',
  'agregados e anônimos', 'Modo Missão', 'Revisão humana é obrigatória'])
  assert.ok(termos.includes(need), 'termos sem ' + need);
assert.ok(read('docs/termos-e-privacidade.en.md').includes('not legal advice'));
const suporte = read('docs/suporte-sla.md');
for (const need of ['72 horas úteis', 'não é SLA', 'AGPL', 'contrato B2B'])
  assert.ok(suporte.includes(need), 'suporte sem ' + need);
const roteiro = read('docs/roteiro-5min-banca-onu.md');
for (const need of ['modo avião', 'assertEgressUrl', 'validar.html', 'Modo Missão'])
  assert.ok(roteiro.includes(need), 'roteiro sem ' + need);
const index = read('index.html');
assert.ok(index.includes('docs/termos-e-privacidade.md') && index.includes('docs/suporte-sla.md'));
assert.ok(Buffer.byteLength(index) < 11950, 'index acima do teto: ' + Buffer.byteLength(index)); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
const sw = read('sw.js');
assert.ok(sw.slice(sw.indexOf('const SHELL')).includes('docs/termos-e-privacidade.md') && sw.includes('md|tsv)$'), 'SW sem docs no completo offline'); // v1 enxuta: docs fora do install, no SHELL
console.log('R-001..R-005 ok: termos/suporte/roteiro, telemetria fechada, Modo Missão');
