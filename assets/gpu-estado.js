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
// Segunda analise do motor: decisao manter/trocar GPU e registro de
// medicao, nao prova de campo. Qualidade nao medida (null) nao vira
// zero nem CPU; temperatura medida nao ganha teto inventado; manter
// exige 15 baloes em lotes de 3, frio e aquecido medidos, qualidade
// zero, sem fallback e ganho mediano >=10% com >=2 vitorias.
const numOuNull = v => Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null;
const listaMs = v => Array.isArray(v) ? v.map(numOuNull).filter(x => x !== null && x > 0) : [];
const medianaMs = v => { const s = [...v].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] ?? null : null; };
export function criarMedicaoMotorG15(m = {}) {
  const q = m.qualidade || {};
  return { runtime: m.runtime || 'nao-carregado',
    camadasGpuPedidas: numOuNull(m.camadasGpuPedidas),
    camadasGpuEfetivas: numOuNull(m.camadasGpuEfetivas),
    fallbackMotivo: String(m.fallbackMotivo || 'nenhum'),
    gpuHardwareUtilPct: null, gpuHardwareUtilEstado: 'nao-exposto-pelo-webgpu',
    nThreads: numOuNull(m.nThreads), nCtx: numOuNull(m.nCtx) ?? 512,
    lote: numOuNull(m.lote) ?? 3, baloesTotal: numOuNull(m.baloesTotal),
    frioMs: listaMs(m.frioMs), aquecidoMs: listaMs(m.aquecidoMs),
    cpuMedianaMs: numOuNull(m.cpuMedianaMs), gpuMedianaMs: numOuNull(m.gpuMedianaMs),
    vitorias: numOuNull(m.vitorias),
    temperatura: numOuNull(m.temperatura),
    temperaturaEstado: m.temperaturaEstado || (numOuNull(m.temperatura) === null ? 'nao-medida' : 'medida-fonte-nomeada'),
    memoria: { picoMB: numOuNull(m.memoria?.picoMB),
      estado: m.memoria?.estado || 'nao-medida', ramAndroidMB: null },
    qualidade: { residuoCjk: numOuNull(q.residuoCjk),
      truncamentos: numOuNull(q.truncamentos), erros: numOuNull(q.erros) },
    decisao: 'NAO PROVADO' };
}
export function decidirMotorG15(entrada = {}) {
  const m = criarMedicaoMotorG15(entrada);
  const frioMedianaMs = medianaMs(m.frioMs), aquecidoMedianaMs = medianaMs(m.aquecidoMs);
  const ganhoPct = m.cpuMedianaMs > 0 && m.gpuMedianaMs > 0
    ? +((1 - m.gpuMedianaMs / m.cpuMedianaMs) * 100).toFixed(1) : null;
  const degradacaoPct = frioMedianaMs > 0 && aquecidoMedianaMs > 0
    ? +(((aquecidoMedianaMs / frioMedianaMs) - 1) * 100).toFixed(1) : null;
  const fim = (decisao, motivo) => Object.freeze({ decisao, motivo, ganhoPct,
    frioMedianaMs, aquecidoMedianaMs, degradacaoPct,
    temperatura: m.temperatura, gpuHardwareUtilPct: null });
  if (m.runtime !== 'wllama-webgpu-parcial' || !(m.camadasGpuEfetivas > 0)
      || m.fallbackMotivo !== 'nenhum')
    return fim('CPU', 'sem-execucao-webgpu-efetiva-ou-fallback-nomeado');
  const q = m.qualidade;
  if ([q.residuoCjk, q.truncamentos, q.erros].some(v => v === null))
    return fim('NAO PROVADO', 'qualidade-nao-medida');
  if (q.residuoCjk !== 0 || q.truncamentos !== 0 || q.erros !== 0)
    return fim('CPU', 'qualidade-reprovada-residuo-truncamento-ou-erro');
  if (!(m.baloesTotal >= 15) || m.frioMs.length < 3 || m.aquecidoMs.length < 3)
    return fim('NAO PROVADO', 'bateria-incompleta-15-baloes-frio-aquecido');
  if (ganhoPct === null || m.vitorias === null)
    return fim('NAO PROVADO', 'ganho-cpu-x-gpu-nao-medido');
  return ganhoPct >= 10 && m.vitorias >= 2
    ? fim('MANTER-GPU', 'qualidade-zero-e-ganho-mediano-consistente')
    : fim('CPU', 'ganho-insuficiente-ou-inconsistente');
}
