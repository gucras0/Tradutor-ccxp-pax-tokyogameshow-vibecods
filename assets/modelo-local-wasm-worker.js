// Reserva CPU/WASM do SmolLM2 135M (v449).
// Campo 21/12/2026: WebGPU respondeu no adaptador, mas o WebLLM
// perdeu o aparelho em GPUBuffer.mapAsync ("valid external
// Instance reference no longer exists") e baixou 0,0 MB do modelo.
// Esta reserva roda fora da pagina, sem GPU: Transformers.js
// Apache-2.0 + SmolLM2-135M-Instruct Apache-2.0, ONNX q8 na CPU.
// Um fio so para nao esquentar aparelho fraco. Rede so no download
// confirmado do runtime/modelo; texto nao sai do aparelho.
const TRANSFORMERS_URL =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2';
export const SMOL_WASM_MODELO = 'HuggingFaceTB/SmolLM2-135M-Instruct';
let pipe = null;
let fila = Promise.resolve();
const responder = (id, tipo, extra = {}) => self.postMessage({ id, tipo, ...extra });

async function carregar(id) {
  if (pipe) return pipe;
  const arquivos = new Map();
  let ultimoAviso = 0;
  const progresso = (r = {}) => {
    if (r.file && (r.loaded != null || r.total != null))
      arquivos.set(r.file, { loaded: Number(r.loaded) || 0,
        total: Number(r.total) || 0 });
    let baixados = 0, total = 0;
    for (const f of arquivos.values()) { baixados += f.loaded; total += f.total; }
    const agora = Date.now();
    if (agora - ultimoAviso < 400 && r.status !== 'done') return;
    ultimoAviso = agora;
    responder(id, 'progresso', {
      texto: 'Smol CPU/WASM baixando/carregando neste aparelho',
      baixados, total,
      fase: 'baixando-wasm',
      percentual: total > 0 ? Math.min(100, baixados / total * 100) : null,
      progresso: total > 0 ? Math.min(1, baixados / total) : null,
    });
  };
  const lib = await import(/* @vite-ignore */ TRANSFORMERS_URL);
  if (lib.env) {
    lib.env.allowLocalModels = false;
    lib.env.useBrowserCache = true;
    // CPU leve: sem proxy e um fio; aparelho fraco esquenta menos.
    if (lib.env.backends?.onnx?.wasm) {
      lib.env.backends.onnx.wasm.numThreads = 1;
      lib.env.backends.onnx.wasm.proxy = false;
    }
  }
  pipe = await lib.pipeline('text-generation', SMOL_WASM_MODELO, {
    device: 'wasm', dtype: 'q8', progress_callback: progresso,
  });
  return pipe;
}

async function tratar(dados = {}) {
  const { id, tipo, prompt, maxTokens } = dados;
  try {
    if (tipo === 'carregar') {
      await carregar(id);
      responder(id, 'ok', { texto: 'carregada-wasm' });
      return;
    }
    if (tipo === 'gerar') {
      if (!pipe) throw new Error('Smol CPU/WASM nao esta carregado neste aparelho');
      responder(id, 'progresso', { fase: 'preparando', texto: '', progresso: null });
      const t0 = Date.now();
      const heartbeat = setInterval(() => responder(id, 'progresso', {
        fase: 'gerando-wasm', texto: '', progresso: null,
        decorridoMs: Date.now() - t0,
      }), 2000);
      try {
        const out = await pipe(
          [{ role: 'user', content: String(prompt || '') }],
          { max_new_tokens: Math.max(16, Math.min(400, +maxTokens || 400)),
            temperature: 0.4, do_sample: true });
        const gerado = out?.[0]?.generated_text;
        const texto = Array.isArray(gerado)
          ? String(gerado.at(-1)?.content || '')
          : String(gerado || '');
        responder(id, 'ok', { texto, uso: null });
      } finally { clearInterval(heartbeat); }
      return;
    }
    if (tipo === 'descarregar') {
      try { await pipe?.dispose?.(); } catch {}
      pipe = null;
      responder(id, 'ok', { texto: 'descarregada-wasm' });
      return;
    }
    if (tipo === 'tem-cache') {
      // Transformers.js guarda no cache do navegador, mas esta
      // reserva nao mede esse cache sem importar o runtime.
      responder(id, 'ok', { texto: 'nao-medido' });
      return;
    }
    throw new Error('pedido desconhecido pra Smol CPU/WASM: ' + String(tipo || ''));
  } catch (err) {
    if (id) responder(id, 'erro', {
      erro: 'Smol CPU/WASM: ' + String(err?.message || err || 'erro sem mensagem') +
        ' — nenhuma API externa foi chamada no lugar dele',
    });
  }
}

self.onmessage = (e) => {
  if (e.data?.tipo === 'interromper') {
    // Pipeline WASM nao interrompe no meio; cliente mata o Worker.
    responder(e.data.id, 'progresso', { fase: 'interromper-wasm',
      texto: 'Smol CPU/WASM interromper recebido — cliente encerra o Worker' });
    return;
  }
  const processar = () => tratar(e.data || {});
  fila = fila.then(processar, processar);
};
