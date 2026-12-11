// Worker isolado da modelo local do Tradutor (1.1.179). Roda fora da página:
// sem DOM, sem localStorage, sem acesso às chaves guardadas. Só
// importa o motor WebLLM (versão fixada, Apache-2.0) depois que a
// pessoa confirmou o download na tela, e só aceita os modelos do
// catálogo do Tradutor. Geração é local (WebGPU); rede só no download
// dos pesos/motor e na leitura do cache. Só o motor JS tem hash
// fixado pela Sala; pesos/WASM/tokenizer/config do Hugging Face e
// o cache do navegador não têm assinatura da Sala (limite dito no
// tutorial). Erro sobe honesto —
// este worker nunca chama API de empresa.
import { MODELOS_LOCAIS, carregarMotorVerificado } from './modelo-local.js?v=1.1.179';

let webllm = null, engine = null, modeloAtual = '';
const permitido = (modelId) => MODELOS_LOCAIS.some(m => m.modelId === modelId);
async function motor() {
  // Sem import() direto de CDN: baixa o arquivo estático do pacote,
  // confere o SHA-256 fixado e só então importa (blob). Hash
  // divergiu, nada executa.
  if (!webllm) webllm = await carregarMotorVerificado();
  return webllm;
}
const responder = (id, tipo, extra = {}) => self.postMessage({ id, tipo, ...extra });

// Fila serial também no worker (defesa em profundidade): mesmo se
// chegarem dois pedidos juntos, carregar/gerar/cache/descarregar
// rodam um de cada vez — o motor tem uma geração por vez.
// 'interromper' fura a fila de propósito: é o Parar tudo.
let filaWorker = Promise.resolve();
self.onmessage = (e) => {
  if (e.data?.tipo === 'interromper') {
    try { engine?.interruptGenerate?.(); } catch {}
    return;
  }
  const processar = () => tratarPedido(e.data || {});
  filaWorker = filaWorker.then(processar, processar);
};
async function tratarPedido(dados) {
  const { id, tipo, modelId, prompt, maxTokens } = dados;
  try {
    if (tipo === 'descarregar') {
      try { await engine?.unload?.(); } catch {}
      engine = null; modeloAtual = '';
      if (id) responder(id, 'ok', { texto: 'descarregada' });
      return;
    }
    if (!permitido(modelId) && tipo !== 'gerar')
      throw new Error('modelo fora do catálogo local da Sala — nada foi baixado');
    if (tipo === 'carregar') {
      const lib = await motor();
      const initProgressCallback = (p) => responder(id, 'progresso',
        { texto: String(p?.text || ''), progresso: Number.isFinite(p?.progress) ? p.progress : null });
      if (engine && modeloAtual === modelId) { responder(id, 'ok', { texto: 'já carregada' }); return; }
      if (engine) {
        // Um modelo por vez: trocar descarrega o anterior da memória.
        engine.setInitProgressCallback?.(initProgressCallback);
        await engine.reload(modelId);
      } else {
        engine = await lib.CreateMLCEngine(modelId, { initProgressCallback });
      }
      modeloAtual = modelId;
      responder(id, 'ok', { texto: 'carregada' });
      return;
    }
    if (tipo === 'gerar') {
      if (!engine || !modeloAtual)
        throw new Error('modelo local não está carregada neste aparelho');
      await engine.resetChat?.().catch(() => {});
      const r = await engine.chat.completions.create({
        messages: [{ role: 'user', content: String(prompt || '') }],
        temperature: 0.4,
        max_tokens: Math.max(16, Math.min(1200, +maxTokens || 700)),
      });
      const texto = r?.choices?.[0]?.message?.content || '';
      const u = r?.usage || null;
      responder(id, 'ok', { texto, uso: u ? {
        promptTokens: u.prompt_tokens ?? null,
        respostaTokens: u.completion_tokens ?? null,
        totalTokens: u.total_tokens ?? null,
        cachedTokens: null,
      } : null });
      return;
    }
    if (tipo === 'tem-cache') {
      const lib = await motor();
      const tem = lib.hasModelInCache ? await lib.hasModelInCache(modelId) : false;
      responder(id, 'ok', { texto: tem ? 'sim' : 'nao' });
      return;
    }
    if (tipo === 'apagar-cache') {
      const lib = await motor();
      if (modeloAtual === modelId) {
        try { await engine?.unload?.(); } catch {}
        engine = null; modeloAtual = '';
      }
      if (!lib.deleteModelAllInfoInCache)
        throw new Error('esta versão do WebLLM não expõe apagar cache — limpe os dados do site no navegador');
      await lib.deleteModelAllInfoInCache(modelId);
      responder(id, 'ok', { texto: 'cache apagado' });
      return;
    }
    throw new Error('pedido desconhecido pra modelo local: ' + String(tipo || ''));
  } catch (err) {
    if (id) responder(id, 'erro', {
      erro: 'modelo local: ' + String(err?.message || err || 'erro sem mensagem') +
        ' — nenhuma API externa foi chamada no lugar dela',
    });
  }
}
