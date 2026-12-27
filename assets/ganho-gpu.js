// SPDX-License-Identifier: AGPL-3.0-only
// Ganho real da GPU, esqueleto externo adaptado ao worker real
// (assets/qwen-gguf-worker.js): nao existem loadMs/inferMs, o
// tempo de inferencia e motorMs; camadas sao camadasGpuEfetivas
// (configuradas apos loadModel concluir) e camadas realmente
// executadas na GPU sao nao-exposto pelo wllama. Criterios F2.3/
// F2.4: mesmo prompt/modelo/hash, intercalado CPU/GPU, descarte
// de aquecimento, mediana, ganho so com >=10% e >=2 vitorias de
// <=90%; 0 camadas ou fallback nomeado nunca e ganho.
export const LIMIAR_GANHO_PCT = 10;
export const MIN_VITORIAS = 2;
export const FATOR_VITORIA = 0.9;

export function mediana(valores) {
  if (!valores.length) return NaN;
  const s = [...valores].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// rodar({ backend, prompt, modelHash }) carrega o mesmo GGUF
// forcando o backend ('cpu' n_gpu_layers=0, 'gpu' n_gpu_layers=4)
// e devolve os campos reais da mensagem tipo:'traducao' do worker
// mais hash e cargaMs: { motorMs, cargaMs, runtime, nGpuLayers,
// fallbackMotivo, motorUsaGpu, camadasGpuPedidas,
// camadasGpuEfetivas, tokensIn, tokensOut, hash }.
async function coletar({ rodar, prompt, modelHash, n, descarte }) {
  const cpu = [], gpu = [], pares = [], erros = [];
  let hashDivergente = false;
  for (let i = 0; i < n + descarte; i++) {
    try {
      const c = await rodar({ backend: 'cpu', prompt, modelHash });
      const g = await rodar({ backend: 'gpu', prompt, modelHash });
      if (modelHash && (c.hash !== modelHash || g.hash !== modelHash)) {
        hashDivergente = true; break;
      }
      if (i < descarte) continue; // aquecimento, fora da conta
      if (!Number.isFinite(c.motorMs) || !Number.isFinite(g.motorMs)
          || c.motorMs <= 0 || g.motorMs <= 0) {
        erros.push({ iteracao: i, erro: 'motorMs-invalido' }); continue;
      }
      cpu.push(c.motorMs); gpu.push(g.motorMs); pares.push([c, g]);
    } catch (e) {
      // Erro registrado com nome, nunca removido da contagem calado.
      erros.push({ iteracao: i, erro: String(e?.message || e).slice(0, 200) });
    }
  }
  const camadas = pares.map(([, g]) => g.camadasGpuEfetivas ?? 0);
  const ultimoGpu = pares.length ? pares[pares.length - 1][1] : null;
  return { cpu, gpu, pares, erros, hashDivergente, ultimoGpu,
    camadasMin: camadas.length ? Math.min(...camadas) : 0,
    motivoQueda: pares.map(([, g]) => g.fallbackMotivo)
      .find(m => m && m !== 'nenhum') || null };
}

function decidir(a) {
  const medCpu = mediana(a.cpu), medGpu = mediana(a.gpu);
  const ganhoPct = (1 - medGpu / medCpu) * 100;
  const vitorias = a.gpu.filter((g, i) => g <= FATOR_VITORIA * a.cpu[i]).length;
  const consistente = ganhoPct >= LIMIAR_GANHO_PCT && vitorias >= MIN_VITORIAS;
  return { status: consistente ? 'ganho-consistente' : 'nao-consistente',
    ganhoGpu: consistente, ganhoPct: +ganhoPct.toFixed(1),
    medCpu, medGpu, vitorias };
}

export async function medirGanhoGpu({ rodar, prompt, modelHash = null,
    n = 5, descarte = 1, log = null } = {}) {
  if (typeof rodar !== 'function')
    throw new Error('medirGanhoGpu sem adaptador rodar do worker real');
  const a = await coletar({ rodar, prompt, modelHash, n, descarte });
  let r;
  if (a.erros.length)
    r = { status: 'erro-amostra', ganhoGpu: false, ganhoPct: null };
  else if (a.hashDivergente)
    r = { status: 'hash-divergente', ganhoGpu: false, ganhoPct: null };
  else if (!a.cpu.length)
    r = { status: 'sem-amostras', ganhoGpu: false, ganhoPct: null };
  else if (!a.camadasMin || a.ultimoGpu?.runtime !== 'wllama-webgpu-parcial'
      || a.motivoQueda)
    r = { status: 'queda-0-camadas', ganhoGpu: false, ganhoPct: null,
      motivoQueda: a.motivoQueda || 'zero-camadas' };
  else r = decidir(a);
  const resultado = Object.freeze({ ...r,
    camadasEfetivas: a.camadasMin,
    camadasExecutadasNaGpu: 'nao-exposto',
    motivoQueda: r.motivoQueda ?? a.motivoQueda,
    runtimeGpu: a.ultimoGpu?.runtime ?? null,
    motorUsaGpu: a.ultimoGpu?.motorUsaGpu ?? null,
    modelHash, amostras: { cpu: a.cpu, gpu: a.gpu },
    cargaMs: { cpu: a.pares.map(([c]) => c.cargaMs ?? null),
      gpu: a.pares.map(([, g]) => g.cargaMs ?? null) },
    tokensIn: a.pares.map(([c]) => c.tokensIn ?? null),
    tokensOut: a.pares.map(([, g]) => g.tokensOut ?? null),
    erros: a.erros });
  // Evidencia e o log completo, nao so o percentual.
  log?.('[ganhoGpu] ' + JSON.stringify(resultado));
  return resultado;
}
