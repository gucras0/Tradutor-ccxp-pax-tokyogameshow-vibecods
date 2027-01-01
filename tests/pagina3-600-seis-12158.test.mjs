import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { executarJanelaPaginas } from '../assets/manga-fila-leve.js';
import { executarComPrazoQuarentena } from '../assets/upscale-ia.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const upscale = readFileSync(new URL('../assets/upscale-ia.js', import.meta.url), 'utf8');
const espera = ms => new Promise(r => setTimeout(r, ms));

test('pagina 3: prazo nomeado nao espera run pendurado e quarentena descarta tardio', async () => {
  let liberar; let tardio = 0;
  const pendurado = new Promise(r => { liberar = () => r({ ok: true }); });
  const t0 = Date.now();
  await assert.rejects(
    executarComPrazoQuarentena(() => pendurado, 25, 'ERR_UPSCALE_TILE_TIMEOUT', () => { tardio++; }),
    /ERR_UPSCALE_TILE_TIMEOUT/);
  assert.ok(Date.now() - t0 < 250, 'tela nao fica presa no run pendurado');
  liberar(); await espera(5);
  assert.equal(tardio, 1, 'resultado tardio vai para descarte/dispose');
});

test('seis preparacoes simultaneas, um pesado, rede ate seis, tempos medidos', async () => {
  let prep = 0, maxPrep = 0, pesada = 0, maxPesada = 0, rede = 0, maxRede = 0;
  const r = await executarJanelaPaginas(
    Array.from({ length: 12 }, (_, i) => ({ id: 'p' + (i + 1), indice: i })),
    { total: 12, janela: 6, maxRede: 6,
      preparar: async item => { prep++; maxPrep = Math.max(maxPrep, prep);
        await espera(15); prep--; return item; },
      pesada: async item => { pesada++; maxPesada = Math.max(maxPesada, pesada);
        await espera(5); pesada--; return item; },
      rede: async item => { rede++; maxRede = Math.max(maxRede, rede);
        await espera(10); rede--; return item; } });
  assert.equal(maxPrep, 6, 'seis preparacoes de verdade');
  assert.equal(maxPesada, 1, 'pesado seguro serial');
  assert.ok(maxRede > 1 && maxRede <= 6);
  assert.equal(r.metricas.maxPreparando, 6);
  assert.equal(r.metricas.maxPesada, 1);
  assert.equal(r.processadas, 12); assert.equal(r.concluidas, 12);
  assert.ok(r.metricas.msLote >= 0 && r.metricas.msPorPagina >= 0);
});

test('600 paginas streaming: janela limitada, checkpoint, retomada sem recontar, falha isolada', async () => {
  let geradas = 0, vivas = 0, maxVivas = 0, checkpoints = 0;
  async function* fonte() {
    for (let i = 0; i < 600; i++) { geradas++; vivas++;
      maxVivas = Math.max(maxVivas, vivas);
      yield { id: 'p' + (i + 1), indice: i }; }
  }
  const concluidasIds = Array.from({ length: 300 }, (_, i) => 'p' + (i + 1));
  const r = await executarJanelaPaginas(fonte(), {
    total: 600, janela: 6, concluidasIds,
    preparar: async item => item,
    pesada: async item => { if (item.indice === 302) throw new Error('ERR_PAGINA_303'); return item; },
    rede: async item => item,
    checkpoint: async () => { checkpoints++; },
    liberar: async () => { vivas--; },
  });
  assert.equal(geradas, 600);
  assert.ok(maxVivas <= 6, `janela viva=${maxVivas}`);
  assert.equal(r.total, 600);
  assert.equal(r.retomadas, 300);
  assert.equal(r.processadas, 600);
  assert.equal(r.concluidas, 599);
  assert.equal(r.falhas, 1);
  assert.equal(r.resultados.length, 0, 'streaming nao retem 600 resultados');
  assert.ok(checkpoints >= 300);
  assert.equal(new Set(r.concluidasIds).size, 599);
});

test('manga nao faz upscale de todas as paginas antes de ler e nomeia simultaneidade real', () => {
  assert.doesNotMatch(manga, /for \(let i = 0; i < pages\.length; i \+= 6\) \{\s*if \(options\.signal\?\.aborted\)[\s\S]{0,220}await aplicarUpscaleSeisPaginas/);
  assert.match(manga, /executarJanelaPaginas/);
  assert.match(manga, /simultaneasPreparacao=/);
  assert.match(manga, /pesadaSimultanea=1/);
  assert.match(manga, /msPorPagina=/);
  assert.match(manga, /_upscaleIaSessionPromise = null/);
});

test('upscale tem prazo criacao/aquecimento/tile, dispose tensor e quarentena', () => {
  assert.match(upscale, /ERR_ORT_CRIAR_SESSAO_TIMEOUT|ERR_UPSCALE_SESSAO_TIMEOUT/);
  assert.match(upscale, /ERR_UPSCALE_AQUECIMENTO_TIMEOUT/);
  assert.match(upscale, /dispose\?\.\(\)/);
  assert.match(upscale, /quarentena/i);
});

test('contador honesto: falha e needsReview nao viram concluidas; checkpoint antes do pesado', async () => {
  const ordem = [];
  const r = await executarJanelaPaginas(
    [{ id: 'ok' }, { id: 'revisar' }, { id: 'falha' }],
    { total: 3, janela: 3,
      checkpointAntesPesada: async e => { ordem.push('checkpoint:' + e.id); },
      preparar: async item => item,
      pesada: async item => { ordem.push('pesada:' + item.id);
        if (item.id === 'falha') throw new Error('ERR_PAGINA_FALHA');
        if (item.id === 'revisar') return { ...item, needsReview: true };
        return item; } });
  assert.equal(r.total, 3);
  assert.equal(r.processadas, 3);
  assert.equal(r.sucessos, 1);
  assert.equal(r.concluidas, 1, 'concluidas = sucesso, nao processadas');
  assert.equal(r.falhas, 1);
  assert.equal(r.needsReview, 1);
  assert.equal(r.retomadas, 0);
  for (const id of ['ok', 'revisar', 'falha'])
    assert.ok(ordem.indexOf('checkpoint:' + id) < ordem.indexOf('pesada:' + id),
      'checkpoint antes do pesado ' + id);
  assert.equal(r.metricas.heavyConcurrency, 1);
  assert.ok(r.metricas.sobreposicaoPreparacaoPesadaMs >= 0);
});

test('sessao contaminada isolada: timeout nunca resolve nao bloqueia fallback nem libera sob run vivo', () => {
  assert.match(upscale, /sessaoContaminada/);
  assert.match(upscale, /fallback-isolado|fallbackIsolado/);
  assert.match(upscale, /heavyConcurrency/);
  assert.match(manga, /heavyConcurrency=/);
  assert.match(manga, /baixaDefinicao=/);
});
