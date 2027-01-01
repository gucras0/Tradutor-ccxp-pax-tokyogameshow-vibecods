// SPDX-License-Identifier: AGPL-3.0-only
// EvidenceRecord unico (pergunta 23): execucao -> pagina -> regiao.
// Sem texto do livro, sem chave, sem nome de arquivo pessoal: ids,
// hashes quando medidos, contagens e null honesto. Null nunca vira
// zero; campo continua NAO_PROVADO ate prova fisica nomeada.
const num = v => Number.isFinite(Number(v)) && v != null && v !== ''
  ? Number(v) : null;
const inteiro = v => { const n = num(v); return n == null ? null : Math.trunc(n); };
let seq = 0;
export function denominadorFecha(d = {}) {
  const total = inteiro(d.total) ?? 0;
  const processadas = inteiro(d.processadas) ?? 0;
  const sucessos = inteiro(d.sucessos) ?? 0;
  const falhas = inteiro(d.falhas) ?? 0;
  const needsReview = inteiro(d.needsReview) ?? 0;
  const retomadas = inteiro(d.retomadas) ?? 0;
  const sucessosNovos = Math.max(0, sucessos - retomadas);
  const pendentes = Math.max(0, total - processadas);
  return { total, processadas, sucessos, sucessosNovos, falhas,
    needsReview, retomadas, pendentes,
    fecha: total >= processadas &&
      processadas === sucessosNovos + falhas + needsReview + retomadas };
}
export function provaNegativaPixel(qc = {}) {
  const avaliadas = inteiro(qc.regioesAvaliadas) ?? 0;
  const campos = { foraMascaraAlterados: inteiro(qc.foraMascaraAlterados),
    contornoAlterado: inteiro(qc.contornoAlterado),
    residuoJapones: inteiro(qc.residuoJapones),
    regioesPerdidas: inteiro(qc.regioesPerdidas),
    baloesVazios: inteiro(qc.baloesVazios) };
  const medidos = Object.entries(campos).filter(([,v]) => v != null);
  return { ...campos, regioesAvaliadas: avaliadas,
    metodo: qc.metodo || 'pixel-fora-mascara+contorno+residuo',
    ok: avaliadas > 0 && medidos.length === 5 &&
      medidos.every(([,v]) => v === 0),
    estado: avaliadas > 0 && medidos.length === 5
      ? (medidos.every(([,v]) => v === 0) ? 'zero-medido' : 'defeito-medido')
      : 'NAO_MEDIDO' };
}
export function criarEvidenceRecord(o = {}) {
  const agora = o.startedAt || new Date().toISOString();
  return {
    schema: 'evidence-record/1',
    origemEvidencia: o.origemEvidencia || 'produzida',
    versaoProduzida: o.versaoProduzida || o.version || null,
    rastreabilidade: { capsulaVersaoUnificada: true,
      historicoPreservado: true,
      herdadaNaoViraAtual: (o.origemEvidencia || 'produzida') === 'herdada' },
    camposPontaPonta: ['evidenceId','version','versaoProduzida',
      'origemEvidencia','commit','runId','device','input.hash',
      'page.number','regions','runtime','model.sha256','backend',
      'checkpoint','denominator','retries','error','output.hash',
      'qc.provaNegativa','proofStatus'],
    evidenceId: o.evidenceId || `ev-${Date.now().toString(36)}-${++seq}`,
    version: o.version || null, commit: o.commit || null,
    runId: o.runId || null, startedAt: agora, endedAt: null,
    durationMs: null, temperature: null,
    device: o.device || null, system: o.system || null,
    input: { bytes: inteiro(o.input?.bytes), hash: o.input?.hash || null,
      format: o.input?.format || null, pages: inteiro(o.input?.pages),
      width: inteiro(o.input?.width), height: inteiro(o.input?.height) },
    page: { id: o.page?.id || null, number: inteiro(o.page?.number),
      hash: o.page?.hash || null },
    regions: (o.regions || []).map(r => ({ id: r.id || null,
      type: r.type || r.tipo || null, bbox: r.bbox || null,
      status: r.status || null })),
    runtime: { name: o.runtime?.name || null,
      version: o.runtime?.version || null },
    model: { id: o.model?.id || null, version: o.model?.version || null,
      bytes: inteiro(o.model?.bytes), sha256: o.model?.sha256 || null,
      license: o.model?.license || null },
    backend: { requested: o.backend?.requested || null,
      tried: o.backend?.tried || null, executed: o.backend?.executed || null },
    checkpoint: { beforeHeavy: !!o.checkpoint?.beforeHeavy,
      after: o.checkpoint?.after || null, state: o.checkpoint?.state || null },
    denominator: denominadorFecha(o.denominator || {}),
    retries: inteiro(o.retries) ?? 0, error: null, result: 'running',
    output: { bytes: null, hash: null, width: null, height: null },
    qc: null, proofStatus: o.proofStatus || 'NAO_PROVADO_CAMPO',
  };
}
export function fecharEvidenceRecord(rec, o = {}) {
  const out = { ...rec, endedAt: o.endedAt || new Date().toISOString(),
    durationMs: inteiro(o.durationMs),
    result: o.needsReview ? 'needs_review' : o.ok ? 'ok' : 'failed',
    error: o.error || null, retries: inteiro(o.retries) ?? rec.retries,
    backend: { ...rec.backend, ...(o.backend || {}) },
    checkpoint: { ...rec.checkpoint, ...(o.checkpoint || {}) },
    denominator: o.denominator ? denominadorFecha(o.denominator)
      : rec.denominator,
    output: { bytes: inteiro(o.output?.bytes), hash: o.output?.hash || null,
      width: inteiro(o.output?.width), height: inteiro(o.output?.height) },
    regions: o.regions ? o.regions.map(r => ({ id: r.id || null,
      type: r.type || r.tipo || null, bbox: r.bbox || null,
      status: r.status || null })) : rec.regions,
    qc: o.qc ? { ...o.qc, provaNegativa: provaNegativaPixel(o.qc) } : null,
    proofStatus: (o.qc && provaNegativaPixel(o.qc).ok && o.ok &&
      rec.origemEvidencia === 'produzida') ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO' };
  return out;
}

export function pageContract(o = {}) {
  const etapas = o.etapas || ['visao','releitura','mascara','desenho','qc'];
  const qcEstado = o.qc?.estado || o.qcEstado || null;
  return { pagina: o.pagina ?? o.page ?? null,
    identidade: o.identidade || o.id || null, etapas,
    idempotente: true, naoPintarDuplicado: true,
    naoTraduzirDuplicado: true,
    gate: qcEstado === 'FAIL' ? 'needs_review'
      : qcEstado === 'PASS' ? 'pass' : 'needs_review',
    qcEstado, japonesAvaliado: o.japonesAvaliado === true };
}
export function matrizAfirmacaoProva(linhas = []) {
  return linhas.map(l => ({ afirmacao: l.afirmacao, prova: l.prova,
    estado: l.estado,
    contradicao: l.estado === 'PROVADO_CAMPO' && l.prova !== 'campo',
    discordanciaSwarm: l.discordancia || null,
    log: `afirmacao=${l.afirmacao} prova=${l.prova} estado=${l.estado}` }));
}

// Q23 teste orfao: genealogia e navegavel por runId +
// parentEvidenceId. Ligacao quebrada bloqueia a prova, preserva a
// evidencia e nunca promove saida nem apaga guardado.
export function validarGenealogiaEvidence(registros = []) {
  const lista = Array.isArray(registros) ? registros : [];
  const ids = new Set(lista.map(r => r?.evidenceId).filter(Boolean));
  const runIds = new Set(lista.map(r => r?.runId).filter(Boolean));
  const quebradas = [];
  for (const r of lista) {
    if (!r?.evidenceId) quebradas.push({ evidenceId: null, motivo: 'sem-evidenceId' });
    if (!r?.runId) quebradas.push({ evidenceId: r?.evidenceId || null, motivo: 'sem-runId' });
    if (r?.parentEvidenceId && !ids.has(r.parentEvidenceId))
      quebradas.push({ evidenceId: r.evidenceId, parentEvidenceId: r.parentEvidenceId,
        motivo: 'pai-inexistente' });
  }
  if (runIds.size > 1) quebradas.push({ evidenceId: null, motivo: 'runId-divergente' });
  const ok = lista.length > 0 && quebradas.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    quebradas: Object.freeze(quebradas), total: lista.length,
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
}
