// evidence.js — por que aceitou / por que bloqueou (LIC-143).
// Evidência carrega identidade da etapa sem carregar o livro:
// hashes e contagens, nunca a chave nem o texto inteiro em log.
const hashText = t => {
  let h = 0x811c9dc5;
  for (const ch of String(t || '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'fnv1a-' + h.toString(16).padStart(8, '0');
};
export function buildEvidence(part = {}, { qa = null, swarm = null,
  gateRecord = null } = {}) {
  const reasons = [];
  if (!String(part.translation || '').trim()) reasons.push('tradução ausente');
  if (!part.targetLanguage) reasons.push('idioma de destino não registrado');
  if (!(part.translationEngine || part.engine)) reasons.push('motor não registrado');
  for (const issue of qa?.issues || part.qaIssues || [])
    reasons.push(`QA: ${issue}`);
  if (swarm?.divergent)
    for (const r of swarm.roles.filter(x => x.verdict === 'suspect'))
      reasons.push(`${r.role}: ${r.findings.join('; ')}`);
  if (gateRecord && !['ACEITA', 'NEUTRA'].includes(gateRecord.verdict))
    reasons.push(`gate: ${gateRecord.verdict} — ${(gateRecord.reasons || []).join('; ')}`);
  return {
    status: reasons.length ? 'suspect' : 'ok',
    reasons,
    engine: part.translationEngine || part.engine || null,
    model: part.translationModel || part.model || null,
    sourceLanguage: part.sourceLanguage || '',
    targetLanguage: part.targetLanguage || '',
    sourceHash: part.sourceHash || (part.source ? hashText(part.source) : null),
    translationHash: part.translationHash || (part.translation ? hashText(part.translation) : null),
    qa: qa ? { ok: qa.ok ?? null, issues: [...(qa.issues || [])] } : null,
    swarmVerdict: swarm?.verdict || null,
    gateVerdict: gateRecord?.verdict || null,
  };
}

// LIC-198 (F6): rota normal/API também carimba evidência por parte.
// Antes só a rota local preenchia part.evidence e a auditoria de
// campo saía evidenceOk=0 com gate fechado. Reconstrói do estado
// atual (hashes locais, QA/gate da rodada), sem texto nem chave;
// swarmVerdict segue null honesto (Swarm não ligado ao fluxo).
export function evidenceForProject(project = {}, { qaByIndex = null } = {}) {
  const records = project.gateRecords || [];
  return (project.parts || []).map((part, i) => {
    const gateRecord = records[i] || null;
    const qa = qaByIndex?.[i] || part.evidence?.qa ||
      (project.verifyFix ? { ok: !!project.verifyFix.ok &&
          ['ACEITA', 'NEUTRA'].includes(gateRecord?.verdict),
        issues: [...(part.qaIssues || [])] } : null);
    part.evidence = buildEvidence({
      ...part,
      targetLanguage: part.targetLanguage || project.targetLanguage || '',
      sourceLanguage: part.sourceLanguage || project.sourceLanguage || '',
      translationEngine: part.translationEngine || part.engine ||
        part.origin || '',
    }, { qa, gateRecord });
    return part.evidence;
  });
}
