import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { baixarEProvarModeloEscolhido } from '../assets/modelo-local.js';

test('#174/#175 trava cobre todos controles de motor durante rodada', () => {
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  for (const id of ['modelo-local-baixar','modelo-local-baixar-avancado','modelo-local-prova','modelo-local-botao','modelo-local','modelo-local-escolhido','modelo-local-avancado','modelo-local-benchmark','modelo-local-apagar','tencent-hy-mt3-botao'])
    assert.ok(basico.includes("'" + id + "'"), id);
});

test('Smol360 mapAsync vira fallback nomeado, nao erro cru', async () => {
  const cliente = { modeloCarregado: null, terminar() {},
    async carregar() { throw new Error("Failed to execute 'mapAsync' on 'GPUBuffer': A valid external Instance reference no longer exists."); } };
  const r = await baixarEProvarModeloEscolhido({ modeloId: 'smollm2-360m',
    cliente, clienteOutro: { terminar() {} }, confirmFn: () => true,
    detectarGpu: async () => ({ ok: true }), onEstado: () => {} });
  assert.match(r.estado, /fallback-cpu-reserva/);
  assert.equal(r.fallback, 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes');
  assert.deepEqual(r.quemTrabalhou, []);
});
