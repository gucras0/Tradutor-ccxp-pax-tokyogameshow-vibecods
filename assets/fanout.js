// fanout.js — prova mínima isolada (14/12/2026, LIC-089), publicada
// no repositório; não importada pelo fluxo principal. Orquestra um evento original entre workers
// independentes e devolve resultados/divergências sem decidir verdade.
// Nunca toca chave, IndexedDB, PDF, complete, service worker ou UI.
// Worker A nunca recebe a saída de worker B na rodada independente.

const norm = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();

// Cópia idêntica detectável em qualquer comprimento com letras —
// sem o piso de 80 do untranslatedIssues (api.js:974). Só dígitos/
// símbolos é neutro (null), não cópia.
export function detectShortCopy(source = '', translation = '') {
  const src = norm(source), dst = norm(translation);
  if (!src || src !== dst) return null;
  if (!/\p{L}/u.test(src)) return null;
  return `Cópia idêntica ao original (${src.length} caracteres): não foi traduzido.`;
}

// event: {id, source, ...}  workers: [{id, role, run(eventCopy)}]
// Cada worker recebe cópia própria do evento original.
export async function runFanout(event, workers = []) {
  const settled = await Promise.allSettled(
    workers.map(w => w.run(structuredClone(event))));
  const results = settled.map((s, i) => s.status === 'fulfilled'
    ? { workerId: workers[i].id, role: workers[i].role, ...s.value }
    : { workerId: workers[i].id, role: workers[i].role,
        observation: null, issues: [], unknowns: [String(s.reason?.message || s.reason)], usage: null });
  const divergences = [];
  for (let i = 0; i < results.length; i++)
    for (let j = i + 1; j < results.length; j++)
      if (results[i].observation !== results[j].observation)
        divergences.push({ id: `D-${divergences.length + 1}`,
          workerA: results[i].workerId, workerB: results[j].workerId,
          observationA: results[i].observation, observationB: results[j].observation,
          unresolved: true });
  // usage ausente = NÃO MEDIDO (unknown), nunca zero somado como conhecido
  const usage = { known: 0, unknown: 0 };
  for (const r of results)
    if (r.usage && Number.isFinite(r.usage.known)) usage.known += r.usage.known;
    else usage.unknown++;
  return { eventId: event.id, workers: results, divergences, usage,
    status: divergences.length ? 'divergencia-preservada' : 'sem-divergencia' };
}
