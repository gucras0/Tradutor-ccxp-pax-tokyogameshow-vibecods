// Hy-MT3 em Worker separado (v424 campo 09:31 travava pagina).
// Fluxo: cache OPFS conferido (reusa, nao baixa de novo) ->
// download pinado -> bytes exatos -> SHA-256 em fluxo -> arquivo
// local -> wllama loadModel. Nunca loadModelFromUrl direto.
// v425 campo 13:59: tela branca nos 100% e baixava toda vez.
// Causas: hash com arrayBuffer() inteiro de 1,35 GB estourava a
// aba; move() falhando em silencio deixava so .part e a proxima
// vez baixava tudo de novo. Agora hash em fluxo (memoria fixa),
// cache aceita final OU .part conferido, fases nomeadas na tela.
import { conferirPinadoEMontarManifesto, conferirManifestoPedacos } from './hash-rapido-seguro.js';
import { decidirHashHy, marcadorHyConferido, logOrigemTempoMarcador } from './estacao.js';
import { promptOficialHyMt3 } from './hy-prompt.js?v=1.2.110';
import { executarDownloadRetomavel } from './download-retomavel.js?v=1.2.110';
let motor = null;
const post = m => self.postMessage(m);
const NOME = 'hy-mt3-1.8b-q4_k_m.gguf';
const MARCADOR = NOME + '.conferido.json';
// v434 Gustavo 17:02: aba morta pelo Android nao pode reler
// 1,35 GB de SHA em JS puro toda vez. v453 correcao dele
// 21/12 20:48: rapido sem negligenciar seguranca — marcador
// sozinho nao pula nada. Manifesto de pedacos (nascido da
// conferencia inteira contra o pino) autoriza conferir TODOS
// os bytes com SHA nativo rapido; sem manifesto, confere o
// pinado inteiro uma vez. Divergiu: nao executa. Progresso
// com freio de 250 ms (antes cada pedaco postava e inundava).
async function lerMarcador(root) {
  try {
    const fh = await root.getFileHandle(MARCADOR);
    return JSON.parse(await (await fh.getFile()).text());
  } catch { return null; }
}
async function gravarMarcador(root, arquivo, pinos, manifesto = null) {
  try {
    const fh = await root.getFileHandle(MARCADOR, { create: true });
    const w = await fh.createWritable();
    await w.write(JSON.stringify(
      marcadorHyConferido(arquivo, pinos, undefined, manifesto)));
    await w.close();
  } catch {}
}
// Progresso visivel com freio: no maximo 4 posts/s + o final.
function progressoComFreio(id, pinos, fase) {
  const inicio = Date.now(); let ultimo = 0;
  return lidos => {
    const agora = Date.now();
    if (agora - ultimo < 250 && lidos < pinos.q4Bytes) return;
    ultimo = agora;
    post({ id, tipo: 'progresso', loaded: lidos,
      total: pinos.q4Bytes, decorridoMs: agora - inicio, fase });
  };
}
async function cacheConferido(id, pinos, root) {
  const marcadorPrevio = await lerMarcador(root);
  let achouArquivo = false;
  for (const nome of [NOME, NOME + '.part']) {
    try {
      const fh = await root.getFileHandle(nome);
      const f = await fh.getFile(); achouArquivo = true;
      if (f.size !== pinos.q4Bytes) continue;
      const marcador = await lerMarcador(root);
      if (decidirHashHy({ arquivo: f, marcador, pinos }) ===
          'recusar-arquivo-alterado')
        throw new Error('Hy-MT3 arquivo alterado fora do pino — recusa executar, guardado intacto, ' + logOrigemTempoMarcador(marcador));
      if (decidirHashHy({ arquivo: f, marcador, pinos }) ===
          'conferir-pedacos-nativo') {
        post({ id, tipo: 'fase', fase: 'ja-baixado-conferindo-pedacos',
          texto: 'Tencent Hy-MT3 ja baixado — conferindo todos os pedacos com SHA nativo rapido, sem baixar de novo e sem pular byte. ' + logOrigemTempoMarcador(marcador) + '.' });
        const conf = await conferirManifestoPedacos(f, marcador.manifesto, {
          onProgresso: progressoComFreio(id, pinos, 'conferindo-pedacos') });
        if (conf.ok) {
          post({ id, tipo: 'fase', fase: 'ja-baixado-e-conferido',
            texto: 'Tencent Hy-MT3 ja baixado e conferido pedaco a pedaco (' + conf.pedacos + ' pedacos, todos os bytes) — sem baixar de novo.' });
          return f;
        }
        post({ id, tipo: 'fase', fase: 'hash-divergiu-baixar-de-novo',
          texto: 'Tencent Hy-MT3 cache divergiu (' + conf.texto + ') — nao executa assim, baixando de novo, guardado intacto.' });
        continue;
      }
      post({ id, tipo: 'fase', fase: 'ja-baixado-conferindo-hash',
        texto: 'Tencent Hy-MT3 ja baixado neste aparelho — conferindo SHA-256 pinado inteiro (primeira vez com manifesto), sem baixar de novo.' });
      const { hash, manifesto } = await conferirPinadoEMontarManifesto(f, {
        onProgresso: progressoComFreio(id, pinos, 'conferindo-hash') });
      if (hash === pinos.q4Sha256) {
        await gravarMarcador(root, f, pinos, manifesto); return f;
      }
      post({ id, tipo: 'fase', fase: 'hash-divergiu-baixar-de-novo',
        texto: 'Tencent Hy-MT3 cache com SHA-256 divergente — baixando de novo, guardado intacto.' });
    } catch (err) {
      if (/recusar-arquivo-alterado|arquivo alterado fora do pino/.test(
          String(err?.message || err))) throw err;
    }
  }
  if (!achouArquivo && marcadorPrevio)
    post({ id, tipo: 'fase', fase: 'eviction-miss',
      texto: 'Tencent Hy-MT3 cache OPFS eviction miss: marcador sem arquivo — baixando de novo uma vez. ' + logOrigemTempoMarcador(marcadorPrevio) + '.' });
  return null;
}
async function arquivoLocalConferido(id, pinos) {
  const root = await navigator.storage.getDirectory();
  const reusado = await cacheConferido(id, pinos, root);
  if (reusado) return reusado;
  const fh = await root.getFileHandle(NOME + '.part', { create: true });
  let parcial = 0;
  try { parcial = (await fh.getFile()).size || 0; } catch {}
  let ultimoPost = 0; const inicioDl = Date.now();
  await executarDownloadRetomavel({ fetchImpl: fetch, url: pinos.url,
    parcialBytes: parcial, totalBytes: pinos.q4Bytes,
    abrirEscrita: async plano => {
      const writable = await fh.createWritable(
        { keepExistingData: plano.manterExistente });
      if (plano.manterExistente && plano.inicio > 0)
        await writable.seek(plano.inicio);
      return writable;
    },
    onFase: f => post({ id, tipo: 'fase', fase: f.fase,
      texto: f.fase === 'download-retomado'
        ? 'Tencent Hy-MT3 download retomado do parcial guardado (' + f.inicio + ' bytes), sem baixar tudo de novo.'
        : f.fase === 'download-range-invalido'
        ? 'Tencent Hy-MT3 resposta 206 com faixa invalida (' + f.motivo + ') — nao anexa byte errado, recomecando nomeado, guardado intacto.'
        : 'Tencent Hy-MT3 servidor nao aceitou retomar o parcial — recomecando nomeado, guardado intacto.' }),
    onProgresso: baixados => {
      const agora = Date.now();
      if (agora - ultimoPost >= 250 || baixados >= pinos.q4Bytes) {
        ultimoPost = agora;
        post({ id, tipo: 'progresso', loaded: baixados,
          total: pinos.q4Bytes, decorridoMs: agora - inicioDl,
          fase: 'baixando' });
      }
    } });
  post({ id, tipo: 'fase', fase: 'conferindo-hash',
    texto: 'Tencent Hy-MT3 100% baixado — conferindo SHA-256 pinado inteiro e montando manifesto de pedacos, pagina livre, Parar visivel.' });
  const part = await fh.getFile();
  const { hash, manifesto } = await conferirPinadoEMontarManifesto(part, {
    onProgresso: progressoComFreio(id, pinos, 'conferindo-hash') });
  if (hash !== pinos.q4Sha256)
    throw new Error('SHA-256 Hy-MT3 divergiu do pino — arquivo nao executa, guardado intacto');
  // move() pode nao existir/falhar: .part conferido e cache valido
  // (cacheConferido aceita), nunca baixar de novo por isso.
  try { await fh.move(NOME); } catch {}
  let final = part;
  try { final = await (await root.getFileHandle(NOME)).getFile(); } catch {}
  if (final.size !== pinos.q4Bytes) final = part;
  await gravarMarcador(root, final, pinos, manifesto);
  post({ id, tipo: 'fase', fase: 'hash-conferido-carregando-motor',
    texto: 'Tencent Hy-MT3 SHA-256 conferido — carregando motor no Worker, pagina livre.' });
  return final;
}
self.onmessage = async e => {
  const { id, tipo, pinos, texto, lingua, glossario, nThreads, perfil } = e.data || {};
  try {
    if (tipo === 'interromper') {
      post({ id, tipo: 'fase', fase: 'interromper-hy',
        texto: 'Hy-MT3 interromper recebido — cliente encerra o Worker, guardado intacto.' });
      return;
    }
    if (tipo === 'descarregar') {
      try { await motor?.exit?.(); } catch {}
      motor = null;
      post({ id, tipo: 'pronto', estado: 'descarregado' });
      return;
    }
    if (tipo === 'carregar') {
      const arquivo = await arquivoLocalConferido(id, pinos);
      post({ id, tipo: 'fase', fase: 'carregando-motor',
        texto: 'Tencent Hy-MT3 carregando motor wllama no Worker — pagina livre, Parar visivel.' });
      const base = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@' + pinos.wllamaVersao + '/esm/';
      const mod = await import(base + 'index.js');
      motor = new mod.Wllama({ default: base + 'wasm/wllama.wasm' }, { parallelDownloads: 1 });
      const pf = perfil || {};
      post({ id, tipo: 'fase', fase: 'perfil-memoria-sem-barreira', texto: 'Tencent Hy-MT3 perfil de memoria sem barreira: n_ctx ' + (pf.nCtx || 1024) + ', KV ' + (pf.cacheTypeK || 'q8_0') + ' — carregando sem derrubar a aba.' });
      await motor.loadModel([arquivo], { ...(pf.nGpuLayers != null ? { n_gpu_layers: pf.nGpuLayers } : {}), n_ctx: pf.nCtx || 1024, n_batch: pf.nBatch || 64, n_ubatch: pf.nUbatch || 64, n_threads: nThreads || 1, cache_type_k: pf.cacheTypeK || 'q8_0', cache_type_v: pf.cacheTypeV || 'q8_0', warmup: false, n_parallel: 1, cont_batching: false });
      post({ id, tipo: 'pronto', nCtx: (perfil?.nCtx || 1024), nThreads: nThreads || 1, hashConferido: true });
      return;
    }
    if (tipo === 'traduzir') {
      if (!motor) throw new Error('Hy-MT3 ainda nao carregado neste aparelho');
      const r = await motor.createCompletion({
        prompt: promptOficialHyMt3(texto, { lingua: lingua || 'português brasileiro', glossario }),
        max_tokens: 512,
        temperature: 0.7, top_p: 0.6, top_k: 20, repeat_penalty: 1.05 });
      const out = r?.choices?.[0]?.text || r?.choices?.[0]?.message?.content || '';
      if (!out.trim()) throw new Error('Hy-MT3 devolveu traducao vazia');
      post({ id, tipo: 'traducao', texto: out });
      return;
    }
    throw new Error('pedido desconhecido Hy-MT3: ' + String(tipo || ''));
  } catch (err) { post({ id, tipo: 'erro', erro: String(err?.message || err) }); }
};
