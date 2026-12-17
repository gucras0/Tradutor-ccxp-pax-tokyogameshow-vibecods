// swarm.js — sete funções de julgamento (LIC-143), sem sete APIs.
// Primeira passagem independente e determinística; divergência
// registrada sem votação e consenso nunca vira "Pronto" — quem
// decide entrega é o gate, com evidência. Revisores externos
// podem entrar injetados depois, atrás do mesmo formato.
import { runParallel } from './parallel-executor.js?v=1.1.340';

export const SWARM_ROLES = ['translator', 'reviewer', 'adversary',
  'terminologist', 'comparator', 'librarian', 'observer'];

const body = v => String(v || '').replace(/<!--[^>]*-->/g, ' ')
  .replace(/\s+/g, ' ').trim();

function defaultReviewers(part, { glossary = [], memory = [],
  candidates = [] } = {}) {
  const src = body(part.source), dst = body(part.translation);
  const distinct = new Set(candidates.map(c => body(c?.text)).filter(Boolean));
  return {
    translator: () => part.translationEngine || part.engine
      ? [] : ['motor não registrado na parte'],
    reviewer: () => dst ? [] : ['tradução vazia'],
    adversary: () => src && dst && src.toLowerCase() === dst.toLowerCase()
      ? ['cópia idêntica ao original'] : [],
    terminologist: () => (glossary || [])
      .filter(g => { const t = body(g?.source ?? g?.term ?? g);
        return t && src.toLowerCase().includes(t.toLowerCase()) &&
          g?.target && !dst.toLowerCase().includes(body(g.target).toLowerCase()); })
      .map(g => `termo do glossário sem o destino esperado: ${g.source ?? g.term}`),
    comparator: () => distinct.size > 1
      ? [`${distinct.size} candidatos divergentes preservados, sem votação`] : [],
    librarian: () => (memory || []).length && !part.memoryChecked
      ? ['memória disponível não conferida nesta parte'] : [],
    observer: () => part.targetLanguage ? []
      : ['idioma de destino não registrado: evidência incompleta'],
  };
}

export async function runSwarm(part = {}, options = {}) {
  const injected = options.reviewers || {};
  const defaults = defaultReviewers(part, options);
  const tasks = SWARM_ROLES.map(role => ({ role, source: role }));
  const { results } = await runParallel(tasks, async ({ role }) => {
    const fn = injected[role] || defaults[role];
    const findings = (await fn(part, options)) || [];
    return { role, findings: [...findings].map(String),
      verdict: findings.length ? 'suspect' : 'ok' };
  }, { concurrency: options.concurrency || 2, keyOf: t => t.role });
  const divergent = results.some(r => r.verdict === 'suspect');
  return { roles: results, divergent,
    verdict: divergent ? 'suspect' : 'ok',
    ready: false, // swarm nunca declara pronta; gate decide
    reason: divergent
      ? 'divergência registrada sem votação: revisão/gate decidem'
      : 'nenhuma função achou problema conhecido; gate ainda decide' };
}
