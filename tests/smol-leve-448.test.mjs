import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { baixarEProvarSmolLeve } from '../assets/modelo-local.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Gustavo nao conseguiu modelo local: botao escondido em Mais
// opcoes, estado sempre "nao baixou", sem prova de quem trabalhou.
// Agora: botao claro na tela, baixar+usar, prova curta leve.
const index = readFileSync('index.html', 'utf8');
const posLocal = index.indexOf('id="modelo-local-ui"');
const posTraduzir = index.indexOf('id="traduzir"');
const posMais = index.indexOf('id="mais-opcoes"');
ok(posLocal > 0 && posMais > 0 && posLocal > posMais,
  'modelo local em Mais opcoes (interface simples v1.2.19, decisao Gustavo)');
// baixar + prova curta nomeia quem trabalhou
let carregou = null, gerou = null;
const cliente = { modeloCarregado: null,
  carregar: async (m, { onProgress } = {}) => { carregou = m.id;
    onProgress?.({ percentual: 0.5, texto: 'metade' });
    cliente.modeloCarregado = m; return m; },
  gerar: async (opts) => { gerou = opts; return 'Ola, tudo bem?'; } };
const estados = [];
const r = await baixarEProvarSmolLeve({ cliente,
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }),
  onEstado: t => estados.push(t) });
ok(carregou === 'smollm2-135m-instruct', 'baixa Smol leve 135M primeiro');
ok(r.estado === 'pronto' && r.provaTexto.includes('Ola'), 'prova curta traduz');
ok(r.quemTrabalhou.some(q => q.includes('local-llm-webgpu/smollm2-135m-instruct')),
  'quem trabalhou nomeado: local, nao nuvem');
ok(gerou.maxTokens <= 64, 'prova leve, poucos tokens, sem esquentar');
ok(estados.length >= 2, 'estado visivel durante baixar/provar');
// sem confirmar tamanho: nada baixa
let baixou2 = false;
const r2 = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: null, carregar: async () => { baixou2 = true; } },
  confirmFn: () => false, detectarGpu: async () => ({ ok: true }) });
ok(r2.estado === 'cancelado' && !baixou2, 'sem confirmar, nada baixa');
// sem WebGPU: reserva CPU/WASM entra (v449); aqui sem Worker, erro nomeado
let baixou3 = false;
const err = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: null, carregar: async () => { baixou3 = true; } },
  confirmFn: () => true,
  detectarGpu: async () => ({ ok: false, motivo: 'sem WebGPU neste navegador' }) })
  .then(() => null, e => e);
ok(err && /CPU\/WASM/.test(err.message) && !baixou3, 'sem WebGPU tenta CPU/WASM, erro nomeado');
// ja carregado: nao baixa de novo, so prova
const r4 = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: { id: 'smollm2-135m-instruct' },
    carregar: async () => { throw new Error('nao devia baixar'); },
    gerar: async () => 'Ola' },
  confirmFn: () => { throw new Error('nao devia confirmar'); },
  detectarGpu: async () => ({ ok: true }) });
ok(r4.estado === 'pronto', 'ja carregado prova sem baixar de novo');
console.log(`smol-leve-448 ${n}/${n}`);
