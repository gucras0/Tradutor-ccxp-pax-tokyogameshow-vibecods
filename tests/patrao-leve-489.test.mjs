import test from 'node:test';
import assert from 'node:assert/strict';
import { patraoLeveLocal } from '../assets/revisao-local.js';
import { medicaoClusterLocal } from '../assets/cluster-local.js';

test('patrao leve: sinais nomeados sem razao entre linguas nem gate novo', () => {
  const r = patraoLeveLocal([
    { text: '行くぞ', translation: 'Vamos!', type: 'fala', bbox: { x0:0,y0:0,x1:10,y1:10 } },
    { text: '待て', translation: '', type: 'fala' },
    { text: '待て', translation: '待て', type: 'fala' },
    { text: 'ドン', translation: 'ドン', type: 'sfx' },
    { text: '本当に？', translation: 'Sério', type: 'fala', bbox: { x0:5,y0:5,x1:5,y1:9 } },
    { text: 'a', translation: 'sol sol sol sol', type: 'fala' },
  ]);
  assert.equal(r.estado, 'patrao-leve-sinal-nao-gate');
  assert.deepEqual(r.baloes[0].sinais, []);
  assert.ok(r.baloes[1].sinais.includes('sem-traducao'));
  assert.ok(r.baloes[2].sinais.includes('eco-fonte-exato'));
  assert.ok(r.baloes[2].sinais.includes('residuo-cjk-na-traducao'));
  assert.deepEqual(r.baloes[3].sinais, [], 'sfx preservado nao e eco');
  assert.ok(r.baloes[4].sinais.includes('pontuacao-final-divergente-revisar'));
  assert.ok(r.baloes[4].sinais.includes('caixa-geometria-invalida'));
  assert.ok(r.baloes[5].sinais.includes('repeticao-exata-revisar'));
  assert.equal(r.gateNovo, false);
});

test('medicao: heap/tempo delta, RAM swap calor sem API nomeados', () => {
  const m = medicaoClusterLocal(
    { heapBytes: 100 * 1048576, emMs: 1000 },
    { heapBytes: 112 * 1048576, emMs: 3500 });
  assert.equal(m.tempoMs, 2500);
  assert.equal(m.heapDeltaMB, 12);
  assert.equal(m.heapEstado, 'heap-js-medido-nao-ram-total');
  assert.equal(m.ramLivreEstado, 'sem-api-nao-medido');
  assert.equal(m.swapEstado, 'sem-api-nao-medido');
  assert.equal(m.calorEstado, 'sem-api-nao-medido');
  const sem = medicaoClusterLocal({}, {});
  assert.equal(sem.heapDeltaMB, null);
  assert.equal(sem.heapEstado, 'heap-nao-medido');
});

import { readFileSync } from 'node:fs';
test('CB01-06 borda: menu ultimo, placeholder/tag/controle, eco segmento, corte, RTL, heap nao medido', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('Quanto gasta cada coisa?') > html.indexOf('>Nenhuma<'), 'ultimo item do menu');
  const r = patraoLeveLocal([
    { segmentoId: 's1', text: 'Oi {nome} <b>agora</b>\nvai', translation: 'Oi agora vai', type: 'fala' },
    { segmentoId: 's2', text: '行く', translation: 'Vamos', type: 'fala' },
    { segmentoId: 's3', text: '来る', translation: 'Vamos', type: 'fala' },
    { segmentoId: 's4', text: '本当に', translation: 'De verda-', type: 'fala' },
    { segmentoId: 's5', text: 'سلام', translation: 'Olá', type: 'fala', bbox: { x0: 90, y0: 0, x1: 10, y1: 20 } },
  ]);
  assert.ok(r.baloes[0].sinais.includes('placeholder-ausente-revisar'));
  assert.ok(r.baloes[0].sinais.includes('tag-ausente-revisar'));
  assert.ok(r.baloes[0].sinais.includes('controle-ausente-revisar'));
  assert.ok(r.baloes[2].sinais.includes('eco-segmento-repetido-revisar'));
  assert.ok(r.baloes[3].sinais.includes('corte-bruto-revisar'));
  assert.ok(!r.baloes[4].sinais.includes('caixa-geometria-invalida'), 'RTL x0>x1 nao e invalida');
  assert.equal(medicaoClusterLocal({}, {}).heapEstado, 'heap-nao-medido');
});

import { orcamentoTermicoLocal, criarFilaBackpressure } from '../assets/cluster-local.js';
test('orcamento termico honesto: tempo estagio, bateria, calor nao medido, sem limiar', () => {
  const o = orcamentoTermicoLocal({ amostras: [{ fase: 'desenho', ms: 1200 }, { fase: 'qc-final', ms: 300 }],
    battery: { level: 0.62, charging: false }, pausa: 'respiro-termico', retomar: 'retomar-checkpoint' });
  assert.equal(o.tempoTotalMs, 1500);
  assert.equal(o.faseMaisLonga.fase, 'desenho');
  assert.equal(o.bateriaEstado, 'battery-disponivel');
  assert.equal(o.bateriaNivel, 0.62);
  assert.equal(o.calorEstado, 'sem-api-nao-medido');
  assert.equal(o.pausaNomeada, 'respiro-termico');
  assert.equal(o.retomarEstado, 'retomar-checkpoint');
  assert.equal(orcamentoTermicoLocal({}).bateriaEstado, 'battery-nao-disponivel');
});

test('backpressure: produtor espera vaga, libera apos checkpoint, sem descartar', async () => {
  const fila = criarFilaBackpressure({ vagas: 1 });
  const ordem = [];
  const a = fila.produzir(async () => { ordem.push('a'); return 'a'; },
    async () => { ordem.push('checkpoint-a'); });
  const b = fila.produzir(async () => { ordem.push('b'); return 'b'; },
    async () => { ordem.push('checkpoint-b'); });
  assert.deepEqual(await Promise.all([a, b]), ['a', 'b']);
  assert.deepEqual(ordem, ['a', 'checkpoint-a', 'b', 'checkpoint-b']);
  assert.equal(fila.estado().descartados, 0);
});

import { descarregarMedidoLocal } from '../assets/cluster-local.js';
test('descarregar medido: heap delta nomeado, sem numero inventado', async () => {
  let heap = 200 * 1048576;
  const r = await descarregarMedidoLocal(
    { descarregar: async () => { heap = 150 * 1048576; } },
    () => ({ heapBytes: heap, emMs: 0 }));
  assert.equal(r.heapDeltaMB, -50);
  assert.equal(r.estado, 'descarregado-aguardado-heap-medido-nao-ram');
  const sem = await descarregarMedidoLocal({ descarregar: async () => {} },
    () => ({ heapBytes: null, emMs: null }));
  assert.equal(sem.heapDeltaMB, null);
});

test('contrato: proximo balao so apos checkpoint confirmado, sem descartar', async () => {
  const fila = criarFilaBackpressure({ vagas: 1 });
  const ordem = [];
  const a = fila.produzir(async () => { ordem.push('a'); return 'a'; },
    async () => { ordem.push('checkpoint-nao-confirmado'); return false; });
  const b = fila.produzir(async () => { ordem.push('b'); return 'b'; },
    async () => true);
  await assert.rejects(a, /checkpoint-nao-confirmado/);
  await new Promise(r => setTimeout(r, 20));
  assert.ok(!ordem.includes('b'), 'b espera confirmacao, nao descartado: ' + ordem);
  assert.equal(fila.estado().descartados, 0);
  assert.equal(fila.estado().aguardandoConfirmacao, 1);
  fila.confirmarCheckpoint();
  assert.equal(await b, 'b');
});

import { guardiaoTermicoLocal, substituirAposCheckpoint, respiroAposCheckpoint } from '../assets/cluster-local.js';
test('guardiao termico antes carregar: pausa nomeada barra, residencia exclusiva, calor nao medido', () => {
  assert.equal(guardiaoTermicoLocal({ pausaAtiva: 'respiro-termico' }).estado, 'pausa-nomeada-nao-carregar');
  const ok = guardiaoTermicoLocal({ residenteAtual: 'motor-smollm2', motorPedido: 'motor-hy-mt3' });
  assert.equal(ok.estado, 'carregar-apos-descarregar-residente');
  assert.equal(ok.calorEstado, 'sem-api-nao-medido');
  assert.equal(guardiaoTermicoLocal({}).estado, 'carregar-permitido');
});

test('atomicidade: substitui so apos checkpoint completo; falha mantem anterior', async () => {
  let atual = 'anterior';
  const ok = await substituirAposCheckpoint({
    checkpoint: async () => true,
    substituir: async () => { atual = 'novo'; } });
  assert.equal(ok.estado, 'substituido-apos-checkpoint-confirmado');
  assert.equal(atual, 'novo');
  atual = 'anterior';
  const falha = await substituirAposCheckpoint({
    checkpoint: async () => false,
    substituir: async () => { atual = 'novo'; } });
  assert.equal(falha.estado, 'checkpoint-nao-confirmado-anterior-mantido');
  assert.equal(atual, 'anterior');
});

test('respiro apos checkpoint: yield nomeado para musica/UI Parar', async () => {
  let yields = 0;
  const r = await respiroAposCheckpoint(async () => { yields++; });
  assert.equal(yields, 1);
  assert.equal(r.estado, 'respiro-apos-checkpoint-ui-livre');
});

import { cursorSessaoLocal, watchdogInferenciaLocal, liberarBuffersBalao } from '../assets/cluster-local.js';
test('cursor sessao: retomar exato apos confirmado, sem duplicar/pular', () => {
  const c = cursorSessaoLocal([{ pagina: 4, balao: 0, confirmado: true },
    { pagina: 4, balao: 1, confirmado: true }, { pagina: 4, balao: 2, confirmado: false }]);
  assert.deepEqual(c.retomarEm, { pagina: 4, balao: 2 });
  assert.equal(c.estado, 'retomar-exato-sem-duplicar');
});

test('watchdog: timeout cancela, descarrega aguardado, balao nao avanca, vaga libera', async () => {
  const eventos = [];
  const r = await watchdogInferenciaLocal({
    timeoutMs: 10,
    inferir: signal => new Promise((_, reject) => signal.addEventListener('abort',
      () => { eventos.push('cancelou'); reject(Object.assign(new Error('t'), { code: 'aborted' })); }, { once: true })),
    descarregar: async () => { eventos.push('descarregou'); } });
  assert.equal(r.estado, 'watchdog-timeout-balao-nao-confirmado-vaga-liberada');
  assert.deepEqual(eventos, ['cancelou', 'descarregou']);
});

test('buffers balao liberados sem descarregar pesos residentes', () => {
  const balao = { recorte: { width: 10 }, tensor: [1], snapshot: {}, translation: 'Oi' };
  const r = liberarBuffersBalao(balao);
  assert.equal(r.estado, 'buffers-liberados-pesos-residentes-mantidos');
  assert.equal(balao.recorte, null); assert.equal(balao.tensor, null);
  assert.equal(balao.translation, 'Oi');
});

import { summarizeMangaAudit } from '../assets/manga.js';
test('overflow pintado e pagina sem cobertura barram Pronto nomeados', () => {
  const audit = summarizeMangaAudit({
    stats: { pages: 2, outputPages: 2, pageCoverage: ['visao', null] },
    pageBubbles: [[{ text: '行く', translation: 'Vamos', type: 'fala',
      redraw: 'paint', page: 1, localIndex: 1,
      renderLog: { overflow: true } }], []] });
  assert.equal(audit.complete, false);
  assert.ok(audit.falhas.some(f => /overflow/i.test(f)), audit.falhas.join(' | '));
  assert.ok(audit.falhas.some(f => /sem cobertura|nunca processada/i.test(f)), audit.falhas.join(' | '));
});

import { checkpointBaloesLocal } from '../assets/revisao-local.js';
test('checkpoint: vazio/simbolos nao confirma, motorId real registrado, cursor corrompido nomeado', () => {
  const c = checkpointBaloesLocal([
    { text: '行く', translation: 'Vamos', type: 'fala', motorIdLocal: 'smollm2-135m-instruct' },
    { text: '待て', translation: '...', type: 'fala' },
    { text: '来る', translation: '', type: 'fala', untranslated: true },
  ], { confirmado: true });
  assert.equal(c[0].estadoDesenho, 'desenhado-confirmado');
  assert.equal(c[0].motorId, 'smollm2-135m-instruct');
  assert.equal(c[1].estadoDesenho, 'pendente-nao-pintado');
  assert.equal(c[2].estadoDesenho, 'pendente-nao-pintado');
  const cur = cursorSessaoLocal([{ pagina: 1, balao: 0, confirmado: true }, { confirmado: true }]);
  assert.equal(cur.estado, 'registro-corrompido-retomar-nomeado');
});

import { criarIdbOp } from '../assets/idb-checkpoint.js';
test('idb bloqueado nao finge sucesso; fonte fallback sinal; timeout carregar cancela', async () => {
  const op = criarIdbOp({ abrirBanco: async () => ({}), bloqueado: () => true });
  await assert.rejects(op('readwrite', () => {}), /bloqueado/i);
  const r = patraoLeveLocal([{ text: '行く', translation: 'Vamos', type: 'fala',
    renderLog: { overflow: false, fonteProof: { estado: 'fallback' } } }]);
  assert.ok(r.baloes[0].sinais.includes('fonte-fallback-revisar'));
  const w = await watchdogInferenciaLocal({ timeoutMs: 10,
    inferir: signal => new Promise((_, reject) => signal.addEventListener('abort',
      () => reject(Object.assign(new Error('t'), { code: 'aborted' })), { once: true })),
    descarregar: async () => {} });
  assert.equal(w.estado, 'watchdog-timeout-balao-nao-confirmado-vaga-liberada');
});

import { buildIndex, buscarComEstado } from '../assets/busca.js';
test('busca: termo curto nomeado, total e truncado avisados', () => {
  const idx = buildIndex([{ name: 'a', text: 'gato preto gato' },
    { name: 'b', text: 'gato branco' }, { name: 'c', text: 'gato cinza' }]);
  assert.equal(buscarComEstado(idx, 'eu').estado, 'termo-curto-sem-busca');
  const r = buscarComEstado(idx, 'gato', 2);
  assert.equal(r.total, 3); assert.equal(r.truncado, true);
  assert.equal(r.resultados.length, 2);
});

import { medicaoVariaveisLocal } from '../assets/cluster-local.js';
test('variaveis faltantes nomeadas sem inventar numero', () => {
  const m = medicaoVariaveisLocal({ tempoTrocaMotorMs: 1200, tempoInferenciaBalaoMs: 800 });
  assert.equal(m.tempoTrocaMotorMs, 1200);
  assert.equal(m.ramResidenteEstado, 'sem-api-nao-medido-heap-js-nao-e-ram');
  assert.equal(m.tempoDesenhoPaginaMsEstado, 'nao-medido-campo-frio');
  assert.equal(m.calorEstado, 'sem-api-nao-medido');
  assert.equal(m.coberturaEstado, 'cobertura-paginas-baloes-qc');
  assert.equal(m.cursorEstado, 'checkpoint-indexeddb-por-balao');
});
