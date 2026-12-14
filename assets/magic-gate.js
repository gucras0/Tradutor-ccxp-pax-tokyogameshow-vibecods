// magic-gate.js — porta simples por fora, provas por dentro
// (LIC-143). Não traduz, não escolhe vencedor, não vota: confere
// requisitos e devolve PASS/BLOCK com motivo localizado. Qualquer
// BLOCK barra "Pronto!"; diagnóstico segue caminho separado e
// marcado no gate de exportação que já existe (gate.js).
import { gateParts, exportDecision, assertExportedPdfGate }
  from './gate.js?v=1.1.252';

export function magicGate(project = {}, options = {}) {
  const parts = project.parts || [];
  const records = options.gateRecords || project.gateRecords ||
    gateParts(parts, { targetLanguage: project.targetLanguage,
      sourceLanguage: project.sourceLanguage,
      legitEmpty: options.legitEmpty || project.legitEmpty || [] });
  const decision = exportDecision(records, {
    pendingRepair: options.pendingRepair || project.pendingRepair || [],
    suspectParts: options.suspectParts || project.suspectParts || [],
    uncertain: options.uncertain || project.uncertainParts || [],
    totalParts: parts.length || null,
    verifyFix: options.verifyFix !== undefined ? options.verifyFix
      : project.verifyFix ?? null,
    preflight: options.preflight !== undefined ? options.preflight
      : project.preflight ?? null,
  });
  const checks = [
    { id: 'partes', ok: parts.length > 0, label: 'partes presentes' },
    { id: 'destino', ok: !!project.targetLanguage,
      label: 'idioma de destino definido' },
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
