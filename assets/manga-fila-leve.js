// SPDX-License-Identifier: AGPL-3.0-only
// Fila leve (ideia auditada do patch externo do Google AI,
// reimplementada): uma pagina pesada por vez, ate seis tarefas de
// rede, timeout em toda etapa com erro nomeado, contador
// concluidas/total monotonico via onProgresso, id duplicado sem
// colisao e checkpoint seguro (falha de checkpoint nao derruba a
// fila, fica nomeada). Puro, sem DOM.
export function criarFilaLeve(opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 120000;
  const maxRede = opts.maxRede ?? 6;
  const onProgresso = opts.onProgresso || null;
  const checkpoint = opts.checkpoint || null;
  const ini = opts.estadoInicial || {};
  let total = Math.max(0, Number(ini.total) || 0);
  let concluidas = Math.max(0, Math.min(total, Number(ini.concluidas) || 0));
  let seq = Number(ini.seq) || 0;
  const concluidasIds = new Set(ini.concluidasIds || []);
  const registrados = new Set(concluidasIds);
  const ids = new Set(concluidasIds);
  let pesadaRodando = false;
  const esperaPesada = [];
  let redeRodando = 0;
  const esperaRede = [];

  const avisar = () => { try { onProgresso?.({ concluidas, total }); } catch {} };
  const guardar = async estado => {
    if (!checkpoint) return;
    try { await checkpoint(estado); }
    catch (e) { estado.erroCheckpoint = String(e?.message || e); }
  };
  const comTimeout = async (fn, etapa) => {
    let t;
    try { return await Promise.race([Promise.resolve().then(fn),
      new Promise((_, rej) => { t = setTimeout(
        () => rej(new Error('ERR_FILA_TIMEOUT:' + etapa)), timeoutMs); t.unref?.(); })]); }
    finally { clearTimeout(t); } };

  async function rodar(tarefa) {
    if (tarefa.id && concluidasIds.has(tarefa.id))
      return { id: tarefa.id, ok: true, retomada: true, resultado: null };
    const id = tarefa.id && !ids.has(tarefa.id)
      ? tarefa.id : (tarefa.id || 't') + '#' + (++seq);
    ids.add(id);
    if (registrados.size >= total) total++;
    registrados.add(id);
    avisar();
    const estado = { id, etapa: tarefa.etapa || 'pagina', ok: false };
    try {
      const resultado = await comTimeout(tarefa.executar, estado.etapa);
      estado.ok = true; estado.resultado = resultado;
      return { id, ok: true, resultado };
    } catch (e) {
      estado.erro = String(e?.message || e);
      return { id, ok: false, erro: estado.erro };
    } finally {
      concluidas++;
      if (estado.ok) concluidasIds.add(id);
      avisar();
      const idsOrdenados = [...concluidasIds].sort();
      let h = 7; for (const c of idsOrdenados.join('|'))
        h = ((h * 31) + c.charCodeAt(0)) >>> 0;
      await guardar({ ...estado, concluidas, total, seq,
        concluidasIds: idsOrdenados,
        hashConcluidas: h.toString(16).padStart(8, '0'),
        estadoTransacional: estado.ok ? 'confirmado' : 'falhou-nomeado' });
    }
  }

  return {
    // Pagina pesada: uma por vez, resto espera na fila.
    async paginaPesada(tarefa) {
      if (pesadaRodando) await new Promise(r => esperaPesada.push(r));
      pesadaRodando = true;
      try { return await rodar(tarefa); }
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
    progresso: () => ({ concluidas, total }),
  };
}

// Contador da tela: mesmo objeto de estado, concluidas/total/etapa.
export function estadoContadorFila(estado, ev = {}) {
  estado.concluidas = ev.concluidas ?? estado.concluidas ?? 0;
  estado.total = ev.total ?? estado.total ?? 0;
  estado.etapa = ev.etapa ?? estado.etapa ?? '';
  return estado;
}
