// SPDX-License-Identifier: AGPL-3.0-only
// Upscale IA obrigatorio baixa definicao: Real-ESRGAN animevideov3
// ONNX leve (2,49 MB), pesos oficiais Xintao Wang, BSD-3-Clause;
// conversao ONNX Tbs4y/Real-ESRGAN conferida por SHA-256 abaixo.
// Nao e interpolacao: rede SRVGGNetCompact x4, tiles com respiro
// para nao esquentar nem estourar memoria no Moto G15.
export const UPSCALE_IA = Object.freeze({
  id: 'realesr-animevideov3-onnx-x4',
  url: 'https://huggingface.co/Tbs4y/Real-ESRGAN/resolve/main/realesr-animevideov3.onnx',
  bytes: 2491196,
  sha256: 'f43fbc900e8900300e1a6948a402c04d318b24a5a1de476d6dc84ab77aa7e25e',
  licenca: 'BSD-3-Clause (pesos Real-ESRGAN, Copyright 2021 Xintao Wang); ONNX Runtime MIT',
  confirmacao: 'Upscale IA 4K obrigatório em baixa definição: baixar modelo leve Real-ESRGAN anime (~2,5 MB, BSD-3-Clause) uma vez e guardar neste aparelho?',
});
export function planoTilesUpscale(w, h, tile = 256, overlap = 16) {
  const tiles = [], passo = Math.max(32, tile - overlap * 2);
  for (let y = 0; y < h; y += passo) for (let x = 0; x < w; x += passo) {
    const x0 = Math.max(0, x - (x ? overlap : 0)), y0 = Math.max(0, y - (y ? overlap : 0));
    tiles.push({ x0, y0, w: Math.min(tile, w - x0), h: Math.min(tile, h - y0),
      coreX: x, coreY: y, coreW: Math.min(passo, w - x), coreH: Math.min(passo, h - y) });
    if (x + passo >= w) break;
  }
  return tiles;
}
// Campo 26/12 v1.2.74: x4 integral 626x900, tile webgpu 25556ms,
// falhou nomeado. Aparelho aguenta: o calculo e' que estava errado.
// Modelo e' x4 fixo; alimentar entrada reduzida a metade da escala
// final corta o calculo a 1/4 (pixels) e a saida continua 2x o
// original, nitida para leitura. Nao fingir 4K: escalaFinal nomeada.
export function planoUpscaleRapido(w,h){
  const escalaFinal=Math.max(1,Math.min(2,1600/Math.max(1,w)));
  const fatorEntrada=escalaFinal/4;
  const entradaW=Math.max(32,Math.round(w*fatorEntrada));
  const entradaH=Math.max(32,Math.round(h*fatorEntrada));
  return Object.freeze({escalaFinal:+escalaFinal.toFixed(3),fatorEntrada:+fatorEntrada.toFixed(4),
    entradaW,entradaH,saidaW:entradaW*4,saidaH:entradaH*4,
    reducaoCalculo:+(fatorEntrada*fatorEntrada).toFixed(3)});
}
export function nitidezPixels(data, w, h) {
  let soma = 0, n = 0;
  const cinza = i => (data[i] + data[i + 1] + data[i + 2]) / 3;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4;
    const lap = 4 * cinza(i) - cinza(i - 4) - cinza(i + 4) -
      cinza(i - w * 4) - cinza(i + w * 4);
    soma += lap * lap; n++;
  }
  return n ? Math.round(soma / n) : 0;
}
async function sha256Hex(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export function saidaDegenerada(saida, entrada) {
  if (!saida?.length) return true;
  let soma = 0, n = 0;
  const passo = Math.max(1, Math.floor(saida.length / 4096));
  for (let i = 0; i < saida.length; i += passo) {
    if (!Number.isFinite(saida[i])) return true;
    soma += saida[i]; n++;
  }
  const mediaSaida = soma / n;
  let somaE = 0, nE = 0;
  const passoE = Math.max(1, Math.floor(entrada.length / 4096));
  for (let i = 0; i < entrada.length; i += passoE) { somaE += entrada[i]; nE++; }
  const mediaEntrada = somaE / nE;
  return mediaSaida < 0.001 && mediaEntrada > 0.05 ||
    Math.abs(mediaSaida - mediaEntrada) > 0.35;
}
export async function createUpscaleIaSession({ onProgress = () => {}, fetchFn = fetch } = {}) {
  const t0 = Date.now();
  // Log campo 25/12 23:39 (v1.2.78): tile 9-13s, ETA ~3min/pagina.
  // Causa: ort.min.mjs NAO traz o provedor WebGPU; pedir
  // ['webgpu','wasm'] nele caia em WASM lento sem nomear. Bundle
  // certo do WebGPU e ort.webgpu.min.mjs (doc oficial ORT Web).
  const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  const temGpu = !!globalThis.navigator?.gpu;
  let ort = await import(/* @vite-ignore */ ORT_BASE + (temGpu ? 'ort.webgpu.min.mjs' : 'ort.min.mjs'));
  const configurarOrt = o => {
    o.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    o.env.wasm.wasmPaths = ORT_BASE;
  };
  configurarOrt(ort);
  let buf = null, cacheEstado = 'miss';
  try {
    const cache = await globalThis.caches?.open('upscale-ia-cache-v1');
    const hit = await cache?.match(UPSCALE_IA.url);
    if (hit) { buf = await hit.arrayBuffer(); cacheEstado = 'hit'; }
    else {
      onProgress('baixando upscale IA leve (~2,5 MB, uma vez)');
      const r = await fetchFn(UPSCALE_IA.url, { credentials: 'omit' });
      if (!r.ok) throw new Error(`upscale IA nao baixou (HTTP ${r.status})`);
      try { await cache?.put(UPSCALE_IA.url, r.clone()); } catch {}
      buf = await r.arrayBuffer();
    }
  } catch (e) {
    if (/nao baixou/.test(String(e?.message || e))) throw e;
    const r = await fetchFn(UPSCALE_IA.url, { credentials: 'omit' });
    if (!r.ok) throw new Error(`upscale IA nao baixou (HTTP ${r.status})`);
    buf = await r.arrayBuffer();
  }
  if (buf.byteLength !== UPSCALE_IA.bytes)
    throw new Error(`upscale IA bytes divergentes ${buf.byteLength} != ${UPSCALE_IA.bytes}`);
  const hash = await sha256Hex(buf);
  if (hash !== UPSCALE_IA.sha256)
    throw new Error('upscale IA sha256 divergente, modelo recusado');
  let sessao, epUsado = 'wasm';
  const criarWasm = async () => {
    if (temGpu) { ort = await import(/* @vite-ignore */ ORT_BASE + 'ort.min.mjs'); configurarOrt(ort); }
    epUsado = 'wasm';
    return ort.InferenceSession.create(buf, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  };
  if (temGpu) {
    try { sessao = await ort.InferenceSession.create(buf, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' }); epUsado = 'webgpu'; }
    catch { sessao = await criarWasm(); }
  } else sessao = await criarWasm();
  onProgress(`upscale-ia backend=${epUsado} threads=${ort.env.wasm.numThreads} isolado=${globalThis.crossOriginIsolated ? 1 : 0}`);
  // Aquecimento: compilacao de shader WebGPU cobrava no 1o tile
  // (25s) e abortava a pagina. Tile minusculo 64x64 paga esse custo
  // uma vez, nomeado, fora da conta do tile real.
  try{const tw=Date.now();const zeros=new Float32Array(3*64*64).fill(0.5);
    await sessao.run({[sessao.inputNames[0]]:new ort.Tensor('float32',zeros,[1,3,64,64])});
    onProgress(`upscale-ia aquecimento backend=${epUsado} ms=${Date.now()-tw}`);}
  catch(e){onProgress(`upscale-ia aquecimento falhou nomeado: ${String(e?.message||e).slice(0,80)}`);}
  // Fila de tiles: seis paginas simultaneas compartilham um motor
  // residente; tiles nao rodam duplicados nem concorrentes na
  // mesma sessao ORT (concorrencia na sessao e' insegura).
  let filaTiles = Promise.resolve();
  const upscaleInterno = async (canvas, { onProgress: prog = () => {}, signal = null, antesDeRodar = null } = {}) => {
      const lento = antesDeRodar?.();
      if (lento) throw new Error(`upscale-lento-nao-repetido backend=${lento} (fila seis simultaneas)`);
      const tIni = Date.now();
      if (canvas.width >= 3840) throw new Error(`upscale recusado: largura ${canvas.width} >= 3840 (evita downscale)`);
      const plano = planoUpscaleRapido(canvas.width, canvas.height);
      const escala = plano.escalaFinal;
      const entradaCanvas = document.createElement('canvas');
      entradaCanvas.width = plano.entradaW; entradaCanvas.height = plano.entradaH;
      const ectx = entradaCanvas.getContext('2d');
      ectx.imageSmoothingEnabled = true; ectx.imageSmoothingQuality = 'high';
      ectx.drawImage(canvas, 0, 0, plano.entradaW, plano.entradaH);
      prog(`upscale-ia entrada-reduzida ${canvas.width}x${canvas.height}->${plano.entradaW}x${plano.entradaH} escalaFinal=${plano.escalaFinal} saida=${plano.saidaW}x${plano.saidaH} calculo=1/${Math.round(1/plano.reducaoCalculo)}`);
      const tiles = planoTilesUpscale(plano.entradaW, plano.entradaH, epUsado === 'webgpu' ? 384 : 256, 16);
      const out = document.createElement('canvas');
      out.width = plano.saidaW;
      out.height = plano.saidaH;
      const octx = out.getContext('2d');
      const sctx = entradaCanvas.getContext('2d');
      for (let k = 0; k < tiles.length; k++) {
        if (signal?.aborted) throw Object.assign(new Error('cancelado'), { code: 'aborted' });
        const t = tiles[k];
        const img = sctx.getImageData(t.x0, t.y0, t.w, t.h);
        const entrada = new Float32Array(3 * t.w * t.h);
        for (let i = 0; i < t.w * t.h; i++) {
          entrada[i] = img.data[i * 4] / 255;
          entrada[t.w * t.h + i] = img.data[i * 4 + 1] / 255;
          entrada[2 * t.w * t.h + i] = img.data[i * 4 + 2] / 255;
        }
        const tTile = Date.now();
        let saida = await sessao.run({ [sessao.inputNames[0]]:
          new ort.Tensor('float32', entrada, [1, 3, t.h, t.w]) });
        let o = saida[sessao.outputNames[0]];
        // WebGPU em Android ARM pode devolver saida degenerada
        // (zeros) sem erro: conferir media/finitude do 1o tile e
        // cair nomeado para WASM em vez de entregar pagina errada.
        if (k === 0 && epUsado === 'webgpu' && saidaDegenerada(o.data, entrada)) {
          prog('upscale-ia backend=webgpu saida-degenerada, caindo para wasm nomeado');
          sessao = await criarWasm();
          saida = await sessao.run({ [sessao.inputNames[0]]:
            new ort.Tensor('float32', entrada, [1, 3, t.h, t.w]) });
          o = saida[sessao.outputNames[0]];
        }
        const ow = t.w * 4, oh = t.h * 4;
        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = ow; tileCanvas.height = oh;
        const tctx = tileCanvas.getContext('2d');
        const od = tctx.createImageData(ow, oh);
        for (let i = 0; i < ow * oh; i++) {
          od.data[i * 4] = Math.max(0, Math.min(1, o.data[i])) * 255;
          od.data[i * 4 + 1] = Math.max(0, Math.min(1, o.data[ow * oh + i])) * 255;
          od.data[i * 4 + 2] = Math.max(0, Math.min(1, o.data[2 * ow * oh + i])) * 255;
          od.data[i * 4 + 3] = 255;
        }
        tctx.putImageData(od, 0, 0);
        const sx = (t.coreX - t.x0) * 4, sy = (t.coreY - t.y0) * 4;
        const dx0 = t.coreX * 4, dy0 = t.coreY * 4;
        const dx1 = (t.coreX + t.coreW) * 4;
        const dy1 = (t.coreY + t.coreH) * 4;
        octx.drawImage(tileCanvas, sx, sy, t.coreW * 4, t.coreH * 4,
          dx0, dy0, dx1 - dx0, dy1 - dy0);
        tileCanvas.width = tileCanvas.height = 0;
        const msTile = Date.now() - tTile;
        // Anti-trava (ticket #188: tile 12-19s, pagina nunca acaba):
        // primeiro tile lento demais aborta nomeado; leitura segue
        // no original com Pronto barrado, sem travar o update.
        if (k === 0 && msTile > 25000) throw new Error(`upscale-lento-tile backend=${epUsado} ms=${msTile} teto=25000 sem-culpar-aparelho`);
        // Anti-trava real (log 23:39: tile ~10s x 15 = ~3min/pagina
        // cozinhando o aparelho): projecao apos o 2o tile acima de
        // 120s/pagina aborta nomeado; leitura segue no original.
        if (k === 1 && msTile * tiles.length > 120000)
          throw new Error(`upscale-lento-backend backend=${epUsado} msTile=${msTile} tiles=${tiles.length} projecaoMs=${msTile * tiles.length} tetoPaginaMs=120000`);
        prog(`upscale-ia tile ${k + 1}/${tiles.length} backend=${epUsado} threads=${ort.env.wasm.numThreads} ms=${msTile} etaTilesMs=${Math.round(msTile * (tiles.length - k - 1))}`);
        await new Promise(r => setTimeout(r, 0)); // respiro anti-calor
      }
      entradaCanvas.width = entradaCanvas.height = 0;
      return { canvas: out, ms: Date.now() - tIni, tiles: tiles.length, escala, backend: epUsado, entradaW: plano.entradaW, entradaH: plano.entradaH };
  };
  return { cacheEstado, prepMs: Date.now() - t0, quemTrabalhou: UPSCALE_IA.id + ':' + epUsado + ':threads' + ort.env.wasm.numThreads,
    upscale(canvas, opts = {}) {
      const tarefa = filaTiles.then(() => upscaleInterno(canvas, opts));
      filaTiles = tarefa.catch(() => {});
      return tarefa;
    } };
}
