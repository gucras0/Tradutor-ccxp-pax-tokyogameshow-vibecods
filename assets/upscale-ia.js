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
  licenca: 'BSD-3-Clause (pesos Real-ESRGAN, Copyright 2021 Xintao Wang); ONNX Runtime Web 1.25.1 MIT',
  confirmacao: 'Upscale IA 4K obrigatório em baixa definição: baixar modelo leve Real-ESRGAN anime (~2,5 MB, BSD-3-Clause) uma vez e guardar neste aparelho?',
});
// Campo v1.2.154: mapAsync GPUBuffer instance no longer exists e
// travou preparando. GPU morta e nomeada e cai para WASM.
export function ehErroGpuMorta(e) {
  return /mapAsync|GPUBuffer|instance.*no longer|device lost|device.*destroyed/i
    .test(String(e?.message || e || ''));
}
// Pagina 3/50 (Gustavo 01/01/2027): Promise.race sozinho nao
// cancela sessao.run() do ORT. Prazo nomeado devolve o controle
// para a tela seguir no original/fallback; a tarefa pendurada fica
// em quarentena e o resultado tardio e descartado (dispose), sem
// liberar a sessao por baixo de um run ainda vivo.
export async function executarComPrazoQuarentena(fn, prazoMs, nomeErro, aoTardio = null) {
  const tarefa = Promise.resolve().then(fn);
  let timer, estourou = false;
  try {
    return await Promise.race([tarefa, new Promise((_, rej) => {
      timer = setTimeout(() => { estourou = true;
        rej(new Error(nomeErro + ' tetoMs=' + prazoMs)); },
        Math.max(1, prazoMs)); })]); // sem unref: prazo obrigatorio precisa manter event loop (CI v165 cancelou)
  } finally {
    clearTimeout(timer);
    if (estourou) tarefa.then(v => { try { aoTardio?.(v); } catch {} },
      e => { try { aoTardio?.(null, e); } catch {} });
  }
}
export function descartarTensoresOrt(saida) {
  if (!saida || typeof saida !== 'object') return 0;
  let n = 0;
  for (const v of Object.values(saida)) {
    try { if (v?.dispose) { v.dispose(); n++; } } catch {}
  }
  return n;
}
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
// Campo 26/12 print 01:29: entrada encolhida 626x900->313x450
// jogava detalhe fora antes da rede; rede nao recupera original.
// Correcao: entrada ORIGINAL integral nos tiles x4; so a SAIDA
// costurada desce para 2x (teto 1600), detalhe da inferencia
// preservado. Aquecimento paga shader fora do tile real.
// Teto de memoria da SAIDA: 16MP manda sempre, nao so quando o
// chamador lembra de pedir. Campo: 1370x2000 a 3840 de largura
// projeta 3840x5606 = 21,5MP, acima do teto; a escala honesta
// para no teto e a causa vai nomeada, sem fingir 4K que nao saiu.
export const UPSCALE_TETO_PIXELS_SAIDA = 16_000_000;
export function planoUpscaleRapido(w,h,escalaMaxima=null){
  const largura = Math.floor(Number(w) || 0), altura = Math.floor(Number(h) || 0);
  if (largura <= 0 || altura <= 0)
    return Object.freeze({escalaFinal:1,fatorEntrada:1,entradaW:largura,
      entradaH:altura,saidaW:0,saidaH:0,saidaPixels:0,reducaoCalculo:1,
      tetoPixels:UPSCALE_TETO_PIXELS_SAIDA,dentroDoTeto:false,
      causa:'dimensao-invalida-sem-upscale'});
  // escalaMaxima do chamador so reduz; nunca fura o teto nem
  // desce abaixo de 1 (scale nunca vira downscale).
  const tetoChamador = Number(escalaMaxima) > 0
    ? Math.max(1, Number(escalaMaxima)) : 4;
  const escalaTetoMp = Math.sqrt(UPSCALE_TETO_PIXELS_SAIDA / (largura * altura));
  const escalaBruta = Math.min(4, tetoChamador, 3840 / largura, escalaTetoMp);
  // Piso em 3 casas: arredondar para cima furaria o teto por pouco.
  const escalaFinal = Math.max(1, Math.floor(escalaBruta * 1000) / 1000);
  const saidaW = Math.floor(largura * escalaFinal);
  const saidaH = Math.floor(altura * escalaFinal);
  const saidaPixels = saidaW * saidaH;
  const dentroDoTeto = saidaPixels <= UPSCALE_TETO_PIXELS_SAIDA;
  const causa = !dentroDoTeto
    ? 'original-acima-teto-16mp-sem-downscale'
    : escalaTetoMp < Math.min(4, tetoChamador, 3840 / largura)
      ? 'teto-memoria-16mp-antes-do-4k'
      : largura >= 3840 ? 'ja-4k-ou-sem-largura'
        : 'baixa-definicao-upscale-4k-obrigatorio';
  return Object.freeze({escalaFinal,fatorEntrada:1,entradaW:largura,
    entradaH:altura,saidaW,saidaH,saidaPixels,reducaoCalculo:1,
    tetoPixels:UPSCALE_TETO_PIXELS_SAIDA,dentroDoTeto,causa});
}
// Hash do modelo e prova, nao enfeite: ausente/divergente/bytes
// divergentes recusam; so o SHA-256 oficial confere.
export function validarHashModeloUpscale(hash, bytes = null) {
  const normalizado = String(hash || '').trim().toLowerCase();
  if (!normalizado)
    return Object.freeze({ok:false,estado:'hash-ausente',
      esperado:UPSCALE_IA.sha256});
  if (!/^[0-9a-f]{64}$/.test(normalizado) || normalizado !== UPSCALE_IA.sha256)
    return Object.freeze({ok:false,estado:'hash-divergente',
      esperado:UPSCALE_IA.sha256});
  if (bytes != null && Number(bytes) !== UPSCALE_IA.bytes)
    return Object.freeze({ok:false,estado:'bytes-divergentes',
      esperado:UPSCALE_IA.sha256});
  return Object.freeze({ok:true,estado:'hash-confere',
    esperado:UPSCALE_IA.sha256});
}
const backendExecutadoValido = b => {
  const nome = String(b || '').trim().toLowerCase();
  return nome && !['nao-nomeado','não-nomeado','nenhum','null','undefined',
    'fallback-original','original'].includes(nome) ? String(b).trim() : null;
};
// Status honesto de UMA pagina (funcao pura): requested/eligible/
// started/executed/completed/skipped/failed/partial sao fatos
// separados. Sucesso so com prova completa: elegivel, comecou,
// executou em backend nomeado, todos os tiles, hash do modelo
// confere e saida ampliada dentro do teto 16MP. Alegacao que
// contradiz a prova vira inconsistencia nomeada, nunca sucesso.
export function statusUpscalePagina(entrada = {}) {
  const e = entrada && typeof entrada === 'object' ? entrada : {};
  const requested = !!e.requested, eligible = !!e.eligible;
  const started = !!e.started, executed = !!e.executed;
  const completed = !!e.completed, skipped = !!e.skipped;
  const failed = !!e.failed, partial = !!e.partial;
  const backend = backendExecutadoValido(e.backendExecutado ?? e.backend);
  const tiles = Number(e.tiles) > 0 ? Math.floor(Number(e.tiles)) : null;
  const tilesConcluidos = e.tilesConcluidos != null
    ? Math.max(0, Math.floor(Number(e.tilesConcluidos) || 0)) : null;
  const hash = validarHashModeloUpscale(
    e.modeloSha256 ?? e.sha256 ?? e.hashModelo ?? null, e.modeloBytes ?? null);
  const saidaW = Math.floor(Number(e.saidaW) || 0);
  const saidaH = Math.floor(Number(e.saidaH) || 0);
  const entradaW = Math.floor(Number(e.entradaW) || 0);
  const entradaH = Math.floor(Number(e.entradaH) || 0);
  const inconsistencias = [];
  if (completed && skipped) inconsistencias.push('completed-e-skipped');
  if (completed && failed) inconsistencias.push('completed-e-failed');
  if (completed && partial) inconsistencias.push('completed-e-partial');
  if (completed && !started) inconsistencias.push('completed-sem-started');
  if (completed && !executed) inconsistencias.push('completed-sem-executed');
  if (completed && !backend) inconsistencias.push('completed-sem-backend');
  if (tiles != null && tilesConcluidos != null && tilesConcluidos > tiles)
    inconsistencias.push('tiles-concluidos-acima-do-total');
  if (saidaW > 0 && saidaH > 0 &&
      saidaW * saidaH > UPSCALE_TETO_PIXELS_SAIDA)
    inconsistencias.push('saida-acima-teto-16mp');
  let estado;
  if (!requested) estado = 'nao-solicitado';
  else if (!eligible) estado = 'sem-necessidade';
  else if (skipped) estado = 'pulado';
  else if (partial || (tiles != null && tilesConcluidos != null &&
      tilesConcluidos < tiles && (started || executed || completed)))
    estado = 'parcial';
  else if (failed) estado = 'falhou';
  else if ((executed || completed) && !backend)
    estado = 'backend-nao-executado';
  else if (completed && hash.estado === 'hash-divergente')
    estado = 'hash-divergente';
  else if (completed && !hash.ok) estado = 'concluido-sem-prova-hash';
  else if (completed && inconsistencias.includes('saida-acima-teto-16mp'))
    estado = 'saida-acima-teto-16mp';
  else if (completed && (tiles == null || tilesConcluidos !== tiles))
    estado = 'concluido-sem-prova-tiles';
  else if (completed && (saidaW <= entradaW || saidaH <= entradaH ||
      saidaW <= 0 || saidaH <= 0))
    estado = 'concluido-sem-prova-saida-ampliada';
  else if (!started) estado = 'pendente-nao-iniciado';
  else if (!executed) estado = 'iniciado-nao-executado';
  else if (!completed) estado = 'executado-nao-concluido';
  else estado = 'concluido';
  const sucesso = estado === 'concluido' && inconsistencias.length === 0;
  return Object.freeze({requested,eligible,started,executed,completed,
    skipped,failed,partial,backendExecutado:backend,tiles,tilesConcluidos,
    reason:e.reason || e.motivo || null,estado,sucesso,
    needsReview:requested && eligible && !sucesso,
    inconsistencias:Object.freeze(inconsistencias)});
}
// Contadores SEPARADOS de pagina e de upscale: bloco 6/6 paginas
// com upscale pulado nas 6 e sucessoPaginas sem sucessoUpscale.
// Item: {paginaConcluida, upscale:{...status}} (ou status direto).
export function resumoUpscaleBloco(itens = []) {
  const lista = Array.isArray(itens) ? itens : [];
  const r = {paginas:lista.length,paginasConcluidas:0,upscaleSolicitados:0,
    upscaleElegiveis:0,upscaleIniciados:0,upscaleExecutados:0,
    upscaleConcluidos:0,upscalePulados:0,upscaleFalhas:0,upscaleParciais:0,
    semNecessidade:0,backendNaoExecutado:0,hashDivergente:0,pendentes:0};
  for (const item of lista) {
    if (item?.paginaConcluida ?? item?.paginaOk ?? item?.paginaSucesso)
      r.paginasConcluidas++;
    const s = statusUpscalePagina(item?.upscale ?? item ?? {});
    if (s.requested) r.upscaleSolicitados++;
    if (s.eligible) r.upscaleElegiveis++;
    if (s.started) r.upscaleIniciados++;
    if (s.executed && s.backendExecutado) r.upscaleExecutados++;
    if (s.sucesso) r.upscaleConcluidos++;
    if (s.estado === 'pulado') r.upscalePulados++;
    else if (s.estado === 'parcial') r.upscaleParciais++;
    else if (s.estado === 'falhou') r.upscaleFalhas++;
    else if (s.estado === 'sem-necessidade') r.semNecessidade++;
    else if (s.estado === 'backend-nao-executado') r.backendNaoExecutado++;
    else if (s.estado === 'hash-divergente') r.hashDivergente++;
    else if (s.needsReview) r.pendentes++;
  }
  r.sucessoPaginas = r.paginas > 0 && r.paginasConcluidas === r.paginas;
  r.sucessoUpscale = r.upscaleElegiveis > 0 &&
    r.upscaleConcluidos === r.upscaleElegiveis;
  r.needsReview = r.upscaleElegiveis > r.upscaleConcluidos;
  r.rotulo = `paginas=${r.paginasConcluidas}/${r.paginas} ` +
    `upscaleConcluidos=${r.upscaleConcluidos}/${r.upscaleElegiveis} ` +
    `upscalePulados=${r.upscalePulados} upscaleParciais=${r.upscaleParciais} ` +
    `upscaleFalhas=${r.upscaleFalhas} semNecessidade=${r.semNecessidade}`;
  return Object.freeze(r);
}
// Benchmark/fallback (puro): projecao = msTile medido x tiles.
// Campo: 13,9s x 63 tiles = 875700ms = 14,6min/pagina, muito
// acima do teto de 120s: aborta nomeado, leitura segue no
// original, Pronto barrado e o backend lento fica registrado
// para nao repetir o mesmo cozimento nas proximas paginas.
// Sem medicao ou sem backend executado nao inventa projecao.
export function decisaoBenchmarkUpscale({msTile = null,tiles = null,
    largura = 0,altura = 0,backendExecutado = null,backend = null,
    tetoPaginaMs = 120000} = {}) {
  const nomeBackend = backendExecutadoValido(backendExecutado ?? backend);
  const totalTiles = Number(tiles) > 0 ? Math.floor(Number(tiles))
    : (largura > 0 && altura > 0
      ? planoTilesUpscale(largura, altura, 256, 16).length : null);
  const base = {backendExecutado:nomeBackend,tiles:totalTiles,
    msTile:Number(msTile) > 0 ? Number(msTile) : null,
    tetoPaginaMs:Number(tetoPaginaMs) > 0 ? Number(tetoPaginaMs) : 120000,
    sucesso:false};
  if (!nomeBackend)
    return Object.freeze({...base,decisao:'backend-nao-executado',
      projecaoMs:null,projecaoMin:null,fallback:'original',
      registrarBackendLento:null,needsReview:true});
  if (base.msTile == null || totalTiles == null)
    return Object.freeze({...base,decisao:'nao-medido',projecaoMs:null,
      projecaoMin:null,fallback:null,registrarBackendLento:null,
      needsReview:true});
  const projecaoMs = Math.round(base.msTile * totalTiles);
  const lento = projecaoMs > base.tetoPaginaMs;
  return Object.freeze({...base,
    decisao:lento ? 'abortar-lento-fallback-original' : 'continuar',
    projecaoMs,projecaoMin:+(projecaoMs / 60000).toFixed(2),
    fallback:lento ? 'original' : null,
    registrarBackendLento:lento ? nomeBackend : null,
    needsReview:lento});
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
export async function createUpscaleIaSession({ onProgress = () => {}, fetchFn = fetch, prazos = {} } = {}) {
  const prazoImportMs = prazos.importMs ?? 30000, prazoFetchMs = prazos.fetchMs ?? 60000,
    prazoSessaoMs = prazos.sessaoMs ?? 45000, prazoAquecimentoMs = prazos.aquecimentoMs ?? 30000,
    prazoTileMs = prazos.tileMs ?? 30000, prazoPaginaMs = prazos.paginaMs ?? 150000;
  const t0 = Date.now();
  // Log campo 25/12 23:39 (v1.2.96): tile 9-13s, ETA ~3min/pagina.
  // Causa: ort.min.mjs NAO traz o provedor WebGPU; pedir
  // ['webgpu','wasm'] nele caia em WASM lento sem nomear. Bundle
  // certo do WebGPU e ort.webgpu.min.mjs (doc oficial ORT Web).
  // ORT 1.25.1: primeira estavel apos PR27634 (device destruido no
  // release nao quebra recriar sessao); 1.22.0 era anterior. MIT.
  const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.25.1/dist/';
  const forcarFallback = /[?&]forcarFallback=1/.test(globalThis.location?.search || '');
  const temGpu = !!globalThis.navigator?.gpu && !forcarFallback;
  let ort = await executarComPrazoQuarentena(() => import(/* @vite-ignore */ ORT_BASE + (temGpu ? 'ort.webgpu.min.mjs' : 'ort.min.mjs')), prazoImportMs, 'ERR_ORT_IMPORT_TIMEOUT');
  const configurarOrt = o => {
    o.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    o.env.wasm.wasmPaths = ORT_BASE;
  };
  configurarOrt(ort);
  let buf = null, cacheEstado = 'miss';
  try {
    const cache = await globalThis.caches?.open('upscale-ia-cache-ort1.25.1-' + UPSCALE_IA.sha256.slice(0, 12));
    const hit = await cache?.match(UPSCALE_IA.url);
    if (hit) { buf = await hit.arrayBuffer(); cacheEstado = 'hit'; }
    else {
      onProgress('baixando upscale IA leve (~2,5 MB, uma vez)');
      const r = await executarComPrazoQuarentena(() => fetchFn(UPSCALE_IA.url, { credentials: 'omit' }), prazoFetchMs, 'ERR_UPSCALE_MODELO_FETCH_TIMEOUT');
      if (!r.ok) throw new Error(`upscale IA nao baixou (HTTP ${r.status})`);
      try { await cache?.put(UPSCALE_IA.url, r.clone()); } catch {}
      buf = await r.arrayBuffer();
    }
  } catch (e) {
    if (/nao baixou/.test(String(e?.message || e))) throw e;
    const r = await executarComPrazoQuarentena(() => fetchFn(UPSCALE_IA.url, { credentials: 'omit' }), prazoFetchMs, 'ERR_UPSCALE_MODELO_FETCH_TIMEOUT');
    if (!r.ok) throw new Error(`upscale IA nao baixou (HTTP ${r.status})`);
    buf = await r.arrayBuffer();
  }
  const hash = await sha256Hex(buf);
  const provaHash = validarHashModeloUpscale(hash, buf.byteLength);
  if (!provaHash.ok)
    throw new Error(`upscale IA ${provaHash.estado === 'bytes-divergentes'
      ? `bytes divergentes ${buf.byteLength} != ${UPSCALE_IA.bytes}`
      : 'sha256 divergente'}, modelo recusado estado=${provaHash.estado}`);
  let sessao, epUsado = 'wasm';
  let tentativaUpscale = 1, fallbackGpuUsado = false, motorEmQuarentena = null;
  // Sessao contaminada (timeout com run ainda vivo): nunca reusar
  // nem release() por baixo do run; isola e cria fallback WASM
  // separado uma vez. filaTiles e trocada para as proximas
  // paginas nao enfileirarem atras da tarefa que nunca resolve.
  let sessaoContaminada = null, fallbackIsoladoUsado = false;
  let promessaFallbackIsolado = null, filaTiles = Promise.resolve();
  let heavyAtivo = 0, heavyConcurrency = 0;
  const isolarSessaoContaminada = motivo => {
    sessaoContaminada = motivo; motorEmQuarentena = motivo;
    sessao = null; filaTiles = Promise.resolve(); };
  const liberarSessao = async () => { try { await sessao?.release?.(); } catch {} sessao = null; };
  const criarWasm = async () => {
    if (temGpu) { ort = await executarComPrazoQuarentena(() => import(/* @vite-ignore */ ORT_BASE + 'ort.min.mjs'), prazoImportMs, 'ERR_ORT_IMPORT_TIMEOUT'); configurarOrt(ort); }
    epUsado = 'wasm';
    return executarComPrazoQuarentena(() => ort.InferenceSession.create(buf, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }), prazoSessaoMs, 'ERR_UPSCALE_SESSAO_TIMEOUT wasm');
  };
  if (temGpu) {
    try { sessao = await executarComPrazoQuarentena(() => ort.InferenceSession.create(buf, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' }), prazoSessaoMs, 'ERR_UPSCALE_SESSAO_TIMEOUT webgpu', s => { try { s?.release?.(); } catch {} }); epUsado = 'webgpu'; }
    catch { sessao = await criarWasm(); }
  } else sessao = await criarWasm();
  onProgress(`upscale-ia ort=1.25.1 modelo=${UPSCALE_IA.id} sha256=${UPSCALE_IA.sha256.slice(0, 12)} backendTentado=${temGpu ? 'webgpu' : 'wasm'} backend=${epUsado} tentativa=${tentativaUpscale} forcarFallback=${forcarFallback ? 1 : 0} picoP5=NAO_MEDIDO threads=${ort.env.wasm.numThreads} isolado=${globalThis.crossOriginIsolated ? 1 : 0}`);
  // Aquecimento: compilacao de shader WebGPU cobrava no 1o tile
  // (25s) e abortava a pagina. Tile minusculo 64x64 paga esse custo
  // uma vez, nomeado, fora da conta do tile real.
  try{const tw=Date.now();const zeros=new Float32Array(3*64*64).fill(0.5);
    const tensorAquecimento=new ort.Tensor('float32',zeros,[1,3,64,64]);
    const saidaAquecimento=await executarComPrazoQuarentena(() => sessao.run({[sessao.inputNames[0]]:tensorAquecimento}), prazoAquecimentoMs, 'ERR_UPSCALE_AQUECIMENTO_TIMEOUT', v => descartarTensoresOrt(v));
    descartarTensoresOrt(saidaAquecimento); try { tensorAquecimento.dispose?.(); } catch {}
    onProgress(`upscale-ia aquecimento backend=${epUsado} ms=${Date.now()-tw}`);}
  catch(e){onProgress(`upscale-ia aquecimento falhou nomeado: ${String(e?.message||e).slice(0,80)}`);
    if (epUsado === 'webgpu' && (ehErroGpuMorta(e) || /ERR_UPSCALE_AQUECIMENTO_TIMEOUT/.test(String(e?.message || e))) && !fallbackGpuUsado) {
      fallbackGpuUsado = true; tentativaUpscale = 2;
      onProgress('upscale-ia ERR_WEBGPU_DEVICE_LOST/ERR_GPU_INSTANCE_LOST no aquecimento tentativa=2 backend=wasm-fallback, caindo para wasm nomeado');
      if (/ERR_UPSCALE_AQUECIMENTO_TIMEOUT/.test(String(e?.message || e))) { isolarSessaoContaminada('webgpu-aquecimento'); fallbackIsoladoUsado = true; } else await liberarSessao(); sessao = await criarWasm(); } }
  // Fila de tiles: seis paginas simultaneas compartilham um motor
  // residente; tiles nao rodam duplicados nem concorrentes na
  // mesma sessao ORT (concorrencia na sessao e' insegura).
  const upscaleInterno = async (canvas, { onProgress: prog = () => {}, signal = null, antesDeRodar = null, escalaMaxima = null } = {}) => {
      const lento = antesDeRodar?.();
      if (lento) throw new Error(`upscale-lento-nao-repetido backend=${lento} (fila seis simultaneas)`);
      const tIni = Date.now();
      if (canvas.width >= 3840) throw new Error(`upscale recusado: largura ${canvas.width} >= 3840 (evita downscale)`);
      const plano = planoUpscaleRapido(canvas.width, canvas.height, escalaMaxima);
      // Saida fora do teto 16MP nunca aloca: recusa nomeada e a
      // leitura segue no original com Pronto barrado (sem fingir).
      if (!plano.dentroDoTeto)
        throw new Error(`upscale-recusado-teto-16mp causa=${plano.causa} entrada=${canvas.width}x${canvas.height} saida=${plano.saidaW}x${plano.saidaH} tetoPixels=${plano.tetoPixels}`);
      const escala = plano.escalaFinal;
      const entradaCanvas = document.createElement('canvas');
      entradaCanvas.width = plano.entradaW; entradaCanvas.height = plano.entradaH;
      const ectx = entradaCanvas.getContext('2d');
      ectx.imageSmoothingEnabled = true; ectx.imageSmoothingQuality = 'high';
      ectx.drawImage(canvas, 0, 0, plano.entradaW, plano.entradaH);
      prog(`upscale-ia entrada-original ${canvas.width}x${canvas.height} sem-downscale escalaFinal=${plano.escalaFinal} saida=${plano.saidaW}x${plano.saidaH} saidaPixels=${plano.saidaPixels} tetoPixels=${plano.tetoPixels} causa=${plano.causa} tilesTotal=${planoTilesUpscale(plano.entradaW, plano.entradaH, 256, 16).length} picoP5=NAO_MEDIDO`);
      const tiles = planoTilesUpscale(plano.entradaW, plano.entradaH, 256, 16);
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
        const rodarTile = async () => {
          const tensorEntrada = new ort.Tensor('float32', entrada, [1, 3, t.h, t.w]);
          try {
            return await executarComPrazoQuarentena(
              () => sessao.run({ [sessao.inputNames[0]]: tensorEntrada }),
              prazoTileMs, 'ERR_UPSCALE_TILE_TIMEOUT tile=' + (k + 1),
              v => { descartarTensoresOrt(v);
                try { tensorEntrada.dispose?.(); } catch {} });
          } catch (e) {
            if (!/ERR_UPSCALE_TILE_TIMEOUT/.test(String(e?.message || e)))
              try { tensorEntrada.dispose?.(); } catch {}
            throw e;
          } };
        let saida;
        try { saida = await rodarTile(); }
        catch (e) {
          if (/ERR_UPSCALE_TILE_TIMEOUT/.test(String(e?.message || e)) &&
              epUsado === 'wasm') {
            isolarSessaoContaminada('wasm-tile-' + (k + 1));
            throw new Error('ERR_UPSCALE_SESSAO_CONTAMINADA wasm-tile-' +
              (k + 1) + ' ' + String(e?.message || e)); }
          if (epUsado !== 'webgpu' || fallbackGpuUsado || !(ehErroGpuMorta(e) || /ERR_UPSCALE_TILE_TIMEOUT/.test(String(e?.message || e)))) throw e;
          fallbackGpuUsado = true; tentativaUpscale = 2;
          prog(`upscale-ia tile ${k + 1}/${tiles.length} tentativa=2 status=wasm-fallback ERR_WEBGPU_DEVICE_LOST/ERR_GPU_INSTANCE_LOST reason=${String(e?.message || e).slice(0, 90)} picoP5=NAO_MEDIDO, caindo para wasm nomeado e repetindo o tile`);
          if (/ERR_UPSCALE_TILE_TIMEOUT/.test(String(e?.message || e))) {
            isolarSessaoContaminada('webgpu-tile-' + (k + 1));
            fallbackIsoladoUsado = true;
          } else await liberarSessao();
          sessao = await criarWasm();
          saida = await rodarTile();
        }
        let o = saida[sessao.outputNames[0]];
        // WebGPU em Android ARM pode devolver saida degenerada
        // (zeros) sem erro: conferir media/finitude do 1o tile e
        // cair nomeado para WASM em vez de entregar pagina errada.
        if (k === 0 && epUsado === 'webgpu' && saidaDegenerada(o.data, entrada)) {
          fallbackGpuUsado = true; tentativaUpscale = 2;
          prog('upscale-ia backend=webgpu saida-degenerada tentativa=2, caindo para wasm nomeado');
          descartarTensoresOrt(saida);
          await liberarSessao(); sessao = await criarWasm();
          saida = await rodarTile();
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
        const dx0 = t.coreX * escala, dy0 = t.coreY * escala;
        const dx1 = (t.coreX + t.coreW) * escala;
        const dy1 = (t.coreY + t.coreH) * escala;
        octx.drawImage(tileCanvas, sx, sy, t.coreW * 4, t.coreH * 4,
          dx0, dy0, dx1 - dx0, dy1 - dy0);
        tileCanvas.width = tileCanvas.height = 0;
        descartarTensoresOrt(saida);
        const msTile = Date.now() - tTile;
        // Anti-trava (ticket #188: tile 12-19s, pagina nunca acaba):
        // primeiro tile lento demais aborta nomeado; leitura segue
        // no original com Pronto barrado, sem travar o update.
        if (k === 0 && msTile > 25000 && msTile * tiles.length > 180000) { entradaCanvas.width = entradaCanvas.height = 0; out.width = out.height = 0; throw Object.assign(new Error(`upscale-lento-tile backend=${epUsado} ms=${msTile} teto=25000 projecaoMs=${msTile * tiles.length} sem-culpar-aparelho`), { tiles: tiles.length, tilesConcluidos: k + 1 }); }
        if (k === 0 && msTile > 25000) prog(`upscale-lento-tile-continuando backend=${epUsado} ms=${msTile} teto=25000 projecaoMs=${msTile * tiles.length} tiles=${tiles.length}`);
        // Anti-trava real (log 23:39: tile ~10s x 15 = ~3min/pagina
        // cozinhando o aparelho): projecao apos o 2o tile acima de
        // 120s/pagina aborta nomeado; leitura segue no original.
        // #193: tile 1/15 ms=12106 ja projeta ~3min/pagina; abortar
        // nomeado no 1o tile, nao cozinhar ate o 2o para descobrir.
        const bench = decisaoBenchmarkUpscale({msTile,tiles:tiles.length,
          backendExecutado:epUsado});
        if (k <= 1 && msTile * tiles.length > 120000) {
          entradaCanvas.width = entradaCanvas.height = 0; out.width = out.height = 0;
          throw Object.assign(new Error(`upscale-lento-backend backend=${epUsado} msTile=${msTile} tiles=${tiles.length} projecaoMs=${bench.projecaoMs} projecaoMin=${bench.projecaoMin} tetoPaginaMs=${bench.tetoPaginaMs} fallback=${bench.fallback} registrarBackendLento=${bench.registrarBackendLento}`), { tiles: tiles.length, tilesConcluidos: k + 1, benchmark: bench }); }
        prog(`upscale-ia tile ${k + 1}/${tiles.length} tentativa=${tentativaUpscale} status=${epUsado === 'wasm' ? 'wasm-fallback' : epUsado} backend=${epUsado} threads=${ort.env.wasm.numThreads} ms=${msTile} etaTilesMs=${Math.round(msTile * (tiles.length - k - 1))}`);
        await new Promise(r => setTimeout(r, 0)); // respiro anti-calor
      }
      entradaCanvas.width = entradaCanvas.height = 0;
      return { canvas: out, ms: Date.now() - tIni, tiles: tiles.length, tilesConcluidos: tiles.length, escala, backend: epUsado, backendExecutado: epUsado, tentativaFinal: tentativaUpscale, fallbackGpuUsado, ortVersao: '1.25.1', modeloSha256: UPSCALE_IA.sha256, backendTentado: temGpu ? 'webgpu' : 'wasm', peakWasmBytes: null, peakWasmMedido: false, entradaW: plano.entradaW, entradaH: plano.entradaH, saidaW: plano.saidaW, saidaH: plano.saidaH, saidaPixels: plano.saidaPixels, tetoPixels: plano.tetoPixels, dentroDoTeto: plano.dentroDoTeto, causa: plano.causa, heavyConcurrency,
        status: statusUpscalePagina({requested:true,eligible:true,started:true,
          executed:true,completed:true,backendExecutado:epUsado,
          tiles:tiles.length,tilesConcluidos:tiles.length,
          modeloSha256:UPSCALE_IA.sha256,entradaW:plano.entradaW,
          entradaH:plano.entradaH,saidaW:plano.saidaW,saidaH:plano.saidaH}),
        sessaoContaminada, fallbackIsoladoUsado };
  };
  return { cacheEstado, prepMs: Date.now() - t0, get quemTrabalhou() { return UPSCALE_IA.id + ':' + epUsado + ':threads' + ort.env.wasm.numThreads; },
    get motorEmQuarentena() { return motorEmQuarentena; },
    get sessaoContaminada() { return sessaoContaminada; },
    get heavyConcurrency() { return heavyConcurrency; },
    async upscale(canvas, opts = {}) {
      if (sessaoContaminada && !sessao) {
        if (fallbackIsoladoUsado)
          throw new Error('ERR_UPSCALE_SESSAO_CONTAMINADA ' +
            sessaoContaminada + ' fallback-isolado ja usado');
        if (!promessaFallbackIsolado) promessaFallbackIsolado = (async () => {
          sessao = await criarWasm(); fallbackIsoladoUsado = true;
          motorEmQuarentena = null;
          (opts.onProgress || (() => {}))(
            `upscale-ia fallback-isolado backend=wasm sessaoContaminada=${sessaoContaminada} heavyConcurrency=${heavyConcurrency}`); })();
        try { await promessaFallbackIsolado; }
        finally { promessaFallbackIsolado = null; }
      }
      const tarefa = filaTiles.then(async () => {
        heavyAtivo++; heavyConcurrency = Math.max(heavyConcurrency, heavyAtivo);
        try { return await upscaleInterno(canvas, opts); }
        finally { heavyAtivo--; } });
      filaTiles = tarefa.catch(() => {});
      // Prazo da pagina: tela nunca espera tile/sessao pendurada.
      // Timeout contamina e isola a sessao (sem release sob run
      // vivo, fila trocada); proxima pagina usa fallback isolado.
      return executarComPrazoQuarentena(() => tarefa,
        opts.prazoPaginaMs ?? prazoPaginaMs, 'ERR_UPSCALE_PAGINA_TIMEOUT',
        v => { if (v?.canvas) v.canvas.width = v.canvas.height = 0; })
        .catch(e => {
          if (/ERR_UPSCALE_PAGINA_TIMEOUT/.test(String(e?.message || e)))
            isolarSessaoContaminada(sessaoContaminada || 'pagina-timeout');
          throw e;
        });
    } };
}
