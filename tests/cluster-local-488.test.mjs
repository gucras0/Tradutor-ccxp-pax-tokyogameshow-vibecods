import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarClusterLocal, NOS_CLUSTER_LOCAL } from '../assets/cluster-local.js';

const ler = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const espera = ms => new Promise(r => setTimeout(r, ms));

test('nos nomeados: motores pesados, leves de metadados/menu/musica', () => {
  const ids = NOS_CLUSTER_LOCAL.map(n => n.id);
  for (const id of ['motor-smollm2', 'motor-hy-mt3', 'desenho', 'visao',
    'ocr', 'checkpoint', 'metadados', 'menu', 'musica'])
    assert.ok(ids.includes(id), id);
  const pesado = id => NOS_CLUSTER_LOCAL.find(n => n.id === id).classe;
  assert.equal(pesado('motor-smollm2'), 'pesado');
  assert.equal(pesado('motor-hy-mt3'), 'pesado');
  assert.equal(pesado('metadados'), 'leve');
  assert.equal(pesado('musica'), 'leve');
});

test('leve roda em paralelo com pesado; pesado nunca sobrepoe pesado', async () => {
  const cluster = criarClusterLocal({ levesMax: 2 });
  const ordem = [];
  const pesado1 = cluster.executar('desenho', async () => {
    ordem.push('desenho-inicio'); await espera(40); ordem.push('desenho-fim');
    return 'pagina';
  });
  const leve = cluster.executar('metadados', async () => {
    ordem.push('metadados'); return 'meta';
  });
  const pesado2 = cluster.executar('motor-hy-mt3', async () => {
    ordem.push('hy'); return 'hy';
  });
  assert.equal(await leve, 'meta');
  assert.ok(!ordem.includes('desenho-fim'),
    'metadados terminou durante o desenho pesado: ' + ordem.join(','));
  assert.deepEqual(await Promise.all([pesado1, pesado2]), ['pagina', 'hy']);
  assert.ok(ordem.indexOf('hy') > ordem.indexOf('desenho-fim'),
    'Hy so depois do desenho: ' + ordem.join(','));
  const estado = cluster.estado();
  assert.equal(estado.invarianteOk, true);
  assert.equal(estado.maxPesadosSimultaneos, 1);
  assert.ok(estado.maxLevesSimultaneos >= 1);
  assert.ok(estado.log.every((e, i) => e.sequencia === i + 1),
    'log monotonico');
});

test('SmolLM2 e Hy nunca residentes: trocar descarrega aguardado', async () => {
  const cluster = criarClusterLocal({});
  const eventos = [];
  const motor = nome => ({
    carregar: async () => { eventos.push(nome + '-carregou'); },
    descarregar: async () => { await espera(5); eventos.push(nome + '-descarregou'); },
  });
  await cluster.usarMotor('motor-smollm2', motor('smol'), async () => 'a');
  await cluster.usarMotor('motor-hy-mt3', motor('hy'), async () => 'b');
  assert.ok(eventos.indexOf('smol-descarregou') < eventos.indexOf('hy-carregou'),
    eventos.join(','));
  assert.equal(cluster.estado().residente, 'motor-hy-mt3');
  assert.equal(cluster.estado().invarianteOk, true);
});

test('Parar cancela, descarrega aguardado e nao libera antes', async () => {
  const cluster = criarClusterLocal({});
  const eventos = [];
  const ctrl = new AbortController();
  const promessa = cluster.usarMotor('motor-smollm2', {
    carregar: async () => { eventos.push('carregou'); },
    descarregar: async () => { await espera(10); eventos.push('descarregou'); },
  }, async ({ signal }) => {
    eventos.push('traduzindo');
    await new Promise((_, reject) => signal.addEventListener('abort',
      () => reject(Object.assign(new Error('parado'), { code: 'aborted' })),
      { once: true }));
  }, { signal: ctrl.signal });
  await espera(5);
  ctrl.abort();
  await assert.rejects(promessa, /parado/);
  assert.deepEqual(eventos, ['carregou', 'traduzindo', 'descarregou']);
  assert.equal(cluster.estado().residente, null);
});

test('manga liga cluster: metadados da proxima pagina durante desenho', () => {
  const manga = ler('assets/manga.js');
  assert.match(manga, /criarClusterLocal/);
  assert.match(manga, /clusterLocal\.executar\('metadados'/);
  assert.match(manga, /stats\.clusterLocal/);
  // menu inteiro e musica sempre: nao removidos nesta rodada
  assert.match(ler('index.html'), /Quanto gasta cada coisa/);
  assert.match(ler('assets/musica.js'), /musica sempre funcionando|sempre funcionando/);
  assert.doesNotMatch(ler('assets/cluster-local.js'),
    /fetch\(|XMLHttpRequest|sendBeacon|api\.nvidia|supercomputador/i);
});
