// SPDX-License-Identifier: AGPL-3.0-only
// Qwen GGUF via wllama (MIT, import pinado jsDelivr so no toque).
// Pesos Apache-2.0 vem do Hugging Face direto pro OPFS do aparelho:
// streaming retomavel, progresso so bytes reais gravados, um motor,
// GPU parcial 4 camadas se adapter/device, fallback CPU 1 fio nomeado, contexto curto. SHA-256/bytes/revisao GGUF fixados
// nos pinos (v1.2.170): confere magic + bytes exatos + SHA-256
// incremental por fatias antes de executar; divergiu, nao executa
// e nao apaga guardado/chaves/cache.
import { executarDownloadRetomavel } from './download-retomavel.js?v=1.2.173';
import { planoThreadsMotorLocal } from './worker-pool.js?v=1.2.173';
import { sha256Hex } from './hash.js?v=1.2.173';
import { estadoMotorGpuQwen, gpuOffloadInfo } from './gpu-estado.js?v=1.2.173';
let motor = null, pinosAtual = null, abortAtual = null, runtimeAtual = 'wllama-cpu';
let arquivoAtual = null, modAtual = null, baseAtual = '', camadasAtual = 0, camadasPedidasAtual = 0, fallbackMotivoAtual = '', cargaMsAtual = null;
let planoAtual = planoThreadsMotorLocal({ crossOriginIsolated: self.crossOriginIsolated,
  sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
  hardwareConcurrency: navigator.hardwareConcurrency ?? null,
  deviceMemoryGB: navigator.deviceMemory ?? null, userAgent: navigator.userAgent || '' });
async function carregar(camadas) {
  const tCarga = Date.now();
  motor = new modAtual.Wllama({ default: baseAtual + 'wasm/wllama.wasm' }, { parallelDownloads: 1 });
  try { motor.setCompat?.('default'); } catch {}
  await motor.loadModel([arquivoAtual], { n_gpu_layers: camadas, n_ctx: 512, n_batch: 64, n_ubatch: 64, n_threads: planoAtual.nThreads, cache_type_k: 'q8_0', cache_type_v: 'q8_0', warmup: false, n_parallel: 1, cont_batching: false });
  camadasAtual = camadas; runtimeAtual = camadas ? 'wllama-webgpu-parcial' : 'wllama-cpu'; cargaMsAtual = Date.now() - tCarga;
}
const post = m => self.postMessage(m);
async function magicOk(arquivo) {
  try {
    const b = new Uint8Array(await arquivo.slice(0, 4).arrayBuffer());
    return String.fromCharCode(...b) === 'GGUF';
  } catch { return false; }
}
async function conferirArquivo(id, pinos, arquivo) {
  if (!/^[0-9a-f]{64}$/i.test(pinos.sha256 || '') || !(pinos.bytes > 0))
    throw new Error(pinos.nome + ' pino sem bytes/SHA-256 — nao executa, guardado intacto');
  if (arquivo.size !== pinos.bytes)
    throw new Error(pinos.nome + ' bytes divergiram do pino (' + arquivo.size + ' != ' + pinos.bytes + ') — nao executa, guardado intacto');
  if (!(await magicOk(arquivo)))
    throw new Error(pinos.nome + ' arquivo sem magic GGUF — nao executa, guardado intacto');
  const hash = await sha256Hex(arquivo, { chunkBytes: 4 * 1024 * 1024,
    onProgress: (feito, total) => post({ id, tipo: 'progresso', loaded: feito,
      total, totalAprox: false, fase: 'conferindo-sha256' }) });
  if (hash !== pinos.sha256)
    throw new Error(pinos.nome + ' SHA-256 divergiu do pino — nao executa, guardado intacto');
  return hash;
}
async function lerMarcador(root, nome) {
  try { return JSON.parse(await (await (await root.getFileHandle(nome)).getFile()).text()); }
  catch { return null; }
}
async function arquivoConferido(id, pinos) {
  const root = await navigator.storage.getDirectory();
  const marcadorNome = pinos.arquivo + '.conferido.json';
  const marcador = await lerMarcador(root, marcadorNome);
  for (const nome of [pinos.arquivo, pinos.arquivo + '.part']) {
    try {
      const f = await (await root.getFileHandle(nome)).getFile();
      if (marcador?.url === pinos.url && marcador?.bytes === f.size &&
          marcador?.sha256 === pinos.sha256 && f.size === pinos.bytes) {
        post({ id, tipo: 'fase', fase: 'ja-baixado-opfs',
          texto: pinos.nome + ' ja baixado no OPFS (' + f.size +
            ' bytes reais, etag ' + (marcador.etag || 'nao-informado') +
            ') — reusando sem baixar de novo, guardado intacto.' });
        const sha256 = await conferirArquivo(id, pinos, f);
        return { arquivo: f, bytes: f.size, etag: marcador.etag || null, sha256 };
      }
    } catch {}
  }
  const fh = await root.getFileHandle(pinos.arquivo + '.part', { create: true });
  let parcial = 0;
  try { parcial = (await fh.getFile()).size || 0; } catch {}
  if (parcial > pinos.bytesAprox * 1.2) parcial = 0;
  let ultimo = 0; const inicio = Date.now();
  const r = await executarDownloadRetomavel({ fetchImpl: fetch,
    url: pinos.url, parcialBytes: parcial, totalBytes: 0,
    etag: marcador?.etag || null,
    abrirEscrita: async plano => {
      const w = await fh.createWritable({ keepExistingData: plano.manterExistente });
      if (plano.manterExistente && plano.inicio > 0) await w.seek(plano.inicio);
      return w;
    },
    onFase: f => post({ id, tipo: 'fase', fase: f.fase,
      texto: pinos.nome + ' download ' + f.fase + ' — OPFS streaming, progresso so bytes reais.' }),
    onProgresso: baixados => {
      const agora = Date.now();
      if (agora - ultimo >= 250) { ultimo = agora;
        post({ id, tipo: 'progresso', loaded: baixados,
          total: pinos.bytesAprox, totalAprox: true,
          decorridoMs: agora - inicio, fase: 'baixando-opfs' }); }
    } });
  const arquivo = await fh.getFile();
  const sha256 = await conferirArquivo(id, pinos, arquivo);
  try { await fh.move(pinos.arquivo); } catch {}
  let final = arquivo;
  try { final = await (await root.getFileHandle(pinos.arquivo)).getFile(); } catch {}
  if (final.size !== arquivo.size) final = arquivo;
  try {
    const mh = await root.getFileHandle(marcadorNome, { create: true });
    const w = await mh.createWritable();
    await w.write(JSON.stringify({ url: pinos.url, bytes: final.size,
      etag: r.etag || null, sha256, revisao: pinos.revisao || null,
      licenca: pinos.licenca, baixadoEm: new Date().toISOString() }));
    await w.close();
  } catch {}
  post({ id, tipo: 'progresso', loaded: final.size, total: final.size,
    decorridoMs: Date.now() - inicio, fase: 'baixado-opfs' });
  return { arquivo: final, bytes: final.size, etag: r.etag || null, sha256 };
}
// Offload de camadas nao e utilizacao fisica da GPU.
function gpuOffloadRotulo(camadas, totalCamadas = 28) {
  const o = gpuOffloadInfo({ camadasGpuPedidas: camadasPedidasAtual,
    camadasGpuEfetivas: camadas, camadasTotais: totalCamadas });
  return o.rotulo + ' (' + Math.round(100 * o.fracaoCamadasGpu) +
    '% das camadas)';
}
self.onmessage = async e => {
  const { id, tipo, pinos, mensagens, maxTokens, forcarBackend } = e.data || {};
  try {
    if (tipo === 'interromper') {
      abortAtual?.abort();
      post({ id, tipo: 'fase', fase: 'interromper-qwen-gguf',
        texto: 'Qwen GGUF interromper via AbortController, guardado intacto.' });
      return;
    }
    if (tipo === 'descarregar') {
      abortAtual?.abort();
      // Confirmacao honesta: exit que falha vira erro nomeado,
      // nunca estado descarregado fingido. Cliente termina o
      // worker de qualquer forma e nao sobe outro motor junto.
      await motor?.exit?.();
      motor = null; pinosAtual = null; arquivoAtual = null; modAtual = null; runtimeAtual = 'wllama-cpu'; camadasAtual = 0; camadasPedidasAtual = 0; fallbackMotivoAtual = '';
      post({ id, tipo: 'pronto', estado: 'descarregado',
        memoriaLiberadaMB: null, quemTrabalhou: [] });
      return;
    }
    if (tipo === 'carregar') {
      pinosAtual = pinos;
      const { arquivo, bytes, etag, sha256 } = await arquivoConferido(id, pinos);
      const base = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@' +
        pinos.wllamaVersao + '/esm/';
      arquivoAtual = arquivo; baseAtual = base; modAtual = await import(base + 'index.js');
      // WebGPU real: adapter+device com prazo, sem baixar nada.
      // Parcial 4 camadas (exemplo oficial wllama), nunca tudo na
      // GPU em 4GB; falha vira fallback=wllama-cpu nomeado.
      let gpu = 'navigator-gpu-ausente', device = 'nao-tentado', adapterInfo = 'nao-informado', motivo = 'adapter_null';
      // Benchmark CPU x GPU: forcarBackend 'cpu' nao tenta GPU e
      // nomeia o motivo; 'gpu' tenta parcial 4 com fallback nomeado.
      if (forcarBackend === 'cpu') { gpu = 'benchmark-cpu-forcado'; motivo = 'benchmark-cpu-forcado'; }
      else try {
        if (navigator.gpu?.requestAdapter) {
          const adapter = await Promise.race([navigator.gpu.requestAdapter(),
            new Promise(r => setTimeout(() => r(null), 5000))]);
          if (!adapter) { gpu = 'adapter-nulo'; motivo = 'adapter_null'; }
          else if (adapter.info?.isFallbackAdapter) { gpu = 'adapter-fallback'; motivo = 'adapter_fallback'; }
          else { gpu = 'adapter-obtido';
            adapterInfo = [adapter.info?.vendor, adapter.info?.architecture]
              .filter(Boolean).join('-').replace(/[^a-z0-9_-]/gi, '') || 'nao-informado';
            try { const dev = await Promise.race([adapter.requestDevice(),
              new Promise(r => setTimeout(() => r(null), 5000))]);
              device = dev ? 'obtido' : 'nulo-ou-prazo'; if (!dev) motivo = 'device_null'; dev?.destroy?.();
            } catch { device = 'erro-nomeado'; motivo = 'device_null'; } }
        }
      } catch { gpu = 'adapter-erro-nomeado'; motivo = 'adapter_null'; }
      let camadas = 0, runtime = 'wllama-cpu', fallback = ''; runtimeAtual = runtime;
      if (gpu === 'adapter-obtido' && device === 'obtido') {
        post({ id, tipo: 'fase', fase: 'gpu-tentando-parcial',
          texto: pinos.nome + ' gpu=adapter-obtido device=obtido adapter=' + adapterInfo +
            ' tentando WebGPU parcial n_gpu_layers=4 (resto CPU, n_ctx 512) — se falhar, fallback=wllama-cpu.' });
        camadasPedidasAtual = 4; try { await carregar(4); camadas = 4; runtime = 'wllama-webgpu-parcial'; runtimeAtual = runtime; }
        catch (erroGpu) {
          try { await motor?.exit?.(); } catch {} motor = null;
          motivo = /lost|device.*lost/i.test(String(erroGpu?.message || erroGpu)) ? 'device_lost' : 'erro_gpu_carga'; fallbackMotivoAtual = motivo;
          fallback = 'fallback=wllama-cpu motivo=' + motivo;
          post({ id, tipo: 'fase', fase: 'gpu-fallback-cpu',
            texto: pinos.nome + ' ' + fallback + ' guardado intacto.' });
          await carregar(0);
        }
      } else {
        fallbackMotivoAtual = motivo; fallback = 'fallback=wllama-cpu motivo=' + motivo + ' gpu=' + gpu + ' device=' + device;
        post({ id, tipo: 'fase', fase: 'carregando-wllama',
          texto: pinos.nome + ' ' + fallback + ' carregando CPU ' + planoAtual.nThreads + ' fio(s) motivo=' + planoAtual.motivo + ' (n_ctx 512).' });
        await carregar(0);
      }
      const estadoGpu = estadoMotorGpuQwen({ runtime, carregou: true,
        camadasGpuPedidas: camadasPedidasAtual, camadasGpuEfetivas: camadas,
        fallbackMotivo: fallbackMotivoAtual || 'nenhum' });
      post({ id, tipo: 'fase', fase: 'motor-carregado',
        texto: pinos.nome + ' runtime=' + runtime + ' gpu=' + gpu +
          ' device=' + device + ' adapter=' + adapterInfo +
          ' n_gpu_layers=' + camadas + ' motorUsaGpu=' + estadoGpu.motorUsaGpu +
          ' camadasGpuPedidas=' + estadoGpu.camadasGpuPedidas +
          ' camadasGpuEfetivas=' + estadoGpu.camadasGpuEfetivas +
          ' gpu_offload_camadas=' + gpuOffloadRotulo(camadas) + ' gpu_hardware_util_pct=null' + (fallback ? ' ' + fallback : '') });
      post({ id, tipo: 'pronto', bytes, etag, runtime, gpu, device, cargaMs: cargaMsAtual, forcarBackend: forcarBackend || 'auto', fallbackMotivo: fallbackMotivoAtual || 'nenhum', gpuUtil: null, gpuLayerOffload: estadoGpu.gpuLayerOffload, gpuHardwareUtilPct: null,
        motorUsaGpu: estadoGpu.motorUsaGpu, camadasGpuPedidas: estadoGpu.camadasGpuPedidas,
        camadasGpuEfetivas: estadoGpu.camadasGpuEfetivas,
        quemTrabalhou: [pinos.quemTrabalhou + '-' + runtime],
        config: { n_gpu_layers: camadas, n_ctx: 512, n_batch: 64,
          n_threads: planoAtual.nThreads, threadsMotivo: planoAtual.motivo,
          crossOriginIsolated: planoAtual.crossOriginIsolated,
          sharedArrayBuffer: planoAtual.sharedArrayBuffer, parallelDownloads: 1,
          enable_thinking: false, max_tokens: 128, temperature: 0.2 },
        sha256 });
      return;
    }
    if (tipo === 'traduzir') {
      if (!motor) throw new Error((pinosAtual?.nome || 'Qwen GGUF') + ' ainda nao carregado neste aparelho');
      const t0 = Date.now();
      abortAtual = new AbortController();
      const pedir = () => motor.createChatCompletion({
        abortSignal: abortAtual.signal,
        messages: mensagens.map(m => m.role === 'user' && pinosAtual.id.startsWith('qwen3-') && !/no_think/.test(m.content) ? { ...m, content: m.content + ' /no_think' } : m), max_tokens: Math.max(16, Math.min(288, maxTokens || 128)), temperature: 0.2,
        top_p: 0.8, enable_thinking: false,
        chat_template_kwargs: { enable_thinking: false, preserve_thinking: false } });
      let r;
      try { r = await pedir(); }
      catch (erroInf) {
        if (runtimeAtual !== 'wllama-webgpu-parcial' || abortAtual.signal.aborted) throw erroInf;
        // Device interno do wllama nao e acessivel p/ device.lost:
        // erro na inferencia GPU vira exit + recarga CPU + repetir 1x.
        const motivoInf = /lost|device.*lost|VK_ERROR_DEVICE_LOST/i.test(String(erroInf?.message || erroInf)) ? 'device_lost' : 'erro_gpu_inferencia';
        fallbackMotivoAtual = motivoInf;
        post({ id, tipo: 'fase', fase: 'gpu-fallback-cpu-inferencia',
          texto: pinosAtual.nome + ' fallback=wllama-cpu motivo=' + motivoInf + ' recarregando CPU e repetindo 1x, guardado intacto.' });
        try { await motor?.exit?.(); } catch {} motor = null;
        await carregar(0); abortAtual = new AbortController(); r = await pedir();
      }
      // Resposta que bateu no teto de tokens está pela metade.
      if (r?.choices?.[0]?.finish_reason === 'length')
        throw new Error('saida-cortada: ' + pinosAtual.nome + ' bateu no limite de tokens, traducao incompleta recusada');
      let out = r?.choices?.[0]?.message?.content ||
        r?.choices?.[0]?.text || '';
      out = String(out).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (!out) throw new Error(pinosAtual.nome + ' devolveu traducao vazia');
      const motorMs = Date.now() - t0;
      const tokensSaida = r?.usage?.completion_tokens ?? null;
      const estadoGpuInf = estadoMotorGpuQwen({ runtime: runtimeAtual, inferiu: true,
        camadasGpuPedidas: camadasPedidasAtual, camadasGpuEfetivas: camadasAtual,
        fallbackMotivo: fallbackMotivoAtual || 'nenhum' });
      post({ id, tipo: 'fase', fase: 'motor-ms', texto: pinosAtual.nome + ' motorMs=' + motorMs + ' prefillMs=null decodeMs=null tok_s_chamada_aproximado=' + (tokensSaida && motorMs > 0 ? (tokensSaida / (motorMs / 1000)).toFixed(1) : 'sem-usage') });
      post({ id, tipo: 'traducao', texto: out, motorMs, cargaMs: cargaMsAtual, runtime: runtimeAtual, nGpuLayers: camadasAtual, fallbackMotivo: fallbackMotivoAtual || 'nenhum',
        motorUsaGpu: estadoGpuInf.motorUsaGpu, camadasGpuPedidas: estadoGpuInf.camadasGpuPedidas,
        camadasGpuEfetivas: estadoGpuInf.camadasGpuEfetivas,
        tokensIn: r?.usage?.prompt_tokens ?? null, tokensOut: tokensSaida,
        gpuUtil: null, gpuLayerOffload: estadoGpuInf.gpuLayerOffload,
        gpuHardwareUtilPct: null, prefillMs: null, decodeMs: null,
        tokSChamadaAproximado: tokensSaida && motorMs > 0
          ? Math.round(tokensSaida / (motorMs / 1000) * 10) / 10 : null,
        quemTrabalhou: [pinosAtual.quemTrabalhou + '-' + runtimeAtual] });
      return;
    }
    throw new Error('pedido desconhecido Qwen GGUF: ' + String(tipo || ''));
  } catch (err) {
    post({ id, tipo: 'erro', erro: String(err?.message || err),
      quemTrabalhou: [] });
  }
};
