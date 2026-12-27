// O Qwen carrega uma vez e fica residente; não recarrega a cada fala.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../assets/modelo-local.js?v=1.2.121';

const tipos = [];
class Falso {
  postMessage(m) { queueMicrotask(() => {
    tipos.push(m.tipo);
    // Como o worker real: toda resposta leva o id do pedido.
    const r = m.tipo === 'carregar' ? { tipo: 'pronto' }
      : m.tipo === 'descarregar' ? { tipo: 'pronto', estado: 'descarregado' }
      : { tipo: 'traducao', texto: 'Olá', motorMs: 1 };
    this.onmessage({ data: { id: m.id, ...r } });
  }); }
  terminate() {}
}
after(() => M.pararQwenGguf('fim do teste'));

test('duas traduções seguidas carregam o modelo uma vez só', async () => {
  await M.traduzirQwenGguf('おはよう', { WorkerImpl: Falso });
  await M.traduzirQwenGguf('こんばんは', { WorkerImpl: Falso });
  assert.deepEqual(tipos, ['carregar', 'traduzir', 'traduzir']);
  assert.equal(M.qwenGgufPronto('qwen3-0.6b-gguf'), true);
});
