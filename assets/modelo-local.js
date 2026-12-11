// Modelo local do Tradutor (1.1.183, pedido do Gustavo): LLM gratuito rodado no
// próprio computador/celular, via WebLLM + WebGPU, num Web Worker
// isolado. Desligada por padrão: nada baixa sem a pessoa apertar o
// checkbox "De graça, sem fichinha", escolher o modelo e confirmar o
// download com tamanho estimado na tela. Geração é local: zero
// chamada de API de empresa, zero fichinha. Erro é honesto e nunca
// cai em silêncio pra API externa.
//
// Catálogo conferido em 11/12/2026 (WebLLM 0.2.89, model cards
// oficiais): só Apache-2.0. Llama ficou fora (licença própria da
// Meta, não Apache/MIT). Download = estimativa dos arquivos MLC
// (pesos + tokenizer + biblioteca WebGPU); memória = VRAM estimada
// do catálogo WebLLM. Padrão é o menor. Um modelo por vez.
export const WEBLLM_VERSAO = '0.2.89';
// Supply chain (auditoria Google 11/12/2026): import() dinâmico não
// tem SRI. O bundle /+esm do jsDelivr é gerado na hora e o próprio
// jsDelivr avisa "Do NOT use SRI with dynamically generated files" —
// hash dele pode mudar sem o pacote mudar. Por isso o motor vem do
// arquivo estático do pacote (lib/index.js, imutável por versão,
// ~6,8 MB, Apache-2.0, ESM sem imports externos) e o worker confere
// o SHA-256 fixado abaixo ANTES de importar: baixou, conferiu,
// importou via blob. Divergiu: erro honesto, nada executa. Self-host
// dos 6,8 MB no repo foi descartado por ora: incha clone/Pages e a
// publicação labs117 já estourou 413 em lotes; hash fixado dá a
// integridade sem vendorizar. Pesos do modelo continuam vindo do
// Hugging Face pelo próprio WebLLM. Limite honesto: o WebLLM
// 0.2.89 aceita integridade opcional pra config/WASM/tokenizer,
// mas os registros pré-prontos do catálogo não trazem esses hashes
// e o Tradutor ainda não os fixa; os fragmentos de pesos ficam fora
// desse mecanismo. Hash do motor JS NÃO fecha a supply chain
// inteira — ver docs/tutorial-modelo-local.md.
export const WEBLLM_RUNTIME_URL =
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@' + WEBLLM_VERSAO + '/lib/index.js';
export const WEBLLM_RUNTIME_SHA256 =
  '2655840c7eb90cd8b310a3e3394a91fae30d20012fd8274e9291d688e88325b5';
export async function sha256Hex(dados, subtle = globalThis.crypto?.subtle) {
  if (!subtle?.digest) throw new Error('este navegador não tem crypto.subtle — não dá pra conferir a integridade do motor local; nada foi executado');
  const buf = await subtle.digest('SHA-256', dados);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Baixa o motor, confere o hash fixado e só então importa. Injetável
// pra teste sem rede. Nunca importa código não conferido.
export async function carregarMotorVerificado({
  url = WEBLLM_RUNTIME_URL, sha256 = WEBLLM_RUNTIME_SHA256,
  fetchImpl = globalThis.fetch, importImpl = (u) => import(u),
  subtle = globalThis.crypto?.subtle,
  criarBlobUrl = (bytes) => URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' })),
  revogarBlobUrl = (u) => URL.revokeObjectURL(u),
} = {}) {
  const resp = await fetchImpl(url);
  if (!resp?.ok) throw new Error('download do motor WebLLM falhou (HTTP ' + (resp?.status ?? '?') + ') — nada foi executado');
  const bytes = await resp.arrayBuffer();
  const hash = await sha256Hex(bytes, subtle);
  if (hash !== sha256)
    throw new Error('integridade do motor WebLLM não confere (SHA-256 divergiu do fixado no Tradutor) — código não conferido não executa; nenhuma API externa foi chamada');
  const blobUrl = criarBlobUrl(bytes);
  try {
    return await importImpl(blobUrl);
  } finally {
    // Sem revoke, cada reinício do worker retém o blob do motor
    // (~6,8 MB) na tabela de URLs do processo. Import assentou
    // (sucesso ou erro), a URL não é mais necessária: o módulo
    // carregado é arquivo único, sem import relativo tardio.
    try { revogarBlobUrl(blobUrl); } catch {}
  }
}
export const MODELOS_LOCAIS = [
  { id: 'smollm2-360m', porte: 'pequeno', nome: 'SmolLM2 360M',
    modelId: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
    downloadMB: 210, memoriaMB: 376, licenca: 'Apache-2.0', contexto: 4096,
    aparelho: 'o mais leve: celular talvez aguente (moto g15 ainda sem prova); qualidade fraca, confira tudo', qualidade: 'fraca' },
  { id: 'qwen2.5-0.5b', porte: 'médio', nome: 'Qwen2.5 0.5B',
    modelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
    downloadMB: 270, memoriaMB: 945, licenca: 'Apache-2.0', contexto: 4096,
    aparelho: 'médio: celular forte ou computador comum; no celular fraco pode fechar a aba', qualidade: 'fraca a média' },
  { id: 'qwen2.5-1.5b', porte: 'grande', nome: 'Qwen2.5 1.5B',
    modelId: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
    downloadMB: 880, memoriaMB: 1638, licenca: 'Apache-2.0', contexto: 4096,
    aparelho: 'o mais pesado da lista: computador bom, daqueles de NASA da tia que fugiu da Iugoslávia (brincadeira); celular comum, melhor não', qualidade: 'média, ainda abaixo de IA grande' },
];
export const MODELO_LOCAL_PADRAO = MODELOS_LOCAIS[0];
export function modeloLocalPorId(id) {
  return MODELOS_LOCAIS.find(m => m.id === id || m.modelId === id) || MODELO_LOCAL_PADRAO;
}
export function ehModeloLocal(k = {}) {
  return k?.provider === 'local-webllm' || k?.local === true;
}
export function agenteModeloLocal(modelo = MODELO_LOCAL_PADRAO) {
  const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
  return { provider: 'local-webllm', local: true, key: '', endpoint: '',
    name: 'Modelo local · ' + m.nome + ' (no aparelho, sem fichinha)',
    nick: 'Modelo local', model: m.modelId, modeloLocalId: m.id };
}
// Detecção sem baixar nada: só pergunta ao navegador se há WebGPU,
// adaptador e shader-f16 (os builds q4f16 exigem). Não cria worker,
// não importa runtime, não toca rede.
export async function detectarWebGPU(nav = globalThis.navigator) {
  if (!nav?.gpu?.requestAdapter)
    return { ok: false, webgpu: false, shaderF16: false,
      motivo: 'este navegador não mostra WebGPU — a modelo local não roda aqui; nada foi baixado' };
  let adapter = null;
  try { adapter = await nav.gpu.requestAdapter(); } catch { adapter = null; }
  if (!adapter)
    return { ok: false, webgpu: true, shaderF16: false,
      motivo: 'WebGPU existe, mas nenhum adaptador de GPU respondeu — a modelo local não roda aqui; nada foi baixado' };
  const shaderF16 = !!adapter.features?.has?.('shader-f16');
  if (!shaderF16)
    return { ok: false, webgpu: true, shaderF16: false,
      motivo: 'a GPU deste aparelho não tem shader-f16, que os modelos locais do Tradutor exigem — nada foi baixado e nenhuma API externa foi chamada' };
  return { ok: true, webgpu: true, shaderF16: true,
    motivo: 'WebGPU com shader-f16 detectado, sem baixar nada' };
}
// Contexto do modelo pequeno é 4k tokens: prompt gigante (mula/ZIP/
// log) é cortado com marca honesta, guardando começo e fim. A
// instrução de português vai sempre, porque modelo pequeno erra a
// língua fácil. Qualidade fraca é dita, nunca disfarçada.
// Envelope igual ao da Sala (auditoria 11/12/2026): prompt 4500,
// resposta 400. Antes o Tradutor aceitava 9000/1200 e a geração
// local ficava muda fora do critério escrito.
export const PROMPT_LOCAL_MAX_CHARS = 4500;
export const MAX_TOKENS_LOCAL = 400;
export function promptLocal(prompt = '') {
  let texto = String(prompt || '');
  if (texto.length > PROMPT_LOCAL_MAX_CHARS) {
    const cabeca = texto.slice(0, 1600);
    const cauda = texto.slice(-(PROMPT_LOCAL_MAX_CHARS - 1600 - 120));
    texto = cabeca + '\n\n[…corte honesto da modelo local: o meio não coube no modelo pequeno…]\n\n' + cauda;
  }
  return 'Responda em português simples e curto. Você é um modelo pequeno rodando no aparelho da pessoa: se não souber, diga que não sabe; não invente fato, número nem fonte.\n\n' + texto;
}
export function textoConfirmacaoDownload(modelo = MODELO_LOCAL_PADRAO) {
  const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
  return 'Baixar o modelo local ' + m.nome + ' (' + m.porte + ', licença ' + m.licenca + ')?\n\n' +
    'Download estimado: cerca de ' + m.downloadMB + ' MB, uma vez só, do Hugging Face (pesos, WASM e tokenizer, ainda sem hash fixado pela Sala) e do jsDelivr (motor WebLLM ' + WEBLLM_VERSAO + ', esse sim conferido por SHA-256 fixado no Tradutor antes de rodar). O cache do navegador não tem assinatura da Sala. ' +
    'Memória estimada ao rodar: cerca de ' + m.memoriaMB + ' MB. Um modelo por vez; aparelho fraco pode ficar lento, esquentar ou fechar a aba.\n\n' +
    'Depois do download ele traduz neste aparelho, sem chave, sem chamada de API e sem gastar fichinha. ' + m.aparelho + '. ' +
    'O download mostra ao hospedeiro seu endereço de internet e qual modelo baixou; o texto do livro não sai do aparelho. ' +
    'Modelo pequeno erra mais: qualidade ' + m.qualidade + ', confira nomes, números e glossário. Dá pra apagar o cache depois.\n\nBaixar agora?';
}
// Cliente RPC do worker isolado. O worker não tem acesso ao DOM nem
// ao localStorage (chaves guardadas ficam fora do alcance dele);
// recebe só o prompt e devolve texto. Um worker, um modelo por vez.
export const WATCHDOG_ABORT_MS = 15000;
// Aula JS 11/12/2026 (D2): ociosidade no gerar — heartbeat de
// prefill chega a cada 2s; 30s sem NENHUM sinal = worker travado
// antes do primeiro pedaço (watchdog antigo só armava no Parar).
export const OCIOSO_GERAR_MS = 30000;
export function criarClienteModeloLocal({ WorkerImpl = globalThis.Worker, workerUrl = null,
  watchdogAbortMs = WATCHDOG_ABORT_MS, ociosoMs = OCIOSO_GERAR_MS,
  agendar = (fn, ms) => setTimeout(fn, ms),
  cancelarTimer = (t) => clearTimeout(t) } = {}) {
  let worker = null, seq = 0, modeloCarregado = null, geracao = 0;
  // Fila serial de operações (auditoria 11/12/2026): o motor tem
  // UMA geração por vez. Antes, Parar rejeitava a promessa do
  // cliente na hora e um gerar seguinte era postado enquanto a
  // geração anterior ainda assentava no worker — o WebLLM podia
  // responder "Cannot generate while another generation is in
  // progress" ou misturar resetChat. Agora toda operação com id
  // (carregar/gerar/cache/descarregar) entra numa fila: a próxima
  // só é postada quando a anterior respondeu, errou ou o worker
  // morreu. Abort rejeita quem chamou na hora, mas NÃO libera a
  // fila: a vaga só abre quando o worker assenta a operação
  // interrompida. Se o worker nunca assentar (driver WebGPU
  // congelado, provado com worker falso que nunca responde: a
  // próxima geração ficava pendente pra sempre), o watchdog do
  // abort mata o worker após watchdogAbortMs e libera a fila —
  // sem watchdog, fila serial vira deadlock. terminar() também
  // esvazia a fila externa na hora, sem esperar a cadeia.
  let fila = Promise.resolve();
  let cancelarAte = 0; // terminar() cancela o que estava na fila
  const pendentes = new Map();
  const naFila = new Map(); // id -> estado ainda não postado
  let operacaoAtual = null; // estado em voo, pro watchdog/interromper
  // Barreira de geração (auditoria Google 11/12/2026): handler de
  // worker velho não pode matar o novo. Antes, onerror fechava sobre
  // a variável `worker` — erro tardio do worker morto chamava
  // terminate() no worker recém-criado e rejeitava as promessas da
  // geração nova. Agora cada handler captura a instância e a
  // geração; evento de geração antiga é ignorado, e pendente guarda
  // a geração pra rejeição atômica só da geração que quebrou.
  const encerrarGeracao = (w, erro) => {
    if (worker !== w) return;
    geracao++;
    for (const [id, p] of [...pendentes])
      if (p.geracao !== geracao) { pendentes.delete(id); p.reject(erro); }
    try { w.terminate(); } catch {}
    worker = null; modeloCarregado = null;
  };
  const garantirWorker = () => {
    if (worker) return worker;
    if (typeof WorkerImpl !== 'function')
      throw new Error('este navegador não tem Web Worker — a modelo local não roda aqui; nenhuma API externa foi chamada');
    const w = new WorkerImpl(workerUrl || new URL('./modelo-local-worker.js?v=1.1.191', import.meta.url),
      { type: 'module' });
    worker = w;
    w.onmessage = (e) => {
      if (worker !== w) return; // mensagem tardia de worker morto
      const { id, tipo, texto, progresso, erro, uso, ...resto } = e.data || {};
      const p = pendentes.get(id);
      if (!p) return;
      if (tipo === 'progresso') { p.sinalDeVida?.(); p.onProgress?.({ texto, progresso, ...resto }); return; }
      pendentes.delete(id);
      if (tipo === 'erro') p.reject(new Error(erro || 'modelo local falhou sem dizer o motivo'));
      else p.resolve({ texto, uso: uso || null });
    };
    w.onerror = (e) => {
      const erro = Object.assign(new Error('worker da modelo local quebrou: ' + (e?.message || 'erro sem mensagem') +
        ' — nenhuma API externa foi chamada'), { name: 'WorkerTerminatedError' });
      encerrarGeracao(w, erro);
    };
    return w;
  };
  const erroAbort = () => Object.assign(
    new Error('parado pela pessoa (Parar tudo) — geração local cancelada, nenhuma API externa foi chamada'),
    { name: 'AbortError' });
  const chamar = (tipo, dados = {}, { onProgress = null, signal = null } = {}) => {
    // Já abortado antes de entrar: rejeita sem postar nada — nem
    // 'interromper', que mataria uma geração anterior alheia.
    if (signal?.aborted) return Promise.reject(erroAbort());
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const estado = { iniciou: false, encerrada: false, assentada: false,
        wAtual: null, timerWatchdog: null, timerOcioso: null, reject };
      const armarWatchdog = () => {
        if (estado.assentada || estado.timerWatchdog != null || !(watchdogAbortMs > 0)) return;
        estado.timerWatchdog = agendar(() => {
          estado.timerWatchdog = null;
          if (estado.assentada || !estado.wAtual) return;
          // Worker não assentou depois do Parar: mata e libera a
          // fila. Modelo cai junto — próxima geração diz honesto
          // que não está carregada, sem fingir continuidade.
          encerrarGeracao(estado.wAtual, Object.assign(
            new Error('worker da modelo local não assentou após o Parar em ' +
              Math.round(watchdogAbortMs / 1000) + 's — watchdog desligou o worker pra fila não travar; ' +
              'carregue o modelo de novo se quiser continuar. Nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
        }, watchdogAbortMs);
      };
      estado.armarWatchdog = armarWatchdog;
      const aoAbortar = () => {
        if (estado.encerrada) return;
        estado.encerrada = true;
        naFila.delete(id);
        // Só interrompe se ESTA operação já está no worker. Na fila,
        // abortar só tira da fila: nada é postado quando a vaga abrir.
        if (estado.iniciou) {
          try { estado.wAtual?.postMessage({ tipo: 'interromper' }); } catch {}
          armarWatchdog();
        }
        reject(erroAbort());
        // A vaga da fila continua ocupada até o worker assentar
        // ou o watchdog matar o worker.
      };
      signal?.addEventListener?.('abort', aoAbortar, { once: true });
      naFila.set(id, estado);
      const executar = () => new Promise((liberarFila) => {
        naFila.delete(id);
        estado.iniciou = true;
        operacaoAtual = estado;
        const assentar = (fn, valor) => {
          if (estado.assentada) return;
          estado.assentada = true;
          if (operacaoAtual === estado) operacaoAtual = null;
          if (estado.timerWatchdog != null) {
            try { cancelarTimer(estado.timerWatchdog); } catch {}
            estado.timerWatchdog = null;
          }
          if (estado.timerOcioso != null) {
            try { cancelarTimer(estado.timerOcioso); } catch {}
            estado.timerOcioso = null;
          }
          signal?.removeEventListener?.('abort', aoAbortar);
          if (!estado.encerrada) { estado.encerrada = true; fn(valor); }
          liberarFila();
        };
        estado.assentar = assentar;
        if (estado.encerrada) { assentar(reject, erroAbort()); return; } // abortada/terminada na fila
        if (id <= cancelarAte) {
          assentar(reject, Object.assign(
            new Error('modelo local desligada antes desta operação sair da fila — nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
          return;
        }
        let w;
        try { w = garantirWorker(); } catch (e) { assentar(reject, e); return; }
        estado.wAtual = w;
        const armarOcioso = () => {
          // Q4: gerar 30s sem sinal; carregar (download/compilação
          // de shader) teto longo 10x — mudo total não pendura a
          // fila pra sempre, mas download lento legítimo não morre
          // no teto do gerar. Progresso rearma nos dois.
          const msEfetivo = tipo === 'gerar' ? ociosoMs
            : tipo === 'carregar' ? ociosoMs * 10 : 0;
          if (!(msEfetivo > 0) || estado.assentada) return;
          if (estado.timerOcioso != null) { try { cancelarTimer(estado.timerOcioso); } catch {} }
          estado.timerOcioso = agendar(() => {
            estado.timerOcioso = null;
            if (estado.assentada || !estado.wAtual) return;
            encerrarGeracao(estado.wAtual, Object.assign(
              new Error('sem sinal do modelo local por ' + Math.round(msEfetivo / 1000) +
                's (' + tipo + ') — worker travado; desliguei o worker pra fila não travar. Nenhuma API externa foi chamada'),
              { name: 'IdleTimeoutError' }));
          }, msEfetivo);
        };
        pendentes.set(id, {
          sinalDeVida: armarOcioso,
          onProgress: estado.encerrada ? null : onProgress, geracao,
          resolve: (v) => assentar(resolve, v),
          reject: (e) => assentar(reject, e),
        });
        armarOcioso();
        try { w.postMessage({ id, tipo, ...dados }); }
        catch (e) {
          pendentes.delete(id);
          assentar(reject, new Error('não deu pra falar com o worker da modelo local: ' +
            (e?.message || e) + ' — nenhuma API externa foi chamada'));
        }
      });
      fila = fila.then(executar, executar);
    });
  };
  return {
    get modeloCarregado() { return modeloCarregado; },
    get pronta() { return !!modeloCarregado; },
    async carregar(modelo, { onProgress = null, signal = null } = {}) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      await chamar('carregar', { modelId: m.modelId }, { onProgress, signal });
      modeloCarregado = m;
      return m;
    },
    async gerar({ prompt = '', maxTokens = MAX_TOKENS_LOCAL, signal = null, onUsage = null, onProgress = null, promptPronto = false } = {}) {
      if (!modeloCarregado)
        throw new Error('modelo local não está carregada — aperte “De graça, sem fichinha”, escolha o modelo e confirme o download; nenhuma API externa foi chamada no lugar dela');
      const r = await chamar('gerar',
        { prompt: promptPronto ? String(prompt || '') : promptLocal(prompt), maxTokens: Math.max(16, Math.min(MAX_TOKENS_LOCAL, +maxTokens || MAX_TOKENS_LOCAL)) },
        { signal, onProgress });
      try { onUsage?.(r.uso); } catch {}
      return String(r.texto || '');
    },
    interromper() {
      try { worker?.postMessage({ tipo: 'interromper' }); } catch {}
      // Mesmo sem abort do chamador, Parar arma o watchdog: se o
      // worker não assentar, ele morre e a fila anda.
      operacaoAtual?.armarWatchdog?.();
    },
    async temCache(modelo) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      const r = await chamar('tem-cache', { modelId: m.modelId });
      return r.texto === 'sim';
    },
    async apagarCache(modelo) {
      const m = modeloLocalPorId(modelo?.id || modelo?.modelId || modelo);
      await chamar('apagar-cache', { modelId: m.modelId });
      if (modeloCarregado?.modelId === m.modelId) modeloCarregado = null;
      return m;
    },
    descarregar() {
      modeloCarregado = null;
      if (!worker) return;
      // Pela fila: descarregar não atropela geração em voo.
      chamar('descarregar').catch(() => {});
    },
    terminar() {
      cancelarAte = seq; // o que espera na fila não sai
      // Esvazia a fila externa NA HORA: quem esperava rejeita já,
      // sem depender da operação em voo assentar. Quando a vaga
      // abrir, executar vê encerrada e só libera a cadeia.
      for (const [idFila, estado] of [...naFila]) {
        naFila.delete(idFila);
        if (!estado.encerrada) {
          estado.encerrada = true;
          estado.reject(Object.assign(
            new Error('modelo local desligada antes desta operação sair da fila — nenhuma API externa foi chamada'),
            { name: 'WorkerTerminatedError' }));
        }
      }
      if (worker) encerrarGeracao(worker, Object.assign(
        new Error('modelo local desligada — nenhuma API externa foi chamada'),
        { name: 'WorkerTerminatedError' }));
      modeloCarregado = null;
    },
  };
}


// Tradução local: pedaços curtos pro contexto de 4k, marcadores de
// página preservados pelo chamador. Qualidade honesta: modelo
// pequeno erra termo/número; saída vazia é erro, nunca inventa.
export function fatiarParaModeloLocal(texto = '', maxChars = 2200) {
  const t = String(texto || '');
  const limite = Math.max(1, Math.floor(+maxChars || 2200));
  if (t.length <= limite) return t ? [t] : [];
  const out = []; let resto = t;
  while (resto.length > limite) {
    let corte = resto.lastIndexOf('\n\n', limite);
    if (corte < limite * 0.4) corte = resto.lastIndexOf('. ', limite);
    if (corte < limite * 0.4) corte = resto.lastIndexOf(' ', limite);
    if (corte < 1) corte = limite;
    // Sem separador, corte == limite: pedaço é limite, nunca limite+1.
    const fim = corte >= limite ? limite : corte + 1;
    out.push(resto.slice(0, fim)); resto = resto.slice(fim);
  }
  if (resto) out.push(resto);
  return out;
}
export function promptTraducaoLocal(texto, { language = 'português brasileiro', glossary = [] } = {}) {
  const cabecalho = `Traduza o texto abaixo para ${language}. Devolva só a tradução, sem explicação, sem resumir, sem inventar. Preserve markdown, números, nomes e quebras de parágrafo.`;
  const rodape = `\n\n---\n${String(texto || '')}\n---`;
  // Glossário só entra o que couber no envelope 4500 (até 40 termos):
  // prompt gigante era prefill mudo no aparelho fraco.
  const espaco = Math.max(0, PROMPT_LOCAL_MAX_CHARS - cabecalho.length - rodape.length - 40);
  let termos = '';
  for (const g of (glossary || []).filter(g => g?.original && g?.translation).slice(0, 40)) {
    const par = `${g.original} = ${g.translation}`;
    const novo = termos ? termos + '; ' + par : par;
    if (novo.length > espaco) break;
    termos = novo;
  }
  return cabecalho + (termos ? `\nGlossário obrigatório: ${termos}` : '') + rodape;
}
export async function traduzirComModeloLocal(cliente, texto, { language, glossary, signal, onProgress } = {}) {
  const partes = [];
  const pedacos = fatiarParaModeloLocal(texto);
  for (let i = 0; i < pedacos.length; i++) {
    if (signal?.aborted) throw Object.assign(new Error('parado pela pessoa — tradução local cancelada'), { name: 'AbortError' });
    const out = String(await cliente.gerar({
      prompt: promptTraducaoLocal(pedacos[i], { language, glossary }),
      promptPronto: true, maxTokens: MAX_TOKENS_LOCAL, signal,
      onProgress: onProgress ? (p) => onProgress({ ...p, parte: i + 1, totalPartes: pedacos.length }) : null })).trim();
    if (!out) throw new Error('modelo local devolveu tradução vazia — nada inventado; o pronto fica guardado');
    partes.push(out);
  }
  return partes.join('\n\n');
}

export function montarUiModeloLocal(ui) {
  if (!ui || ui.dataset.montado) return;
  ui.dataset.montado = '1';
  ui.innerHTML = '<button id="modelo-local-botao" type=button aria-pressed="false">🆓 Usar modelo local primeiro — sem fichinha (desligado)</button>' +
    '<label class=check><input id="modelo-local" type="checkbox"> Modelo local ligado</label>' +
    '<select id="modelo-local-escolhido" aria-label="Modelo local">' +
    MODELOS_LOCAIS.map(m => `<option value="${m.id}">${m.nome} — ${m.porte}, ~${m.downloadMB} MB; ${m.aparelho}</option>`).join('') +
    '</select><p class=nota>Desligado por padrão: nada baixa sem confirmar tamanho. Depois traduz offline, sem chave/fichinha; qualidade abaixo de IA grande, confira nomes/números/glossário. Um modelo por vez; aparelho fraco pode esquentar ou fechar a aba (moto g15 sem prova).</p>' +
    '<button id="modelo-local-apagar" class=mini type=button>Apagar cache do modelo local</button>';
  const box = ui.querySelector('#modelo-local');
  const btn = ui.querySelector('#modelo-local-botao');
  const paint = () => {
    btn.setAttribute('aria-pressed', box.checked ? 'true' : 'false');
    btn.textContent = box.checked
      ? '🆓 Modelo local primeiro — sem fichinha (ligado)'
      : '🆓 Usar modelo local primeiro — sem fichinha (desligado)';
  };
  btn.addEventListener('click', () => {
    box.checked = !box.checked;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    paint();
  });
  box.addEventListener('change', paint);
  paint();
}

// Um cliente só na página: traduzir e apagar cache falam com o
// MESMO worker/modelo carregado (auditoria: apagar criava cliente
// novo e baixava o motor de 6,8 MB só pra apagar).
let clienteCompartilhado = null;
export function clienteModeloLocalCompartilhado() {
  if (!clienteCompartilhado) clienteCompartilhado = criarClienteModeloLocal();
  return clienteCompartilhado;
}
export async function prepararTradutorLocal({ localModelId, localRestricted=false, localConfirmed=false, localClient=null, language, glossary, signal, onStage=()=>{} }={}) {
  const modelo = modeloLocalPorId(localModelId);
  const cliente = localClient || clienteModeloLocalCompartilhado();
  if (localRestricted && cliente.modeloCarregado?.id !== modelo.id)
    throw new Error('Modo restrito/Missão: modelo local só já carregado nesta sessão; download bloqueado e nada saiu do aparelho.');
  if (!localRestricted && !localConfirmed && cliente.modeloCarregado?.id !== modelo.id)
    throw new Error('Modelo local desligado até confirmar o download de ~' + modelo.downloadMB + ' MB — nada baixado.');
  const gpu = await detectarWebGPU();
  if (!gpu.ok) throw new Error(gpu.motivo);
  // Q6: cache despejado não mente "pronto" — avisa baixando de novo.
  if (cliente.modeloCarregado?.id !== modelo.id && typeof cliente.temCache === 'function') {
    const temCache = await cliente.temCache(modelo).catch(() => false);
    if (!temCache) onStage('Modelo local: baixando de novo', 10,
      '~' + modelo.downloadMB + ' MB — não achei cache neste aparelho; se o navegador despejou, baixa de novo');
    else onStage('Modelo local: usando cache', 10, 'modelo já baixado neste aparelho');
  }
  await cliente.carregar(modelo, { signal, onProgress: p => onStage('Modelo local: baixando/carregando', 20, p.texto || 'carregando neste aparelho…') });
  return text => traduzirComModeloLocal(cliente, text, { language, glossary, signal,
    onProgress: p => onStage('Modelo local: traduzindo neste aparelho', 20,
      'parte ' + (p.parte || 1) + ' de ' + (p.totalPartes || 1) + ' · ' +
      (p.fase === 'prefill' || p.fase === 'preparando' ? 'preparando (prefill)' : 'gerando') +
      (Number.isFinite(p.decorridoMs) ? ' · ' + Math.round(p.decorridoMs / 1000) + 's' : '')) });
}
export function ligarApagarCacheLocal({ $, say, confirmFn = confirm, cliente = null } = {}) {
  const c = cliente || clienteModeloLocalCompartilhado();
  $('modelo-local-apagar')?.addEventListener('click', async () => {
    const id = $('modelo-local-escolhido')?.value || 'smollm2-360m';
    if (!confirmFn('Apagar o cache deste modelo local neste aparelho? Pra usar de novo, baixa outra vez.')) return;
    try { await c.apagarCache(id); say('Cache do modelo local apagado neste aparelho.'); }
    catch (e) { say('Não apaguei o cache: ' + (e?.message || e)); }
  });
}
