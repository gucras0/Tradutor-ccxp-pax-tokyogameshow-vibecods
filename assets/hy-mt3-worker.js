// Hy-MT3 em Worker separado (v424 campo 09:31 travava pagina).
// Fluxo obrigatorio: preflight -> download pinado OPFS -> bytes
// exatos -> SHA-256 pinado -> arquivo local -> wllama loadModel.
// Nunca loadModelFromUrl direto sem conferir bytes/SHA.
let motor = null;
const post = m => self.postMessage(m);
async function sha256Hex(buf) {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function arquivoLocalConferido(id, pinos) {
  const root = await navigator.storage.getDirectory();
  const nome = 'hy-mt3-1.8b-q4_k_m.gguf';
  try {
    const fh = await root.getFileHandle(nome);
    const f = await fh.getFile();
    if (f.size === pinos.q4Bytes && await sha256Hex(await f.arrayBuffer()) === pinos.q4Sha256)
      return f;
  } catch {}
  const resp = await fetch(pinos.url);
  if (!resp.ok || !resp.body?.getReader)
    throw new Error('download Hy-MT3 falhou: HTTP ' + (resp.status || 'sem-resposta'));
  const fh = await root.getFileHandle(nome + '.part', { create: true });
  const writable = await fh.createWritable();
  const reader = resp.body.getReader(); let baixados = 0; const inicio = Date.now();
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    baixados += value.byteLength; await writable.write(value);
    post({ id, tipo: 'progresso', loaded: baixados, total: pinos.q4Bytes, decorridoMs: Date.now() - inicio });
  }
  await writable.close();
  if (baixados !== pinos.q4Bytes)
    throw new Error('download Hy-MT3 bytes divergem: ' + baixados + ' de ' + pinos.q4Bytes + ' — nao executa');
  const part = await fh.getFile();
  const hash = await sha256Hex(await part.arrayBuffer());
  if (hash !== pinos.q4Sha256)
    throw new Error('SHA-256 Hy-MT3 divergiu do pino — arquivo nao executa');
  try { await fh.move(nome); } catch {}
  const final = await (await root.getFileHandle(nome).catch(() => fh)).getFile();
  post({ id, tipo: 'progresso', loaded: baixados, total: pinos.q4Bytes, decorridoMs: Date.now() - inicio, hashConferido: true });
  return final;
}
self.onmessage = async e => {
  const { id, tipo, pinos, texto, lingua, glossario, nThreads } = e.data || {};
  try {
    if (tipo === 'carregar') {
      const arquivo = await arquivoLocalConferido(id, pinos);
      const base = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@' + pinos.wllamaVersao + '/esm/';
      const mod = await import(base + 'index.js');
      motor = new mod.Wllama({ default: base + 'wasm/wllama.wasm' }, { parallelDownloads: 3 });
      await motor.loadModel([arquivo], { n_ctx: pinos.nCtx, n_threads: nThreads || 1 });
      post({ id, tipo: 'pronto', nCtx: pinos.nCtx, nThreads: nThreads || 1, hashConferido: true });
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
