// ml-orquestrador.js — camada única de sugestão ML (17/12/2026).
// Evita if(ml...) espalhado: triagem, anomalia, rota OCR e
// glossário candidato passam por aqui. LLM é a trabalhadora
// rápida; ML pequeno aprende padrão repetitivo; código
// determinístico é o fiscal. Este módulo SÓ sugere: nunca fecha
// ticket, nunca declara pronto, nunca gasta chamada, nunca decide
// exportação/checkpoint/segurança. Sem treino revisado, null e o
// caminho determinístico atual continua mandando.
import { suggestWithFeedback } from './triagem-ml.js?v=1.1.468';
import { detectPageAnomalies, suggestOcrRoute,
  suggestGlossaryCandidates } from './ml-local.js?v=1.1.468';

export const ML_AUTHORITY = 'sugere-apenas';
export function orchestrateMl({ pages = [], triageFeatures = null,
  triageDataset = null, ocrFeatures = null, ocrExamples = null,
  ocrOptions = {}, glossaryPairs = [], glossaryOfficial = [] } = {}) {
  const triage = triageFeatures
    ? suggestWithFeedback(triageFeatures, triageDataset)
    : { label: null, reason: 'sem-features', fallback: null,
        closesTicket: false, spendsCalls: 0 };
  return {
    authority: ML_AUTHORITY,
    closesTicket: false, declaresReady: false, spendsCalls: 0,
    triage,
    anomalies: detectPageAnomalies(pages),
    ocrRoute: ocrFeatures
      ? suggestOcrRoute(ocrFeatures, ocrExamples, ocrOptions) : null,
    glossaryCandidates: glossaryPairs.length
      ? suggestGlossaryCandidates(glossaryPairs, glossaryOfficial) : [],
  };
}
