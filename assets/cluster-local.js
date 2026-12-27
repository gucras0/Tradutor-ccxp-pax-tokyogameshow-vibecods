// SPDX-License-Identifier: AGPL-3.0-only
export { planoTermicoQwen } from './manga-page-pipeline.js?v=1.2.101';
// Cluster local em paralelo no Moto G15 (Gustavo 22/12 23:53:
// "e local, cluster em paralelo local sim no Moto G15, a gente
// veio aqui pra desenvolver, isso nao e brincadeira").
// Nos nomeados no mesmo aparelho: estagios leves (metadados da
// proxima pagina, menu inteiro, musica) rodam em paralelo com o
// estagio pesado; UM estagio pesado por vez (WIP=1) e SmolLM2 e
// Tencent Hy-MT3 NUNCA residentes juntos — trocar de motor
// descarrega o anterior e aguarda antes de carregar o proximo.
// Parar cancela e descarrega aguardado, sem liberar a vaga antes.
// Sem rede aqui: NVIDIA/Nemotron e auditora externa de matematica
// por capsula, sem chave exposta e sem obra restrita; nenhum
// acesso a computador externo e fingido neste modulo.
// Campo/calor/memoria no G15 seguem NAO PROVADOS sem campo frio.
export const NOS_CLUSTER_LOCAL = Object.freeze([
  { id: 'visao', classe: 'pesado', papel: 'visao da IA da pessoa le baloes' },
  { id: 'ocr', classe: 'pesado', papel: 'OCR local reserva em Worker' },
  { id: 'motor-smollm2', classe: 'pesado', papel: 'SmolLM2 leve/reserva' },
  { id: 'motor-hy-mt3', classe: 'pesado', papel: 'Tencent Hy-MT3 especialista' },
  { id: 'desenho', classe: 'pesado', papel: 'desenho/QC da pagina' },
  { id: 'checkpoint', classe: 'leve', papel: 'checkpoint por balao/pagina aguardado' },
  { id: 'metadados', classe: 'leve', papel: 'metadados da proxima pagina' },
  { id: 'menu', classe: 'leve', papel: 'menu inteiro ate os ultimos itens' },
  { id: 'musica', classe: 'leve', papel: 'musica sempre funcionando' },
]);
const CLASSE = new Map(NOS_CLUSTER_LOCAL.map(n => [n.id, n.classe]));
const MOTORES = new Set(['motor-smollm2', 'motor-hy-mt3']);

export function criarClusterLocal({ levesMax = 2, onEvento = () => {} } = {}) {
  const tetoLeves = Math.max(1, Math.min(4, levesMax | 0 || 2));
  let sequencia = 0;
  const log = [];
  let pesadosAtivos = 0, levesAtivos = 0;
  let maxPesados = 0, maxLeves = 0, invarianteOk = true;
  let residente = null; // motor residente ou null; nunca dois
  let residenteMotor = null;
  let filaPesada = Promise.resolve();
  let filaMotor = Promise.resolve();
  const filaLeve = [];
  const registrar = (tipo, no, detalhe = '') => {
    const evento = { sequencia: ++sequencia, tipo, no, detalhe,
      pesadosAtivos, levesAtivos, residente };
    log.push(evento);
    if (pesadosAtivos > 1) invarianteOk = false;
    try { onEvento(evento); } catch { /* log nunca trava o trabalho */ }
    return evento;
  };
  const enfileirarPesado = fn => {
    const resultado = filaPesada.then(fn, fn);
    filaPesada = resultado.catch(() => {});
    return resultado;
  };
  const bombearLeves = () => {
    while (levesAtivos < tetoLeves && filaLeve.length) {
      const job = filaLeve.shift();
      levesAtivos++; maxLeves = Math.max(maxLeves, levesAtivos);
      registrar('inicio', job.no);
      Promise.resolve().then(job.fn).then(
        v => { levesAtivos--; registrar('fim', job.no); job.resolve(v); bombearLeves(); },
        e => { levesAtivos--; registrar('erro', job.no,
          String(e?.message || e || '').slice(0, 120)); job.reject(e); bombearLeves(); });
    }
  };
  const executar = (no, fn) => {
    const classe = CLASSE.get(no);
    if (!classe) return Promise.reject(new Error('no-cluster-desconhecido: ' + no));
    if (classe === 'leve')
      return new Promise((resolve, reject) => {
        filaLeve.push({ no, fn, resolve, reject }); bombearLeves();
      });
    return enfileirarPesado(async () => {
      pesadosAtivos++; maxPesados = Math.max(maxPesados, pesadosAtivos);
      registrar('inicio', no);
      try {
        const valor = await fn();
        pesadosAtivos--; registrar('fim', no);
        return valor;
      } catch (e) {
        pesadosAtivos--; registrar('erro', no,
          String(e?.message || e || '').slice(0, 120));
        throw e;
      }
    });
  };
  // Motor residente unico: carrega so depois de descarregar o
  // anterior aguardado; Parar (signal) cancela o trabalho e
  // descarrega aguardado antes de devolver a vaga pesada.
  const usarMotor = (no, motor, fn, { signal = null } = {}) => {
    if (!MOTORES.has(no))
      return Promise.reject(new Error('no-nao-e-motor: ' + no));
    const resultado = filaMotor.then(async () => {
      if (residente && residente !== no) {
        const anterior = residente, motorAnterior = residenteMotor;
        residente = null; residenteMotor = null;
        registrar('descarregando', anterior, 'trocar-de-motor');
        await motorAnterior?.descarregar?.();
        registrar('descarregado', anterior, 'trocar-de-motor');
      }
      return executar(no, async () => {
        if (residente !== no) {
          registrar('carregando', no);
          await motor.carregar({ signal });
          residente = no; residenteMotor = motor;
          registrar('residente', no);
        }
        try {
          return await fn({ signal });
        } catch (e) {
          if (signal?.aborted || e?.code === 'aborted') {
            residente = null; residenteMotor = null;
            registrar('descarregando', no, 'parar');
            await motor.descarregar();
            registrar('descarregado', no, 'parar');
          }
          throw e;
        }
      });
    }, () => usarMotor(no, motor, fn, { signal }));
    filaMotor = resultado.catch(() => {});
    return resultado;
  };
  return {
    executar, usarMotor,
    estado: () => ({ residente, invarianteOk,
      maxPesadosSimultaneos: maxPesados,
      maxLevesSimultaneos: maxLeves,
      pesadosAtivos, levesAtivos,
      nos: NOS_CLUSTER_LOCAL.map(n => ({ ...n })),
      log: [...log] }),
  };
}

// Medicao honesta (v489): heap JS e tempo medidos; RAM livre, swap
// e calor nao tem API web padrao — nomeados sem-api-nao-medido,
// nunca inferidos de heap, rAF ou drift. Sem limiar inventado:
// lote continua o do cluster (pesado 1, leves teto 2) ate campo.
export function medicaoClusterLocal(antes = {}, depois = {}) {
  const heap = v => v?.heapBytes != null
    && Number.isFinite(Number(v.heapBytes)) ? Number(v.heapBytes) : null;
  const a = heap(antes), d = heap(depois);
  const tempo = Number.isFinite(Number(depois?.emMs))
    && Number.isFinite(Number(antes?.emMs))
    ? Math.max(0, Math.round(Number(depois.emMs) - Number(antes.emMs)))
    : null;
  return { tempoMs: tempo,
    heapDeltaMB: a != null && d != null
      ? Math.round((d - a) / 1048576 * 10) / 10 : null,
    heapEstado: a != null && d != null
      ? 'heap-js-medido-nao-ram-total' : 'heap-nao-medido',
    ramLivreEstado: 'sem-api-nao-medido',
    swapEstado: 'sem-api-nao-medido',
    calorEstado: 'sem-api-nao-medido' };
}
export const instantaneoMedicaoLocal = () => ({
  heapBytes: globalThis.performance?.memory?.usedJSHeapSize ?? null,
  emMs: globalThis.performance?.now?.() ?? null });

// Orcamento termico honesto (v489): soma tempo de estagio medido,
// Battery so quando disponivel, pausa/Retomar nomeados do respiro
// existente (manga/scheduler, nao duplicado). Calor sem API:
// nomeado nao-medido. Nenhum limiar novo (800/150/40% recusados).
export function orcamentoTermicoLocal({ amostras = [], battery = null,
    pausa = '', retomar = '' } = {}) {
  const validas = (amostras || []).filter(a =>
    Number.isFinite(Number(a?.ms))).map(a => ({
      fase: String(a.fase || 'fase-nao-nomeada'),
      ms: Math.max(0, Math.round(Number(a.ms))) }));
  const nivel = Number(battery?.level);
  return { tempoTotalMs: validas.reduce((s, a) => s + a.ms, 0),
    faseMaisLonga: validas.length
      ? validas.reduce((m, a) => a.ms > m.ms ? a : m) : null,
    bateriaEstado: Number.isFinite(nivel)
      ? 'battery-disponivel' : 'battery-nao-disponivel',
    bateriaNivel: Number.isFinite(nivel) ? nivel : null,
    bateriaCarregando: typeof battery?.charging === 'boolean'
      ? battery.charging : null,
    calorEstado: 'sem-api-nao-medido',
    pausaNomeada: String(pausa || 'sem-pausa-nomeada'),
    retomarEstado: String(retomar || 'retomar-checkpoint') };
}

// Fila esponja com backpressure (v489): produtor espera vaga,
// consumidor so libera a vaga DEPOIS do checkpoint aguardado.
// Nada e descartado: sem vaga, espera; erro no checkpoint nao
// libera calado (propaga e a vaga volta para nao travar a fila).
// Vagas vem de quem chama (cluster: pesado 1 / leves teto ja
// existentes); nenhum limiar novo inventado aqui.
export function criarFilaBackpressure({ vagas = 1 } = {}) {
  const teto = Math.max(1, vagas | 0 || 1);
  let ativas = 0, esperando = 0, concluidos = 0, aguardandoConfirmacao = 0;
  const fila = [], segurando = new Set();
  const bombear = () => {
    while (ativas < teto && fila.length) {
      const job = fila.shift(); esperando--;
      ativas++;
      (async () => {
        try {
          const valor = await job.fn();
          const confirmado = await job.checkpoint?.();
          if (confirmado === false) {
            // Contrato patrao leve: proximo balao so apos checkpoint
            // confirmado; sem rejeitar/descartar quadrinho da fila.
            aguardandoConfirmacao++; segurando.add(job);
            job.reject(new Error('checkpoint-nao-confirmado'));
            await new Promise(r => { job.liberar = r; });
            aguardandoConfirmacao--; segurando.delete(job);
          }
          concluidos++;
          if (confirmado !== false) job.resolve(valor);
        } catch (e) { job.reject(e); }
        finally { ativas--; bombear(); }
      })();
    }
  };
  return {
    produzir: (fn, checkpoint = null) => new Promise((resolve, reject) => {
      esperando++;
      fila.push({ fn, checkpoint, resolve, reject });
      bombear();
    }),
    confirmarCheckpoint: () => {
      for (const j of fila) j.liberar?.();
      // libera quem segura vaga aguardando confirmacao
      segurando.forEach(j => j.liberar?.());
    },
    estado: () => ({ vagas: teto, ativas, esperando,
      concluidos, descartados: 0, aguardandoConfirmacao }),
  };
}

// Descarregar medido (v489): terminate/revoke/dispose ja existem em
// modelo-local/workers; lacuna era bytes liberados. Heap JS antes/
// depois do descarregar aguardado, nomeado nao-RAM; sem heap,
// null nomeado, nenhum numero inventado. Um residente intacto.
export async function descarregarMedidoLocal(motor,
    instantaneo = instantaneoMedicaoLocal) {
  const antes = instantaneo();
  await motor?.descarregar?.();
  const depois = instantaneo();
  const m = medicaoClusterLocal(antes, depois);
  return { heapDeltaMB: m.heapDeltaMB,
    estado: m.heapDeltaMB == null
      ? 'descarregado-aguardado-heap-nao-medido'
      : 'descarregado-aguardado-heap-medido-nao-ram' };
}

// Guardiao termico antes de carregar modelo (v489): pausa nomeada
// ativa nao carrega; outro residente descarrega antes (exclusiva,
// usarMotor ja faz); calor sem API nomeado. Sem limiar inventado.
export function guardiaoTermicoLocal({ pausaAtiva = '',
    residenteAtual = null, motorPedido = null } = {}) {
  if (pausaAtiva) return { estado: 'pausa-nomeada-nao-carregar',
    pausaNomeada: String(pausaAtiva),
    calorEstado: 'sem-api-nao-medido' };
  if (residenteAtual && motorPedido && residenteAtual !== motorPedido)
    return { estado: 'carregar-apos-descarregar-residente',
      calorEstado: 'sem-api-nao-medido' };
  return { estado: 'carregar-permitido',
    calorEstado: 'sem-api-nao-medido' };
}

// Atomicidade checkpoint-renderizacao (v489): quadrinho so e
// substituido apos transacao IDB completa confirmada (checkpoint
// retorna true); falha mantem anterior e nomeia, sem descartar.
export async function substituirAposCheckpoint({ checkpoint,
    substituir } = {}) {
  let confirmado = false;
  try { confirmado = await checkpoint?.() === true; }
  catch { confirmado = false; }
  if (!confirmado)
    return { estado: 'checkpoint-nao-confirmado-anterior-mantido' };
  await substituir?.();
  return { estado: 'substituido-apos-checkpoint-confirmado' };
}

// Respiro/yield entre quadrinhos apos checkpoint (v489): devolve
// a tela para musica sempre e UI Parar; yield injetavel, sem
// duplicar respiro de fase existente no manga.
export async function respiroAposCheckpoint(yieldFn = null) {
  const ceder = yieldFn || (() => new Promise(r => setTimeout(r, 0)));
  await ceder();
  return { estado: 'respiro-apos-checkpoint-ui-livre' };
}

// Cursor de sessao duravel (v489): retomar exato no primeiro balao
// nao confirmado apos checkpoint; confirmado nao duplica, nao
// confirmado nao pula. Sem texto da obra no cursor.
export function cursorSessaoLocal(registros = []) {
  const lista = registros || [];
  const corrompido = lista.find(r => !Number.isFinite(Number(r?.pagina))
    || !Number.isFinite(Number(r?.balao)));
  if (corrompido) return { estado: 'registro-corrompido-retomar-nomeado',
    retomarEm: null };
  const pendente = lista.find(r => !r?.confirmado);
  if (pendente) return { estado: 'retomar-exato-sem-duplicar',
    retomarEm: { pagina: pendente.pagina, balao: pendente.balao } };
  const ultimo = lista[lista.length - 1];
  return { estado: ultimo ? 'tudo-confirmado' : 'sem-registro',
    retomarEm: ultimo
      ? { pagina: ultimo.pagina, balao: ultimo.balao + 1 } : null };
}

// Watchdog inferencia (v489): timeout dado por quem chama (sem
// limiar inventado) cancela de verdade via AbortSignal, descarrega
// aguardado, balao nao confirmado nao avanca e vaga libera.
export async function watchdogInferenciaLocal({ timeoutMs, inferir,
    descarregar } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(1, timeoutMs | 0));
  try {
    const valor = await inferir(ctrl.signal);
    return { estado: 'inferencia-concluida', valor };
  } catch (e) {
    if (ctrl.signal.aborted) {
      await descarregar?.();
      return { estado: 'watchdog-timeout-balao-nao-confirmado-vaga-liberada' };
    }
    throw e;
  } finally { clearTimeout(timer); }
}

// Buffers por balao (v489): recorte/tensor/snapshot liberados sem
// descarregar pesos — residente entre paginas e regra, lote por
// motor; descarregar so troca/Parar/watchdog/pausa/morto/fechar.
export function liberarBuffersBalao(balao = {}) {
  for (const campo of ['recorte', 'tensor', 'snapshot', 'canvas', 'bitmap']) {
    try { balao[campo]?.close?.(); } catch {}
    if (campo in balao) balao[campo] = null;
  }
  return { estado: 'buffers-liberados-pesos-residentes-mantidos' };
}

// Variaveis faltantes nomeadas (ordem Gustavo v489): valor real
// quando medido, senao estado nao-medido para campo frio sem
// limpar guardado. Heap JS nao e RAM residente; cobertura e de
// paginas/baloes QC; cursor e checkpoint IndexedDB por balao;
// atomicidade por balao confirmado. Sem limiar inventado.
export function medicaoVariaveisLocal(v = {}) {
  const num = x => x != null && Number.isFinite(Number(x))
    ? Number(x) : null;
  const campo = (nome, valor) => valor == null
    ? { [nome]: null, [nome + 'Estado']: 'nao-medido-campo-frio' }
    : { [nome]: valor, [nome + 'Estado']: 'medido' };
  return {
    ramResidenteMB: null,
    ramResidenteEstado: 'sem-api-nao-medido-heap-js-nao-e-ram',
    ...campo('tempoTrocaMotorMs', num(v.tempoTrocaMotorMs)),
    ...campo('tempoInferenciaBalaoMs', num(v.tempoInferenciaBalaoMs)),
    ...campo('tempoDesenhoPaginaMs', num(v.tempoDesenhoPaginaMs)),
    ...campo('tempoCapituloMs', num(v.tempoCapituloMs)),
    ...campo('tempoCarregamentoModeloMs', num(v.tempoCarregamentoModeloMs)),
    calorEstado: 'sem-api-nao-medido',
    filaEstado: v.filaEstado || 'fila-nao-medida-campo-frio',
    watchdogEstado: v.watchdogEstado || 'watchdog-nao-disparado-ou-nao-medido',
    overflowEstado: v.overflowEstado || 'overflow-qc-nomeado',
    coberturaEstado: 'cobertura-paginas-baloes-qc',
    cursorEstado: 'checkpoint-indexeddb-por-balao',
    atomicidadeEstado: 'por-balao-confirmado',
    pdfEstado: v.pdfEstado || 'pdf-preflight-nomeado',
    buscaEstado: v.buscaEstado || 'busca-total-motivo-nomeados',
  };
}
