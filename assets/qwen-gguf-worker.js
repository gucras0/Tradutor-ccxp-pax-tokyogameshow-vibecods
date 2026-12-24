// SPDX-License-Identifier: AGPL-3.0-only
// Qwen GGUF via wllama (MIT, import pinado jsDelivr so no toque).
// Pesos Apache-2.0 vem do Hugging Face direto pro OPFS do aparelho:
// streaming retomavel, progresso so bytes reais gravados, um motor,
// GPU parcial 4 camadas se adapter/device, fallback CPU 1 fio nomeado, contexto curto. SHA do GGUF ainda NAO fixado (nomeado):
// confere magic GGUF + bytes/etag do download e guarda marcador;
// nao inventa hash. Guardado/chaves/cache nunca sao limpos aqui.
import { executarDownloadRetomavel } from './download-retomavel.js?v=1.2.22';
let motor = null, pinosAtual = null, abortAtual = null, runtimeAtual = 'wllama-cpu';
const post = m => self.postMessage(m);
async function magicOk(arquivo) {
  try {
    const b = new Uint8Array(await arquivo.slice(0, 4).arrayBuffer());
    return String.fromCharCode(...b) === 'GGUF';
  } catch { return false; }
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
          f.size > 0 && await magicOk(f)) {
        post({ id, tipo: 'fase', fase: 'ja-baixado-opfs',
          texto: pinos.nome + ' ja baixado no OPFS (' + f.size +
            ' bytes reais, etag ' + (marcador.etag || 'nao-informado') +
            ') — reusando sem baixar de novo, guardado intacto.' });
        return { arquivo: f, bytes: f.size, etag: marcador.etag || null };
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
  if (!(await magicOk(arquivo)))
    throw new Error(pinos.nome + ' arquivo baixado sem magic GGUF — nao executa, guardado intacto');
  try { await fh.move(pinos.arquivo); } catch {}
  let final = arquivo;
  try { final = await (await root.getFileHandle(pinos.arquivo)).getFile(); } catch {}
  if (final.size !== arquivo.size) final = arquivo;
  try {
    const mh = await root.getFileHandle(marcadorNome, { create: true });
    const w = await mh.createWritable();
    await w.write(JSON.stringify({ url: pinos.url, bytes: final.size,
      etag: r.etag || null, sha256: 'nao-fixado-nomeado',
      licenca: pinos.licenca, baixadoEm: new Date().toISOString() }));
    await w.close();
  } catch {}
  post({ id, tipo: 'progresso', loaded: final.size, total: final.size,
    decorridoMs: Date.now() - inicio, fase: 'baixado-opfs' });
  return { arquivo: final, bytes: final.size, etag: r.etag || null };
}
self.onmessage = async e => {
  const { id, tipo, pinos, mensagens } = e.data || {};
  try {
    if (tipo === 'interromper') {
      abortAtual?.abort();
      post({ id, tipo: 'fase', fase: 'interromper-qwen-gguf',
        texto: 'Qwen GGUF interromper via AbortController, guardado intacto.' });
      return;
    }
    if (tipo === 'descarregar') {
      abortAtual?.abort();
      try { await motor?.exit?.(); } catch {}
      motor = null; pinosAtual = null; runtimeAtual = 'wllama-cpu';
      post({ id, tipo: 'pronto', estado: 'descarregado', quemTrabalhou: [] });
      return;
    }
    if (tipo === 'carregar') {
      pinosAtual = pinos;
      const { arquivo, bytes, etag } = await arquivoConferido(id, pinos);
      const base = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@' +
        pinos.wllamaVersao + '/esm/';
      const mod = await import(base + 'index.js');
      const carregar = async camadas => {
        motor = new mod.Wllama({ default: base + 'wasm/wllama.wasm' },
          { parallelDownloads: 1 });
        try { motor.setCompat?.('default'); } catch {}
        await motor.loadModel([arquivo], camadas === 4 ? {
          n_gpu_layers: 4, n_ctx: 512, n_batch: 64, n_ubatch: 64,
          n_threads: 1, cache_type_k: 'q8_0', cache_type_v: 'q8_0',
          warmup: false, n_parallel: 1, cont_batching: false } : {
          n_gpu_layers: 0, n_ctx: 512, n_batch: 64, n_ubatch: 64,
          n_threads: 1, cache_type_k: 'q8_0', cache_type_v: 'q8_0',
          warmup: false, n_parallel: 1, cont_batching: false });
      };
      // WebGPU real: adapter+device com prazo, sem baixar nada.
      // Parcial 4 camadas (exemplo oficial wllama), nunca tudo na
      // GPU em 4GB; falha vira fallback=wllama-cpu nomeado.
      let gpu = 'navigator-gpu-ausente', device = 'nao-tentado', adapterInfo = 'nao-informado';
      try {
        if (navigator.gpu?.requestAdapter) {
          const adapter = await Promise.race([navigator.gpu.requestAdapter(),
            new Promise(r => setTimeout(() => r(null), 5000))]);
          if (!adapter) gpu = 'adapter-nulo';
          else { gpu = 'adapter-obtido';
            adapterInfo = [adapter.info?.vendor, adapter.info?.architecture]
              .filter(Boolean).join('-').replace(/[^a-z0-9_-]/gi, '') || 'nao-informado';
            try { const dev = await Promise.race([adapter.requestDevice(),
              new Promise(r => setTimeout(() => r(null), 5000))]);
              device = dev ? 'obtido' : 'nulo-ou-prazo'; dev?.destroy?.();
            } catch { device = 'erro-nomeado'; } }
        }
      } catch { gpu = 'adapter-erro-nomeado'; }
      let camadas = 0, runtime = 'wllama-cpu', fallback = ''; runtimeAtual = runtime;
      if (gpu === 'adapter-obtido' && device === 'obtido') {
        post({ id, tipo: 'fase', fase: 'gpu-tentando-parcial',
          texto: pinos.nome + ' gpu=adapter-obtido device=obtido adapter=' + adapterInfo +
            ' tentando WebGPU parcial n_gpu_layers=4 (resto CPU, n_ctx 512) — se falhar, fallback=wllama-cpu.' });
        try { await carregar(4); camadas = 4; runtime = 'wllama-webgpu-parcial'; runtimeAtual = runtime; }
        catch (erroGpu) {
          try { await motor?.exit?.(); } catch {} motor = null;
          fallback = 'fallback=wllama-cpu motivo=gpu-falhou-' +
            String(erroGpu?.message || erroGpu).slice(0, 80);
          post({ id, tipo: 'fase', fase: 'gpu-fallback-cpu',
            texto: pinos.nome + ' ' + fallback + ' guardado intacto.' });
          await carregar(0);
        }
      } else {
        fallback = 'fallback=wllama-cpu motivo=gpu-' + gpu + '-device-' + device;
        post({ id, tipo: 'fase', fase: 'carregando-wllama',
          texto: pinos.nome + ' ' + fallback + ' carregando CPU 1 fio (n_ctx 512).' });
        await carregar(0);
      }
      post({ id, tipo: 'fase', fase: 'motor-carregado',
        texto: pinos.nome + ' runtime=' + runtime + ' gpu=' + gpu +
          ' device=' + device + ' adapter=' + adapterInfo +
          ' n_gpu_layers=' + camadas + (fallback ? ' ' + fallback : '') });
      post({ id, tipo: 'pronto', bytes, etag, runtime, gpu, device,
        quemTrabalhou: [pinos.quemTrabalhou + '-' + runtime],
        config: { n_gpu_layers: camadas, n_ctx: 512, n_batch: 64,
          n_threads: 1, parallelDownloads: 1,
          enable_thinking: false, max_tokens: 128, temperature: 0.2 },
        sha256: 'nao-fixado-nomeado' });
      return;
    }
    if (tipo === 'traduzir') {
      if (!motor) throw new Error((pinosAtual?.nome || 'Qwen GGUF') + ' ainda nao carregado neste aparelho');
      const t0 = Date.now();
      abortAtual = new AbortController();
      const r = await motor.createChatCompletion({
        abortSignal: abortAtual.signal,
        messages: mensagens.map(m => m.role === 'user' && pinosAtual.id.startsWith('qwen3-') ? { ...m, content: m.content + ' /no_think' } : m), max_tokens: 128, temperature: 0.2,
        top_p: 0.8, enable_thinking: false,
        chat_template_kwargs: { enable_thinking: false, preserve_thinking: false } });
      let out = r?.choices?.[0]?.message?.content ||
        r?.choices?.[0]?.text || '';
      out = String(out).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (!out) throw new Error(pinosAtual.nome + ' devolveu traducao vazia');
      post({ id, tipo: 'traducao', texto: out, motorMs: Date.now() - t0,
        quemTrabalhou: [pinosAtual.quemTrabalhou + '-' + runtimeAtual] });
      return;
    }
    throw new Error('pedido desconhecido Qwen GGUF: ' + String(tipo || ''));
  } catch (err) {
    post({ id, tipo: 'erro', erro: String(err?.message || err),
      quemTrabalhou: [] });
  }
};
