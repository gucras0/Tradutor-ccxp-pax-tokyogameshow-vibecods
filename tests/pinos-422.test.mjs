import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HY_MT3_PINOS, planoHyMt3Wllama, baixarHyMt3Real, listaModelosDisponiveis, carregarMotorHyMt3Wllama, promptOficialHyMt3, MODELOS_LOCAIS } from '../assets/modelo-local.js';

test('pinos Hy-MT3 wllama exatos Madame', () => {
  assert.equal(HY_MT3_PINOS.repo, 'tencent/Hy-MT3-1.8B-GGUF');
  assert.equal(HY_MT3_PINOS.revision, '02969629feae5b30a9c084179517a5de188f8862');
  assert.equal(HY_MT3_PINOS.q4Bytes, 1348432160);
  assert.equal(HY_MT3_PINOS.q4Sha256, 'bae6e591103654ff43ef0de7d1492f6e6df1f955505f6bb2cc52e86fc399a942');
  assert.equal(HY_MT3_PINOS.q8Bytes, 1908528448);
  assert.equal(HY_MT3_PINOS.wllamaVersao, '4.1.0');
  assert.equal(HY_MT3_PINOS.wllamaLicenca, 'MIT');
  assert.equal(HY_MT3_PINOS.nCtx, 8192);
  // v485/v486: prompt manual estilo Tencent via createCompletion
  // (model card NAO LIDO, sem afirmar oficial), sem o
  // template chat hunyuan-dense embutido no GGUF.
  assert.match(HY_MT3_PINOS.template, /prompt manual estilo Tencent.*createCompletion/);
  assert.match(HY_MT3_PINOS.template, /NAO LIDO/);
  const worker = readFileSync(new URL('../assets/hy-mt3-worker.js', import.meta.url), 'utf8');
  assert.match(worker, /createCompletion\(/);
  assert.doesNotMatch(worker, /createChatCompletion\(/);
  assert.match(HY_MT3_PINOS.url, /02969629feae5b30a9c084179517a5de188f8862/);
  const p = planoHyMt3Wllama({ baixados: 674216080, decorridoMs: 65000 });
  assert.equal(p.percentil, 50); assert.equal(p.timer, '1min05s');
  assert.equal(p.nCtx, 8192); assert.match(p.texto, /50%/);
  assert.match(listaModelosDisponiveis()[0], /1348432160 bytes/);
  const credits = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8');
  assert.match(credits, /wllama.*MIT.*Xuan Son NGUYEN/);
});

test('download real stream timer barra bytes conferidos', async () => {
  const chunks = [new Uint8Array(4), new Uint8Array(6)];
  let i = 0; const pintas = [];
  const fetchImpl = async url => { assert.equal(url, HY_MT3_PINOS.url);
    return { ok: true, body: { getReader: () => ({ read: async () =>
      i < chunks.length ? { done: false, value: chunks[i++] } : { done: true } }) } }; };
  const r = await baixarHyMt3Real({ pinta: t => pintas.push(t), fetchImpl,
    totalEsperado: 10, agora: (() => { let t = 0; return () => (t += 1000); })() });
  assert.equal(r.baixados, 10); assert.equal(r.estado, 'pronto-conferir-hash');
  assert.match(pintas.join(' '), /40%/); assert.match(pintas.join(' '), /100%/);
  assert.match(pintas.join(' '), /timer/);
});

test('motor wllama em Worker separado progress n_ctx scheduler', async () => {
  const pintas = []; let msg = null;
  class FakeWorker { postMessage(m) { msg = m;
      this.onmessage({ data: { id: m.id, tipo: 'progresso', loaded: 674216080, total: 1348432160, decorridoMs: 1000 } });
      this.onmessage({ data: { id: m.id, tipo: 'pronto', nCtx: 8192, nThreads: m.nThreads } }); }
    terminate() {} }
  const r = await carregarMotorHyMt3Wllama({ pinta: t => pintas.push(t),
    WorkerImpl: FakeWorker, crossOriginIsolated: false, hardwareConcurrency: 8 });
  assert.equal(msg.tipo, 'carregar'); assert.equal(msg.pinos.nCtx, 8192);
  assert.equal(msg.nThreads, 1); assert.match(msg.pinos.url, /02969629/);
  assert.match(pintas.join(' '), /50%/); assert.match(pintas.join(' '), /Worker separado/);
  assert.equal(r.estado, 'rodando'); assert.equal(r.hashPinado, HY_MT3_PINOS.q4Sha256);
});

test('prompt oficial Terminology e parteLocal catalogo', () => {
  assert.match(promptOficialHyMt3('こんにちは', { glossario: 'シュリ = Shuri' }),
    /only output the translated result/);
  assert.match(promptOficialHyMt3('x', { glossario: 'a = b' }), /Reference the following translations:/); // v485 formato oficial Tencent
  assert.equal(MODELOS_LOCAIS.find(m=>m.id==='hy-mt3-1.8b-q4').id, 'hy-mt3-1.8b-q4');
  assert.equal(MODELOS_LOCAIS.find(m=>m.id==='hy-mt3-1.8b-q4').contexto, 8192);
  const src = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
  assert.match(src, /traduzirParteLocalHyMt3/);
  assert.match(src, /SHA-256 Hy-MT3 divergiu/);
  assert.match(src, /hy-mt3-1.8b-q4.*carregarMotorHyMt3Wllama/s);
});

test('swarm mission control sanitizado musica sempre', () => {
  const html = readFileSync(new URL('../swarm.html', import.meta.url), 'utf8');
  assert.match(html, /Swarm Mission Control/); assert.match(html, /sete vozes/);
  assert.match(html, /Música sempre/); assert.match(html, /v1.1.486/);
  assert.doesNotMatch(html, /sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}/);
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /swarm\.html/);
});
