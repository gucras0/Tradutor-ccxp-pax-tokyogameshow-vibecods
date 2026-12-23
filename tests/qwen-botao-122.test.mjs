import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
const mod = await import('../assets/modelo-local.js');
// Botao nomeia o modelo escolhido (print 14:14: Qwen selecionada, botao Smol)
assert.equal(typeof mod.rotuloBotaoBaixarModelo, 'function');
assert.match(mod.rotuloBotaoBaixarModelo('qwen3.5-2b'), /Qwen3\.5 2B/);
assert.match(mod.rotuloBotaoBaixarModelo('qwen3.5-2b'), /1235 MB/);
assert.doesNotMatch(mod.rotuloBotaoBaixarModelo('qwen3.5-2b'), /Smol/);
assert.match(mod.rotuloBotaoBaixarModelo('smollm2-135m-instruct'), /SmolLM2 135M/);
// Confirmar tamanho: sem confirmar, nada baixa/carrega
let carregou = 0;
const clienteFake = { modeloCarregado: null,
  async carregar() { carregou++; },
  async gerar() { return 'oi'; }, terminar() {} };
const cancelado = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b', cliente: clienteFake,
  confirmFn: (t) => { assert.match(t, /Qwen3\.5 2B/); assert.match(t, /1235 MB/);
    assert.match(t, /um modelo por vez/i); return false; },
  detectarGpu: async () => ({ ok: true }) });
assert.equal(cancelado.estado, 'cancelado');
assert.equal(carregou, 0);
// Confirmado: carrega a Qwen escolhida, um ou outro (outro descarregado)
let outroTerminado = 0;
const outroFake = { modeloCarregado: { id: 'smollm2-135m-instruct' },
  terminar() { outroTerminado++; this.modeloCarregado = null; } };
const clienteQwen = { modeloCarregado: null,
  async carregar(m) { this.modeloCarregado = m; carregou++; },
  async gerar() { return 'ola'; }, terminar() {} };
const pronto = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b', cliente: clienteQwen, clienteOutro: outroFake,
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }) });
assert.equal(pronto.estado, 'pronto');
assert.equal(pronto.modeloId, 'qwen3.5-2b');
assert.equal(clienteQwen.modeloCarregado.id, 'qwen3.5-2b');
assert.equal(outroTerminado, 1);
// UI: clique usa o selecionado, nao forca Smol nem reseta o menu
assert.doesNotMatch(src, /modelo-local-baixar'\)\?\.addEventListener\('click'[\s\S]{0,400}modeloLocalPorId\('smollm2-135m-instruct'\)/);
assert.match(src, /rotuloBotaoBaixarModelo\(sel\?\.value\)/);
// Menu principal so Qwen leve 0.8B (1.2.6); Smol/2B avancado
assert.match(src, /MODELO_PRINCIPAL_ID = 'qwen3-0\.6b-gguf'/);
assert.match(src, /filter\(m => m\.id === MODELO_PRINCIPAL_ID\)/);
assert.match(src, /Mais opções: Qwen 0.8B avançado, Smol e Qwen 2B avançado/);
assert.match(src, /modelo-local-avancado/);
console.log('qwen-botao ok');
