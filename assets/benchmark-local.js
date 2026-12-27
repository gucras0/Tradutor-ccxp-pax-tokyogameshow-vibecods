// SPDX-License-Identifier: AGPL-3.0-only
// Benchmark manual do motor local (Gustavo 22/12 21:41: medir
// Smol/Hy sem fingir, parar de travar, dois juntos em sequencia).
// So roda por acao explicita da pessoa (botao), nunca na
// abertura/pagina. Amostra sintetica propria: frases genericas
// escritas para esta prova, NENHUM balao/manga/obra real.
// Criterios externos 2%/5%/2%/8s sao HIPOTESE de leitura: nao
// viram gate Pronto nem selecao automatica de producao antes de
// medicao real no aparelho e decisao do Gustavo. Sugestao e so
// relatorio; nao troca a escolha da pessoa sozinho.
import { contagemJapones } from './escritas-unicode.js?v=1.2.146';
import { criarSequenciaMotores } from './motor-sequencia.js?v=1.2.146';

const S = (id, jp, pt) => ({ id, jp, pt, fonte: 'sintetica-propria' });
export const AMOSTRA_SINTETICA_BENCHMARK = [
  S('s01', 'おはようございます', 'Bom dia.'),
  S('s02', '今日はいい天気ですね', 'Hoje o tempo está bom, né?'),
  S('s03', 'ありがとうございました', 'Muito obrigado.'),
  S('s04', '駅はどこですか', 'Onde fica a estação?'),
  S('s05', '私は学生です', 'Eu sou estudante.'),
  S('s06', '明日、学校へ行きます', 'Amanhã vou à escola.'),
  S('s07', 'この本は面白いです', 'Este livro é interessante.'),
  S('s08', '水をください', 'Água, por favor.'),
  S('s09', '彼は早く走ります', 'Ele corre rápido.'),
  S('s10', '猫が庭にいます', 'O gato está no jardim.'),
  S('s11', '電車が遅れています', 'O trem está atrasado.'),
  S('s12', '私はコーヒーを飲みます', 'Eu bebo café.'),
  S('s13', 'テレビを見ましたか', 'Você viu televisão?'),
  S('s14', 'ドアを開けてください', 'Abra a porta, por favor.'),
  S('s15', '雨が降っています', 'Está chovendo.'),
  S('s16', '彼女は歌が上手です', 'Ela canta bem.'),
  S('s17', '新しい車を買いました', 'Comprei um carro novo.'),
  S('s18', '部屋は明るいです', 'O quarto é claro.'),
  S('s19', 'パンを食べました', 'Comi pão.'),
  S('s20', '友達と映画を見ます', 'Vou ver um filme com um amigo.'),
  S('s21', '山は高くて美しいです', 'A montanha é alta e bonita.'),
  S('s22', '名前を書いてください', 'Escreva seu nome, por favor.'),
  S('s23', 'バスはもう来ました', 'O ônibus já chegou.'),
  S('s24', '子供たちは公園で遊びます', 'As crianças brincam no parque.'),
];

export const CRITERIOS_HIPOTESE_BENCHMARK = Object.freeze({
  estado: 'hipotese-nao-gate',
  taxaResiduoMax: 0.02, taxaTruncamentoMax: 0.05,
  taxaErroMax: 0.02, msMedioMax: 8000,
  // wllama CPU e mais lento que WebLLM GPU: hipotese separada
  // por runtime, ainda sem gate nem selecao automatica.
  msMedioMaxPorRuntime: Object.freeze({ 'wllama-gguf': 20000, 'wasm-cpu': 20000 }),
});

export function avaliarBenchmarkHipotese(motor = {},
    criterios = CRITERIOS_HIPOTESE_BENCHMARK) {
  const motivos = [];
  if (motor.estado === 'nao-executado') motivos.push('nao-executado');
  if ((motor.taxaErro ?? 1) > criterios.taxaErroMax) motivos.push('erro');
  if ((motor.taxaResiduoMedia ?? 1) > criterios.taxaResiduoMax) motivos.push('residuo');
  if ((motor.taxaTruncamento ?? 1) > criterios.taxaTruncamentoMax) motivos.push('truncamento');
  const msMax = criterios.msMedioMaxPorRuntime?.[motor.runtime] ?? criterios.msMedioMax;
  if (motor.msMedio == null || motor.msMedio > msMax) motivos.push('tempo');
  return { passouHipotese: motivos.length === 0, motivos,
    criteriosEstado: criterios.estado, gatePronto: false,
    selecaoAutomatica: false };
}

const suspeitaTruncamento = (original, traducao) => {
  const t = String(traducao || '').trim();
  if (!t) return true;
  const pontuou = /[.!?…。！？；;:：,，]$/.test(t);
  const razao = [...t].length / Math.max(1, [...String(original)].length);
  return !pontuou && razao < 0.3;
};
const limparErro = (e) => String(e?.message || e || 'erro sem detalhe')
  .replace(/[A-Za-z0-9_\-]{24,}/g, '[removido]').slice(0, 200);

// Mede cada motor em sequencia (um residente por vez, descarregar
// aguardado entre motores). Adaptadores vem de modelo-local.js:
// {id,nome,runtime,confirmado,disponivel,motivoNaoExecutado,
//  carregar,traduzir,descarregar,cancelar}.
export async function rodarBenchmarkMotores({ motores = [],
    amostra = AMOSTRA_SINTETICA_BENCHMARK, signal = null,
    timeoutMs = 15000, descansoMs = 250, onProgress = () => {},
    agora = () => performance.now(),
    medirMemoria = async () => ({ estado: 'nao-medido' }),
    sleep = undefined } = {}) {
  const sequencia = criarSequenciaMotores({ motores, descansoMs,
    ...(sleep ? { sleep } : {}) });
  const relatorios = [];
  for (const motor of motores) {
    const base = { motorId: motor.id, nome: motor.nome || motor.id,
      runtime: motor.runtime || 'nao-nomeado', n: amostra.length,
      resultados: [], naoExecutados: 0, msMedio: null, msP95: null,
      taxaResiduoMedia: null, taxaTruncamento: null, taxaErro: null,
      memoriaAntes: null, memoriaDepois: null, memoriaPicoMB: null,
      memoriaPicoEstado: 'nao-medido', cargaMs: null };
    if (!motor.confirmado || motor.disponivel === false) {
      relatorios.push({ ...base, estado: 'nao-executado',
        motivo: motor.motivoNaoExecutado || 'nao-confirmado',
        naoExecutados: amostra.length });
      onProgress({ motorId: motor.id, estado: 'nao-executado' });
      continue;
    }
    const amostrasMemoria = [];
    const amostrarMemoria = async () => {
      const m = await medirMemoria().catch(() => ({ estado: 'nao-medido' }));
      amostrasMemoria.push(m); return m;
    };
    base.memoriaAntes = await amostrarMemoria();
    let estado = 'medido';
    try {
      const tCarga = agora();
      await sequencia.carregarMotor(motor.id, { signal,
        onProgress: (p) => onProgress({ motorId: motor.id, fase: 'carregar', ...p }) });
      base.cargaMs = Math.round(agora() - tCarga);
      await amostrarMemoria();
    } catch (e) {
      estado = signal?.aborted ? 'parado' : 'erro-carregar';
      base.motivo = limparErro(e);
      base.naoExecutados = amostra.length;
    }
    if (estado === 'medido') {
      for (let i = 0; i < amostra.length; i++) {
        const item = amostra[i];
        if (signal?.aborted) {
          estado = 'parado';
          base.naoExecutados = amostra.length - i;
          break;
        }
        onProgress({ motorId: motor.id, fase: 'medir',
          item: i + 1, total: amostra.length, id: item.id });
        const t0 = agora();
        const r = await sequencia.traduzirComMotor(motor.id, item.jp,
          { signal, timeoutMs });
        const ms = Math.round(agora() - t0);
        await amostrarMemoria();
        if (!r.ok) {
          const erro = r.estado === 'parado' ? 'parado'
            : (r.erro === 'timeout-motor-local' ? 'timeout-benchmark' : r.erro);
          base.resultados.push({ id: item.id, jp: item.jp, ptReferencia: item.pt,
            traducao: '', ms, erro, residuo: contagemJapones(''),
            taxaResiduo: 1, truncou: true });
          if (erro === 'timeout-benchmark' || erro === 'parado' ||
              r.erro === 'morto-desligado') {
            estado = erro === 'timeout-benchmark' ? 'timeout'
              : erro === 'parado' ? 'parado' : 'motor-morto';
            base.naoExecutados = amostra.length - i - 1;
            break; // motor morto/timeout nao repete nas outras frases
          }
          continue;
        }
        const residuo = contagemJapones(r.texto);
        const orig = contagemJapones(item.jp).total;
        base.resultados.push({ id: item.id, jp: item.jp, ptReferencia: item.pt,
          traducao: r.texto, ms, erro: null, residuo,
          taxaResiduo: orig ? residuo.total / orig : 0,
          truncou: suspeitaTruncamento(item.jp, r.texto) });
      }
    }
    // Descarregar aguardado sempre: proximo motor so sobe depois.
    await sequencia.descarregarAtual('benchmark-entre-motores');
    base.memoriaDepois = await amostrarMemoria();
    const valoresPico = amostrasMemoria.map(m =>
      Number(m?.paginaMB ?? m?.heapUsadoMB)).filter(Number.isFinite);
    base.memoriaPicoMB = valoresPico.length ? Math.max(...valoresPico) : null;
    base.memoriaPicoEstado = !valoresPico.length ? 'nao-medido'
      : amostrasMemoria.some(m => Number.isFinite(Number(m?.paginaMB)))
        ? 'pico-amostrado-memoria-pagina'
        : 'pico-amostrado-heap-js-nao-ram-total';
    const validos = base.resultados.filter(r => !r.erro);
    if (validos.length) {
      const tempos = validos.map(r => r.ms).sort((a, b) => a - b);
      base.msMedio = tempos.reduce((s, v) => s + v, 0) / tempos.length;
      base.msP95 = tempos[Math.max(0, Math.ceil(tempos.length * 0.95) - 1)];
      base.taxaResiduoMedia =
        validos.reduce((s, r) => s + r.taxaResiduo, 0) / validos.length;
    }
    if (base.resultados.length) {
      base.taxaErro =
        base.resultados.filter(r => r.erro).length / base.resultados.length;
      base.taxaTruncamento =
        base.resultados.filter(r => r.truncou).length / base.resultados.length;
    }
    base.estado = estado;
    base.avaliacaoHipotese = avaliarBenchmarkHipotese(base);
    relatorios.push(base);
    onProgress({ motorId: motor.id, estado });
    if (signal?.aborted) break;
  }
  const medidos = relatorios.filter(m => m.msMedio != null);
  const sugestao = medidos.length ? [...medidos].sort((a, b) =>
    (a.taxaResiduoMedia - b.taxaResiduoMedia) || (a.msMedio - b.msMedio))[0] : null;
  return { estado: signal?.aborted ? 'parado' : 'medido',
    amostra: { n: amostra.length, fonte: 'sintetica-propria' },
    motores: relatorios, gatePronto: false, selecaoAutomatica: false,
    sugestaoRelatorio: sugestao ? { motorId: sugestao.motorId,
      motivo: 'menor residuo japones medido, depois menor ms/balao; so relatorio',
      trocaEscolhaPessoa: false } : null,
    sequencia: sequencia.estado() };
}

export function textoResumoBenchmark(relatorio = {}) {
  const pct = (v) => v == null ? 'nao-medido' : (v * 100).toFixed(1) + '%';
  const linhas = ['Benchmark manual do motor local — amostra sintetica propria (' +
    (relatorio.amostra?.n ?? 0) + ' frases, nenhum manga/obra real).'];
  for (const m of relatorio.motores || []) {
    if (m.estado === 'nao-executado') {
      linhas.push(m.nome + ' (' + m.runtime + '): nao-executado — ' +
        (m.motivo || 'nao-confirmado') + '.');
      continue;
    }
    linhas.push(m.nome + ' (' + m.runtime + '): ' + m.estado +
      ', carga ' + (m.cargaMs ?? 'nao-medido') + 'ms' +
      ', ms/balao medio ' + (m.msMedio == null ? 'nao-medido' : Math.round(m.msMedio)) +
      ', p95 ' + (m.msP95 ?? 'nao-medido') +
      ', residuo japones ' + pct(m.taxaResiduoMedia) +
      ', truncamento suspeito ' + pct(m.taxaTruncamento) +
      ', erro ' + pct(m.taxaErro) +
      ', nao executados ' + (m.naoExecutados || 0) + '.');
    const av = m.avaliacaoHipotese || avaliarBenchmarkHipotese(m);
    linhas.push('  Criterios externos (hipotese, nao gate): ' +
      (av.passouHipotese ? 'passou na hipotese' :
        'nao passou na hipotese — ' + av.motivos.join(', ')) + '.');
  }
  if (relatorio.sugestaoRelatorio)
    linhas.push('Sugestao so de relatorio: ' +
      relatorio.sugestaoRelatorio.motorId + ' (' +
      relatorio.sugestaoRelatorio.motivo + ').');
  linhas.push('Isto nao vira gate Pronto nem selecao automatica: ' +
    'medicao real no aparelho e decisao do Gustavo decidem. ' +
    'Um motor residente por vez; campo/calor/memoria NAO PROVADOS sem campo frio.');
  return linhas.join('\n');
}
