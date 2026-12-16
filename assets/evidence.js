// evidence.js — por que aceitou / por que bloqueou (LIC-143).
// Evidência carrega identidade da etapa sem carregar o livro:
// hashes e contagens, nunca a chave nem o texto inteiro em log.
const hashText = t => {
  let h = 0x811c9dc5;
  for (const ch of String(t || '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'fnv1a-' + h.toString(16).padStart(8, '0');
};
// LIC-247 (resposta Google SWARM-GOOGLE-01, auditada): usage só
// prova com inteiro finito > 0 medido pelo provedor. false, 0, {}
// e {known:false} são desconhecido, nunca medição (antes o índice
// marcava 'ok' para todos eles e espalhava um booleano global).
const USAGE_NUM = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0)
  ? Math.trunc(v) : null;
export function extractUsageSummary(raw) {
  if (raw == null || raw === false) return null;
  if (typeof raw === 'number') {
    const n = USAGE_NUM(raw);
    return n && n > 0 ? { source: 'numeric', totalTokens: n } : null;
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.known === false || raw.unknown === true) return null;
  const prompt = USAGE_NUM(raw.promptTokenCount ?? raw.promptTokens ?? raw.inputTokens ?? raw.input_tokens ?? raw.input);
  const candidates = USAGE_NUM(raw.candidatesTokenCount ?? raw.candidatesTokens ?? raw.outputTokens ?? raw.output_tokens ?? raw.completionTokens ?? raw.output);
  const thoughts = USAGE_NUM(raw.thoughtsTokenCount ?? raw.thoughtsTokens ?? raw.thinkingTokens ?? raw.thinking);
  const cached = USAGE_NUM(raw.cachedContentTokenCount ?? raw.cachedTokens ?? raw.cached);
  const toolUse = USAGE_NUM(raw.toolUsePromptTokenCount ?? raw.toolUseTokens);
  const totalRaw = USAGE_NUM(raw.totalTokenCount ?? raw.totalTokens ?? raw.total_tokens ?? raw.total ?? raw.tokens);
  const partsSum = (prompt || 0) + (candidates || 0) + (thoughts || 0) + (toolUse || 0);
  const total = totalRaw && totalRaw > 0 ? totalRaw : (partsSum > 0 ? partsSum : null);
  if (!total || total <= 0) return null;
  const out = { source: raw.promptTokenCount != null ||
    raw.candidatesTokenCount != null || raw.totalTokenCount != null
    ? 'usageMetadata' : 'normalized', totalTokens: total };
  if (prompt != null) out.promptTokens = prompt;
  if (candidates != null) out.candidatesTokens = candidates;
  if (thoughts != null) out.thoughtsTokens = thoughts;
  if (cached != null) out.cachedTokens = cached;
  if (toolUse != null) out.toolUseTokens = toolUse;
  // LIC-253: medição parcial fica visível, mas não prova o estágio.
  if (raw.usageIncomplete === true || raw.incomplete === true) out.incomplete = true;
  return out;
}
export const hasMeasuredUsage = raw => { const u = extractUsageSummary(raw); return u !== null && !u.incomplete; };
// LIC-302 (campo ZIP57): régua única do QA crítico, compartilhada
// com o gate. Aviso "conferir" (nome traduzido, LIC-117) não é
// falha: não vira evidência suspeita, impossível nem memória
// negativa. QA reprovado sem detalhe segue dúvida (suspeito).
export const QA_ISSUE_CRITICAL = /resíduo|idêntic|sem traduzir|falta marcador|termo proibido|termo obrigatório|correção parcial|vazia ou curta|estrutura:|células da tabela|inversão\b|sentido oposto|polaridade invertida|oposto ao original|cor trocada|antônimo|negação do original|negação pode|\[sic\]|n\. do t\.|marca do documento|juramentada|latex|carimbo\/selo/i;
export const qaIssueCritical = issue => QA_ISSUE_CRITICAL.test(String(issue || ''));
export const qaCounts = issues => { const list = issues || [];
  const criticos = list.filter(qaIssueCritical).length;
  return { total: list.length, criticos, avisos: list.length - criticos }; };
// Só o aviso de nome traduzido é não-bloqueante na evidência;
// suspeita genérica (número sumiu etc.) segue suspeita.
export const qaIssueWarning = issue =>
  /^Nome próprio\/sigla do original sumiu: .*— conferir\.?$/
    .test(String(issue || ''));
export const qaBlocking = issues =>
  (issues || []).filter(i => !qaIssueWarning(i)).length;
// verifyFix reprovado só por aviso não falhou (mesma régua do
// gate LIC-293/298); faltante/pendente/sem detalhe/crítico falha.
export const verifyFixFailedEvidence = vf => {
  if (!vf || vf.ok !== false) return false;
  if ((vf.missingParts || []).length || (vf.pendingRepair || []).length)
    return true;
  const issues = vf.issues || [];
  return !issues.length || issues.some(i => !qaIssueWarning(i));
};
export function buildEvidence(part = {}, { qa = null, swarm = null,
  gateRecord = null } = {}) {
  const reasons = [];
  if (!String(part.translation || '').trim()) reasons.push('tradução ausente');
  if (!part.targetLanguage) reasons.push('idioma de destino não registrado');
  if (!(part.translationEngine || part.engine)) reasons.push('motor não registrado');
  const qaIssues = qa?.issues || part.qaIssues || [];
  for (const issue of qaIssues) reasons.push(`QA: ${issue}`);
  if (qa?.ok === false && !qaIssues.length)
    reasons.push('QA: reprovado sem detalhe');
  if (swarm?.divergent)
    for (const r of swarm.roles.filter(x => x.verdict === 'suspect'))
      reasons.push(`${r.role}: ${r.findings.join('; ')}`);
  if (gateRecord && !['ACEITA', 'NEUTRA'].includes(gateRecord.verdict))
    reasons.push(`gate: ${gateRecord.verdict} — ${(gateRecord.reasons || []).join('; ')}`);
  const blocking = reasons.filter(r => !/^QA: /.test(r) ||
    !qaIssueWarning(r.slice(4)));
  return {
    status: blocking.length ? 'suspect' : 'ok',
    reasons,
    engine: part.translationEngine || part.engine || null,
    model: part.translationModel || part.model || null,
    sourceLanguage: part.sourceLanguage || '',
    targetLanguage: part.targetLanguage || '',
    // LIC-210: texto presente manda — hash velho/restaurado não
    // amarra texto novo; guardado só vale sem texto (fallback).
    sourceHash: part.source ? hashText(part.source) : (part.sourceHash || null),
    translationHash: part.translation ? hashText(part.translation) : (part.translationHash || null),
    qa: qa ? { ok: qa.ok ?? null, issues: [...qaIssues], ...qaCounts(qaIssues), bloqueantes: qaBlocking(qaIssues) } : null,
    swarmVerdict: swarm?.verdict || null,
    gateVerdict: gateRecord?.verdict || null,
    usage: extractUsageSummary(part.usageMetadata ?? part.usage ??
      part.evidence?.usage),
  };
}

// LIC-198 (F6): rota normal/API também carimba evidência por parte.
// Antes só a rota local preenchia part.evidence e a auditoria de
// campo saía evidenceOk=0 com gate fechado. Reconstrói do estado
// atual (hashes locais, QA/gate da rodada), sem texto nem chave;
// swarmVerdict segue null honesto (Swarm não ligado ao fluxo).
export function evidenceForProject(project = {}, { qaByIndex = null, version = '', recordNegative = true } = {}) {
  const records = project.gateRecords || [];
  const evidences = (project.parts || []).map((part, i) => {
    const gateRecord = records[i] || null;
    const qa = qaByIndex?.[i] || part.evidence?.qa ||
      (project.verifyFix ? { ok: !!project.verifyFix.ok &&
          ['ACEITA', 'NEUTRA'].includes(gateRecord?.verdict),
        issues: [...(part.qaIssues || [])] } : null);
    part.evidence = buildEvidence({
      ...part,
      targetLanguage: part.targetLanguage || project.targetLanguage || '',
      sourceLanguage: part.sourceLanguage || project.sourceLanguage || '',
      // LIC-242: parte retomada perde origin/engine no checkpoint;
      // o motor do projeto (llm/neural) é a procedência conhecida,
      // sem inventar provedor/modelo da rodada original.
      translationEngine: part.translationEngine || part.engine ||
        part.origin || project.translationEngine || '',
    }, { qa, gateRecord });
    return part.evidence;
  });
  // LIC-207 F5: falha da rodada entra no anel (RAM/Cópia; Missão
  // não persiste checkpoint, então não remanesce). F6: índice único.
  // LIC-211: auditoria não registra (re-auditar inflava count e
  // migrava versão, barrando retry legítimo sem retry real).
  if (recordNegative) project.negativeMemory = mergeNegativeMemory(
    project.negativeMemory || [],
    (project.parts || []).map(x => x.evidence), { version });
  else project.negativeMemory = cleanNegativeMemory(project.negativeMemory || []);
  project.evidenceIndex = evidenceIndex(project, { version });
  return evidences;
}

// LIC-207 F5 (memória negativa automática): falha vira assinatura
// canônica sem texto nem chave. Duas assinaturas (LIC-203): classe
// reconhece a mesma falha em outra parte/modelo; exata só o caso
// idêntico. schemaVersion fica no REGISTRO, fora do hash — a
// contradição da LIC-203 fecha assim: versão do app no registro
// decide invalidação (retry legítimo pós-correção não é barrado).
export const canonicalReason = r => String(r || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\d+/g, '#').replace(/[^\p{L}\p{N}:# ]+/gu, ' ') // LIC-211: não apaga CJK
  .replace(/\s+/g, ' ').trim();
const canon = obj => JSON.stringify(Object.fromEntries(
  Object.entries(obj).sort(([a], [b]) => a < b ? -1 : 1)));
export function failureSignatures(evidence = {}) {
  const classe = {
    reasons: [...new Set((evidence.reasons || []).map(canonicalReason))]
      .sort(),
    gateVerdict: evidence.gateVerdict || null,
    qaOk: evidence.qa?.ok ?? null,
    sourceLanguage: evidence.sourceLanguage || '',
    targetLanguage: evidence.targetLanguage || '',
  };
  return {
    classSig: hashText('classe:' + canon(classe)),
    exactSig: hashText('exata:' + canon({ ...classe,
      sourceHash: evidence.sourceHash || null,
      translationHash: evidence.translationHash || null,
      engine: evidence.engine || null, model: evidence.model || null })),
  };
}
export const NEGATIVE_MEMORY_CAP = 64;
export function cleanNegativeMemory(list = []) {
  const byExact = new Map();
  for (const r of Array.isArray(list) ? list : []) {
    if (!r || typeof r !== 'object') continue;
    if (!/^fnv1a-[0-9a-f]{8}$/.test(r.exactSig || '') ||
        !/^fnv1a-[0-9a-f]{8}$/.test(r.classSig || '')) continue;
    const clean = { schemaVersion: Number(r.schemaVersion) || 1,
      classSig: r.classSig, exactSig: r.exactSig,
      version: String(r.version || '').slice(0, 20),
      ts: Math.min(Number(r.ts) || 0, 4102444800000),
      count: Math.min(1000, Math.max(1, Number(r.count) || 1)) };
    const old = byExact.get(clean.exactSig);
    if (!old || clean.ts >= old.ts) byExact.set(clean.exactSig, clean);
  }
  return [...byExact.values()].slice(-NEGATIVE_MEMORY_CAP);
}
export function mergeNegativeMemory(existing = [], evidences = [],
    { version = '', ts = Date.now(), cap = NEGATIVE_MEMORY_CAP } = {}) {
  const ring = cleanNegativeMemory(existing);
  for (const ev of evidences || []) {
    if (!ev || ev.status !== 'suspect') continue;
    const { classSig, exactSig } = failureSignatures(ev);
    const hit = ring.find(r => r.exactSig === exactSig);
    if (hit) { hit.count++; hit.ts = ts; hit.version = version; }
    else ring.push({ schemaVersion: 1, classSig, exactSig,
      version, ts, count: 1 });
  }
  return ring.slice(-cap);
}
// Antes de regastar fichinha na mesma falha: mesma versão = repetida
// (rechecar local, não despachar igual); versão nova = retry legítimo
// pós-correção, nunca barrado; só classe = aviso, não trava.
export function negativeMemoryDecision(memory = [], evidence = {},
    { version = '' } = {}) {
  if (!evidence || evidence.status !== 'suspect') return 'sem-falha';
  const { classSig, exactSig } = failureSignatures(evidence);
  const exact = cleanNegativeMemory(memory)
    .find(r => r.exactSig === exactSig);
  if (exact) return exact.version === version
    ? 'repetida-mesma-versao' : 'retry-legitimo';
  return cleanNegativeMemory(memory).some(r => r.classSig === classSig)
    ? 'classe-conhecida' : 'nova';
}

// LIC-207 F6 (índice único de evidências): uma linha por parte,
// 11 estágios nomeados (despacho/respondedor/usage entram na conta,
// LIC-203). entradaId = hash(origem+faixa), nunca jobKey/nome do
// livro. Buraco = 'nao-provado' e complete=false; hash FNV-1a
// 32 bits declarado: prova existência, não conteúdo.
export const EVIDENCE_STAGES = ['entrada', 'despacho', 'respondedor',
  'usage', 'resultado', 'qa', 'reparo', 'checkpoint', 'exportacao',
  'validacao', 'pronto'];
export function evidenceIndex(project = {}, { version = '' } = {}) {
  const keyStats = project.metrics?.keyStats || [];
  const dispatched = keyStats.some(k => Number(k.calls) > 0) ||
    Number(project.metrics?.attempted) > 0;
  const projectUsage = keyStats.some(k =>
    hasMeasuredUsage(k.usage) || hasMeasuredUsage(k.tokens)) ||
    hasMeasuredUsage(project.metrics?.usage);
  return (project.parts || []).map((part, i) => {
    const ev = part.evidence || buildEvidence(part, {
      gateRecord: (project.gateRecords || [])[i] || null });
    const gate = (project.gateRecords || [])[i]?.verdict || ev.gateVerdict;
    const suspect = (project.suspectParts || []).includes(i + 1) ||
      ['SUSPEITA', 'REJEITA'].includes(gate);
    // LIC-247: marca explícita da parte manda; sem marca, agregado
    // do projeto só prova parte com tradução (não contamina vizinha
    // declarada sem usage).
    const hasExplicitPartUsage = part.usageMetadata !== undefined ||
      part.usage !== undefined || ev.usage != null;
    const partUsage = hasExplicitPartUsage
      ? hasMeasuredUsage(part.usageMetadata ?? part.usage ?? ev.usage)
      : (!!ev.translationHash && projectUsage);
    const st = {
      entrada: ev.sourceHash ? 'ok' : 'nao-provado',
      despacho: dispatched || ev.engine ? 'ok' : 'nao-provado',
      respondedor: ev.engine ? 'ok' : 'nao-provado',
      usage: partUsage ? 'ok' : 'nao-provado',
      resultado: ev.translationHash ? 'ok' : 'nao-provado',
      qa: ev.qa ? ((ev.qa.bloqueantes ?? qaBlocking(ev.qa.issues)) ||
        (ev.qa.ok === false && !(ev.qa.issues || []).length)
        ? 'suspect' : 'ok') : 'nao-provado',
      reparo: (project.pendingRepair || []).includes(i + 1)
        ? 'suspect' : (project.verifyFix &&
          !verifyFixFailedEvidence(project.verifyFix)
          ? 'ok' : 'nao-provado'), // LIC-211/302: aviso não é buraco
      checkpoint: project.checkpointSaved || part.saved ? 'ok'
        : 'nao-provado',
      exportacao: project.exportedAt ? 'ok' : 'nao-provado',
      validacao: gate ? (suspect ? 'suspect' : 'ok') : 'nao-provado',
      pronto: !suspect && project.verifyFix &&
        !verifyFixFailedEvidence(project.verifyFix) && gate
        ? 'ok' : 'nao-provado',
    };
    const stages = EVIDENCE_STAGES.map(stage =>
      ({ stage, status: st[stage] }));
    const ps = partState(project, part, i);
    return {
      entradaId: hashText(`entrada:${ev.sourceHash || ''}:` +
        `${part.start ?? i + 1}-${part.end ?? i + 1}`),
      index: i + 1, version, state: ps.state, impossible: ps.impossible,
      hashKind: 'fnv1a-32 (existência, não conteúdo)',
      stages,
      holes: stages.filter(s => s.status === 'nao-provado')
        .map(s => s.stage),
      complete: !ps.impossible.length &&
        stages.every(s => s.status === 'ok'),
    };
  });
}

// LIC-208 (F3/REQ-11): máquina de estados formal nomeada. Estado é
// derivado deterministicamente do que já existe (parte, listas de
// suspeita/reparo, gate, QA, checkpoint, exportação) — nenhum campo
// novo para dessincronizar, nenhum texto/chave. Estado impossível é
// nomeado e nunca vira pronta/exportada: exportado com suspeita,
// guardado sem tradução, validada com QA reprovado.
export const PART_STATES = ['pendente', 'processando', 'traduzida',
  'qa', 'reparo', 'suspeita', 'guardada', 'retomada', 'validada',
  'exportada', 'pronta', 'erro'];
const TRANSITIONS = {
  pendente: ['processando', 'retomada', 'erro'],
  processando: ['traduzida', 'pendente', 'erro'],
  traduzida: ['qa', 'suspeita', 'erro'],
  qa: ['validada', 'reparo', 'suspeita', 'erro'],
  reparo: ['qa', 'suspeita', 'erro'],
  suspeita: ['reparo', 'qa', 'erro'],
  guardada: ['retomada', 'validada', 'pronta'],
  retomada: ['qa', 'validada', 'reparo', 'suspeita', 'pronta'],
  validada: ['guardada', 'pronta', 'suspeita'],
  pronta: ['exportada', 'suspeita'],
  exportada: ['suspeita'],
  erro: ['pendente', 'processando'],
};
export const validPartTransition = (from, to) =>
  from === to || (TRANSITIONS[from] || []).includes(to);
export function partState(project = {}, part = {}, i = 0) {
  const n = i + 1;
  const hasText = !!String(part.translation || '').trim();
  const suspect = (project.suspectParts || []).includes(n) ||
    ['SUSPEITA', 'REJEITA'].includes(
      (project.gateRecords || [])[i]?.verdict || part.evidence?.gateVerdict);
  const repair = (project.pendingRepair || []).includes(n);
  const gate = (project.gateRecords || [])[i]?.verdict ||
    part.evidence?.gateVerdict || null;
  const qa = part.evidence?.qa || null;
  const saved = !!(part.saved || project.checkpointSaved);
  const impossible = [];
  if (project.exportedAt && suspect) impossible.push('exportada-com-suspeita');
  if (project.exportedAt && repair) impossible.push('exportada-com-reparo');
  if (project.exportedAt && !hasText) impossible.push('exportada-sem-traducao');
  if (saved && !hasText) impossible.push('guardada-sem-traducao');
  if (['ACEITA', 'NEUTRA'].includes(gate) && qa &&
      ((qa.bloqueantes ?? qaBlocking(qa.issues)) ||
       (qa.ok === false && !(qa.issues || []).length)))
    impossible.push('validada-com-qa-reprovado');
  let state;
  if (part.error || part.status === 'erro') state = 'erro';
  else if (repair) state = 'reparo';
  else if (suspect) state = 'suspeita';
  else if (!hasText) state = part.processing ||
    part.status === 'processando' ? 'processando' : 'pendente';
  else if (!qa && !gate) state = part.resumed ? 'retomada' : 'traduzida';
  else if (!gate) state = 'qa';
  else if (!project.verifyFix || verifyFixFailedEvidence(project.verifyFix)) state = 'validada';
  else if (project.exportedAt && !impossible.length) state = 'exportada';
  else if (saved) state = 'pronta';
  else state = 'validada';
  return { state, impossible };
}
