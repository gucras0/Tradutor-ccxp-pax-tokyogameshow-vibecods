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
  const g31 = e.g31 || avaliarG31(e);
  const g32 = e.g32 || avaliarG32({ ...e, g31 });
  const g33 = e.g33 || avaliarG33({ ...e, g32 });
  const g34 = e.g34 || avaliarG34({ ...e, g33 });
  const g35 = e.g35 || avaliarG35({ ...e, g34 });
  const gates = [g31, g32, g33, g34, g35];
  return { gates, pronto: gates.every(g => g.pronto),
    bloqueios: gates.flatMap(g => g.bloqueios) };
}
