// SPDX-License-Identifier: AGPL-3.0-only
// Protocolo de campo Qwen no Moto G15: 15 baloes por backend,
// 3 frios + 12 sob carga, lote logico 3, contexto 512. Temperatura
// fisica e utilizacao fisica da GPU ficam null nomeados: "aquecido"
// e carga acumulada do benchmark, nao graus medidos. Qualidade e
// medida da saida real (residuo CJK, truncamento, erro); zero
// medido e zero, nunca null. Decisao reusa decidirMotorG15.
import { decidirMotorG15 } from './gpu-estado.js?v=1.2.135';
export const QWEN_G15_BENCHMARK = Object.freeze(
  { contexto: 512, lote: 3, baloesPorBackend: 15, frios: 3 });
// Frases sinteticas proprias, sem manga/obra real.
export const AMOSTRAS_QWEN_G15 = Object.freeze([
  'こんにちは、元気ですか？', '今日はいい天気ですね。',
  'ありがとうございました。', 'ちょっと待ってください。',
  '行くぞ、みんな！', '大丈夫、心配するな。',
  'これは何ですか？', '分かりました、すぐ行きます。',
  'すごい、やったね！', '気をつけて帰ってね。',
  '明日また会いましょう。', '本当にごめんなさい。',
  '頑張ってください！', 'もうすぐ着きます。',
  'お疲れ様でした。']);
const RE_CJK = /[぀-ヿㇰ-ㇿ一-鿿㐀-䶿]/g;
export function residuoCjkTexto(texto) {
  return (String(texto || '').match(RE_CJK) || []).length;
}
const mediana = v => { const s = [...v].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : null; };
export function resumirBackendQwenG15(amostras = []) {
  const ms = amostras.map(a => a?.ms).filter(x => Number.isFinite(x) && x > 0);
  const ordenado = [...ms].sort((a, b) => a - b);
  const lotes = [1, 2, 3, 4, 5].map(l => mediana(amostras
    .filter(a => a?.lote === l).map(a => a.ms)
    .filter(x => Number.isFinite(x) && x > 0)));
  return { n: amostras.length, msValidos: ms.length,
    medianaMs: mediana(ms),
    p95Ms: ordenado.length
      ? ordenado[Math.min(ordenado.length - 1,
          Math.ceil(ordenado.length * 0.95) - 1)] : null,
    frioMs: amostras.slice(0, 3).map(a => a?.ms)
      .filter(x => Number.isFinite(x) && x > 0),
    aquecidoMs: amostras.slice(-3).map(a => a?.ms)
      .filter(x => Number.isFinite(x) && x > 0),
    lotesMedianaMs: lotes,
    qualidade: {
      residuoCjk: amostras.reduce((a, x) => a + (x?.residuoCjk || 0), 0),
      truncamentos: amostras.filter(x => x?.truncado).length,
      erros: amostras.filter(x => x?.erro).length } };
}
export function decidirBenchmarkQwenG15({ cpu, gpu, runtime,
    camadasGpuEfetivas, fallbackMotivo } = {}) {
  const vitorias = (gpu?.lotesMedianaMs || []).filter((g, i) =>
    g > 0 && cpu?.lotesMedianaMs?.[i] > 0 && g < cpu.lotesMedianaMs[i]).length;
  const qualidade = { residuoCjk: (cpu?.qualidade.residuoCjk || 0)
        + (gpu?.qualidade.residuoCjk || 0),
      truncamentos: (cpu?.qualidade.truncamentos || 0)
        + (gpu?.qualidade.truncamentos || 0),
      erros: (cpu?.qualidade.erros || 0) + (gpu?.qualidade.erros || 0) };
  const d = decidirMotorG15({ runtime, camadasGpuEfetivas, fallbackMotivo,
    baloesTotal: Math.min(cpu?.n || 0, gpu?.n || 0),
    frioMs: gpu?.frioMs || [], aquecidoMs: gpu?.aquecidoMs || [],
    cpuMedianaMs: cpu?.medianaMs ?? null, gpuMedianaMs: gpu?.medianaMs ?? null,
    vitorias, qualidade, temperatura: null });
  return Object.freeze({ ...d, vitorias, qualidade });
}
export function textoResumoQwenG15({ cpu, gpu, decisao } = {}) {
  return 'Benchmark Qwen G15: cpuMedianaMs=' + (cpu?.medianaMs ?? 'null') +
    ' gpuMedianaMs=' + (gpu?.medianaMs ?? 'null') +
    ' gpuP95Ms=' + (gpu?.p95Ms ?? 'null') +
    ' vitoriasLotes=' + (decisao?.vitorias ?? 'null') +
    ' residuoCjk=' + (decisao?.qualidade?.residuoCjk ?? 'null') +
    ' truncamentos=' + (decisao?.qualidade?.truncamentos ?? 'null') +
    ' erros=' + (decisao?.qualidade?.erros ?? 'null') +
    ' decisao=' + (decisao?.decisao || 'NAO PROVADO') +
    ' motivo=' + (decisao?.motivo || 'sem-decisao') +
    ' temperatura=null gpuHardwareUtilPct=null campo=NAO PROVADO';
}
