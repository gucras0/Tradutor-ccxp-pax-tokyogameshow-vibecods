import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
const mod = await import('../assets/modelo-local.js');
// Campo 1.2.4: Qwen travou de novo. Carregar sem progresso nao pode
// travar para sempre: watchdog nomeado, worker terminado, fallback
// cpu-reserva-moto-g15, quem trabalhou ninguem, medicoes no retorno.
let terminado = 0; const estados = [];
const clienteTravado = { modeloCarregado: null,
  carregar() { return new Promise(() => {}); },
  async gerar() { return 'oi'; },
  terminar() { terminado++; this.modeloCarregado = null; } };
const r = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b', cliente: clienteTravado, clienteOutro: { terminar() {} },
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }),
  semProgressoMs: 60, provaMs: 60,
  onEstado: t => estados.push(t) });
assert.equal(r.estado, 'qwen-travou-sem-progresso-fallback-cpu-reserva');
assert.equal(r.fallback, 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes');
assert.deepEqual(r.quemTrabalhou, []);
assert.equal(terminado, 1);
assert.equal(typeof r.medicoes.motorMs, 'number');
assert.equal(r.medicoes.estado, r.estado);
assert.match(estados.join(' '), /cpu-reserva-moto-g15/);
assert.match(estados.join(' '), /guardado intacto/);
// Prova curta travada tambem tem teto nomeado.
let terminado2 = 0;
const clienteProvaTravada = { modeloCarregado: null,
  async carregar(m) { this.modeloCarregado = m; },
  gerar() { return new Promise(() => {}); },
  terminar() { terminado2++; this.modeloCarregado = null; } };
const r2 = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b', cliente: clienteProvaTravada,
  clienteOutro: { terminar() {} },
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }),
  semProgressoMs: 5000, provaMs: 60 });
assert.equal(r2.estado, 'qwen-travou-na-prova-fallback-cpu-reserva');
assert.equal(terminado2, 1);
assert.deepEqual(r2.quemTrabalhou, []);
// UI: estado que nao e pronto nao marca motor ligado nem barra 100.
assert.match(src, /r\.estado !== 'pronto'/);
console.log('qwen-travou-125 ok');
// Print 17:12: Qwen exit1, baixados 0, quem trabalhou nao foi Smol,
// visao pagina 5/30 18%. Exit1 tambem cai no fallback nomeado com
// medicoes, sem fingir que Smol trabalhou.
let terminado3 = 0; const estados3 = [];
const clienteExit1 = { modeloCarregado: null,
  async carregar() { throw new Error('exit1: nenhum adaptador GPU'); },
  async gerar() { return 'oi'; },
  terminar() { terminado3++; } };
const r3 = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b', cliente: clienteExit1,
  clienteOutro: { terminar() {} },
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }),
  onEstado: t => estados3.push(t) });
assert.equal(r3.estado, 'qwen-exit1-fallback-cpu-reserva');
assert.equal(r3.fallback, 'cpu-reserva-moto-g15-smol-cpu-wasm-mais-opcoes');
assert.deepEqual(r3.quemTrabalhou, []);
assert.equal(r3.medicoes.baixadosMB, 0);
assert.match(estados3.join(' '), /baixados 0/);
assert.match(estados3.join(' '), /quem trabalhou nao foi o Smol/i);
console.log('qwen-exit1-125 ok');
