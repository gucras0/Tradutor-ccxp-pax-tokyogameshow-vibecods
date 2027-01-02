import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDrawnPageIdentity, mangaDrawnCheckpointValido,
  mangaGravarCheckpointDesenho } from '../assets/manga.js';
import { detectarWebGPU, detectarCapacidadeLocal,
  registroRuntimeAuditoria } from '../assets/modelo-local.js';
import { planoDownloadRetomavel, validarRespostaRange,
  executarDownloadRetomavel } from '../assets/download-retomavel.js';
import { criarIdbOp } from '../assets/idb-checkpoint.js';

const ler = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('swarm/forja sem contagem de tickets chumbada velha', () => {
  for (const f of ['swarm.html', 'forja.html']) {
    assert.doesNotMatch(ler(f), /105 abertos|#163/);
    assert.match(ler(f), /nenhum ticket fechado por IA|nenhum fechado nesta rodada\/pela IA/);
  }
});

test('checkpoint: gravação aguardada antes da próxima página, com timestamp', async () => {
  const ordem = [];
  let liberar;
  const cache = { set: async (pagina, valor) => {
    ordem.push('set-inicio-' + pagina);
    await new Promise(r => { liberar = r; });
    ordem.push('set-fim-' + pagina);
    assert.equal(valor.gravadoEm, '2026-12-22T22:50:00.000Z');
  } };
  const promessa = mangaGravarCheckpointDesenho(cache, 4, { schema: 1 },
    { agora: () => '2026-12-22T22:50:00.000Z' })
    .then(r => { ordem.push('proxima-pagina'); return r; });
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(ordem, ['set-inicio-4']);
  liberar();
  const r = await promessa;
  assert.deepEqual(ordem, ['set-inicio-4', 'set-fim-4', 'proxima-pagina']);
  assert.equal(r.gravado, true);
  assert.equal(r.checkpointEm, '2026-12-22T22:50:00.000Z');
  assert.equal(r.paginaQuatro, true);
});

test('checkpoint: hit reaproveita, mismatch de tradução invalida', () => {
  const page = { name: 'p4.jpg', size: 10 };
  const bubbles = [{ text: 'a', translation: 'b', bbox: { x: 1 } }];
  const id = mangaDrawnPageIdentity(page, bubbles, { appVersion: '1.1.486' });
  const hit = { schema: 2, qc: { qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true, residuoJapones: 0, redeBalaoReleitura: 'ligada', japonesAvaliado: true, gate: 'PASS' }, identity: id, data: new Uint8Array([1]),
    width: 10, height: 10, bubbles: [{}], reportPage: [] };
  assert.equal(mangaDrawnCheckpointValido(hit, id, 1), true);
  const idOutra = mangaDrawnPageIdentity(page,
    [{ ...bubbles[0], translation: 'outra' }], { appVersion: '1.1.486' });
  assert.equal(mangaDrawnCheckpointValido(hit, idOutra, 1), false);
  assert.match(ler('assets/checkpoint-desenho.js'), /FNV-1a 32-bit.*não é SHA|nao e SHA/);
});

test('IDB do checkpoint aguarda transação completa, não só put', () => {
  const camada = ler('assets/idb-checkpoint.js');
  assert.match(camada, /tx\.oncomplete = \(\) => \{ db\.close\(\); resolve\(req\?\.result\); \}/);
  assert.ok(camada.indexOf('tx.oncomplete') < camada.indexOf('req = fn('));
  assert.match(ler('assets/basico.js'), /drawnPageCache:idbC/);
});

test('IDB fake: kill entre put e tx.oncomplete nao confirma; Retomar 1-3, continua 4', async () => {
  const confirmado = new Map(); let matarNaPagina = 4;
  const abrirBanco = async () => ({
    close() {},
    transaction() {
      const tx = {};
      tx.objectStore = () => ({
        put: (valor, chave) => {
          const pagina = Number(String(chave).split(':')[1]);
          queueMicrotask(() => {
            if (pagina === matarNaPagina) return; // kill: sem oncomplete
            confirmado.set(chave, valor); tx.oncomplete?.();
          });
          return {};
        },
        get: chave => { const req = { result: confirmado.get(chave) ?? null };
          queueMicrotask(() => tx.oncomplete?.()); return req; },
      });
      return tx;
    },
  });
  const idbOp = criarIdbOp({ abrirBanco });
  const cache = { get: p => idbOp('readonly', st => st.get('desenho:' + p)),
    set: (p, v) => idbOp('readwrite', st => st.put(v, 'desenho:' + p)) };
  for (const p of [1, 2, 3])
    await mangaGravarCheckpointDesenho(cache, p, { schema: 1 });
  let resolveu = false;
  // Prazo curto e rejeicao aguardada: promessa flutuante rejeitando
  // 15s depois virava unhandledRejection (CI exit 1 com fail 0).
  const pendente = mangaGravarCheckpointDesenho(cache, 4, { schema: 1 },
    { timeoutMs: 50 }).then(() => { resolveu = true; });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(resolveu, false); // put sem tx nao confirma
  await assert.rejects(pendente, /prazo-esgotado: gravar checkpoint pagina 4/);
  assert.equal(resolveu, false);
  assert.equal(await cache.get(4), null);
  matarNaPagina = 0; // reabriu: Retomar reaproveita 1-3, refaz 4
  for (const p of [1, 2, 3]) assert.ok(await cache.get(p));
  await mangaGravarCheckpointDesenho(cache, 4, { schema: 1 });
  assert.ok(await cache.get(4));
});

test('download mock servidor 206 retoma, 200 trunca e recomeca', async () => {
  const corpo = bytes => ({ ok: true, status: 200,
    headers: { get: () => null },
    body: { getReader: () => { let i = 0; return { read: async () =>
      i++ === 0 ? { done: false, value: new Uint8Array(bytes) }
        : { done: true } }; } } });
  const escrita = () => { const partes = []; return { partes,
    abrir: async plano => ({ write: async v => partes.push([plano.acao, ...v]),
      close: async () => {} }) }; };
  // 206 valido: parcial 4 de 10, servidor manda 6
  let e = escrita();
  let r = await executarDownloadRetomavel({
    fetchImpl: async (url, opts) => { assert.equal(opts.headers.Range, 'bytes=4-');
      const c = corpo([5, 6, 7, 8, 9, 10]); c.status = 206;
      c.headers = { get: () => 'bytes 4-9/10' }; return c; },
    url: 'mock', parcialBytes: 4, totalBytes: 10, abrirEscrita: e.abrir });
  assert.equal(r.baixados, 10); assert.equal(r.plano.acao, 'retomar');
  // 200: servidor ignora Range, trunca e baixa inteiro
  e = escrita(); let chamadas = 0;
  r = await executarDownloadRetomavel({
    fetchImpl: async () => { chamadas++; return corpo([1,2,3,4,5,6,7,8,9,10]); },
    url: 'mock', parcialBytes: 4, totalBytes: 10, abrirEscrita: e.abrir });
  assert.equal(r.baixados, 10); assert.equal(r.plano.manterExistente, false);
  assert.equal(chamadas, 2);
  // bytes divergentes: falha nomeada
  await assert.rejects(executarDownloadRetomavel({
    fetchImpl: async () => corpo([1, 2]), url: 'mock',
    parcialBytes: 0, totalBytes: 10, abrirEscrita: escrita().abrir }),
    /bytes divergem/);
});

test('numeros fonte unica: versao coerente, sem contagem chumbada', () => {
  const v = ler('versao.txt').trim();
  assert.equal(JSON.parse(ler('package.json')).version, v);
  assert.match(ler('assets/basico.js'), new RegExp("APP_VERSION = '" + v + "'"));
  for (const f of ['swarm.html', 'forja.html'])
    assert.doesNotMatch(ler(f), /\d+ abertos, mais novo #\d+/);
});

test('runtime auditoria: gpu/adapter/runtime/heap nomeados, sem ?', async () => {
  const sem = await detectarWebGPU({});
  assert.equal(sem.navigatorGpu, 'ausente');
  assert.equal(sem.adapter, 'nao-tentado');
  const nulo = await detectarWebGPU({ gpu: { requestAdapter: async () => null } });
  assert.equal(nulo.navigatorGpu, 'presente');
  assert.equal(nulo.adapter, 'nulo');
  const reg = registroRuntimeAuditoria({ deteccao: nulo,
    runtimeEscolhido: 'wasm-cpu-reserva',
    perf: { memory: { usedJSHeapSize: 50 * 1048576 } } });
  assert.equal(reg.navigatorGpu, 'presente');
  assert.equal(reg.adapter, 'nulo');
  assert.equal(reg.runtimeEscolhido, 'wasm-cpu-reserva');
  assert.equal(reg.heapJsUsadoMB, 50);
  assert.match(reg.heapTexto, /não é RAM total|nao e RAM total/);
  assert.doesNotMatch(JSON.stringify(reg), /"\?"/);
});

test('Hy 4GB sem barreira: decisao Gustavo, confirmado com risco nomeado', () => {
  const c = detectarCapacidadeLocal({ userAgent: 'Android Chrome',
    deviceMemory: 4, hardwareConcurrency: 8, webgpuOk: false });
  assert.equal(c.podeHy, true);
  assert.equal(c.hyEstado, 'permitido-confirmado-risco-4gb');
  assert.match(c.texto, /sem barreira/);
  assert.match(c.texto, /1\.348\.432\.160 bytes/);
  assert.match(c.texto, /2338 MB.*estimativa nao verificada/);
  assert.match(c.texto, /calor.*memoria.*NAO PROVADOS|calor.*memória.*NÃO PROVADOS/);
  assert.equal(c.motorRecomendado, 'qwen3-0.6b-gguf');
  assert.ok(c.ordemFallback.includes('hy-mt3-1.8b-q4'));
});

test('download: 206 com Content-Range errado não retoma; parcial maior recomeca', () => {
  assert.equal(validarRespostaRange({ status: 206,
    contentRange: 'bytes 100-999/1000', inicio: 100, total: 1000 }).ok, true);
  assert.equal(validarRespostaRange({ status: 206,
    contentRange: 'bytes 0-999/1000', inicio: 100, total: 1000 }).ok, false);
  assert.equal(validarRespostaRange({ status: 206,
    contentRange: null, inicio: 100, total: 1000 }).ok, false);
  assert.equal(planoDownloadRetomavel({ parcialBytes: 1001,
    totalBytes: 1000 }).acao, 'recomecar');
  const worker = ler('assets/hy-mt3-worker.js');
  assert.match(worker, /executarDownloadRetomavel/);
  assert.match(worker, /conferirPinadoEMontarManifesto\(part/);
});

test('prompt Hy sem oficial não lido: qualificado ou card pinado', () => {
  const prompt = ler('assets/hy-prompt.js');
  assert.ok(/model card.*NÃO LIDO|model card.*NAO LIDO|huggingface\.co\/tencent\/Hy-MT/.test(prompt));
});

test('storage.persist pedido e resultado nomeado na auditoria', () => {
  const basico = ler('assets/basico.js');
  assert.match(basico, /navigator\.storage\?\.persist\?\.\(\)/);
  assert.match(basico, /armazenamentoPersistente/);
  assert.match(basico, /eviction IDB possivel/);
});
