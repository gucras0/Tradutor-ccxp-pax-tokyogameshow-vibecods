// SPDX-License-Identifier: AGPL-3.0-only
// Trace por pagina/regiao (#181): tempo nao medido e null, nunca 0.
export const ETAPAS_TEMPO = ['montagemMs','googleMs','limiteMs','nllbLoadMs','nllbTranslateMs','nllbUnloadMs','qwenLoadMs','qwenPrefillMs','qwenDecodeMs','qwenValidateMs','qwenRetryMs','drawMs','qcMs','totalMs'];
export function criarTrace({ pagina = 1, idRegiao = 'r1' } = {}) {
  return { traceId: `p${pagina}-${idRegiao}`, pagina, id_regiao: idRegiao,
    quemTrabalhou: [], motor: null, modelo: null, validacao: null,
    tentativas: { google: 0, nllb: 0, qwen: 0 },
    tempos: Object.fromEntries(ETAPAS_TEMPO.map(k => [k, null])) };
}
export function registrarTempo(trace, etapa, ms) {
  if (!trace?.tempos || !(etapa in trace.tempos)) return trace;
  trace.tempos[etapa] = Number.isFinite(ms) ? Math.round(ms) : null;
  return trace;
}
export function progressoFonteUnica({ pagina=1, paginas=1, regiao=1, regioes=1, etapa='preparando' } = {}) {
  const total = Math.max(1, regioes), concluidas = Math.max(0, Math.min(total, regiao - 1));
  return { pagina, paginas, regiao, regioes, etapa, concluidas, total,
    percentual: Math.round(concluidas / total * 100) };
}
export function estadoQwenResidente(motor) {
  return motor?.id ? `residente:${motor.id}` : 'nao-residente-sem-download-oculto';
}
