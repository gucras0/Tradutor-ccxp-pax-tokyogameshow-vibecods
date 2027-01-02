// Regressões da auditoria de 24/12: saída do Qwen e revisão da cascata.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../assets/modelo-local.js?v=1.2.174';
import * as C from '../assets/nllb-qwen-cascata.js?v=1.2.174';

const pedidos = [];
class Falso {
  postMessage(m) { queueMicrotask(() => {
    if (m.tipo === 'carregar') return this.onmessage({ data: { id: m.id, tipo: 'pronto' } });
    pedidos.push(m);
    this.onmessage({ data: { id: m.id, tipo: 'traducao', texto: 'Привет, мир', motorMs: 1 } });
  }); }
  terminate() {}
}
after(() => M.pararQwenGguf('fim do teste'));

test('prompt pronto da cascata não é trocado por um retry em português', async () => {
  const out = await M.traduzirQwenGguf('こんにちは', { promptPronto: 'revise to ru', WorkerImpl: Falso });
  assert.equal(out, 'Привет, мир');
  assert.equal(pedidos.length, 1);
});
test('destino não latino e destino por código são aceitos', () => {
  assert.equal(M.saidaQwenValida('Привет, мир', 'こんにちは', 'ru'), true);
  assert.equal(M.saidaQwenValida('こんにちは', 'hello', 'ja'), true);
  assert.equal(M.saidaQwenValida('안녕하세요', 'hello', 'ko'), true);
  assert.equal(M.saidaQwenValida('こんにちは', 'こんにちは。', 'pt'), false);
});
test('raciocínio cortado e /no_think nunca viram tradução', () => {
  assert.equal(M.limparSaidaQwenGguf('<think>okay the user wants'), '');
  assert.equal(M.limparSaidaQwenGguf('Olá /no_think'), 'Olá');
});
test('revisão pode corrigir número errado do rascunho', () => {
  assert.equal(C.validarRevisao('Custa 100 moedas', '100枚', 'Custa 1000 moedas', 'pt').ok, true);
});
test('número trocado não passa por ser pedaço de outro', () => {
  assert.equal(C.validarRevisao('Nível 10', 'Level 1', 'Nível 1', 'pt').ok, false);
});
test('número escrito só no rascunho continua exigido se a fonte não tem dígito', () => {
  assert.equal(C.validarRevisao('Três moedas', '三枚', '3 moedas', 'pt').ok, false);
});
test('rascunho vazio cai na Qwen sozinha, sem devolver texto vazio', async () => {
  const r = await C.cascataNllbQwen({ fonte: 'あ'.repeat(20), rascunhar: async () => '',
    revisar: async () => 'Uma frase longa e correta. '.repeat(6) });
  assert.notEqual(r.texto, '');
  assert.equal(r.quemTrabalhou, 'qwen06-sozinha-fallback-nllb-falhou');
});
test('o worker usa o nome de campo que existe nos pinos', () => {
  const w = readFileSync(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
  assert.doesNotMatch(w, /quemTrabhou/);
});
