// SPDX-License-Identifier: AGPL-3.0-only
// Dois motores juntos no mesmo fluxo, em sequencia segura
// (Gustavo 22/12 21:41: "parar de travar" + "usar os dois
// juntos"): Smol leve primeiro/reserva, Hy especialista quando
// confirmado e necessario (Smol falhou, ecoou ou deixou residuo
// japones). NUNCA os dois residentes ao mesmo tempo: descarregar
// do anterior e aguardado antes de carregar o proximo. Fila
// serial unica entre runtimes (WebLLM/WASM/wllama nao rodam
// juntos), timeout com cancelamento real (signal + cancelar do
// adaptador, nao Promise.race sozinho), Parar cancela e
// descarrega, motor morto (disposed/device lost/timeout)
// desliga uma vez e nao e chamado de novo nesta sequencia.
// Sem download aqui: adaptador so carrega o que a pessoa
// confirmou; nao confirmado/sem cache = nao-executado nomeado.
// Nao promete "nunca trava": campo/calor/memoria no G15 seguem
// NAO PROVADOS sem campo frio da pessoa.
import { contagemJapones } from './escritas-unicode.js?v=1.2.173';

export const erroMotorMorto = (erro) =>
  /disposed|device.*lost|GPUBuffer|mapAsync|external Instance|VK_ERROR_DEVICE_LOST|out of memory|\bOOM\b|unknown architecture|unsupported architecture|qwen35/i
    .test(String(erro?.message || erro || ''));

// Campo v1.2.32: Qwen devolveu "/ no_think" (eco da instrucao de
// controle) e virou traducao do balao, apagando a da visao.
// Controle de prompt nunca e traducao: limpa think/no_think e,
// se nao sobrar texto, a saida e invalida (fallback nomeado).
export function limparSaidaLocal(saida = '') {
  return String(saida || '')
    // <think> sem fechar (saida cortada) e raciocinio, nunca fala.
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, ' ')
    .replace(/<\/think>/gi, ' ')
    // Com barra: colado, fullwidth ou com espacos. Sem barra exige
    // nothink/no_think; "no think" e ingles de verdade e fica.
    .replace(/[\/／]\s*no[\s_-]*think\b[.!。]?/gi, ' ')
    .replace(/(^|\s)no[_-]?think\b[.!。]?/gi, ' ')
    .replace(/\b(?:weak|continuity)=1\b/gi, ' ')
    .replace(/^\s*(?:dialogue|caption|sfx|sign|editorial|title)\b\s*[:\-]?\s*/i, '')
    .replace(/\s+/g, ' ').trim();
}

const limparErro = (e) => String(e?.message || e || 'erro sem detalhe')
  .replace(/[A-Za-z0-9_\-]{24,}/g,
    // Nome de erro (palavras-com-hifen) fica; chave e token saem.
    t => /^[a-z]+(-[a-z]+)+$/.test(t) ? t : '[removido]').slice(0, 200);

export function criarSequenciaMotores({ motores = [], descansoMs = 250,
    sleep = (ms) => new Promise(r => setTimeout(r, ms)),
    onEvento = () => {} } = {}) {
  const porId = new Map(motores.map(m => [m.id, m]));
  let residente = null;
  let fila = Promise.resolve();
  const mortos = new Set();
  const timeoutsLote = new Map(); // 1o timeout pede grupo menor
  const usados = [];
  const fallbacks = [];
  const lotes = []; // tempo real por grupo, vai no relatorio/ZIP
  // Transferencia menor provada: agrupar por motor. Se o motor
  // residente traduziu o balao anterior, ele tenta primeiro no
  // proximo: sem isso Smol falhando + Hy traduzindo trocava de
  // motor duas vezes por balao (descarregar/recarregar = calor).
  let ultimoSucesso = null;
  const enfileirar = (fn) => {
    const resultado = fila.then(fn, fn);
    fila = resultado.catch(() => {});
    return resultado;
  };
  const descarregarAtual = async (motivo) => {
    if (!residente) return Object.freeze({ confirmado: true,
      motorId: null, motivo, estado: 'nenhum-residente' });
    const motor = porId.get(residente);
    residente = null; // antes de aguardar: ninguem sobe junto
    onEvento({ tipo: 'descarregando', motorId: motor?.id, motivo });
    try { await motor?.descarregar?.(); }
    catch (e) { const erro = limparErro(e);
      onEvento({ tipo: 'descarregar-erro', motorId: motor?.id,
        motivo, erro });
      if (descansoMs > 0) await sleep(descansoMs);
      return Object.freeze({ confirmado: false, motorId: motor?.id || null,
        motivo, estado: 'descarregar-erro', erro }); }
    onEvento({ tipo: 'descarregado', motorId: motor?.id, motivo });
    if (descansoMs > 0) await sleep(descansoMs); // respiro entre motores
    return Object.freeze({ confirmado: true, motorId: motor?.id || null,
      motivo, estado: 'descarregado' });
  };
  const garantirMotor = async (motor, { signal = null, onProgress = null, timeoutMs = 90000 } = {}) => {
    if (residente === motor.id) return;
    await descarregarAtual('trocar-de-motor');
    onEvento({ tipo: 'carregando', motorId: motor.id });
    // Ticket 173: carga fora do timeout pendurou 127s e a aba caiu.
    let timer;
    try {
      await Promise.race([motor.carregar({ signal, onProgress }),
        new Promise((_, rej) => { timer = setTimeout(() => {
          try { motor.cancelar?.('timeout-carga'); } catch {}
          rej(Object.assign(new Error('timeout-carga-motor-local'), { code: 'timeout-carga' }));
        }, timeoutMs); })]);
    } finally { clearTimeout(timer); }
    residente = motor.id;
    onEvento({ tipo: 'residente', motorId: motor.id });
  };
  // Uma tentativa num motor, com timeout que cancela de verdade:
  // aborta o signal entregue ao adaptador E chama cancelar()
  // (interromper/terminar/pararHyMt3). Timeout ou morte marca o
  // motor morto: nao repete balao a balao travando a rodada.
  const tentar = async (motor, texto, { signal, timeoutMs, onProgress }) => {
    await garantirMotor(motor, { signal, onProgress, timeoutMs: Math.max(timeoutMs, 90000) });
    const ctrl = new AbortController();
    let estourou = false;
    const aoAbortarFora = () => ctrl.abort(signal?.reason);
    if (signal?.aborted) ctrl.abort(signal.reason);
    else signal?.addEventListener?.('abort', aoAbortarFora, { once: true });
    const timer = timeoutMs > 0 ? setTimeout(() => {
      estourou = true;
      try { motor.cancelar?.('timeout'); } catch {}
      ctrl.abort(Object.assign(new Error('timeout-motor-local'),
        { name: 'TimeoutError' }));
    }, timeoutMs) : null;
    try {
      const saida = await motor.traduzir(texto,
        { signal: ctrl.signal, onProgress });
      return { ok: true, texto: String(saida?.texto ?? saida ?? ''), medicao: saida?.medicao || null };
    } catch (e) {
      if (signal?.aborted) {
        try { motor.cancelar?.('parar'); } catch {}
        await descarregarAtual('parar');
        throw Object.assign(new Error('parado pela pessoa — motor local cancelado e descarregado'),
          { name: 'AbortError', code: 'aborted' });
      }
      const erro = estourou ? 'timeout-motor-local' : limparErro(e);
      if (estourou || erroMotorMorto(e)) {
        mortos.add(motor.id);
        try { motor.cancelar?.(estourou ? 'timeout' : 'motor-morto'); } catch {}
        await descarregarAtual(estourou ? 'timeout' : 'motor-morto');
        onEvento({ tipo: 'motor-morto', motorId: motor.id, erro });
      }
      return { ok: false, erro, morto: mortos.has(motor.id) };
    } finally {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener?.('abort', aoAbortarFora);
    }
  };
  const validarPadrao = (saida, entrada) => {
    const s = limparSaidaLocal(saida);
    if (!s) return false;
    if (s === String(entrada || '').trim()) return false; // eco
    // Entrada japonesa com residuo japones na saida: necessario
    // tentar o proximo motor (especialista), nao aceitar calado.
    if (contagemJapones(entrada).total > 0 &&
        contagemJapones(s).total > 0) return false;
    return true;
  };
  return {
    // Traduz usando os motores juntos em sequencia: ordem da
    // lista (Smol primeiro), proximo so se falhar/invalido.
    traduzir(texto, { signal = null, timeoutMs = 60000,
        validar = null, onProgress = null } = {}) {
      return enfileirar(async () => {
        if (signal?.aborted)
          throw Object.assign(new Error('parado pela pessoa'),
            { name: 'AbortError', code: 'aborted' });
        const tentativas = [];
        const ordem = ultimoSucesso && residente === ultimoSucesso
          ? [...motores].sort((a, b) =>
              (b.id === ultimoSucesso) - (a.id === ultimoSucesso))
          : motores;
        for (const motor of ordem) {
          if (mortos.has(motor.id)) {
            tentativas.push({ motorId: motor.id, estado: 'morto-desligado' });
            continue;
          }
          if (!motor.confirmado || motor.disponivel === false) {
            tentativas.push({ motorId: motor.id, estado: 'nao-executado',
              motivo: motor.motivoNaoExecutado || 'nao-confirmado' });
            continue;
          }
          let r;
          try {
            r = await tentar(motor, texto, { signal, timeoutMs, onProgress });
          } catch (e) {
            if (e?.code === 'aborted' || signal?.aborted) throw e;
            r = { ok: false, erro: limparErro(e) };
            if (erroMotorMorto(e)) mortos.add(motor.id);
          }
          const limpo = r.ok ? limparSaidaLocal(r.texto) : '';
          if (r.ok && limpo && (validar ? validar(limpo, texto)
              : validarPadrao(limpo, texto))) {
            if (!usados.includes(motor.id)) usados.push(motor.id);
            ultimoSucesso = motor.id;
            return { texto: limpo, motorId: motor.id,
              runtime: motor.runtime || 'nao-nomeado', tentativas,
              medicao: r.medicao || null, saidaLocal: { bruto: String(r.texto || ''), pos: limpo,
                caminho: 'aceito-local' } };
          }
          const motivo = r.ok ? 'saida-invalida-ou-residuo' : r.erro;
          tentativas.saidaLocal = { bruto: String(r.texto || ''),
            pos: limpo, caminho: 'fallback-visao' };
          tentativas.push({ motorId: motor.id, estado: 'falhou', motivo });
          fallbacks.push({ de: motor.id, motivo });
          onEvento({ tipo: 'fallback', motorId: motor.id, motivo });
        }
        return { texto: '', motorId: null, runtime: 'nenhum',
          tentativas, erro: 'nenhum-motor-local-traduziu',
          saidaLocal: tentativas.saidaLocal ||
            { bruto: '', pos: '', caminho: 'nao-executado' } };
      });
    },
    // Lote de pagina #183 em grupos de 3 (Claude Code 21:44,
    // auditado): cada grupo tempo proprio, parcial guardado,
    // erro/tempo real no estado; motor sem lote devolve vazio.
    traduzirLote(textos, { signal = null, timeoutMs = 120000, onProgress = null, contextos = [], falasPorGrupo = 3 } = {}) {
      return enfileirar(async () => {
        if (signal?.aborted) throw Object.assign(new Error('parado pela pessoa'), { name: 'AbortError', code: 'aborted' });
        const saida = textos.map(() => '');
        let motorId = null, medicao = null;
        let ultimoErro = null, algumMorto = false, recuperacao = null;
        for (const motor of motores) {
          if (mortos.has(motor.id)) { algumMorto = true;
            ultimoErro = ultimoErro || ('motor-morto:' + motor.id); continue; }
          if (!motor.confirmado || motor.disponivel === false || !motor.traduzirLote) continue;
          for (let de = 0; de < textos.length && !mortos.has(motor.id); de += falasPorGrupo) {
            const grupo = textos.slice(de, de + falasPorGrupo);
            if (grupo.every((_, i) => saida[de + i])) continue;
            let inicio = null;
            try {
              await garantirMotor(motor, { signal, onProgress, timeoutMs: Math.max(timeoutMs, 90000) });
              inicio = Date.now();
              let timerLote;
              const r = await Promise.race([
                motor.traduzirLote(grupo, { signal, onProgress, contextos: contextos.slice(de, de + falasPorGrupo) }),
                new Promise((_, rej) => { timerLote = setTimeout(() => {
                  try { motor.cancelar?.('timeout-lote'); } catch {}
                  rej(Object.assign(new Error('timeout-lote-motor-local'), { code: 'timeout-lote' }));
                }, timeoutMs); }),
              ]).finally(() => clearTimeout(timerLote));
              const lista = (Array.isArray(r) ? r : r?.textos || []).map(x => limparSaidaLocal(x));
              grupo.forEach((_, i) => { saida[de + i] ||= lista[i] || ''; });
              lotes.push({ loteId: lotes.length + 1, motorId: motor.id, falas: grupo.length, tamanhoPlanejado: falasPorGrupo, ms: Date.now() - inicio, msMedioPorFala: Math.round((Date.now() - inicio) / Math.max(1, grupo.length)), ok: lista.some(Boolean) });
              if (lista.some(Boolean)) { motorId = motor.id; medicao = r?.medicao || null;
                ultimoSucesso = motor.id; if (!usados.includes(motor.id)) usados.push(motor.id); }
              else { ultimoErro = 'lote-vazio-sem-traducao';
                fallbacks.push({ de: motor.id, motivo: ultimoErro }); }
            } catch (e) {
              if (e?.code === 'aborted' || signal?.aborted) throw e;
              const erro = limparErro(e); ultimoErro = erro;
              fallbacks.push({ de: motor.id, motivo: erro });
              if (inicio !== null) lotes.push({ loteId: lotes.length + 1, motorId: motor.id, falas: grupo.length, tamanhoPlanejado: falasPorGrupo, ms: Date.now() - inicio, msMedioPorFala: Math.round((Date.now() - inicio) / Math.max(1, grupo.length)), ok: false });
              onEvento({ tipo: 'fallback', motorId: motor.id, motivo: erro });
              if (e?.code === 'timeout-lote' && textos.length <= falasPorGrupo &&
                  grupo.length > 1 && !(timeoutsLote.get(motor.id) > 0)) {
                timeoutsLote.set(motor.id, 1);
                recuperacao = 'tentar-grupo-menor';
                ultimoErro = 'timeout-lote:tentar-grupo-menor';
                await descarregarAtual('timeout-lote-recuperacao');
              } else if (e?.code === 'timeout-lote' || erroMotorMorto(e)) {
                mortos.add(motor.id); algumMorto = true;
                ultimoErro = 'motor-morto:' + erro;
                onEvento({ tipo: 'motor-morto', motorId: motor.id, erro });
                await descarregarAtual(e?.code === 'timeout-lote' ? 'timeout-lote' : 'motor-morto'); }
              if (inicio === null) break;
            }
          }
        }
        return { textos: saida, motorId, medicao, morto: algumMorto,
          recuperacao, erro: motorId ? null :
            (ultimoErro || 'nenhum-motor-local-traduziu') };
      });
    },
    // Benchmark/prova: usar um motor nomeado, sem fallback.
    traduzirComMotor(motorId, texto, { signal = null,
        timeoutMs = 120000, onProgress = null } = {}) {
      return enfileirar(async () => {
        const motor = porId.get(motorId);
        if (!motor) return { ok: false, erro: 'motor-desconhecido' };
        if (mortos.has(motorId)) return { ok: false, erro: 'morto-desligado' };
        if (!motor.confirmado || motor.disponivel === false)
          return { ok: false, estado: 'nao-executado',
            erro: motor.motivoNaoExecutado || 'nao-confirmado' };
        try {
          return await tentar(motor, texto, { signal, timeoutMs, onProgress });
        } catch (e) {
          if (e?.code === 'aborted' || signal?.aborted)
            return { ok: false, estado: 'parado', erro: 'parado' };
          return { ok: false, erro: limparErro(e) };
        }
      });
    },
    carregarMotor(motorId, opts = {}) {
      return enfileirar(async () => {
        const motor = porId.get(motorId);
        if (!motor) throw new Error('motor-desconhecido');
        await garantirMotor(motor, opts);
        return motorId;
      });
    },
    descarregarAtual(motivo = 'descarregar') {
      return enfileirar(() => descarregarAtual(motivo));
    },
    estado() {
      return { residente, ultimoSucesso, mortos: [...mortos], usados: [...usados],
        fallbacks: [...fallbacks], lotes: lotes.slice(-20),
        motores: motores.map(m => ({ id: m.id, runtime: m.runtime || 'nao-nomeado',
          confirmado: !!m.confirmado, disponivel: m.disponivel !== false,
          morto: mortos.has(m.id) })) };
    },
  };
}
