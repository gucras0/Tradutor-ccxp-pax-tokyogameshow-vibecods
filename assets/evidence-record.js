// SPDX-License-Identifier: AGPL-3.0-only
// EvidenceRecord unico (pergunta 23): execucao -> pagina -> regiao.
// Sem texto do livro, sem chave, sem nome de arquivo pessoal: ids,
// hashes quando medidos, contagens e null honesto. Null nunca vira
// zero; campo continua NAO_PROVADO ate prova fisica nomeada.
const num = v => Number.isFinite(Number(v)) && v != null && v !== ''
  ? Number(v) : null;
const inteiro = v => { const n = num(v); return n == null ? null : Math.trunc(n); };
const sha256Valido = v => /^[0-9a-f]{64}$/i.test(String(v || ''));
const commitValido = v => /^[0-9a-f]{7,40}$/i.test(String(v || ''));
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

// P0-A externa v166: identidade do artefato. Ausente = null
// honesto; CI/Pages/runtime so provam o mesmo artefato com
// versao+commit iguais nos tres (hash igual quando informado).
export function identidadeArtefato(o = {}) {
  const b = o.buildIdentity || o;
  return Object.freeze({
    version: b.version || o.version || null,
    commit: b.commit || o.commit || null,
    buildTime: b.buildTime || null,
    workflowRun: b.workflowRun != null ? String(b.workflowRun) : null,
    artifactHash: b.artifactHash || null });
}
export function validarIdentidadeArtefato(e = {}) {
  const lados = { ci: identidadeArtefato(e.ci || {}),
    pages: identidadeArtefato(e.pages || {}),
    runtime: identidadeArtefato(e.runtime || {}) };
  const problemas = [];
  for (const [lado, id] of Object.entries(lados)) {
    if (!id.version) problemas.push({ eixo: lado + '.version',
      motivo: 'ausente' });
    if (!id.commit) problemas.push({ eixo: lado + '.commit',
      motivo: 'ausente' });
  }
  for (const campo of ['version','commit','artifactHash']) {
    const valores = Object.entries(lados)
      .map(([lado, id]) => [lado, id[campo]])
      .filter(([, v]) => v != null);
    if (campo === 'artifactHash' && valores.length < 2) continue;
    if (new Set(valores.map(([, v]) => v)).size > 1)
      problemas.push({ eixo: campo, motivo: 'divergente',
        valores: Object.fromEntries(valores) });
  }
  const ok = problemas.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    estado: ok ? 'mesmo-artefato' : 'needs_review',
    problemas: Object.freeze(problemas), lados,
    podePromover: false, ticketFechado: false,
    evidenciaPreservada: true, saidaPromovida: false,
    limparDados: false });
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
      'qc.provaNegativa','parentEvidenceId','replay','proofStatus'],
    evidenceId: o.evidenceId || `ev-${Date.now().toString(36)}-${++seq}`,
    parentEvidenceId: o.parentEvidenceId || null,
    version: o.version || null, commit: o.commit || null,
    buildIdentity: identidadeArtefato(o),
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
    // Geracao explicita ou derivada de versao+commit+engineRev;
    // sem os tres, null honesto e replay bloqueia (fail-closed).
    replay: { generation: o.replay?.generation ||
        (o.version && o.commit && (o.engineRev ?? o.replay?.engineRev) != null
          ? `${o.version}+${o.commit}+rev${o.engineRev ?? o.replay.engineRev}` : null),
      inputHash: o.replay?.inputHash || o.input?.hash || null,
      pageNumber: inteiro(o.replay?.pageNumber ?? o.page?.number),
      status: 'NAO_MEDIDO' },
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
    commit: o.commit || rec.commit,
    device: o.device || rec.device,
    runtime: { ...rec.runtime, ...(o.runtime || {}) },
    model: { ...rec.model, ...(o.model || {}) },
    backend: { ...rec.backend, ...(o.backend || {}) },
    checkpoint: { ...rec.checkpoint, ...(o.checkpoint || {}) },
    replay: { ...rec.replay, ...(o.replay || {}) },
    denominator: o.denominator ? denominadorFecha(o.denominator)
      : rec.denominator,
    output: { bytes: inteiro(o.output?.bytes), hash: o.output?.hash || null,
      width: inteiro(o.output?.width), height: inteiro(o.output?.height) },
    regions: o.regions ? o.regions.map(r => ({ id: r.id || null,
      type: r.type || r.tipo || null, bbox: r.bbox || null,
      status: r.status || null })) : rec.regions,
    qc: o.qc ? { ...o.qc, provaNegativa: provaNegativaPixel(o.qc) } : null,
    proofStatus: 'NAO_PROVADO_CAMPO' };
  if (!out.replay.generation && out.version && out.commit &&
      (o.engineRev ?? o.replay?.engineRev) != null)
    out.replay = { ...out.replay,
      generation: `${out.version}+${out.commit}+rev${o.engineRev ?? o.replay.engineRev}` };
  // result != proof: PROVADO_LOCAL so com completude ponta-a-ponta.
  out.proofStatus = validarEvidenceRecordCompleto(out).ok
    ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO';
  return out;
}

// P0.1 gate de completude (patch externo auditado e endurecido):
// nao prova campo; impede evidencia incompleta de se apresentar
// como prova local. Alem dos campos da externa exige device,
// regions, model.id, checkpoint.after, replay.generation,
// denominador fechado total>0, QC zero-medido, result ok sem erro,
// origem produzida na mesma versao e registro fechado.
// P0 adversarial (externa cadeia de prova): rotulo nao e medicao.
// QC zero-medido exige as cinco contagens medidas em zero e
// regioes avaliadas > 0; denominador e recalculado, nao aceito
// pelo fecha declarado; checkpoint so o estado real 'confirmado'.
function qcZeroMedidoReal(pn) {
  return pn?.ok === true && pn?.estado === 'zero-medido' &&
    Number.isFinite(pn.regioesAvaliadas) && pn.regioesAvaliadas > 0 &&
    ['foraMascaraAlterados','contornoAlterado','residuoJapones',
     'regioesPerdidas','baloesVazios'].every(k => pn[k] === 0);
}
function denominadorReal(d) {
  if (!d || !(d.total > 0)) return false;
  // Contagem impossivel nao fecha: negativo, sucesso alem do
  // total ou retomada alem do sucesso sao forja, nao medicao.
  const contagens = [d.total, d.processadas, d.sucessos, d.falhas,
    d.needsReview, d.retomadas];
  if (contagens.some(v => !Number.isFinite(v) || v < 0)) return false;
  if (d.sucessos > d.total || d.retomadas > d.sucessos) return false;
  const calc = denominadorFecha(d);
  return calc.fecha && calc.pendentes === 0 && d.fecha === true &&
    calc.sucessosNovos >= 0;
}
export function validarEvidenceRecordCompleto(rec = {}) {
  const faltantes = [];
  const exige = (nome, valor) => {
    if (valor == null || valor === '' ||
        (typeof valor === 'number' && !Number.isFinite(valor)))
      faltantes.push(nome);
  };
  exige('evidenceId', rec.evidenceId);
  exige('version', rec.version);
  exige('commit', rec.commit);
  exige('runId', rec.runId);
  exige('device', typeof rec.device === 'object'
    ? (rec.device && Object.keys(rec.device).length ? 'ok' : null)
    : rec.device);
  exige('input.hash', rec.input?.hash);
  exige('page.number', rec.page?.number);
  exige('page.hash', rec.page?.hash);
  exige('runtime.name', rec.runtime?.name);
  exige('runtime.version', rec.runtime?.version);
  exige('model.id', rec.model?.id);
  exige('model.sha256', rec.model?.sha256);
  exige('backend.executed', rec.backend?.executed);
  exige('checkpoint.state', rec.checkpoint?.state);
  // So o estado real da fila ('confirmado') vira prova; retomada,
  // needs-review, falha, abort e vocabulario inventado ('complete')
  // bloqueiam, mesmo com result ok preenchido a mao.
  if (rec.checkpoint?.state !== 'confirmado')
    faltantes.push('checkpoint.state-confirmado');
  exige('checkpoint.after', rec.checkpoint?.after);
  exige('replay.generation', rec.replay?.generation);
  exige('output.hash', rec.output?.hash);
  // Hash sem bytes nao identifica artefato: saida vazia/ausente
  // bloqueia nomeada, nunca completa a espinha.
  if (!(rec.output?.bytes > 0)) faltantes.push('output.bytes');
  // Espinha v170: rotulo nao e hash/commit. 'nao-fixado-nomeado',
  // 'main' e generation inventada bloqueiam nomeados.
  if (!commitValido(rec.commit)) faltantes.push('commit-formato');
  for (const [nome, valor] of [['input.hash', rec.input?.hash],
      ['page.hash', rec.page?.hash], ['model.sha256', rec.model?.sha256],
      ['output.hash', rec.output?.hash]])
    if (!sha256Valido(valor)) faltantes.push(nome + '-sha256');
  if (!String(rec.replay?.generation || '').includes(String(rec.version || '')) ||
      !String(rec.replay?.generation || '').includes(String(rec.commit || '')))
    faltantes.push('replay.generation-identidade');
  exige('endedAt', rec.endedAt);
  if (!Array.isArray(rec.regions) || rec.regions.length === 0 ||
      rec.regions.some(r => !r?.id))
    faltantes.push('regions');
  if (!denominadorReal(rec.denominator))
    faltantes.push('denominator.fecha');
  if (!rec.qc?.provaNegativa) faltantes.push('qc.provaNegativa');
  else if (!qcZeroMedidoReal(rec.qc.provaNegativa))
    faltantes.push('qc.provaNegativa.zero-medido');
  // QC de parte das regioes nao e zero-medido da pagina: a
  // cobertura avaliada precisa alcancar as regioes do registro.
  else if (Array.isArray(rec.regions) &&
      rec.qc.provaNegativa.regioesAvaliadas < rec.regions.length)
    faltantes.push('qc.regioesAvaliadas-cobertura');
  // Validador local nunca prova campo; numero de temperatura sem
  // sensor e invencao (null honesto continua passando).
  if (rec.proofStatus === 'PROVADO_CAMPO')
    faltantes.push('proofStatus-nao-campo');
  if (rec.temperature != null)
    faltantes.push('temperature-sem-sensor');
  if (rec.result !== 'ok') faltantes.push('result-ok');
  if (rec.error != null) faltantes.push('error-null');
  if (rec.origemEvidencia !== 'produzida')
    faltantes.push('origemEvidencia-produzida');
  if (!rec.versaoProduzida || rec.versaoProduzida !== rec.version)
    faltantes.push('versaoProduzida=version');
  const ok = faltantes.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    faltantes: Object.freeze(faltantes),
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
}

// P0.7 contexto obrigatorio da execucao (externa replay/campo
// seguro auditado e endurecido): identidade ANTES do pesado, para
// a fila nao produzir evidencia orfa de commit/modelo/runtime.
// backend.executed nao se exige aqui: antes de executar ele ainda
// nao existe e exigi-lo forcaria inventar; exige-se a rota pedida
// (requested ou executed) e o executado real entra na completude
// pos-execucao. Nao prova campo; ausencia = BLOCKED nomeado.
export function validarContextoExecucaoEvidence(o = {}) {
  const faltantes = [];
  const exige = (nome, valor) => {
    if (valor == null || valor === '' ||
        (typeof valor === 'number' && !Number.isFinite(valor)))
      faltantes.push(nome);
  };
  exige('version', o.version);
  exige('commit', o.commit);
  exige('runId', o.runId);
  exige('device', typeof o.device === 'object'
    ? (o.device && Object.keys(o.device).length ? 'ok' : null)
    : o.device);
  exige('runtime.name', o.runtime?.name);
  exige('runtime.version', o.runtime?.version);
  exige('model.id', o.model?.id);
  exige('model.sha256', o.model?.sha256);
  exige('backend.requested|executed',
    o.backend?.requested || o.backend?.executed);
  if (!commitValido(o.commit)) faltantes.push('commit-formato');
  if (!sha256Valido(o.model?.sha256)) faltantes.push('model.sha256-formato');
  // Geracao derivavel: replay.generation explicita ou
  // version+commit+engineRev; sem isso replay nasce bloqueado.
  if (!o.replay?.generation &&
      !(o.version && o.commit && (o.engineRev ?? o.replay?.engineRev) != null))
    faltantes.push('replay.generation|engineRev');
  if (o.origemEvidencia && o.origemEvidencia !== 'produzida')
    faltantes.push('origemEvidencia-produzida');
  if (o.versaoProduzida && o.version && o.versaoProduzida !== o.version)
    faltantes.push('versaoProduzida=version');
  const ok = faltantes.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    faltantes: Object.freeze(faltantes),
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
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
  if (ids.size !== lista.filter(r => r?.evidenceId).length)
    quebradas.push({ evidenceId: null, motivo: 'evidenceId-duplicado' });
  // P0.3 ciclo A->B->A (e auto-pai): bloqueia, preserva tudo.
  const porId = new Map(lista.filter(r => r?.evidenceId)
    .map(r => [r.evidenceId, r]));
  const ciclos = new Set();
  for (const inicio of lista) {
    const visitados = new Set(); let atual = inicio;
    while (atual?.parentEvidenceId) {
      if (visitados.has(atual.evidenceId)) {
        if (!ciclos.has(inicio.evidenceId)) {
          ciclos.add(inicio.evidenceId);
          quebradas.push({ evidenceId: inicio.evidenceId || null,
            motivo: 'ciclo-genealogico' });
        }
        break;
      }
      visitados.add(atual.evidenceId);
      atual = porId.get(atual.parentEvidenceId);
      if (!atual) break;
    }
  }
  const ok = lista.length > 0 && quebradas.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    quebradas: Object.freeze(quebradas), total: lista.length,
    evidenceIds: Object.freeze(lista.map(r => r?.evidenceId || null)),
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
}

// P0.4 canonicalizacao deterministica (patch externo Cielo/replay
// auditado e endurecido): compara decisao, nao identidade temporal.
// Fora: evidenceId, parentEvidenceId, runId, startedAt, endedAt,
// durationMs e retries (tentativas podem variar sem mudar decisao).
// backend so o executado: requested/tried sao rota, nao resultado.
// Canonical igual NAO prova sozinho: null==null continua bloqueado
// pelo validarReplayEvidence abaixo (fail-closed).
function ordenarObjeto(v) {
  if (Array.isArray(v)) return v.map(ordenarObjeto);
  if (v && typeof v === 'object')
    return Object.keys(v).sort().reduce((out, chave) => {
      if (v[chave] !== undefined) out[chave] = ordenarObjeto(v[chave]);
      return out;
    }, {});
  return v ?? null;
}
export function canonicalizarReplayEvidence(rec = {}) {
  return ordenarObjeto({
    version: rec.version ?? null,
    versaoProduzida: rec.versaoProduzida ?? null,
    commit: rec.commit ?? null,
    generation: rec.replay?.generation ?? null,
    origemEvidencia: rec.origemEvidencia ?? null,
    input: { bytes: rec.input?.bytes ?? null,
      hash: rec.input?.hash ?? rec.replay?.inputHash ?? null,
      format: rec.input?.format ?? null, pages: rec.input?.pages ?? null,
      width: rec.input?.width ?? null, height: rec.input?.height ?? null },
    page: { id: rec.page?.id ?? null,
      number: rec.page?.number ?? rec.replay?.pageNumber ?? null,
      hash: rec.page?.hash ?? null },
    regions: rec.regions || [],
    runtime: { name: rec.runtime?.name ?? null,
      version: rec.runtime?.version ?? null },
    model: { id: rec.model?.id ?? null, version: rec.model?.version ?? null,
      sha256: rec.model?.sha256 ?? null },
    backend: { executed: rec.backend?.executed ?? null },
    checkpoint: { beforeHeavy: !!rec.checkpoint?.beforeHeavy,
      after: rec.checkpoint?.after ?? null,
      state: rec.checkpoint?.state ?? null },
    denominator: rec.denominator ?? null,
    result: rec.result ?? null, error: rec.error ?? null,
    output: { hash: rec.output?.hash ?? null,
      bytes: rec.output?.bytes ?? null, width: rec.output?.width ?? null,
      height: rec.output?.height ?? null },
    qc: rec.qc ? { ...rec.qc,
      provaNegativa: rec.qc.provaNegativa ?? null } : null,
  });
}

// Replay Evidence Gate (patch externo auditado e endurecido):
// igualdade de null NAO prova nada. Exige geracao, hashes, pagina,
// resultado ok, QC zero-medido, checkpoint, denominador fechado
// com total>0, evidencia produzida e ids distintos. Divergencia ou
// campo ausente = BLOCKED, preserva tudo, nao promove, nao apaga.
// Replay igual prova equivalencia local da decisao, nunca campo.
export function validarReplayEvidence(original = {}, reproduzida = {}) {
  const divergencias = [];
  const campo = (nome, a, b) => {
    if (a == null || b == null || a !== b)
      divergencias.push({ campo: nome, original: a ?? null,
        reproduzida: b ?? null });
  };
  campo('generation', original.replay?.generation ?? null,
    reproduzida.replay?.generation ?? null);
  campo('input.hash', original.input?.hash ?? original.replay?.inputHash ?? null,
    reproduzida.input?.hash ?? reproduzida.replay?.inputHash ?? null);
  campo('page.number', original.page?.number ?? original.replay?.pageNumber ?? null,
    reproduzida.page?.number ?? reproduzida.replay?.pageNumber ?? null);
  campo('result', original.result ?? null, reproduzida.result ?? null);
  campo('output.hash', original.output?.hash ?? null,
    reproduzida.output?.hash ?? null);
  const qc = r => r.qc?.provaNegativa ? JSON.stringify(
    ['regioesAvaliadas','foraMascaraAlterados','contornoAlterado',
     'residuoJapones','regioesPerdidas','baloesVazios','ok','estado']
    .map(k => r.qc.provaNegativa[k] ?? null)) : null;
  campo('qc.provaNegativa', qc(original), qc(reproduzida));
  campo('checkpoint.state', original.checkpoint?.state ?? null,
    reproduzida.checkpoint?.state ?? null);
  campo('checkpoint.after', original.checkpoint?.after ?? null,
    reproduzida.checkpoint?.after ?? null);
  // P0.5 modelo/backend/versao entram no replay (externa Cielo):
  // mesma decisao com outro modelo ou backend nao e replay igual.
  campo('version', original.version ?? null, reproduzida.version ?? null);
  campo('commit', original.commit ?? null, reproduzida.commit ?? null);
  campo('model.id', original.model?.id ?? null,
    reproduzida.model?.id ?? null);
  campo('model.sha256', original.model?.sha256 ?? null,
    reproduzida.model?.sha256 ?? null);
  campo('backend.executed', original.backend?.executed ?? null,
    reproduzida.backend?.executed ?? null);
  // page.hash: ambos null nao bloqueia (completude nao exige);
  // um presente e outro ausente/divergente bloqueia nomeado.
  if ((original.page?.hash ?? null) !== (reproduzida.page?.hash ?? null))
    divergencias.push({ campo: 'page.hash',
      original: original.page?.hash ?? null,
      reproduzida: reproduzida.page?.hash ?? null });
  // Canonical: qualquer eixo restante (regions, denominator,
  // runtime, output bytes/dimensoes, error) divergente bloqueia
  // nomeando a chave, sem despejar o objeto inteiro na divergencia.
  const canonA = canonicalizarReplayEvidence(original);
  const canonB = canonicalizarReplayEvidence(reproduzida);
  for (const chave of Object.keys(canonA))
    if (JSON.stringify(canonA[chave]) !== JSON.stringify(canonB[chave]) &&
        !divergencias.some(d => d.campo === chave ||
          d.campo.startsWith(chave + '.')))
      divergencias.push({ campo: 'canonical.' + chave,
        original: null, reproduzida: null });
  for (const [rotulo, r] of [['original', original], ['reproduzida', reproduzida]]) {
    if (!r.evidenceId) divergencias.push({ campo: rotulo + '.evidenceId',
      original: original.evidenceId ?? null,
      reproduzida: reproduzida.evidenceId ?? null });
    if (r.result !== 'ok') divergencias.push({ campo: rotulo + '.result-ok',
      original: original.result ?? null, reproduzida: reproduzida.result ?? null });
    if (!qcZeroMedidoReal(r.qc?.provaNegativa))
      divergencias.push({ campo: rotulo + '.qc-zero-medido',
        original: original.qc?.provaNegativa?.estado ?? null,
        reproduzida: reproduzida.qc?.provaNegativa?.estado ?? null });
    if (r.checkpoint?.state !== 'confirmado')
      divergencias.push({ campo: rotulo + '.checkpoint-confirmado',
        original: original.checkpoint?.state ?? null,
        reproduzida: reproduzida.checkpoint?.state ?? null });
    if (!denominadorReal(r.denominator))
      divergencias.push({ campo: rotulo + '.denominator',
        original: original.denominator?.total ?? null,
        reproduzida: reproduzida.denominator?.total ?? null });
    if (r.origemEvidencia !== 'produzida')
      divergencias.push({ campo: rotulo + '.origemEvidencia',
        original: original.origemEvidencia ?? null,
        reproduzida: reproduzida.origemEvidencia ?? null });
  }
  if (original.evidenceId && original.evidenceId === reproduzida.evidenceId)
    divergencias.push({ campo: 'evidenceId-distinto',
      original: original.evidenceId, reproduzida: reproduzida.evidenceId });
  // runId ausente bloqueia (externa P0 completo): replay sem
  // identidade de execucao dos dois lados nao prova nada. RunIds
  // iguais NAO bloqueiam aqui: reexecucao dentro da mesma run
  // (retomada) e legitima e os testes locais provam esse caminho;
  // campo A->B usa runs distintas pelo protocolo, nao pelo gate.
  if (!original.runId || !reproduzida.runId)
    divergencias.push({ campo: 'runId-ausente',
      original: original.runId ?? null,
      reproduzida: reproduzida.runId ?? null });
  const ok = divergencias.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    status: ok ? 'REPLAY_EQUIVALENTE' : 'REPLAY_DIVERGENTE',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    originalEvidenceId: original.evidenceId || null,
    reproducedEvidenceId: reproduzida.evidenceId || null,
    // runId identifica a execucao, nao a equivalencia: fica no
    // relatorio da auditoria, fora do canonical (externa corrigiu).
    originalRunId: original.runId || null,
    reproducedRunId: reproduzida.runId || null,
    divergencias: Object.freeze(divergencias),
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
}

// P0.6 gate unico de promocao (externa Cielo/replay auditado e
// endurecido): nenhum componente isolado declara pagina pronta.
// Diferente da proposta, genealogia e replay sao OBRIGATORIOS e
// precisam estar ligados a ESTA evidencia; ausencia bloqueia.
// PASS = podePromover; saidaPromovida continua false porque quem
// promove e o pipeline, nao o gate. Nao prova campo.
export function gatePromocaoEvidence({ evidence, genealogia = null,
    replay = null, decisao = null, decision = null } = {}) {
  const problemas = [];
  const completude = validarEvidenceRecordCompleto(evidence || {});
  if (!completude.ok)
    problemas.push({ eixo: 'completude', faltantes: completude.faltantes });
  if (!genealogia)
    problemas.push({ eixo: 'genealogia', motivo: 'ausente' });
  else if (genealogia.ok !== true || genealogia.gate !== 'PASS' ||
      !Array.isArray(genealogia.evidenceIds) ||
      !(genealogia.total > 0))
    problemas.push({ eixo: 'genealogia', motivo: genealogia.quebradas ||
      'estrutura-incompleta' });
  else if (!genealogia.evidenceIds.includes(evidence?.evidenceId))
    problemas.push({ eixo: 'genealogia', motivo: 'nao-ligada-a-evidencia' });
  if (!replay)
    problemas.push({ eixo: 'replay', motivo: 'ausente' });
  else if (replay.ok !== true || replay.gate !== 'PASS' ||
      replay.status !== 'REPLAY_EQUIVALENTE' ||
      !Array.isArray(replay.divergencias) ||
      replay.divergencias.length !== 0)
    problemas.push({ eixo: 'replay', divergencias: replay.divergencias ||
      'estrutura-incompleta' });
  else if (replay.originalEvidenceId !== evidence?.evidenceId &&
      replay.reproducedEvidenceId !== evidence?.evidenceId)
    problemas.push({ eixo: 'replay', motivo: 'nao-ligado-a-evidencia' });
  if (evidence?.result !== 'ok')
    problemas.push({ eixo: 'resultado', result: evidence?.result || null });
  if (!qcZeroMedidoReal(evidence?.qc?.provaNegativa))
    problemas.push({ eixo: 'qc',
      estado: evidence?.qc?.provaNegativa?.estado || 'NAO_MEDIDO' });
  // Decisao explicita obrigatoria (externa cadeia de prova):
  // promover sem decisao e promocao falsa; ausente bloqueia.
  // Quem promove e o pipeline/Gustavo, nunca este gate.
  const dec = decisao ?? decision;
  if (dec?.promover !== true)
    problemas.push({ eixo: 'decisao', motivo: dec == null
      ? 'decisao-ausente' : 'promocao-nao-autorizada' });
  const ok = problemas.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    podePromover: ok, ticketFechado: false,
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    problemas: Object.freeze(problemas),
    evidenciaPreservada: true, saidaPromovida: false, limparDados: false });
}

// Pipeline fiado (v1.2.166): contexto de origem com campos reais
// ou null nomeado, consumidor/gate, export sanitizado p/ ZIP e
// replay executavel A->B. Nada aqui promove saida, apaga guardado
// ou fecha ticket; promocao continua decisao do pipeline/pessoa.

// Allowlist da origem: so identidade da execucao entra; chave,
// nome de arquivo, texto e qualquer campo extra ficam fora.
// Ausente = null nomeado, nunca inventado nem zero.
export function contextoOrigemEvidence(o = {}) {
  const device = typeof o.device === 'string' ? o.device
    : o.device && typeof o.device === 'object'
      ? Object.freeze({ name: o.device.name || null,
          model: o.device.model || null,
          platform: o.device.platform || null })
      : null;
  return Object.freeze({
    evidenceId: o.evidenceId || null,
    parentEvidenceId: o.parentEvidenceId || null,
    version: o.version || null,
    versaoProduzida: o.versaoProduzida || o.version || null,
    origemEvidencia: o.origemEvidencia || null,
    commit: o.commit || null,
    buildIdentity: identidadeArtefato(o),
    runId: o.runId || null,
    engineRev: inteiro(o.engineRev ?? o.replay?.engineRev),
    device, system: typeof o.system === 'string' ? o.system : null,
    runtime: Object.freeze({ name: o.runtime?.name || null,
      version: o.runtime?.version || null }),
    model: Object.freeze({ id: o.model?.id || null,
      version: o.model?.version || null,
      bytes: inteiro(o.model?.bytes),
      sha256: o.model?.sha256 || null,
      license: o.model?.license || null }),
    backend: Object.freeze({ requested: o.backend?.requested || null,
      tried: o.backend?.tried || null,
      executed: o.backend?.executed || null }),
    replay: Object.freeze({ generation: o.replay?.generation || null,
      engineRev: inteiro(o.replay?.engineRev ?? o.engineRev),
      inputHash: o.replay?.inputHash || o.input?.hash || null,
      pageNumber: inteiro(o.replay?.pageNumber ?? o.page?.number) }),
  });
}

// Cadeia Evidence->artefato (externa percentual/QC, ataque
// pagina 30/31): nao basta Evidence existir nem estar completa;
// o artefato precisa ser DESTA evidencia: mesma pagina (id e
// numero quando informados), mesmo output hash e mesmo
// checkpoint. Divergente/ausente bloqueia sem apagar nada.
export function validarCadeiaEvidenceArtefato(evidence = {}, artefato = null) {
  const problemas = [];
  if (!artefato || typeof artefato !== 'object')
    problemas.push({ eixo: 'artefato', motivo: 'ausente' });
  else {
    if (artefato.pageId != null &&
        artefato.pageId !== evidence?.page?.id)
      problemas.push({ eixo: 'artefato.pageId',
        evidence: evidence?.page?.id || null, artefato: artefato.pageId });
    if (artefato.pageNumber != null &&
        Number(artefato.pageNumber) !== Number(evidence?.page?.number))
      problemas.push({ eixo: 'artefato.pageNumber',
        evidence: evidence?.page?.number ?? null,
        artefato: artefato.pageNumber });
    if (!artefato.outputHash ||
        artefato.outputHash !== evidence?.output?.hash)
      problemas.push({ eixo: 'artefato.outputHash',
        evidence: evidence?.output?.hash || null,
        artefato: artefato.outputHash || null });
    if (artefato.checkpointAfter != null &&
        artefato.checkpointAfter !== evidence?.checkpoint?.after)
      problemas.push({ eixo: 'artefato.checkpointAfter',
        evidence: evidence?.checkpoint?.after || null,
        artefato: artefato.checkpointAfter });
  }
  const ok = problemas.length === 0;
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    podePromover: false, problemas: Object.freeze(problemas),
    evidenceId: evidence?.evidenceId || null,
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    ticketFechado: false, evidenciaPreservada: true,
    saidaPromovida: false, limparDados: false });
}

// Consumidor unico: completude + genealogia da lista acumulada +
// gate de promocao ligado a ESTA evidencia. gate PASS aqui e
// completude/genealogia; podePromover so com replay equivalente e
// decisao explicita. denominadorFinal (contadores reais do lote
// ao fechar) avalia sem mutar o registro emitido.
export function avaliarConsumoEvidence(rec = {}, opts = {}) {
  const lista = Array.isArray(opts.registros) && opts.registros.length
    ? opts.registros : [rec];
  const genealogia = validarGenealogiaEvidence(lista);
  const alvo = opts.denominadorFinal
    ? { ...rec, denominator: denominadorFecha(opts.denominadorFinal) }
    : rec;
  const completude = validarEvidenceRecordCompleto(alvo);
  const promocao = gatePromocaoEvidence({ evidence: alvo, genealogia,
    replay: opts.replay || null, decisao: opts.decisao || null });
  const cadeiaArtefato = opts.artefato !== undefined
    ? validarCadeiaEvidenceArtefato(alvo, opts.artefato) : null;
  const identidade = opts.identidadeArtefato !== undefined
    ? validarIdentidadeArtefato(opts.identidadeArtefato) : null;
  const ok = completude.ok && genealogia.ok &&
    (!cadeiaArtefato || cadeiaArtefato.ok) &&
    (!identidade || identidade.ok);
  return Object.freeze({ ok, gate: ok ? 'PASS' : 'BLOCKED',
    evidenceId: rec?.evidenceId || null, completude, genealogia,
    cadeiaArtefato, identidadeArtefato: identidade,
    promocao, podePromover: promocao.podePromover,
    proofStatus: completude.proofStatus, ticketFechado: false,
    evidenciaPreservada: true, saidaPromovida: false,
    limparDados: false });
}

// Export sanitizado: rebuild por allowlist. Segredo, caminho,
// nome de arquivo e texto nao saem; erro so como codigo nomeado;
// proofStatus e recalculado (forjado rebaixa); denominador e QC
// sao recalculados das contagens, rotulo nao vira medicao.
const SEGREDO_EVIDENCE =
  /api[-_ ]?key|access[-_ ]?token|refresh[-_ ]?token|\btoken\b|secret|password|senha|bearer|authorization|credential/i;
function textoSeguroEvidence(v, hash = false) {
  if (typeof v !== 'string' || !v) return null;
  if (SEGREDO_EVIDENCE.test(v)) return null;
  if (/sk-[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{8,}/.test(v)) return null;
  if (!hash && (/[\\/]/.test(v) ||
      /\.(cbz|zip|pdf|epub|png|jpe?g|webp|txt|md)$/i.test(v)))
    return null;
  return v;
}
function erroSeguroEvidence(v) {
  if (typeof v !== 'string' || !v) return null;
  return /^[A-Za-z0-9][A-Za-z0-9_:\-. ]{0,79}$/.test(v) &&
    textoSeguroEvidence(v) ? v : null;
}
function bboxSeguroEvidence(b) {
  if (Array.isArray(b))
    return b.length && b.every(n => Number.isFinite(Number(n)))
      ? b.slice(0, 8).map(Number) : null;
  if (b && typeof b === 'object') {
    const out = {};
    for (const k of ['x','y','w','h','x0','y0','x1','y1','width','height'])
      if (Number.isFinite(Number(b[k])) && b[k] != null)
        out[k] = Number(b[k]);
    return Object.keys(out).length ? out : null;
  }
  return null;
}
export function sanitizarEvidenceRecord(rec = {}) {
  const ctx = contextoOrigemEvidence(rec);
  const pn = rec.qc?.provaNegativa || null;
  const limpo = {
    schema: 'evidence-record/1',
    evidenceId: textoSeguroEvidence(rec.evidenceId),
    parentEvidenceId: textoSeguroEvidence(rec.parentEvidenceId),
    version: textoSeguroEvidence(ctx.version),
    versaoProduzida: textoSeguroEvidence(ctx.versaoProduzida),
    origemEvidencia: textoSeguroEvidence(ctx.origemEvidencia),
    rastreabilidade: { capsulaVersaoUnificada: true,
      historicoPreservado: true,
      herdadaNaoViraAtual: ctx.origemEvidencia === 'herdada' },
    commit: textoSeguroEvidence(ctx.commit),
    buildIdentity: { version: textoSeguroEvidence(ctx.buildIdentity.version),
      commit: textoSeguroEvidence(ctx.buildIdentity.commit),
      buildTime: textoSeguroEvidence(ctx.buildIdentity.buildTime),
      workflowRun: textoSeguroEvidence(ctx.buildIdentity.workflowRun),
      artifactHash: textoSeguroEvidence(ctx.buildIdentity.artifactHash, true) },
    runId: textoSeguroEvidence(ctx.runId),
    startedAt: textoSeguroEvidence(rec.startedAt),
    endedAt: textoSeguroEvidence(rec.endedAt),
    durationMs: inteiro(rec.durationMs),
    // Temperatura sem sensor nao e lavada p/ null: valor presente
    // continua presente e a completude bloqueia nomeado.
    temperature: Number.isFinite(rec.temperature)
      ? rec.temperature : null,
    device: typeof ctx.device === 'string'
      ? textoSeguroEvidence(ctx.device)
      : ctx.device ? { name: textoSeguroEvidence(ctx.device.name),
          model: textoSeguroEvidence(ctx.device.model),
          platform: textoSeguroEvidence(ctx.device.platform) } : null,
    system: textoSeguroEvidence(ctx.system),
    input: { bytes: inteiro(rec.input?.bytes),
      hash: textoSeguroEvidence(rec.input?.hash, true),
      format: textoSeguroEvidence(rec.input?.format),
      pages: inteiro(rec.input?.pages),
      width: inteiro(rec.input?.width),
      height: inteiro(rec.input?.height) },
    page: { id: textoSeguroEvidence(rec.page?.id),
      number: inteiro(rec.page?.number),
      hash: textoSeguroEvidence(rec.page?.hash, true) },
    regions: (Array.isArray(rec.regions) ? rec.regions : [])
      .map(r => ({ id: textoSeguroEvidence(r?.id),
        type: textoSeguroEvidence(r?.type || r?.tipo),
        bbox: bboxSeguroEvidence(r?.bbox),
        status: textoSeguroEvidence(r?.status) })),
    runtime: { name: textoSeguroEvidence(ctx.runtime.name),
      version: textoSeguroEvidence(ctx.runtime.version) },
    model: { id: textoSeguroEvidence(ctx.model.id),
      version: textoSeguroEvidence(ctx.model.version),
      bytes: ctx.model.bytes,
      sha256: textoSeguroEvidence(ctx.model.sha256, true),
      license: textoSeguroEvidence(ctx.model.license) },
    backend: { requested: textoSeguroEvidence(ctx.backend.requested),
      tried: textoSeguroEvidence(ctx.backend.tried),
      executed: textoSeguroEvidence(ctx.backend.executed) },
    checkpoint: { beforeHeavy: !!rec.checkpoint?.beforeHeavy,
      after: textoSeguroEvidence(rec.checkpoint?.after),
      state: textoSeguroEvidence(rec.checkpoint?.state) },
    replay: { generation: textoSeguroEvidence(ctx.replay.generation),
      inputHash: textoSeguroEvidence(ctx.replay.inputHash, true),
      pageNumber: ctx.replay.pageNumber,
      status: textoSeguroEvidence(rec.replay?.status) || 'NAO_MEDIDO' },
    denominator: denominadorFecha(rec.denominator || {}),
    retries: inteiro(rec.retries),
    // Erro inseguro nao vira null (lavaria falha em completo):
    // vira codigo nomeado que mantem o bloqueio sem vazar nada.
    error: rec.error
      ? erroSeguroEvidence(rec.error) || 'erro-omitido-sanitizado'
      : null,
    result: textoSeguroEvidence(rec.result),
    output: { bytes: inteiro(rec.output?.bytes),
      hash: textoSeguroEvidence(rec.output?.hash, true),
      width: inteiro(rec.output?.width),
      height: inteiro(rec.output?.height) },
    qc: pn ? { provaNegativa: provaNegativaPixel({
      regioesAvaliadas: pn.regioesAvaliadas,
      foraMascaraAlterados: pn.foraMascaraAlterados,
      contornoAlterado: pn.contornoAlterado,
      residuoJapones: pn.residuoJapones,
      regioesPerdidas: pn.regioesPerdidas,
      baloesVazios: pn.baloesVazios,
      metodo: textoSeguroEvidence(pn.metodo) || undefined }) } : null,
    proofStatus: 'NAO_PROVADO_CAMPO',
  };
  limpo.proofStatus = validarEvidenceRecordCompleto(limpo).proofStatus;
  return limpo;
}

// Campo 02/01/2027 09:55: evidence.json do CBZ saiu vazio
// (records [], total 0) porque registro so nascia nas janelas
// upscale/reducao-seis; Retomar reaproveitando guardado nao roda
// janela e o desenho/QC final nao criava registro. Saida real
// sempre gera registro por pagina: hash/bytes medidos do arquivo
// empacotado, regioes contadas, residuo/sem-traducao medidos;
// commit/modelo sha/QC zero ausentes seguem BLOCKED nomeado,
// nunca forjados. Pagina ja registrada na janela nao duplica.
export function evidencePaginasSaida(paginas = [], opts = {}) {
  const jaTem = new Set((opts.existentes || [])
    .map(r => inteiro(r?.page?.number)).filter(n => n != null));
  const registros = [];
  for (const p of paginas || []) {
    const numero = inteiro(p?.number);
    if (numero == null || jaTem.has(numero)) continue;
    jaTem.add(numero);
    const regioes = Array.isArray(p.regions) ? p.regions : [];
    // Ausente = NAO_MEDIDO (null), nunca zero: sem contagem de
    // residuo/sem-traducao a pagina sai needs_review nomeada.
    // Campo 12:30 v1.2.174: residuo pre-portugues excluindo
    // coberto deu 0 nas 55 paginas com QC final FAIL em 53.
    // QC final medido (qcFinalResiduo/gate/fora-mascara/detector)
    // manda quando informado; ausente segue NAO_MEDIDO.
    // Zero so vem do QC final medido: contagem pre-portugues
    // zero (excluindo coberto) sem QC final e NAO_MEDIDO, nao
    // prova. Contagem positiva do chamador e residuo visto e
    // continua valendo mesmo sem QC final (patch externo
    // auditado 02/01/2027, teste evidence-qc-ausente).
    // Contagem so vale inteiro >= 0: '', false, [], '0', fracao,
    // negativo, NaN e infinito sao NAO_MEDIDO, nunca zero
    // (patch externo Claude A-H auditado 02/01/2027).
    const contagem = v => Number.isInteger(v) && v >= 0 ? v : null;
    const residuoBase = contagem(p.residuoJapones);
    const residuoFinal = contagem(p.qcFinalResiduo);
    const residuo = residuoFinal == null
      ? (residuoBase > 0 ? residuoBase : null)
      : Math.max(residuoFinal, residuoBase ?? 0);
    const semTraducao = contagem(p.semTraducao);
    const foraMascara = contagem(p.foraMascaraAlterados);
    const detector = contagem(p.detectorPosRemocao);
    const qcFinalPresente = residuoFinal != null ||
      p.qcGate === 'PASS' || p.qcGate === 'FAIL';
    const gateFalhou = p.qcGate !== 'PASS' ||
      foraMascara == null || foraMascara > 0 ||
      detector == null || detector > 0;
    // Limpa so com regioes > 0 e tudo medido zero + gate PASS:
    // pagina sem balao nao e prova de pagina limpa (PASS 22/47
    // do campo eram paginas sem fala, inferencia nao conferida).
    const medido = regioes.length > 0 && residuo != null &&
      semTraducao != null;
    const revisar = medido
      ? Math.min(regioes.length, Math.max(semTraducao,
          residuo > 0 ? Math.min(residuo, regioes.length) : 0,
          gateFalhou ? 1 : 0))
      : regioes.length;
    const base = criarEvidenceRecord({
      version: opts.version || null, runId: opts.runId || null,
      device: opts.device || null,
      model: { id: opts.modelId || null },
      backend: { executed: opts.backend || null },
      // page.hash e a pagina de entrada; p.hash e a SAIDA
      // empacotada. Reusar o mesmo hash nos dois eixos forjaria
      // correspondencia entrada=saida que ninguem mediu.
      page: { id: 'pagina-' + numero, number: numero,
        hash: sha256Valido(p.pageHash) ? p.pageHash
          : sha256Valido(p.inputHash) ? p.inputHash : null },
      regions: regioes,
      // Empacotar nao e checkpoint: so estado real informado
      // pelo chamador entra; ausente fica null e bloqueia.
      checkpoint: { after: p.checkpoint?.after || null,
        state: p.checkpoint?.state || null },
      denominator: { total: regioes.length,
        processadas: regioes.length,
        sucessos: medido
          ? Math.max(0, regioes.length - revisar) : 0,
        needsReview: revisar } });
    registros.push(fecharEvidenceRecord(base, {
      ok: medido && residuo === 0 && semTraducao === 0 &&
        !gateFalhou,
      needsReview: !medido || residuo > 0 || semTraducao > 0 ||
        gateFalhou,
      output: { bytes: inteiro(p.bytes),
        hash: sha256Valido(p.hash) ? p.hash : null,
        width: inteiro(p.width), height: inteiro(p.height) },
      qc: { regioesAvaliadas: qcFinalPresente ? regioes.length : 0,
        residuoJapones: residuo,
        foraMascaraAlterados: foraMascara,
        metodo: 'saida-empacotada+qc-final' } }));
  }
  return registros;
}

// Funcao pura: mesma entrada, mesmo evidence.json (sem relogio,
// salvo exportedAt explicito). Entrada pronta p/ createZip.
export function exportarEvidenceJson(registros = [], opts = {}) {
  const lista = Array.isArray(registros) ? registros
    : registros ? [registros] : [];
  const records = lista.map(sanitizarEvidenceRecord);
  const genealogia = validarGenealogiaEvidence(records);
  const completude = records.map(r => {
    const c = validarEvidenceRecordCompleto(r);
    return { evidenceId: r.evidenceId, gate: c.gate,
      faltantes: [...c.faltantes] };
  });
  const ok = records.length > 0 && genealogia.ok &&
    completude.every(c => c.gate === 'PASS');
  const pacote = ordenarObjeto({
    schema: 'evidence-export/1', exportadoDe: 'evidence-record/1',
    total: records.length, gate: ok ? 'PASS' : 'BLOCKED',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    genealogia: { gate: genealogia.gate, total: genealogia.total,
      quebradas: genealogia.quebradas },
    completude, records, ticketFechado: false,
    saidaPromovida: false, limparDados: false,
    ...(opts.exportedAt
      ? { exportedAt: textoSeguroEvidence(opts.exportedAt) } : {}),
  });
  return Object.freeze({ name: 'evidence.json',
    mime: 'application/json',
    data: JSON.stringify(pacote, null, 2) + '\n',
    total: records.length, gate: pacote.gate,
    proofStatus: pacote.proofStatus, genealogia,
    completude: Object.freeze(completude), ticketFechado: false,
    evidenciaPreservada: true, saidaPromovida: false,
    limparDados: false });
}

// Replay executavel A->B: preflight fail-closed (identidade
// incompleta nem chama B), executor B recebe contexto real/null
// nomeado e precisa produzir a propria evidencia (registro
// completo, resultado da janela ou parcial com output/QC/
// checkpoint/denominador proprios). Identidade (geracao, input,
// pagina) vem de A; resultado nunca e copiado de A.
export async function reexecutarReplayEvidence(original = {},
    executorB, opts = {}) {
  const runIdB = opts.runIdB || null;
  const inputHash = original.input?.hash ||
    original.replay?.inputHash || null;
  const pageNumber = inteiro(original.page?.number ??
    original.replay?.pageNumber);
  const faltantes = [];
  if (typeof executorB !== 'function') faltantes.push('executor-b');
  if (!runIdB) faltantes.push('runIdB');
  else if (runIdB === original.runId) faltantes.push('runIdB-distinto');
  if (!original.evidenceId) faltantes.push('evidenceId');
  if (!original.version) faltantes.push('version');
  if (!original.commit) faltantes.push('commit');
  if (!original.replay?.generation) faltantes.push('replay.generation');
  if (!inputHash) faltantes.push('input.hash');
  if (pageNumber == null) faltantes.push('page.number');
  if (!original.output?.hash) faltantes.push('output.hash');
  if (!original.model?.id) faltantes.push('model.id');
  if (!original.model?.sha256) faltantes.push('model.sha256');
  if (!original.backend?.executed) faltantes.push('backend.executed');
  if (!original.runtime?.name) faltantes.push('runtime.name');
  if (!original.runtime?.version) faltantes.push('runtime.version');
  const base = { ticketFechado: false, evidenciaPreservada: true,
    saidaPromovida: false, limparDados: false,
    originalEvidenceId: original.evidenceId || null,
    originalRunId: original.runId || null, reproducedRunId: runIdB };
  if (faltantes.length)
    return Object.freeze({ ...base, ok: false, gate: 'BLOCKED',
      status: 'REPLAY_NAO_EXECUTADO',
      proofStatus: 'NAO_PROVADO_CAMPO', executouB: false,
      chamadasB: 0, faltantes: Object.freeze(faltantes),
      divergencias: Object.freeze(faltantes.map(campo =>
        ({ campo, original: null, reproduzida: null }))),
      reproducedEvidenceId: null, reproduzida: null });
  const ctxA = contextoOrigemEvidence(original);
  const contextoB = Object.freeze({ ...ctxA,
    evidenceId: opts.evidenceIdB || null,
    parentEvidenceId: original.evidenceId, runId: runIdB,
    backend: Object.freeze({
      requested: ctxA.backend.requested || ctxA.backend.executed,
      tried: null, executed: null }),
    replay: Object.freeze({ generation: original.replay.generation,
      engineRev: ctxA.replay.engineRev, inputHash, pageNumber }),
    input: Object.freeze({ bytes: inteiro(original.input?.bytes),
      hash: inputHash, format: original.input?.format || null,
      pages: inteiro(original.input?.pages),
      width: inteiro(original.input?.width),
      height: inteiro(original.input?.height) }),
    page: Object.freeze({ id: original.page?.id || null,
      number: pageNumber, hash: original.page?.hash || null }) });
  let retorno;
  try { retorno = await executorB(contextoB); }
  catch (e) {
    const codigo = erroSeguroEvidence(
      String(e?.code || e?.message || e)) || 'erro-nomeado-omitido';
    return Object.freeze({ ...base, ok: false, gate: 'BLOCKED',
      status: 'REPLAY_DIVERGENTE', proofStatus: 'NAO_PROVADO_CAMPO',
      executouB: true, chamadasB: 1, faltantes: Object.freeze([]),
      divergencias: Object.freeze([{ campo: 'executor-b-falhou',
        original: null, reproduzida: codigo }]),
      reproducedEvidenceId: null, reproduzida: null });
  }
  const extrair = ret => {
    if (!ret || typeof ret !== 'object') return null;
    if (ret.schema === 'evidence-record/1' || ret.evidenceId) return ret;
    if (ret.evidence?.evidenceId) return ret.evidence;
    const lista = ret.evidenceRecords || ret.records;
    if (Array.isArray(lista) && lista.length)
      return lista.find(r => inteiro(r?.page?.number ??
        r?.replay?.pageNumber) === pageNumber) || lista[0];
    return null;
  };
  let reproduzida = extrair(retorno);
  const extras = [];
  if (!reproduzida && retorno && typeof retorno === 'object' &&
      ['ok','output','qc','checkpoint','regions','regioes','backend',
       'model','runtime','error','needsReview']
        .some(k => k in retorno)) {
    const p = retorno;
    const qc = p.qc?.provaNegativa && p.qc.regioesAvaliadas == null
      ? p.qc.provaNegativa : p.qc || null;
    reproduzida = fecharEvidenceRecord(criarEvidenceRecord({
      evidenceId: opts.evidenceIdB || undefined,
      parentEvidenceId: original.evidenceId,
      version: p.version || original.version,
      versaoProduzida: original.versaoProduzida || original.version,
      origemEvidencia: 'produzida',
      commit: p.commit || original.commit, runId: runIdB,
      device: p.device ?? original.device ?? null,
      system: original.system || null,
      input: contextoB.input, page: contextoB.page,
      regions: p.regions || p.regioes || [],
      runtime: p.runtime || {}, model: p.model || {},
      backend: p.backend || {},
      replay: { generation: original.replay.generation,
        inputHash, pageNumber },
      denominator: p.denominator || {} }),
    { ok: p.ok === true, needsReview: !!p.needsReview,
      error: p.error || null, durationMs: p.durationMs,
      output: p.output || {}, qc,
      checkpoint: p.checkpoint ||
        { beforeHeavy: false, after: null, state: null },
      regions: p.regions || p.regioes || [],
      backend: p.backend || {}, model: p.model || {},
      runtime: p.runtime || {}, device: p.device ?? null,
      commit: p.commit || null, engineRev: p.engineRev ?? null,
      denominator: p.denominator || {} });
  }
  if (!reproduzida)
    return Object.freeze({ ...base, ok: false, gate: 'BLOCKED',
      status: 'REPLAY_DIVERGENTE', proofStatus: 'NAO_PROVADO_CAMPO',
      executouB: true, chamadasB: 1, faltantes: Object.freeze([]),
      divergencias: Object.freeze([{ campo: 'executor-b-sem-evidencia',
        original: original.evidenceId, reproduzida: null }]),
      reproducedEvidenceId: null, reproduzida: null });
  if (reproduzida.parentEvidenceId !== original.evidenceId)
    extras.push({ campo: 'parentEvidenceId-ligacao',
      original: original.evidenceId,
      reproduzida: reproduzida.parentEvidenceId || null });
  if (reproduzida.runId !== runIdB)
    extras.push({ campo: 'runIdB', original: runIdB,
      reproduzida: reproduzida.runId || null });
  const replay = validarReplayEvidence(original, reproduzida);
  const ok = replay.ok && extras.length === 0;
  return Object.freeze({ ...base, ...replay, ok,
    gate: ok ? 'PASS' : 'BLOCKED',
    status: ok ? 'REPLAY_EQUIVALENTE' : 'REPLAY_DIVERGENTE',
    proofStatus: ok ? 'PROVADO_LOCAL' : 'NAO_PROVADO_CAMPO',
    executouB: true, chamadasB: 1, faltantes: Object.freeze([]),
    divergencias: Object.freeze([...replay.divergencias, ...extras]),
    reproduzida });
}
