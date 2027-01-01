import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarMedicaoMotorG15, decidirMotorG15 } from '../assets/gpu-estado.js';
import { medirGanhoGpu } from '../assets/ganho-gpu.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Segunda analise motor: decisao manter GPU exige qualidade medida,
// 15 baloes em lotes de 3, frio/aquecido, sem fallback; null nao vira
// zero nem CPU, e temperatura medida nao inventa teto de 45 graus.
const base = () => criarMedicaoMotorG15({ runtime:'wllama-webgpu-parcial',
  camadasGpuPedidas:4, camadasGpuEfetivas:4, fallbackMotivo:'nenhum',
  nThreads:1, nCtx:512, lote:3, baloesTotal:15,
  frioMs:[900,1000,1100], aquecidoMs:[950,1000,1050],
  cpuMedianaMs:1200, gpuMedianaMs:1000, vitorias:3,
  qualidade:{ residuoCjk:0, truncamentos:0, erros:0 } });
test('medicao honesta: nulls nomeados, temperatura null', () => {
  const m = criarMedicaoMotorG15({});
  assert.equal(m.gpuHardwareUtilPct, null); assert.equal(m.temperatura, null);
  assert.equal(m.temperaturaEstado, 'nao-medida'); assert.equal(m.decisao, 'NAO PROVADO');
  assert.equal(m.qualidade.residuoCjk, null); assert.equal(m.memoria.picoMB, null);
});
test('manter GPU so com qualidade e ganho medidos', () => {
  const d = decidirMotorG15(base());
  assert.equal(d.decisao, 'MANTER-GPU'); assert.ok(d.ganhoPct >= 10);
  assert.equal(d.frioMedianaMs, 1000); assert.equal(d.aquecidoMedianaMs, 1000);
});
test('qualidade nao medida nao vira CPU nem manter', () => {
  const m = base(); m.qualidade = { residuoCjk:null, truncamentos:0, erros:0 };
  assert.equal(decidirMotorG15(m).decisao, 'NAO PROVADO');
});
test('qualidade ruim, fallback e ganho fraco decidem CPU nomeado', () => {
  const a = base(); a.qualidade = { residuoCjk:1, truncamentos:0, erros:0 };
  assert.match(decidirMotorG15(a).motivo, /qualidade/);
  const b = base(); b.fallbackMotivo = 'device-lost';
  assert.equal(decidirMotorG15(b).decisao, 'CPU');
  const c = base(); c.gpuMedianaMs = 1150;
  assert.equal(decidirMotorG15(c).decisao, 'CPU');
});
test('menos de 15 baloes ou sem frio/aquecido nao prova', () => {
  const a = base(); a.baloesTotal = 6;
  assert.equal(decidirMotorG15(a).decisao, 'NAO PROVADO');
  const b = base(); b.aquecidoMs = [];
  assert.equal(decidirMotorG15(b).decisao, 'NAO PROVADO');
});
test('temperatura medida nao inventa teto', () => {
  const m = base(); m.temperatura = 46; m.temperaturaEstado = 'medida-fonte-nomeada';
  assert.equal(decidirMotorG15(m).decisao, 'MANTER-GPU');
});
test('ganho nao passa com erro de amostra nem ms invalido', async () => {
  let i = 0;
  const rodar = async ({ backend }) => { i++;
    if (backend === 'gpu' && i > 4) throw new Error('device-lost');
    return { motorMs: backend === 'cpu' ? 1200 : 900, cargaMs:1,
      runtime: backend === 'gpu' ? 'wllama-webgpu-parcial' : 'wllama-cpu',
      camadasGpuEfetivas: backend === 'gpu' ? 4 : 0, fallbackMotivo:'nenhum',
      motorUsaGpu:'sim-parcial-4-camadas', hash:'h' }; };
  const r = await medirGanhoGpu({ rodar, prompt:'x', modelHash:'h', n:3, descarte:1 });
  assert.equal(r.ganhoGpu, false); assert.equal(r.status, 'erro-amostra');
  const rodar2 = async ({ backend }) => ({ motorMs: backend === 'cpu' ? 1200 : NaN,
    runtime:'wllama-webgpu-parcial', camadasGpuEfetivas:4, fallbackMotivo:'nenhum', hash:'h' });
  const r2 = await medirGanhoGpu({ rodar:rodar2, prompt:'x', modelHash:'h', n:3, descarte:0 });
  assert.equal(r2.ganhoGpu, false);
});
test('forja segue na Mesa Livre multi-jogador', () => {
  assert.match(read('forja.html'), /Mesa Livre multi-jogador: RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/);
});
console.log('motor gpu decisao ok');
