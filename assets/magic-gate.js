// magic-gate.js — porta simples por fora, provas por dentro
// (LIC-143). Não traduz, não escolhe vencedor, não vota: confere
// requisitos e devolve PASS/BLOCK com motivo localizado. Qualquer
// BLOCK barra "Pronto!"; diagnóstico segue caminho separado e
// marcado no gate de exportação que já existe (gate.js).
import { reconcileGateRecords, exportDecision, assertExportedPdfGate }
  from './gate.js?v=1.1.384';

export function magicGate(project = {}, options = {}) {
  const parts = project.parts || [];
  // LIC-186: mesmo reconciliador do gate de entrega — registro
  // velho sem hash não libera texto novo no magic-gate.
  const records = reconcileGateRecords(parts,
    options.gateRecords || project.gateRecords || null,
    { targetLanguage: options.targetLanguage || project.targetLanguage,
      // LIC-268: mesmo repasse do gate de exportação — qaIssues do
      // chamador e idioma de origem das opções não podem sumir aqui.
      sourceLanguage: options.sourceLanguage || project.sourceLanguage,
      qaIssuesByIndex: options.qaIssuesByIndex || project.qaIssuesByIndex,
      legitEmpty: options.legitEmpty || project.legitEmpty || [],
      neutralTerms: options.neutralTerms || project.neutralTerms || [] });
  const decision = exportDecision(records, {
    pendingRepair: options.pendingRepair || project.pendingRepair || [],
    suspectParts: options.suspectParts || project.suspectParts || [],
    uncertain: options.uncertain || project.uncertainParts || [],
    totalParts: parts.length || null,
    // LIC-264/269: verifyFixOk 0/false é reprovado, 1/true aprovado
    // — booleano não vira ausente (mesmo contrato do gate.js).
    verifyFix: options.verifyFix !== undefined ? options.verifyFix
      : project.verifyFix ?? (project.verifyFixOk === 0 || project.verifyFixOk === false ? { ok: false }
        : project.verifyFixOk === 1 || project.verifyFixOk === true ? { ok: true } : null),
    preflight: options.preflight !== undefined ? options.preflight
      : project.preflight ?? null,
  });
  const checks = [
    { id: 'partes', ok: parts.length > 0, label: 'partes presentes' },
    { id: 'destino', ok: !!(project.targetLanguage || options.targetLanguage) || decision.allowed,
      label: 'idioma de destino definido ou entrega manual já conferida' },
    { id: 'veredito', ok: decision.allowed,
      label: 'todas ACEITA/NEUTRA, sem suspeita/pendente/não avaliada' },
    { id: 'verify', ok: decision.verifyFixOk === true,
      label: 'verifyFix executado e aprovado' },
  ];
  if (options.pdfBytes !== undefined) {
    let pdfOk = true, pdfReason = '';
    try {
      assertExportedPdfGate(project, options.pdfBytes,
        { enforceExportGate: true });
    } catch (e) { pdfOk = false; pdfReason = e.message; }
    checks.push({ id: 'pdf', ok: pdfOk,
      label: 'PDF produzido, reaberto e pós-validado', reason: pdfReason });
  }
  const blocked = checks.filter(c => !c.ok);
  return { status: blocked.length ? 'BLOCK' : 'PASS',
    allowed: !blocked.length, checks, decision,
    reasons: blocked.map(c => c.reason || c.label) };
}

export function assertMagicGate(project = {}, options = {}) {
  const verdict = magicGate(project, options);
  if (!verdict.allowed)
    throw new Error(`Magic Gate BLOCK: ${verdict.reasons.join('; ')}. ` +
      'Nada foi entregue como pronto; o guardado não se perde.');
  return verdict;
}
