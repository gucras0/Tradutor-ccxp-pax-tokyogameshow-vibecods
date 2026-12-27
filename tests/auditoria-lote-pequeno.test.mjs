// Campo v1.2.57: um lote lento desligava o Qwen para o capítulo inteiro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js?v=1.2.130';

const falas = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const montar = lote => {
  const chamadas = [];
  const motor = { id: 'q', confirmado: true, carregar: async () => {},
    descarregar: async () => {}, cancelar() {},
    traduzirLote: (textos, o) => { chamadas.push({ textos, contextos: o.contextos });
      return lote(textos, chamadas.length); } };
  return { chamadas, seq: criarSequenciaMotores({ motores: [motor], descansoMs: 0 }) };
};
const ok = textos => Promise.resolve({ textos: textos.map(t => t.toUpperCase()) });

test('lote vai em grupos de 3, com o contexto de cada fala', async () => {
  const { seq, chamadas } = montar(ok);
  const r = await seq.traduzirLote(falas, { contextos: falas.map((_, i) => i) });
  assert.deepEqual(chamadas.map(c => c.textos.length), [3, 3, 1]);
  assert.deepEqual(chamadas[1].contextos, [3, 4, 5]);
  assert.deepEqual(r.textos, ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
});
test('cada grupo tem seu próprio tempo', async () => {
  const { seq } = montar(t => new Promise(f => setTimeout(() => f(ok(t)), 60)));
  const r = await seq.traduzirLote(falas, { timeoutMs: 150 });
  assert.equal(r.textos.filter(Boolean).length, 7);
});
test('grupo que trava não apaga o que já saiu e o erro fica gravado', async () => {
  const { seq } = montar((t, n) => n === 2 ? new Promise(() => {}) : ok(t));
  const r = await seq.traduzirLote(falas, { timeoutMs: 50 });
  assert.deepEqual(r.textos, ['A', 'B', 'C', '', '', '', '']);
  const e = seq.estado();
  assert.equal(e.fallbacks[0].motivo, 'timeout-lote-motor-local');
  assert.deepEqual(e.lotes.map(l => [l.falas, l.ok]), [[3, true], [3, false]]);
  assert.ok(e.lotes[1].ms >= 40);
});
test('chave que aparecer num erro continua escondida', async () => {
  const { seq } = montar(() => Promise.reject(new Error('falhou AbCd1234EfGh5678IjKl9012MnOp')));
  await seq.traduzirLote(['a']);
  assert.equal(seq.estado().fallbacks[0].motivo, 'falhou [removido]');
});
