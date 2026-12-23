import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = new URL('../', import.meta.url).pathname;
const page = readFileSync(base + 'tux-math.html', 'utf8');
// Credito Projet Afrikalan, AGPLv3, fonte correspondente
assert.match(page, /Projet Afrikalan|Projeto Afrikalan/);
assert.match(page, /AGPL-3\.0|AGPL v3/);
assert.match(page, /gitlab\.com\/Afrikalan\/tuxmath-js/);
assert.match(page, /github\.com\/gucras0\/Tradutor/);
assert.match(page, /id="modo"/); assert.match(page, /id="tema"/);
assert.match(page, /Bluetooth de seis botões/); assert.match(page, /Música sempre/);
const tux = await import('../assets/tux-math.js');
assert.ok(tux.MODOS_TUX.includes('divisao'));
assert.ok(tux.MODOS_TUX.includes('relativos'));
const div = tux.novaConta(() => 0.5, 3, 'divisao');
assert.equal(div.a % div.b, 0); assert.equal(div.resposta, div.a / div.b);
const tres = tux.novaConta(() => 0.5, 5, 'soma');
assert.match(tres.texto, /\+.*\+/);
assert.equal(tux.nivelAutomatico(1, 5, 0), 2);
assert.equal(tux.nivelAutomatico(3, 0, 5), 2);
assert.equal(tux.penalidadeErros(3), true);
// Qwen sem adaptador: nao confirma, nao baixa, fallback nomeado
const mod = await import('../assets/modelo-local.js');
let confirmou = 0, carregou = 0, estados = [];
const r = await mod.baixarEProvarModeloEscolhido({
  modeloId: 'qwen3.5-2b',
  cliente: { modeloCarregado: null, async carregar() { carregou++; },
    async gerar() { return 'x'; }, terminar() {} },
  confirmFn: () => { confirmou++; return true; },
  detectarGpu: async () => ({ ok: false, adapter: 'nulo',
    motivo: 'WebGPU existe, mas nenhum adaptador de GPU respondeu' }),
  onEstado: t => estados.push(t) });
assert.equal(confirmou, 0); assert.equal(carregou, 0);
assert.equal(r.estado, 'sem-webgpu-fallback-cpu-wasm');
assert.deepEqual(r.quemTrabalhou, []);
assert.match(estados.join(' '), /nenhum adaptador/);
assert.match(estados.join(' '), /CPU\/WASM/);
assert.match(estados.join(' '), /nada baixou|baixados 0/);
console.log('tux-afrikalan-qwen-123 ok');
