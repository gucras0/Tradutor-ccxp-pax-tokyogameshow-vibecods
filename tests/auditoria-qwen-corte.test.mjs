// Resposta do Qwen cortada no limite de tokens nunca vira tradução pronta.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../assets/modelo-local.js?v=1.2.165';

const linhas = m => (m.mensagens[1].content.match(/^\[\d+\]/gm) || []).length;
class Falso {
  postMessage(m) { queueMicrotask(() => {
    if (m.tipo === 'carregar') return this.onmessage({ data: { id: m.id, tipo: 'pronto' } });
    // Lote com mais de uma fala estoura o limite; uma fala cabe.
    if (linhas(m) > 1) return this.onmessage({ data: { id: m.id, tipo: 'erro', erro: 'saida-cortada: teto de tokens' } });
    this.onmessage({ data: { id: m.id, tipo: 'traducao', texto: '1: Olá', motorMs: 1 } });
  }); }
  terminate() {}
}
after(() => M.pararQwenGguf('fim do teste'));

test('o worker recusa finish_reason length', () => {
  const w = readFileSync(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
  assert.match(w, /finish_reason === 'length'/);
  assert.match(w, /saida-cortada/);
});
test('lote cortado é repartido até caber, sem perder fala', async () => {
  const r = await M.traduzirQwenGgufBatch(['おはよう', 'こんにちは', 'こんばんは'], { WorkerImpl: Falso });
  assert.deepEqual(r.textos, ['Olá', 'Olá', 'Olá']);
});
