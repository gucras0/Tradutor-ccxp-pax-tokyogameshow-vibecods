// Hy-MT3 em Worker separado (v424 campo 09:31 travava pagina).
// Fluxo: cache OPFS conferido (reusa, nao baixa de novo) ->
// download pinado -> bytes exatos -> SHA-256 em fluxo -> arquivo
// local -> wllama loadModel. Nunca loadModelFromUrl direto.
// v425 campo 13:59: tela branca nos 100% e baixava toda vez.
// Causas: hash com arrayBuffer() inteiro de 1,35 GB estourava a
// aba; move() falhando em silencio deixava so .part e a proxima
// vez baixava tudo de novo. Agora hash em fluxo (memoria fixa),
// cache aceita final OU .part conferido, fases nomeadas na tela.
import { sha256ArquivoEmFluxo } from './sha256-incremental.js';
let motor = null;
const post = m => self.postMessage(m);
const NOME = 'hy-mt3-1.8b-q4_k_m.gguf';
async function cacheConferido(id, pinos, root) {
  for (const nome of [NOME, NOME + '.part']) {
    try {
      const fh = await root.getFileHandle(nome);
      const f = await fh.getFile();
      if (f.size !== pinos.q4Bytes) continue;
      post({ id, tipo: 'fase', fase: 'ja-baixado-conferindo-hash',
        texto: 'Tencent Hy-MT3 ja baixado neste aparelho — conferindo SHA-256 em fluxo, sem baixar de novo.' });
      const hash = await sha256ArquivoEmFluxo(f, {
        onProgresso: lidos => post({ id, tipo: 'progresso', loaded: lidos,
          total: pinos.q4Bytes, fase: 'conferindo-hash' }) });
      if (hash === pinos.q4Sha256) return f;
      post({ id, tipo: 'fase', fase: 'hash-divergiu-baixar-de-novo',
        texto: 'Tencent Hy-MT3 cache com SHA-256 divergente — baixando de novo, guardado intacto.' });
    } catch {}
  }
  return null;
}
async function arquivoLocalConferido(id, pinos) {
  const root = await navigator.storage.getDirectory();
  const reusado = await cacheConferido(id, pinos, root);
  if (reusado) return reusado;
  const resp = await fetch(pinos.url);
  if (!resp.ok || !resp.body?.getReader)
    throw new Error('download Hy-MT3 falhou: HTTP ' + (resp.status || 'sem-resposta'));
  const fh = await root.getFileHandle(NOME + '.part', { create: true });
  const writable = await fh.createWritable();
  const reader = resp.body.getReader(); let baixados = 0; const inicio = Date.now();
  let ultimoPost = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    baixados += value.byteLength; await writable.write(value);
    const agora = Date.now();
    if (agora - ultimoPost >= 250 || baixados >= pinos.q4Bytes) {
      ultimoPost = agora;
      post({ id, tipo: 'progresso', loaded: baixados, total: pinos.q4Bytes,
        decorridoMs: agora - inicio, fase: 'baixando' });
    }
  }
  await writable.close();
  if (baixados !== pinos.q4Bytes)
    throw new Error('download Hy-MT3 bytes divergem: ' + baixados + ' de ' + pinos.q4Bytes + ' — nao executa');
  post({ id, tipo: 'fase', fase: 'conferindo-hash',
    texto: 'Tencent Hy-MT3 100% baixado — conferindo SHA-256 em fluxo, pagina livre, Parar visivel.' });
  const part = await fh.getFile();
  const hash = await sha256ArquivoEmFluxo(part, {
    onProgresso: lidos => post({ id, tipo: 'progresso', loaded: lidos,
      total: pinos.q4Bytes, fase: 'conferindo-hash' }) });
  if (hash !== pinos.q4Sha256)
    throw new Error('SHA-256 Hy-MT3 divergiu do pino — arquivo nao executa, guardado intacto');
  // move() pode nao existir/falhar: .part conferido e cache valido
  // (cacheConferido aceita), nunca baixar de novo por isso.
  try { await fh.move(NOME); } catch {}
  let final = part;
  try { final = await (await root.getFileHandle(NOME)).getFile(); } catch {}
  if (final.size !== pinos.q4Bytes) final = part;
  post({ id, tipo: 'fase', fase: 'hash-conferido-carregando-motor',
    texto: 'Tencent Hy-MT3 SHA-256 conferido — carregando motor no Worker, pagina livre.' });
  return final;
}
self.onmessage = async e => {
  const { id, tipo, pinos, texto, lingua, glossario, nThreads, perfil } = e.data || {};
  try {
    if (tipo === 'carregar') {
      const arquivo = await arquivoLocalConferido(id, pinos);
      post({ id, tipo: 'fase', fase: 'carregando-motor',
        texto: 'Tencent Hy-MT3 carregando motor wllama no Worker — pagina livre, Parar visivel.' });
      const base = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@' + pinos.wllamaVersao + '/esm/';
      const mod = await import(base + 'index.js');
      motor = new mod.Wllama({ default: base + 'wasm/wllama.wasm' }, { parallelDownloads: 3 });
      const pf = perfil || {};
      post({ id, tipo: 'fase', fase: 'barreira-memoria', texto: 'Tencent Hy-MT3 barreira de memoria: n_ctx ' + (pf.nCtx || 1024) + ', KV ' + (pf.cacheTypeK || 'q8_0') + ' — carregando sem derrubar a aba.' });
      await motor.loadModel([arquivo], { n_ctx: pf.nCtx || 1024, n_batch: pf.nBatch || 64, n_ubatch: pf.nUbatch || 64, n_threads: nThreads || 1, cache_type_k: pf.cacheTypeK || 'q8_0', cache_type_v: pf.cacheTypeV || 'q8_0', warmup: false, n_parallel: 1, cont_batching: false });
      post({ id, tipo: 'pronto', nCtx: (perfil?.nCtx || 1024), nThreads: nThreads || 1, hashConferido: true });
      return;
    }
    if (tipo === 'traduzir') {
      if (!motor) throw new Error('Hy-MT3 ainda nao carregado neste aparelho');
      const termos = glossario ? '\nTerminology:\n' + glossario : '';
      const r = await motor.createChatCompletion({
        messages: [{ role: 'user', content: 'Translate the following text to ' + (lingua || 'português brasileiro') + ', only output the translated result.' + termos + '\n\n' + texto }],
        temperature: 0.7, top_p: 0.6, top_k: 20, repeat_penalty: 1.05 });
      const out = r?.choices?.[0]?.message?.content || '';
      if (!out.trim()) throw new Error('Hy-MT3 devolveu traducao vazia');
      post({ id, tipo: 'traducao', texto: out });
      return;
    }
    throw new Error('pedido desconhecido Hy-MT3: ' + String(tipo || ''));
  } catch (err) { post({ id, tipo: 'erro', erro: String(err?.message || err) }); }
};
