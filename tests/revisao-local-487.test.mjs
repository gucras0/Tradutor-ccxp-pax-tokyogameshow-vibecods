import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contextoAdjacenteLocal, normalizarStatusRevisao,
  resumoRevisaoLocal, checkpointBaloesLocal, registroPreFaseLocal,
  transicaoMotorLocal } from '../assets/revisao-local.js';
import { reconcileReviewedMangaBubbles, summarizeMangaAudit,
  mangaDrawnPageIdentity } from '../assets/manga.js';
import { criarIdbOp } from '../assets/idb-checkpoint.js';
import { mangaGravarCheckpointDesenho } from '../assets/checkpoint-desenho.js';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js';

const ler = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('premissa externa falsa: motores em sequencia, um residente, fila serial', () => {
  const seq = ler('assets/motor-sequencia.js');
  assert.match(seq, /NUNCA os dois residentes ao mesmo tempo/);
  assert.match(seq, /const enfileirar/);
  assert.match(seq, /await descarregarAtual\('trocar-de-motor'\)/);
  assert.match(seq, /motor\.cancelar\?\.\('timeout'\)/);
  const manga = ler('assets/manga.js');
  assert.match(manga, /prepararSequenciaDoisMotores/);
  assert.match(ler('assets/modelo-local.js'), /new WorkerImpl/);
  assert.match(manga, /makeOcrSlotRecognizer/);
});

test('contexto adjacente local: paginas vizinhas, sem rede nem envio', () => {
  const pageBubbles = [
    [{ text: 'a', translation: 'A' }],
    [{ text: 'b', translation: 'B' }],
    [{ text: 'c', translation: 'C' }],
  ];
  const ctx = contextoAdjacenteLocal(pageBubbles, 1);
  assert.equal(ctx.estado, 'local-sem-rede');
  assert.equal(ctx.anterior.pagina, 1);
  assert.equal(ctx.seguinte.pagina, 3);
  assert.deepEqual(ctx.anterior.baloes, [{ texto: 'a', traducao: 'A', tipo: 'fala' }]);
  assert.equal(contextoAdjacenteLocal(pageBubbles, 0).anterior, null);
  assert.doesNotMatch(ler('assets/revisao-local.js'), /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('status/nota/caixa ajustavel reconciliam sem apagar revisao existente', () => {
  assert.equal(normalizarStatusRevisao('revisado'), 'revisado');
  assert.equal(normalizarStatusRevisao('precisa-contexto'), 'precisa-contexto');
  assert.equal(normalizarStatusRevisao('lixo'), 'pendente');
  const bubbles = [{ text: 'a', translation: 'A', type: 'fala',
    bbox: { x0: 0, y0: 0, x1: 10, y1: 10 },
    lineBoxes: [{ x0: 1, y0: 1, x1: 9, y1: 9 }],
    statusRevisao: 'revisado', notaRevisao: 'ok' }];
  const out = reconcileReviewedMangaBubbles(bubbles, [{ text: 'a',
    translation: 'A2', bbox: { x0: 2, y0: 3, x1: 14, y1: 15 },
    statusRevisao: 'precisa-contexto', notaRevisao: 'ver painel' }]);
  assert.equal(out[0].statusRevisao, 'precisa-contexto');
  assert.equal(out[0].notaRevisao, 'ver painel');
  assert.deepEqual(out[0].caixaAjustada.bbox, { x0: 2, y0: 3, x1: 14, y1: 15 });
  assert.equal(out[0].caixaAjustada.origem, 'revisao-local');
  assert.deepEqual(out[0].lineBoxes, [{ x0: 3, y0: 4, x1: 11, y1: 12 }]);
  const semStatus = reconcileReviewedMangaBubbles(
    [{ text: 'a', translation: 'A', statusRevisao: 'revisado', notaRevisao: 'ok' }],
    [{ text: 'a', translation: 'A' }]);
  assert.equal(semStatus[0].statusRevisao, 'revisado');
  assert.equal(semStatus[0].notaRevisao, 'ok');
});

test('checkpoint salva status/nota/caixa e kill nao confirma sem tx', async () => {
  const confirmado = new Map(); let matar = true;
  const abrirBanco = async () => ({ close() {}, transaction() {
    const tx = {}; tx.objectStore = () => ({
      put: (valor, chave) => { queueMicrotask(() => {
        if (matar) return; confirmado.set(chave, valor); tx.oncomplete?.();
      }); return {}; },
      get: chave => { const req = { result: confirmado.get(chave) ?? null };
        queueMicrotask(() => tx.oncomplete?.()); return req; },
    }); return tx;
  } });
  const idbOp = criarIdbOp({ abrirBanco });
  const cache = { get: p => idbOp('readonly', st => st.get('desenho:' + p)),
    set: (p, v) => idbOp('readwrite', st => st.put(v, 'desenho:' + p)) };
  const valor = { schema: 1, bubbles: [{ statusRevisao: 'revisado',
    notaRevisao: 'ok', caixaAjustada: { bbox: { x0: 1, y0: 2, x1: 3, y1: 4 },
      origem: 'revisao-local' } }] };
  let resolveu = false;
  mangaGravarCheckpointDesenho(cache, 4, valor).then(() => { resolveu = true; }, () => {}); // prazo nomeado rejeita depois; kill nao confirma
  await new Promise(r => setTimeout(r, 10));
  assert.equal(resolveu, false);
  assert.equal(await cache.get(4), null);
  matar = false;
  await mangaGravarCheckpointDesenho(cache, 4, valor);
  const hit = await cache.get(4);
  assert.equal(hit.bubbles[0].statusRevisao, 'revisado');
  assert.equal(hit.bubbles[0].notaRevisao, 'ok');
  assert.deepEqual(hit.bubbles[0].caixaAjustada.bbox, { x0: 1, y0: 2, x1: 3, y1: 4 });
  const manga = ler('assets/manga.js');
  for (const k of ['statusRevisao', 'notaRevisao', 'caixaAjustada'])
    assert.match(manga, new RegExp("'" + k + "'"));
  const page = { name: 'p.jpg', size: 1 };
  const base = [{ text: 'a', translation: 'A', bbox: { x0: 0, y0: 0, x1: 1, y1: 1 } }];
  const id1 = mangaDrawnPageIdentity(page, base, { appVersion: '1.1.488' });
  const id2 = mangaDrawnPageIdentity(page,
    [{ ...base[0], statusRevisao: 'revisado' }], { appVersion: '1.1.488' });
  assert.notEqual(id1.hash, id2.hash);
});

test('auditoria: tempo leitura/revisao local e contagem por status, sem ?', () => {
  const resumo = resumoRevisaoLocal({
    pageBubbles: [[{ statusRevisao: 'revisado' }, { statusRevisao: 'pendente' }],
      [{ statusRevisao: 'precisa-contexto' }, {}]],
    paginas: [{ pagina: 1, tempoRevisaoLocalMs: 1200, estado: 'medido-local' },
      { pagina: 2, tempoRevisaoLocalMs: 0, estado: 'nao-executado' }],
  });
  assert.deepEqual(resumo.porStatus,
    { revisado: 1, pendente: 2, 'precisa-contexto': 1 });
  assert.equal(resumo.tempoLeituraRevisaoLocalMs, 1200);
  assert.equal(resumo.estado, 'local-sem-envio');
  const audit = summarizeMangaAudit({ stats: { pages: 1, outputPages: 1,
      bubbles: 1, revisaoLocalPaginas: [{ pagina: 1,
        tempoRevisaoLocalMs: 500, estado: 'medido-local',
        contextoAnteriorBaloes: 2, contextoSeguinteBaloes: 3 }] },
    pageBubbles: [[{ text: 'a', translation: 'A', type: 'fala',
      redraw: 'paint', statusRevisao: 'revisado' }]] });
  assert.equal(audit.metricas.revisaoLocal.porStatus.revisado, 1);
  assert.equal(audit.metricas.revisaoLocal.tempoLeituraRevisaoLocalMs, 500);
  assert.doesNotMatch(JSON.stringify(audit.metricas.revisaoLocal), /"\?"/);
});

test('fiacao: contexto vai a revisao e tempo medido, sem enviar contexto', () => {
  const manga = ler('assets/manga.js');
  assert.match(manga, /contextoAdjacenteLocal\(pageBubbles, index\)/);
  assert.match(manga, /options\.onReview\([\s\S]*contextoAdjacente\)/);
  assert.match(manga, /tempoRevisaoLocalMs/);
  assert.match(manga, /revisaoLocalPaginas/);
});

test('delta externo: checkpoint por balao com identidade completa e vizinhos baloes', () => {
  const bubbles = [
    { text: 'a', translation: 'A', type: 'fala', statusRevisao: 'revisado',
      notaRevisao: 'nota da pessoa', bbox: { x0: 1, y0: 2, x1: 30, y1: 40 } },
    { text: 'b', translation: 'B', type: 'fala',
      bbox: { x0: 5, y0: 50, x1: 35, y1: 80 } },
  ];
  const pendente = checkpointBaloesLocal(bubbles,
    { targetLanguage: 'português brasileiro', font: 'quadrinhos' });
  assert.equal(pendente[0].estadoDesenho, 'pendente-nao-pintado');
  assert.deepEqual(pendente[0].vizinhos, { anterior: null, seguinte: 1 });
  assert.deepEqual(pendente[1].vizinhos, { anterior: 0, seguinte: null });
  assert.equal(pendente[0].statusRevisao, 'revisado');
  assert.equal(pendente[0].notaRevisao, 'nota da pessoa');
  const confirmado = checkpointBaloesLocal(bubbles,
    { targetLanguage: 'português brasileiro', font: 'quadrinhos',
      confirmado: true });
  assert.equal(confirmado[0].estadoDesenho, 'desenhado-confirmado');
  // Identidade muda com traducao, lingua destino, geometria e fonte.
  const base = pendente[0].identidade;
  for (const alt of [
    [{ ...bubbles[0], translation: 'A2' }, bubbles[1]],
    [{ ...bubbles[0], bbox: { x0: 2, y0: 2, x1: 30, y1: 40 } }, bubbles[1]],
  ]) assert.notEqual(checkpointBaloesLocal(alt,
    { targetLanguage: 'português brasileiro', font: 'quadrinhos' })[0].identidade, base);
  assert.notEqual(checkpointBaloesLocal(bubbles,
    { targetLanguage: 'English', font: 'quadrinhos' })[0].identidade, base);
  assert.notEqual(checkpointBaloesLocal(bubbles,
    { targetLanguage: 'português brasileiro', font: 'outra' })[0].identidade, base);
  // Nota longa e cortada; texto da obra nao entra no schema.
  const longa = checkpointBaloesLocal(
    [{ ...bubbles[0], notaRevisao: 'x'.repeat(900) }], {})[0];
  assert.ok(longa.notaRevisao.length <= 500);
  assert.equal('texto' in pendente[0], false);
  assert.equal('traducao' in pendente[0], false);
});

test('delta externo: registro pre-fase sanitizado discrimina morte', () => {
  const r = registroPreFaseLocal({ pagina: 4, total: 15, fase: 'baloes',
    versao: '1.1.488', sequencia: 7, agora: '2026-12-22T23:30:00.000Z',
    textoObra: 'NAO-GUARDAR' });
  assert.deepEqual(Object.keys(r).sort(),
    ['em', 'fase', 'pagina', 'sequencia', 'total', 'versao']);
  assert.equal(r.fase, 'baloes');
  assert.equal(registroPreFaseLocal({ pagina: 1, fase: 'inventada' }).fase,
    'fase-nao-nomeada');
  const manga = ler('assets/manga.js');
  assert.match(manga, /onPreFaseDesenho/);
  assert.match(manga, /baloesRevisaoLocal/);
  assert.match(ler('assets/basico.js'), /tradutor-manga-pre-fase/);
});

test('delta externo: log transicao motores monotonico com descarregando', () => {
  const seq = ler('assets/motor-sequencia.js');
  assert.match(seq, /tipo: 'descarregando'/);
  let n = 0;
  const eventos = ['carregando', 'residente', 'descarregando',
    'descarregado', 'motor-morto'].map(tipo =>
    transicaoMotorLocal({ tipo, motorId: 'smollm2-135m-instruct' }, ++n));
  assert.deepEqual(eventos.map(e => e.sequencia), [1, 2, 3, 4, 5]);
  assert.deepEqual(eventos.map(e => e.estado),
    ['carregando', 'residente', 'descarregando', 'descarregado', 'morto']);
  assert.equal(transicaoMotorLocal({ tipo: '???' }, 9).estado,
    'transicao-nao-nomeada');
  const manga = ler('assets/manga.js');
  assert.match(manga, /transicoesMotores/);
  assert.match(ler('assets/modelo-local.js'), /onTransicaoMotor/);
  // Heap inventado do texto externo nao entra no codigo.
  assert.doesNotMatch(manga + ler('assets/revisao-local.js'), /2338000000/);
});

test('transferencia menor: lote por motor evita troca a cada balao', async () => {
  // Smol falha sempre (saida invalida), Hy traduz: sem agrupar,
  // cada balao descarregaria Hy e recarregaria Smol (troca dupla).
  const cargas = { smol: 0, hy: 0 };
  const motor = (id, saida) => ({ id, confirmado: true,
    async carregar() { cargas[id]++; },
    async traduzir() { return saida; },
    cancelar() {}, async descarregar() {} });
  const seq = criarSequenciaMotores({ descansoMs: 0, sleep: async () => {},
    motores: [motor('smol', ''), motor('hy', 'traducao boa')] });
  for (const t of ['a', 'b', 'c']) {
    const r = await seq.traduzir(t);
    assert.equal(r.motorId, 'hy');
  }
  assert.equal(cargas.smol, 1, 'Smol recarregou a cada balao: troca dupla');
  assert.equal(cargas.hy, 1);
  assert.equal(seq.estado().residente, 'hy');
});
