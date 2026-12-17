// closure-ledger.js — fechamento por evidência (LIC-150).
// Aprendizagem aplicada: Swarm propõe, adversária ataca, gate
// decide, campo prova, dono fecha. Nenhuma comparação com
// fornecedor vira superioridade sem benchmark comparável.
import { runParallel, economyReport } from './parallel-executor.js?v=1.1.378';

export function closureDecision(e={}) {
  const checks={
    positiveField:e.positiveField===true,
    negativeLocal:e.negativeLocal===true,
    gateMandatory:e.gateMandatory===true,
    resumeNoRespend:e.resumeNoRespend===true,
    ownerAuthorized:e.ownerAuthorized===true,
  };
  const missing=Object.entries(checks).filter(([,v])=>!v).map(([k])=>k);
  return {
    closed:missing.length===0,
    checks, missing,
    economy:e.usageMeasured===true?'MEDIDA':'NÃO MEDIDA',
    vendorComparison:e.vendorBenchmarkMeasured===true?'MEDIDA':'NÃO MEDIDA',
    rule:'fechar escopo provado não apaga limites não medidos',
  };
}

export async function benchmarkExecutor(tasks,worker,opts={}) {
  const {stats}=await runParallel(tasks,worker,opts);
  return {...economyReport({baselineCalls:tasks.length,calls:stats.calls,accepted:stats.accepted}),stats};
}
