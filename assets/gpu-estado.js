// SPDX-License-Identifier: AGPL-3.0-only
// Verdade motorUsaGpu: adaptador/device obtidos nao provam uso.
// So carga ou inferencia concluidas com runtime WebGPU e camadas
// efetivas > 0 dizem sim-parcial; fallback CPU nomeia o motivo.
// Offload e fracao de camadas encaminhadas ao backend GPU.
// WebGPU nao expoe utilizacao fisica percentual padronizada:
// gpuHardwareUtilPct fica null nomeado, nunca 4/28 disfarcado.
export function gpuOffloadInfo(m = {}) {
  const total = Math.max(1, Math.round(Number(m.camadasTotais) || 28));
  const pedidas = Math.max(0, Math.min(total,
    Math.round(Number(m.camadasGpuPedidas) || 0)));
  const efetivas = Math.max(0, Math.min(total,
    Math.round(Number(m.camadasGpuEfetivas) || 0)));
  return Object.freeze({ camadasTotais: total,
    camadasGpuPedidas: pedidas, camadasGpuEfetivas: efetivas,
    fracaoCamadasGpu: efetivas / total,
    rotulo: 'camadas-' + efetivas + '/' + total,
    gpuHardwareUtilPct: null,
    gpuHardwareUtilEstado: 'nao-exposto-pelo-webgpu' });
}
export function estadoMotorGpuQwen(m = {}) {
  const pedidas = Math.max(0, Math.round(Number(m.camadasGpuPedidas) || 0));
  const efetivas = Math.max(0, Math.round(Number(m.camadasGpuEfetivas) || 0));
  const motivo = String(m.fallbackMotivo || 'nenhum').replace(/[^a-z0-9_-]/gi, '') || 'nenhum';
  const concluiu = !!(m.carregou || m.inferiu);
  let motorUsaGpu = 'nao-provado-motor-nao-carregado';
  if (concluiu && m.runtime === 'wllama-webgpu-parcial' && efetivas > 0 && motivo === 'nenhum')
    motorUsaGpu = 'sim-parcial-' + efetivas + '-camadas';
  else if (concluiu && efetivas === 0)
    motorUsaGpu = motivo !== 'nenhum' ? 'nao-fallback-cpu-' + motivo : 'nao-cpu-0-camadas';
  const backendReal = !concluiu ? 'nao-carregado'
    : (m.runtime === 'wllama-webgpu-parcial' && efetivas > 0 && motivo === 'nenhum'
      ? 'webgpu-parcial' : 'cpu');
  return Object.freeze({ motorUsaGpu, runtime: m.runtime || 'nao-carregado',
    backendReal, camadasConfiguradas: pedidas, camadasEfetivas: efetivas,
    camadasExecutadasNaGpu: 'nao-exposto',
    camadasGpuPedidas: pedidas, camadasGpuEfetivas: efetivas,
    fallbackMotivo: motivo, gpuUtil: null,
    gpuUtilEstado: 'nao-medido-sem-instrumento',
    gpuLayerOffload: gpuOffloadInfo(m),
    gpuHardwareUtilPct: null,
    gpuHardwareUtilEstado: 'nao-exposto-pelo-webgpu',
    ganhoGpu: null, ganhoGpuEstado: 'nao-medido-cpu-x-gpu' });
}
