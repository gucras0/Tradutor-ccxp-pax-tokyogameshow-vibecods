// SPDX-License-Identifier: AGPL-3.0-only
// Fila leve (ideia auditada do patch externo do Google AI,
// reimplementada): uma pagina pesada por vez, ate seis tarefas de
// rede, timeout em toda etapa com erro nomeado, contador
// concluidas/total monotonico via onProgresso, id duplicado sem
// colisao e checkpoint seguro (falha de checkpoint nao derruba a
// fila, fica nomeada). Puro, sem DOM.
import { criarEvidenceRecord, fecharEvidenceRecord,
  contextoOrigemEvidence, avaliarConsumoEvidence, denominadorFecha }
  from './evidence-record.js?v=1.2.169';
// Hash canonico das concluidas (externa v167): mesmo conjunto =
// mesmo hash em qualquer ordem e nas duas filas; '|' separa ids
// ('ab'+'c' nao colide com 'a'+'bc').
export function hashConcluidasIds(ids = []) {
  let h = 7;
  for (const c of [...ids].map(String).sort().join('|'))
    h = ((h * 31) + c.charCodeAt(0)) >>> 0;
  return h.toString(16).padStart(8, '0');
}
export function criarFilaLeve(opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 120000;
  const maxRede = opts.maxRede ?? 6;
  const onProgresso = opts.onProgresso || null;
  const checkpoint = opts.checkpoint || null;
  const ini = opts.estadoInicial || {};
  let total = Math.max(0, Number(ini.total) || 0);
  // Contador honesto (raiz externa 01/01/2027): concluidas e so
  // sucesso; falha/needsReview/retomada nao inflam concluidas.
  let sucessos = Math.max(0, Math.min(total,
    Number(ini.sucessos ?? ini.concluidas) || 0));
  let processadas = Math.max(0, Number(ini.processadas) || 0);
  let falhas = Math.max(0, Number(ini.falhas) || 0);
  let needsReview = Math.max(0, Number(ini.needsReview) || 0);
  let retomadas = Math.max(0, Number(ini.retomadas) || 0);
  let seq = Number(ini.seq) || 0;
  const concluidasIds = new Set(ini.concluidasIds || []);
  const registrados = new Set(concluidasIds);
  const ids = new Set(concluidasIds);
  let pesadaRodando = false;
  const esperaPesada = [];
  let redeRodando = 0;
  const esperaRede = [];

  const avisar = () => { try { onProgresso?.({ total, processadas, sucessos,
    concluidas: sucessos, falhas, needsReview, retomadas }); } catch {} };
  const guardar = async estado => {
    if (!checkpoint) return;
    try { await checkpoint(estado); }
    catch (e) { estado.erroCheckpoint = String(e?.message || e); }
  };
  const comTimeout = async (fn, etapa) => {
    let t;
    try { return await Promise.race([Promise.resolve().then(fn),
      new Promise((_, rej) => { t = setTimeout(
        () => rej(new Error('ERR_FILA_TIMEOUT:' + etapa)), timeoutMs); })]); } // sem unref: prazo obrigatorio
    finally { clearTimeout(t); } };

  async function rodar(tarefa) {
    if (tarefa.id && concluidasIds.has(tarefa.id)) {
      retomadas++; processadas++; avisar();
      return { id: tarefa.id, ok: true, retomada: true, resultado: null }; }
    const id = tarefa.id && !ids.has(tarefa.id)
      ? tarefa.id : (tarefa.id || 't') + '#' + (++seq);
    ids.add(id);
    if (registrados.size >= total) total++;
    registrados.add(id);
    avisar();
    const estado = { id, etapa: tarefa.etapa || 'pagina', ok: false };
    try {
      // Checkpoint ANTES do pesado: se o aparelho morrer no tile,
      // a retomada sabe qual pagina estava em voo.
      if (tarefa.pesada && checkpoint) await checkpoint({ id,
        etapa: estado.etapa, fase: 'antes-pesada', total, processadas,
        sucessos, concluidas: sucessos, falhas, needsReview, retomadas,
        estadoTransacional: 'antes-pesada' });
      const resultado = await comTimeout(tarefa.executar, estado.etapa);
      estado.needsReview = !!(resultado?.needsReview ||
        resultado?.status === 'needs_review');
      estado.ok = !estado.needsReview; estado.resultado = resultado;
      return { id, ok: estado.ok, needsReview: estado.needsReview, resultado };
    } catch (e) {
      estado.erro = String(e?.message || e);
      return { id, ok: false, erro: estado.erro };
    } finally {
      processadas++;
      if (estado.ok) { sucessos++; concluidasIds.add(id); }
      else if (estado.needsReview) needsReview++;
      else falhas++;
      avisar();
      const idsOrdenados = [...concluidasIds].sort();
      await guardar({ ...estado, total, processadas, sucessos,
        concluidas: sucessos, falhas, needsReview, retomadas, seq,
        concluidasIds: idsOrdenados,
        hashConcluidas: hashConcluidasIds(idsOrdenados),
        estadoTransacional: estado.ok ? 'confirmado'
          : estado.needsReview ? 'needs-review' : 'falhou-nomeado' });
    }
  }

  return {
    // Pagina pesada: uma por vez, resto espera na fila.
    async paginaPesada(tarefa) {
      if (pesadaRodando) await new Promise(r => esperaPesada.push(r));
      pesadaRodando = true;
      try { return await rodar({ ...tarefa, pesada: true }); }
      finally {
        pesadaRodando = false;
        esperaPesada.shift()?.();
      }
    },
    // Rede: ate maxRede ao mesmo tempo.
    async rede(tarefa) {
      if (redeRodando >= maxRede) await new Promise(r => esperaRede.push(r));
      redeRodando++;
      try { return await rodar(tarefa); }
      finally {
        redeRodando--;
        esperaRede.shift()?.();
      }
    },
    progresso: () => ({ total, processadas, sucessos, concluidas: sucessos,
      falhas, needsReview, retomadas }),
  };
}

// Contador da tela: mesmo objeto de estado, concluidas/total/etapa.
export function estadoContadorFila(estado, ev = {}) {
  estado.sucessos = ev.sucessos ?? ev.concluidas ?? estado.sucessos ?? 0;
  estado.concluidas = estado.sucessos;
  estado.total = ev.total ?? estado.total ?? 0;
  estado.processadas = ev.processadas ?? estado.processadas ?? 0;
  estado.falhas = ev.falhas ?? estado.falhas ?? 0;
  estado.needsReview = ev.needsReview ?? estado.needsReview ?? 0;
  estado.retomadas = ev.retomadas ?? estado.retomadas ?? 0;
  estado.etapa = ev.etapa ?? estado.etapa ?? '';
  return estado;
}

// Escala 600 / seis de verdade (Gustavo 01/01/2027): janela
// streaming admite no maximo `janela` paginas vivas. Preparacao
// leve das seis roda simultanea de verdade; etapa pesada (ORT,
// canvas grande, motor local) continua uma por vez por seguranca
// de sessao/memoria; rede ate seis. Nao finge seis pesados: as
// metricas nomeiam maxPreparando, maxPesada e maxRede medidos.
// Fonte pode ser array, iteravel ou async iteravel: com async
// iteravel so a janela e puxada da fonte, resultado nao e retido
// (salvo reterResultados), checkpoint por pagina e retomada por
// id sem reexecutar nem recontar. Falha de uma pagina e isolada.
export async function executarJanelaPaginas(fonte, opts = {}) {
  const janela = Math.max(1, Math.min(6, Number(opts.janela) || 6));
  const maxRede = Math.max(1, Math.min(6, Number(opts.maxRede) || 6));
  const total = Math.max(0, Number(opts.total) ||
    (Array.isArray(fonte) ? fonte.length : 0));
  const concluidasIds = new Set(opts.concluidasIds || []);
  const preparar = opts.preparar || (async item => item);
  const pesada = opts.pesada || (async item => item);
  const rede = opts.rede || null;
  const checkpoint = opts.checkpoint || null;
  const liberar = opts.liberar || null;
  const onProgresso = opts.onProgresso || null;
  const timeouts = { preparar: opts.timeoutPrepararMs ?? opts.timeoutMs ?? 120000,
    pesada: opts.timeoutPesadaMs ?? opts.timeoutMs ?? 180000,
    rede: opts.timeoutRedeMs ?? opts.timeoutMs ?? 180000 };
  const tLote = Date.now();
  let processadas = 0, sucessos = concluidasIds.size, falhas = 0;
  let needsReview = 0, retomadas = 0, somaMsPagina = 0, novas = 0;
  const resultados = [];
  // Consumidor de evidencia da fila (v1.2.166): registro nao fica
  // orfao num push do chamador. A fila acumula, calcula o gate
  // (completude+genealogia+promocao) e entrega (registro, gate)
  // ao onEvidence; retorno da janela traz registros, gates e o
  // agregado. Incompleta bloqueia promocao sem apagar pagina,
  // checkpoint ou evidencia; quem promove e o pipeline.
  const evidenceRecords = [], evidenceGates = [];
  const resolverEvidence = (v, rec) =>
    typeof v === 'function' ? v(rec) : v || null;
  const consumirEvidence = async rec => {
    evidenceRecords.push(rec);
    const gate = avaliarConsumoEvidence(rec,
      { registros: evidenceRecords,
        replay: resolverEvidence(opts.evidenceReplay, rec),
        decisao: resolverEvidence(opts.evidenceDecisao, rec) });
    evidenceGates.push(gate);
    if (opts.onEvidence) {
      try { await opts.onEvidence(rec, gate); }
      catch (e) { try { onProgresso?.({ erroEvidence:
        String(e?.message || e) }); } catch {} }
    }
    return gate;
  };
  const metricas = { maxPreparando: 0, maxPesada: 0, maxRede: 0,
    preparando: 0, pesadaAtiva: 0, redeAtiva: 0, msLote: 0,
    msPorPagina: 0, janela, maxRedeLimite: maxRede,
    heavyConcurrency: 0, heavyConcurrencyAtual: 0,
    sobreposicaoPreparacaoPesadaMs: 0, sobreposicaoRedePesadaMs: 0 };
  let marcaOverlap = null;
  const medirOverlap = () => {
    const agora = Date.now();
    if (marcaOverlap != null) {
      const dt = agora - marcaOverlap;
      if (metricas.preparando > 0 && metricas.pesadaAtiva > 0)
        metricas.sobreposicaoPreparacaoPesadaMs += dt;
      if (metricas.redeAtiva > 0 && metricas.pesadaAtiva > 0)
        metricas.sobreposicaoRedePesadaMs += dt;
    }
    marcaOverlap = agora;
    metricas.heavyConcurrencyAtual = metricas.pesadaAtiva;
    metricas.heavyConcurrency = metricas.maxPesada;
  };
  const semaforo = limite => {
    let ativos = 0; const espera = [];
    return {
      async adquirir() {
        if (ativos >= limite) await new Promise(r => espera.push(r));
        else ativos++;
        let solto = false;
        return () => { if (solto) return; solto = true;
          const proximo = espera.shift();
          if (proximo) proximo(); else ativos--; };
      } };
  };
  const semPrep = semaforo(janela), semPesada = semaforo(1),
    semRede = semaforo(maxRede);
  const avisar = item => { try { onProgresso?.({ total, processadas,
    sucessos, concluidas: sucessos, falhas, needsReview, retomadas,
    id: item?.id, heavyConcurrency: metricas.heavyConcurrency,
    simultaneasPreparacao: metricas.preparando,
    pesadaAtiva: metricas.pesadaAtiva, redeAtiva: metricas.redeAtiva,
    maxPreparando: metricas.maxPreparando, maxPesada: metricas.maxPesada,
    maxRede: metricas.maxRede,
    msPorPagina: novas ? Math.round(somaMsPagina / novas) : 0 }); } catch {} };
  async function etapaOk(nome, fn, item, sem, campo, campoMax) {
    const soltar = await sem.adquirir();
    medirOverlap();
    metricas[campo]++; metricas[campoMax] =
      Math.max(metricas[campoMax], metricas[campo]);
    medirOverlap();
    const ctrl = new AbortController();
    const tarefa = Promise.resolve().then(() => fn(item, ctrl.signal));
    let timer, estourou = false;
    try {
      return await Promise.race([tarefa, new Promise((_, rej) => {
        timer = setTimeout(() => { estourou = true; ctrl.abort();
          rej(new Error('ERR_JANELA_TIMEOUT:' + nome + ':' + (item?.id || ''))); },
          Math.max(1, timeouts[nome])); })]); // sem unref: prazo obrigatorio
    } finally {
      clearTimeout(timer);
      if (estourou) tarefa.catch(() => {}).finally(() => {
        medirOverlap(); metricas[campo]--; medirOverlap(); soltar(); });
      else { medirOverlap(); metricas[campo]--; medirOverlap(); soltar(); }
    }
  }
  async function processar(item) {
    const t0 = Date.now();
    // Contexto de origem por allowlist: campo real do chamador
    // fica, ausente vira null nomeado, extra nao entra.
    const evBase = opts.evidence ? criarEvidenceRecord({
      ...contextoOrigemEvidence(opts.evidence),
      page: { id: item?.id || null,
        number: item?.number ?? item?.pagina ??
        (item?.indice != null ? item.indice + 1 : null),
        hash: item?.pageHash || item?.hash || null },
      regions: item?.regioes || item?.regions || [],
      input: { bytes: item?.bytes ?? item?.size ??
          opts.evidence.input?.bytes ?? null,
        hash: item?.hash || item?.inputHash ||
          opts.evidence.input?.hash || null,
        format: item?.format || opts.evidence.input?.format || null,
        pages: total, width: item?.width ?? null,
        height: item?.height ?? null },
      denominator: { total, processadas, sucessos, falhas, needsReview, retomadas },
    }) : null;
    if (item?.id && concluidasIds.has(item.id)) {
      retomadas++; processadas++;
      if (evBase) await consumirEvidence(
        fecharEvidenceRecord(evBase, { ok: true, retomada: true,
          durationMs: Date.now() - t0,
          checkpoint: { beforeHeavy: false, after: item?.id || null, state: 'retomada' },
          denominator: { total, processadas, sucessos, falhas,
            needsReview, retomadas } }));
      avisar(item);
      try { await liberar?.(item, { retomada: true }); } catch {}
      return;
    }
    let ok = false, revisar = false, erro = null, valor = item;
    let abortado = false;
    try {
      if (opts.signal?.aborted)
        throw Object.assign(new Error('cancelado'), { code: 'aborted' });
      valor = await etapaOk('preparar', preparar, item, semPrep,
        'preparando', 'maxPreparando');
      // Checkpoint ANTES do pesado (morte no tile retoma sabendo
      // a pagina em voo); falha aqui isola a pagina nomeada.
      const antes = opts.checkpointAntesPesada || checkpoint;
      if (antes) { try { await antes({ id: item?.id, fase: 'antes-pesada',
          total, processadas, sucessos, concluidas: sucessos, falhas,
          needsReview, retomadas,
          estadoTransacional: 'antes-pesada' }); }
        catch (e) { throw new Error('ERR_CHECKPOINT_ANTES_PESADA ' +
          String(e?.message || e)); } }
      valor = await etapaOk('pesada', pesada, valor ?? item, semPesada,
        'pesadaAtiva', 'maxPesada');
      if (rede) valor = await etapaOk('rede', rede, valor ?? item,
        semRede, 'redeAtiva', 'maxRede');
      revisar = !!(valor?.needsReview || valor?.status === 'needs_review');
      ok = !revisar;
    } catch (e) {
      if (e?.code === 'aborted' || opts.signal?.aborted) abortado = true;
      else erro = String(e?.message || e);
    } finally {
      if (!abortado) {
        processadas++; novas++; somaMsPagina += Date.now() - t0;
        if (ok) { sucessos++; if (item?.id) concluidasIds.add(item.id); }
        else if (revisar) needsReview++;
        else falhas++;
        if (opts.reterResultados) resultados.push({ id: item?.id, ok,
          needsReview: revisar, resultado: ok || revisar ? valor : null, erro });
        let gatePagina = null;
        if (evBase) gatePagina = await consumirEvidence(
          fecharEvidenceRecord(evBase, { ok, needsReview: revisar,
            error: erro, durationMs: Date.now() - t0,
            checkpoint: { beforeHeavy: !!(opts.checkpointAntesPesada || checkpoint),
              after: item?.id || null, state: ok ? 'confirmado'
              : revisar ? 'needs-review' : 'falhou-nomeado' },
            denominator: { total, processadas, sucessos, falhas,
              needsReview, retomadas },
            regions: valor?.regioes || valor?.regions || item?.regioes || [],
            backend: valor?.backend || null, model: valor?.model || null,
            runtime: valor?.runtime || null, device: valor?.device || null,
            commit: valor?.commit || null, engineRev: valor?.engineRev ?? null,
            qc: valor?.qc || null,
            output: { bytes: valor?.bytes ?? valor?.output?.bytes ??
                valor?.data?.length ?? null,
              hash: valor?.hash || valor?.output?.hash || null,
              width: valor?.output?.width ?? null,
              height: valor?.output?.height ?? null } }));
        if (checkpoint) { try { await checkpoint({ id: item?.id, ok,
            needsReview: revisar, erro, total, processadas, sucessos,
            concluidas: sucessos, falhas, needsReview, retomadas,
            concluidasIds: [...concluidasIds].sort(),
            hashConcluidas: hashConcluidasIds(concluidasIds),
            evidenceGate: gatePagina?.gate || null,
            podePromover: gatePagina?.podePromover || false,
            estadoTransacional: ok ? 'confirmado'
              : revisar ? 'needs-review' : 'falhou-nomeado' }); }
          catch (e) { /* checkpoint falho nomeado, nao derruba */
            try { onProgresso?.({ total, processadas, sucessos,
              concluidas: sucessos, falhas, needsReview, retomadas,
              erroCheckpoint: String(e?.message || e) }); } catch {} } }
        avisar(item);
      }
      if (abortado && evBase)
        await consumirEvidence(fecharEvidenceRecord(evBase,
          { ok: false, error: 'abortado', durationMs: Date.now() - t0,
            checkpoint: { beforeHeavy: !!(opts.checkpointAntesPesada || checkpoint),
              after: item?.id || null, state: 'abortado' },
            denominator: { total, processadas, sucessos, falhas,
              needsReview, retomadas } }));
      try { await liberar?.(item, { ok, needsReview: revisar, erro, abortado }); } catch {}
      const pausa = Number(opts.pausaEntrePaginasMs) || 0;
      if (!abortado && pausa > 0 && processadas % janela === 0)
        await new Promise(r => setTimeout(r, pausa));
    }
    if (abortado)
      throw Object.assign(new Error('cancelado'), { code: 'aborted' });
  }
  const iterador = fonte?.[Symbol.asyncIterator]
    ? fonte[Symbol.asyncIterator]()
    : (async function* () { for (const item of fonte || []) yield item; })();
  const ativos = new Set();
  let fonteFim = false;
  while (!fonteFim || ativos.size) {
    while (!fonteFim && ativos.size < janela) {
      if (opts.signal?.aborted)
        throw Object.assign(new Error('cancelado'), { code: 'aborted' });
      const proximo = await iterador.next();
      if (proximo.done) { fonteFim = true; break; }
      const tarefa = processar(proximo.value)
        .finally(() => ativos.delete(tarefa));
      ativos.add(tarefa);
    }
    if (ativos.size) await Promise.race(ativos);
  }
  medirOverlap();
  metricas.msLote = Date.now() - tLote;
  metricas.msPorPagina = novas ? Math.round(somaMsPagina / novas) : 0;
  metricas.msPorPaginaLote = processadas
    ? Math.round(metricas.msLote / Math.max(1, novas || processadas)) : 0;
  // Agregado do consumidor: denominador final real do lote (o
  // snapshot de cada pagina nao fecha antes da ultima), sem mutar
  // registro. Sem evidencia pedida: BLOCKED nomeado, nada promove.
  const denominadorFinal = { total, processadas, sucessos, falhas,
    needsReview, retomadas };
  const consumosFinais = evidenceRecords.map(rec =>
    avaliarConsumoEvidence(rec, { registros: evidenceRecords,
      replay: resolverEvidence(opts.evidenceReplay, rec),
      decisao: resolverEvidence(opts.evidenceDecisao, rec),
      denominadorFinal }));
  const evidenceOk = evidenceRecords.length > 0 &&
    consumosFinais.every(c => c.ok);
  const evidenceGate = { ok: evidenceOk,
    gate: evidenceOk ? 'PASS' : 'BLOCKED',
    motivo: evidenceRecords.length ? null : 'evidence-nao-solicitada',
    podePromover: evidenceRecords.length > 0 &&
      consumosFinais.every(c => c.podePromover),
    total: evidenceRecords.length,
    completos: consumosFinais.filter(c => c.completude.ok).length,
    bloqueados: consumosFinais.filter(c => !c.ok).map(c => ({
      evidenceId: c.evidenceId, faltantes: c.completude.faltantes,
      genealogia: c.genealogia.ok ? null : c.genealogia.quebradas })),
    genealogia: consumosFinais[0]?.genealogia || null,
    denominador: denominadorFecha(denominadorFinal),
    denominadorFonte: 'final-lote',
    proofStatus: evidenceOk ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    ticketFechado: false, evidenciaPreservada: true,
    saidaPromovida: false, limparDados: false };
  return { total, processadas, sucessos, concluidas: sucessos, falhas,
    needsReview, retomadas,
    concluidasIds: [...concluidasIds], resultados, metricas,
    evidenceRecords, evidenceGates, evidenceGate };
}
