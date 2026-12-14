// evidence.js — por que aceitou / por que bloqueou (LIC-143).
// Evidência carrega identidade da etapa sem carregar o livro:
// hashes e contagens, nunca a chave nem o texto inteiro em log.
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
    sourceHash: part.sourceHash || null,
    translationHash: part.translationHash || null,
    qa: qa ? { ok: qa.ok ?? null, issues: [...(qa.issues || [])] } : null,
    swarmVerdict: swarm?.verdict || null,
    gateVerdict: gateRecord?.verdict || null,
  };
}
