// SPDX-License-Identifier: AGPL-3.0-only
// G31-G33: portao da cadeia nova de producao grafica (patch externo
// auditado 26/12/2026). Historico G0 nao apagado. Evidencia ausente
// bloqueia: nao medido nunca vira aprovado. Puro: nao publica, nao
// fecha ticket, nao inventa campo/temperatura.

export const GATES_PRODUCAO = Object.freeze(['G31', 'G32', 'G33', 'G34', 'G35']);

export function avaliarG31(e = {}) {
  const bloqueios = [];
  if (e.qwenAccepted !== true) bloqueios.push('g31-qwen-nao-aceito');
  if (e.geometriaAlteradaPorIA !== false) bloqueios.push('g31-geometria-nao-provada');
  if (e.irValid !== true) bloqueios.push('g31-latex-ir-invalido');
  if (e.latexUnsafe !== false) bloqueios.push('g31-latex-seguranca-nao-provada');
  if (e.provenanceMissing !== false) bloqueios.push('g31-proveniencia-nao-provada');
  return { gate: 'G31', pronto: bloqueios.length === 0, bloqueios };
}

export function avaliarG32(e = {}) {
  const bloqueios = [];
  if (e.g31?.pronto !== true) bloqueios.push('g32-g31-nao-passa');
  if (e.texOk !== true) bloqueios.push('g32-tex-invalido');
  if (!(Number(e.pdfBytes) > 0)) bloqueios.push('g32-pdf-ausente-ou-nao-medido');
  if (!(Number(e.paginasEntrada) > 0) || !(Number(e.paginasPdf) > 0))
    bloqueios.push('g32-paginas-nao-medidas');
  else if (e.paginasEntrada !== e.paginasPdf)
    bloqueios.push(`g32-paginas-${e.paginasEntrada}-vs-${e.paginasPdf}`);
  if (e.overflow !== false) bloqueios.push('g32-overflow-nao-provado');
  if (e.fontMissing !== false) bloqueios.push('g32-fonte-nao-provada');
  return { gate: 'G32', pronto: bloqueios.length === 0, bloqueios };
}

export function avaliarG33(e = {}) {
  const bloqueios = [];
  if (e.g32?.pronto !== true) bloqueios.push('g33-g32-nao-passa');
  if (e.preflightOk !== true) bloqueios.push('g33-preflight');
  if (e.rasterQcOk !== true) bloqueios.push('g33-raster-qc');
  if (e.bleedOk !== true) bloqueios.push('g33-sangria');
  if (e.trimBleedBoxOk !== true) bloqueios.push('g33-trim-bleedbox');
  if (e.mobileField !== true) bloqueios.push('g33-mobile-nao-provado');
  return { gate: 'G33', pronto: bloqueios.length === 0, bloqueios };
}

// G34: publicacao verificada — Actions e Pages no mesmo commit,
// versao remota igual a esperada. CI local verde nao prova remoto.
export function avaliarG34(e = {}) {
  const bloqueios = [];
  if (e.g33?.pronto !== true) bloqueios.push('g34-g33-nao-passa');
  if (e.actionsOk !== true) bloqueios.push('g34-actions-nao-provado');
  if (e.pagesOk !== true) bloqueios.push('g34-pages-nao-provado');
  const sha = String(e.commitSha || '');
  if (!sha || e.actionsSha !== sha || e.pagesSha !== sha)
    bloqueios.push('g34-sha-divergente-ou-nao-medido');
  if (!e.versaoEsperada || e.versaoRemota !== e.versaoEsperada)
    bloqueios.push('g34-versao-remota-divergente');
  return { gate: 'G34', pronto: bloqueios.length === 0, bloqueios };
}

// G35: campo real e decisao — aparelho nomeado frio, pagina limpa
// conferida e palavra do Gustavo. IA nunca fecha este gate.
export function avaliarG35(e = {}) {
  const bloqueios = [];
  if (e.g34?.pronto !== true) bloqueios.push('g35-g34-nao-passa');
  if (e.aparelhoNomeado !== true) bloqueios.push('g35-aparelho-nao-nomeado');
  if (e.campoFrio !== true) bloqueios.push('g35-campo-frio-nao-provado');
  if (e.paginaLimpa !== true) bloqueios.push('g35-pagina-limpa-nao-provada');
  if (e.palavraGustavo !== true) bloqueios.push('g35-decisao-gustavo-pendente');
  return { gate: 'G35', pronto: bloqueios.length === 0, bloqueios };
}

export function avaliarPortaoProducao(e = {}) {
  // Portao injetado nunca e confiado: reavalia sempre da evidencia
  // crua (furo nomeado na auditoria externa 26/12/2026).
  const g31 = avaliarG31(e);
  const g32 = avaliarG32({ ...e, g31 });
  const g33 = avaliarG33({ ...e, g32 });
  const g34 = avaliarG34({ ...e, g33 });
  const g35 = avaliarG35({ ...e, g34 });
  const gates = [g31, g32, g33, g34, g35];
  return { gates, pronto: gates.every(g => g.pronto),
    bloqueios: gates.flatMap(g => g.bloqueios) };
}

// Ledger da cadeia (delta externo auditado 26/12/2026): cada PASS
// carrega codeSha + inputHash + limiaresUsados iguais aos
// pre-registrados; evidencia velha ou limiar pos-hoc bloqueia.
// Escopo lab compila mas nao alimenta arte final/campo. Ordem de
// publicacao e ENTRADA do G34: o ledger confere, nunca publica.
// Mapa vigente: G34=publicacao verificada, G35=campo+decisao.
export function criarLedgerGates({ codeSha, inputHash, limiares, decisoes } = {}) {
  const state = {}; const log = [];
  const fail = (g, reason) => { log.push({ g, ok: false, reason }); return { ok: false, reason }; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const lim = limiares || {}; const dec = decisoes || {};

  function validar(g, ev) {
    if (g === 'G31') {
      const r = avaliarG31(ev);
      return r.pronto ? true : r.bloqueios[0];
    }
    if (g === 'G32') {
      if (!['lab', 'device'].includes(ev.scope)) return 'ESCOPO_INVALIDO';
      if (lim.pagesEsperadas === null || lim.pagesEsperadas === undefined)
        return 'LIMIARES_NAO_PRE_REGISTRADOS';
      const r = avaliarG32({ ...ev, g31: { pronto: true } });
      if (!r.pronto) return r.bloqueios[0];
      if (ev.paginasPdf !== lim.pagesEsperadas) return 'PAGINAS_DIVERGENTES';
      return true;
    }
    if (g === 'G33') {
      if (state.G32?.ev.scope !== 'device') return 'G32_ESCOPO_LAB_NAO_VALE_CAMPO';
      if (lim.whitelistJapones === null || lim.whitelistJapones === undefined)
        return 'LIMIARES_NAO_PRE_REGISTRADOS';
      if (!eq(ev.qc?.whitelist, lim.whitelistJapones)) return 'WHITELIST_DIVERGENTE';
      for (const [k, max] of Object.entries(lim.qcMax || {})) {
        if (max === null || max === undefined)
          return 'LIMIARES_NAO_PRE_REGISTRADOS:' + k;
        if (typeof ev.qc?.[k] !== 'number' || ev.qc[k] > max)
          return 'QC_FALHOU:' + k;
      }
      const r = avaliarG33({ ...ev, g32: { pronto: true } });
      return r.pronto ? true : r.bloqueios[0];
    }
    if (g === 'G34') {
      if (typeof dec.ordemPublicacao !== 'string' || !dec.ordemPublicacao)
        return 'ORDEM_DE_PUBLICACAO_AUSENTE';
      const r = avaliarG34({ ...ev, g33: { pronto: true } });
      return r.pronto ? true : r.bloqueios[0];
    }
    if (g === 'G35') {
      if (ev.device !== 'Moto G15') return 'DEVICE_ERRADO';
      if (ev.temperature !== 'NOT_MEASURED' &&
          !(typeof ev.temperature === 'number' && ev.temperatureMethod))
        return 'TEMPERATURA_SEM_METODO';
      if (typeof ev.battery !== 'number') return 'BATTERY_NAO_MEDIDA';
      if (!(ev.pages > 0) || ev.success + ev.failed !== ev.pages)
        return 'CONTAGEM_INCONSISTENTE';
      if (lim.overflowMax === null || lim.overflowMax === undefined)
        return 'LIMIARES_NAO_PRE_REGISTRADOS';
      if (ev.overflow > lim.overflowMax) return 'OVERFLOW';
      if (ev.japanese_residue > (lim.qcMax?.japaneseResidual ?? -1))
        return 'RESIDUO_JAPONES';
      const r = avaliarG35({ ...ev, g34: { pronto: true } });
      return r.pronto ? true : r.bloqueios[0];
    }
    return 'GATE_DESCONHECIDO';
  }

  function pass(g, ev) {
    if (!GATES_PRODUCAO.includes(g)) return fail(g, 'GATE_DESCONHECIDO');
    for (const prev of GATES_PRODUCAO.slice(0, GATES_PRODUCAO.indexOf(g)))
      if (state[prev]?.status !== 'PASS')
        return fail(g, 'PRE_REQUISITO_ABERTO:' + prev);
    if (!ev || ev.codeSha !== codeSha) return fail(g, 'SHA_DIVERGENTE');
    if (ev.inputHash !== inputHash) return fail(g, 'INPUT_DIVERGENTE');
    if (!eq(ev.limiaresUsados, limiares)) return fail(g, 'LIMIARES_POS_HOC');
    const v = validar(g, ev);
    if (v !== true) return fail(g, v);
    state[g] = { status: 'PASS', ev }; log.push({ g, ok: true });
    return { ok: true };
  }
  return {
    pass,
    status: () => Object.fromEntries(
      GATES_PRODUCAO.map(g => [g, state[g]?.status ?? 'ABERTO'])),
    // Calculo, nao declaracao: declarar Pronto e do Gustavo.
    pronto: () => GATES_PRODUCAO.every(g => state[g]?.status === 'PASS'),
    log,
  };
}
