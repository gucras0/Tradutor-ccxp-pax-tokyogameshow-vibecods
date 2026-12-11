import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PROMPT_LOCAL_MAX_CHARS, MAX_TOKENS_LOCAL, promptLocal, promptTraducaoLocal,
  fatiarParaModeloLocal, traduzirComModeloLocal, criarClienteModeloLocal,
  ligarApagarCacheLocal, clienteModeloLocalCompartilhado,
} from '../assets/modelo-local.js';

// Envelope igual ao da Sala: prompt 4500, resposta 400.
assert.equal(PROMPT_LOCAL_MAX_CHARS, 4500);
assert.equal(MAX_TOKENS_LOCAL, 400);
assert.ok(promptLocal('x'.repeat(9000)).length < 5200);

// Fatiar nunca passa do teto, nem sem separador.
assert.ok(fatiarParaModeloLocal('a'.repeat(5000), 100).every(p => p.length <= 100));
assert.ok(fatiarParaModeloLocal('palavra '.repeat(1000)).every(p => p.length <= 2200));

// Glossário cabe no envelope: prompt de tradução inteiro <= 4500.
const glossario = Array.from({ length: 40 }, (_, i) => ({
  original: 'TermoOriginalMuitoLongo' + i, translation: 'TraducaoBemLongaDoTermo' + i,
}));
const prompt = promptTraducaoLocal('a'.repeat(2200), { language: 'português brasileiro', glossary: glossario });
assert.ok(prompt.length <= PROMPT_LOCAL_MAX_CHARS, 'prompt tradução ' + prompt.length);
assert.match(prompt, /TermoOriginalMuitoLongo0 = TraducaoBemLongaDoTermo0/);

// gerar repassa onProgress e corta maxTokens em 400.
class FakeWorker {
  static ultimo = null;
  constructor() { this.posted = []; FakeWorker.ultimo = this; }
  postMessage(msg) {
    this.posted.push(msg);
    if (msg.tipo === 'carregar')
      queueMicrotask(() => this.onmessage?.({ data: { id: msg.id, tipo: 'ok', texto: 'carregada' } }));
    if (msg.tipo === 'gerar') queueMicrotask(() => {
      this.onmessage?.({ data: { id: msg.id, tipo: 'progresso', fase: 'prefill', texto: '', progresso: null, chars: 0, pedacos: 0, decorridoMs: 2000, primeiroTokenMs: null } });
      this.onmessage?.({ data: { id: msg.id, tipo: 'progresso', fase: 'gerando', texto: '', progresso: null, chars: 2, pedacos: 1, decorridoMs: 3000, primeiroTokenMs: 3000 } });
      this.onmessage?.({ data: { id: msg.id, tipo: 'ok', texto: 'ok', uso: null } });
    });
  }
  terminate() {}
}
const c = criarClienteModeloLocal({ WorkerImpl: FakeWorker, watchdogAbortMs: 0 });
await c.carregar({ id: 'smollm2-360m' });
const fases = [];
await c.gerar({ prompt: 'a', maxTokens: 9999, onProgress: p => fases.push(p.fase) });
assert.equal(FakeWorker.ultimo.posted.find(m => m.tipo === 'gerar').maxTokens, 400);
assert.deepEqual(fases, ['prefill', 'gerando']);

// traduzir repassa progresso com parte/total e pede 400.
const pedidos = [];
const fake = { gerar: async (o) => { pedidos.push(o); o.onProgress?.({ fase: 'gerando' }); return 'Olá'; } };
let prog = null;
assert.equal(await traduzirComModeloLocal(fake, 'Hello', { onProgress: p => { prog = p; } }), 'Olá');
assert.equal(pedidos[0].maxTokens, 400);
assert.equal(prog.parte, 1); assert.equal(prog.totalPartes, 1);

// Apagar cache usa o MESMO cliente passado (não cria worker novo).
let apagou = null, ouvinte = null;
const $ = (id) => id === 'modelo-local-apagar'
  ? { addEventListener: (ev, fn) => { ouvinte = fn; } }
  : { value: 'smollm2-360m' };
ligarApagarCacheLocal({ $, say: () => {}, confirmFn: () => true,
  cliente: { apagarCache: async (id) => { apagou = id; } } });
await ouvinte();
assert.equal(apagou, 'smollm2-360m');
// Cliente compartilhado é singleton.
assert.equal(clienteModeloLocalCompartilhado(), clienteModeloLocalCompartilhado());

// Worker do Tradutor: streaming + heartbeat de prefill + teto 400.
const worker = readFileSync(new URL('../assets/modelo-local-worker.js', import.meta.url), 'utf8');
assert.match(worker, /stream: true/);
assert.match(worker, /fase: 'prefill'/);
assert.match(worker, /Math\.min\(400/);
assert.doesNotMatch(worker, /Math\.min\(1200/);
console.log('modelo-local-envelope-11180 ok');
