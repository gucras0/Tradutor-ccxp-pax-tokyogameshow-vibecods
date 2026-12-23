import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AMOSTRA_SINTETICA_BENCHMARK, CRITERIOS_HIPOTESE_BENCHMARK,
  rodarBenchmarkMotores, avaliarBenchmarkHipotese, textoResumoBenchmark,
} from '../assets/benchmark-local.js';
import { contagemJapones } from '../assets/escritas-unicode.js';
import { medirMemoriaBenchmark } from '../assets/modelo-local.js';

const modeloLocal = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');

test('amostra sintetica propria: 20+ frases, hiragana/katakana/kanji, PT sem japones', () => {
  assert.ok(AMOSTRA_SINTETICA_BENCHMARK.length >= 20);
  assert.equal(new Set(AMOSTRA_SINTETICA_BENCHMARK.map(i => i.id)).size,
    AMOSTRA_SINTETICA_BENCHMARK.length);
  const tudo = AMOSTRA_SINTETICA_BENCHMARK.map(i => i.jp).join('');
  const c = contagemJapones(tudo);
  assert.ok(c.hiragana > 0 && c.katakana > 0 && c.kanji > 0, JSON.stringify(c));
  for (const i of AMOSTRA_SINTETICA_BENCHMARK) {
    assert.equal(i.fonte, 'sintetica-propria');
    assert.equal(contagemJapones(i.pt).total, 0, i.id);
    assert.ok(i.jp && i.pt);
  }
});

test('residuo conta kanji extensao B e kana meia-largura; stats ms medio/p95', async () => {
  let t = 0;
  const motor = {
    id: 'fake', nome: 'Fake', runtime: 'fake', confirmado: true,
    carregar: async () => {}, descarregar: async () => {},
    traduzir: async (jp) => { t += jp.length; return 'Tradução 𠮷 ｱ.'; },
  };
  const amostra = [
    { id: 'a', jp: 'あいうえお', pt: 'x' },
    { id: 'b', jp: 'あいうえおかきくけこ', pt: 'y' },
  ];
  const r = await rodarBenchmarkMotores({ motores: [motor], amostra,
    agora: () => t, descansoMs: 0 });
  const m = r.motores[0];
  assert.equal(m.estado, 'medido');
  assert.equal(m.resultados[0].residuo.kanji, 1);
  assert.equal(m.resultados[0].residuo.katakana, 1);
  assert.equal(m.msMedio, 7.5);
  assert.equal(m.msP95, 10);
  assert.equal(r.selecaoAutomatica, false);
  assert.equal(r.gatePronto, false);
});

test('um residente por vez: descarregar aguardado antes do proximo carregar', async () => {
  const eventos = [];
  const mk = (id) => ({
    id, nome: id, runtime: 'fake', confirmado: true,
    carregar: async () => { eventos.push('carregar:' + id); },
    traduzir: async () => 'Bom dia.',
    descarregar: async () => {
      await new Promise(r => setTimeout(r, 5));
      eventos.push('descarregar:' + id);
    },
  });
  await rodarBenchmarkMotores({ motores: [mk('smol'), mk('hy')],
    amostra: AMOSTRA_SINTETICA_BENCHMARK.slice(0, 2), descansoMs: 0 });
  assert.deepEqual(eventos,
    ['carregar:smol', 'descarregar:smol', 'carregar:hy', 'descarregar:hy']);
});

test('Hy nao confirmado ou sem cache: nao-executado nomeado, carregar nunca chamado', async () => {
  let carregou = false;
  const hy = { id: 'hy-mt3-1.8b-q4', nome: 'Hy', runtime: 'wllama',
    confirmado: false, disponivel: false,
    motivoNaoExecutado: 'hy-nao-confirmado',
    carregar: async () => { carregou = true; },
    traduzir: async () => 'x', descarregar: async () => {} };
  const r = await rodarBenchmarkMotores({ motores: [hy], descansoMs: 0 });
  assert.equal(carregou, false);
  assert.equal(r.motores[0].estado, 'nao-executado');
  assert.equal(r.motores[0].motivo, 'hy-nao-confirmado');
  assert.equal(r.motores[0].msMedio, null);
  assert.match(textoResumoBenchmark(r), /nao-executado/);
});

test('timeout cancela de verdade: signal aborta, cancelar chamado, resto nao roda', async () => {
  let cancelou = false, descarregou = false, chamadas = 0;
  const motor = { id: 'fake', nome: 'Fake', runtime: 'fake', confirmado: true,
    carregar: async () => {},
    traduzir: (jp, { signal }) => { chamadas++;
      return new Promise((_, rej) => signal.addEventListener('abort',
        () => rej(Object.assign(new Error('abortado'), { name: 'AbortError' })),
        { once: true })); },
    cancelar: () => { cancelou = true; },
    descarregar: async () => { descarregou = true; } };
  const r = await rodarBenchmarkMotores({ motores: [motor],
    amostra: AMOSTRA_SINTETICA_BENCHMARK.slice(0, 3),
    timeoutMs: 20, descansoMs: 0 });
  assert.equal(cancelou, true);
  assert.equal(descarregou, true);
  assert.equal(chamadas, 1);
  assert.equal(r.motores[0].estado, 'timeout');
  assert.equal(r.motores[0].naoExecutados, 2);
  assert.equal(r.motores[0].resultados[0].erro, 'timeout-benchmark');
});

test('Parar obedecido: abort externo para, cancela e descarrega', async () => {
  const ctrl = new AbortController();
  let cancelou = false, descarregou = false;
  const motor = { id: 'fake', nome: 'Fake', runtime: 'fake', confirmado: true,
    carregar: async () => {},
    traduzir: (jp, { signal }) => new Promise((_, rej) => {
      signal.addEventListener('abort',
        () => rej(Object.assign(new Error('abortado'), { name: 'AbortError' })),
        { once: true });
      setTimeout(() => ctrl.abort(), 10);
    }),
    cancelar: () => { cancelou = true; },
    descarregar: async () => { descarregou = true; } };
  const r = await rodarBenchmarkMotores({ motores: [motor],
    amostra: AMOSTRA_SINTETICA_BENCHMARK.slice(0, 3),
    signal: ctrl.signal, timeoutMs: 5000, descansoMs: 0 });
  assert.equal(r.motores[0].estado, 'parado');
  assert.equal(cancelou, true);
  assert.equal(descarregou, true);
});

test('erro nomeado conta, criterios sao hipotese e nao viram gate nem selecao', async () => {
  const motor = { id: 'fake', nome: 'Fake', runtime: 'fake', confirmado: true,
    carregar: async () => {},
    traduzir: async () => { throw new Error('motor morreu disposed'); },
    descarregar: async () => {} };
  const r = await rodarBenchmarkMotores({ motores: [motor],
    amostra: AMOSTRA_SINTETICA_BENCHMARK.slice(0, 2), descansoMs: 0 });
  assert.equal(r.motores[0].taxaErro, 1);
  assert.match(r.motores[0].resultados[0].erro, /disposed/);
  const av = avaliarBenchmarkHipotese(r.motores[0]);
  assert.equal(av.passouHipotese, false);
  assert.ok(av.motivos.includes('erro'));
  assert.equal(av.gatePronto, false);
  assert.equal(av.selecaoAutomatica, false);
  assert.equal(CRITERIOS_HIPOTESE_BENCHMARK.estado, 'hipotese-nao-gate');
  assert.match(textoResumoBenchmark(r), /hipotese/i);
  assert.match(textoResumoBenchmark(r), /decisao do Gustavo|decisão do Gustavo/i);
});

test('memoria: heap nao e RAM total; medida precisa so com isolamento', async () => {
  const heap = await medirMemoriaBenchmark({
    perf: { memory: { usedJSHeapSize: 50 * 1048576, totalJSHeapSize: 80 * 1048576 } },
    crossOriginIsolated: false });
  assert.equal(heap.estado, 'heap-js-medido');
  assert.equal(heap.heapUsadoMB, 50);
  assert.match(heap.texto, /nao e RAM total|não é RAM total/i);
  const sem = await medirMemoriaBenchmark({ perf: {}, crossOriginIsolated: false });
  assert.equal(sem.estado, 'nao-medido');
});

test('UI: botao explicito, Parar, Smol135 real, Hy confirmacao separada sem download no benchmark', () => {
  assert.match(modeloLocal, /modelo-local-benchmark/);
  assert.match(modeloLocal, /modelo-local-benchmark-parar/);
  assert.match(modeloLocal, /Medir motor local \(benchmark manual\)/);
  const trecho = modeloLocal.slice(modeloLocal.indexOf('rodarBenchmarkLocalManual'));
  assert.match(trecho, /smollm2-135m-instruct/);
  assert.doesNotMatch(trecho.slice(0, 1200), /smollm2-360m/);
  assert.match(modeloLocal, /benchmark nao baixa|benchmark não baixa/i);
  assert.match(modeloLocal, /1348432160/);
  assert.match(modeloLocal, /2338/);
  // nada roda na montagem: benchmark so dentro do clique
  assert.doesNotMatch(modeloLocal, /montarUiModeloLocal[\s\S]{0,400}rodarBenchmarkLocalManual\(/);
});

import { criarSequenciaMotores } from '../assets/motor-sequencia.js';

test('dois juntos em sequencia: Smol primeiro, Hy so se necessario, nunca dois residentes', async () => {
  const eventos = []; let residentes = 0, maxResidentes = 0;
  const mk = (id, saida) => ({ id, nome: id, runtime: 'fake', confirmado: true,
    carregar: async () => { residentes++; maxResidentes = Math.max(maxResidentes, residentes); eventos.push('carregar:' + id); },
    traduzir: async () => { eventos.push('usar:' + id); return saida; },
    descarregar: async () => { await new Promise(r => setTimeout(r, 3)); residentes--; eventos.push('descarregar:' + id); } });
  const seq = criarSequenciaMotores({ motores: [mk('smol', 'まだ日本語'), mk('hy', 'Ainda em japonês.')], descansoMs: 0 });
  const r = await seq.traduzir('まだ日本語です', { validar: (s) => contagemJapones(s).total === 0 });
  assert.equal(r.motorId, 'hy');
  assert.equal(r.texto, 'Ainda em japonês.');
  assert.equal(maxResidentes, 1);
  assert.deepEqual(eventos, ['carregar:smol', 'usar:smol', 'descarregar:smol', 'carregar:hy', 'usar:hy']);
  assert.equal(seq.estado().residente, 'hy');
});

test('Smol bom nao sobe Hy; motor morto desliga uma vez e nao repete', async () => {
  let smolChamadas = 0, hyChamadas = 0;
  const smol = { id: 'smol', nome: 'Smol', runtime: 'fake', confirmado: true,
    carregar: async () => {}, descarregar: async () => {},
    traduzir: async () => { smolChamadas++; throw new Error('Object has already been disposed'); } };
  const hy = { id: 'hy', nome: 'Hy', runtime: 'fake', confirmado: true,
    carregar: async () => {}, descarregar: async () => {},
    traduzir: async () => { hyChamadas++; return 'Bom dia.'; } };
  const seq = criarSequenciaMotores({ motores: [smol, hy], descansoMs: 0 });
  assert.equal((await seq.traduzir('おはよう')).motorId, 'hy');
  assert.equal((await seq.traduzir('おはよう')).motorId, 'hy');
  assert.equal(smolChamadas, 1);
  assert.equal(hyChamadas, 2);
  assert.deepEqual(seq.estado().mortos, ['smol']);
});

test('fila serial unica: chamadas concorrentes nao rodam juntas', async () => {
  let ativos = 0, maxAtivos = 0;
  const motor = { id: 'smol', nome: 'Smol', runtime: 'fake', confirmado: true,
    carregar: async () => {}, descarregar: async () => {},
    traduzir: async () => { ativos++; maxAtivos = Math.max(maxAtivos, ativos);
      await new Promise(r => setTimeout(r, 10)); ativos--; return 'Bom dia.'; } };
  const seq = criarSequenciaMotores({ motores: [motor], descansoMs: 0 });
  await Promise.all([seq.traduzir('a'), seq.traduzir('b'), seq.traduzir('c')]);
  assert.equal(maxAtivos, 1);
});

test('produto manga usa sequencia dois motores; basico passa confirmacoes separadas', () => {
  const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(manga, /prepararSequenciaDoisMotores/);
  assert.match(manga, /localMotores/);
  assert.match(basico, /smolConfirmado/);
  assert.match(basico, /hyConfirmado/);
});
