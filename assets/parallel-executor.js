// parallel-executor.js — executor paralelo próprio (LIC-142).
// Sem NeMo nem dependência deprecated: conceito reaproveitado é
// fila com concorrência limitada, dedup, cache e orçamento.
// Scheduler determinístico: reserva conferida ANTES do despacho,
// parte confirmada (cache) nunca refeita, duplicada nunca
// regasta, usage ausente nunca vira zero. Quem chama decide o
// worker (neural local, IA geral, mock); executor não traduz,
// não declara pronta e não fecha complete — gate decide.
export async function runParallel(tasks = [], worker, {
  concurrency = 2, cache = new Map(), maxCalls = Infinity,
  signal, onEvent = () => {}, keyOf = t => t.source,
} = {}) {
  const limit = Math.max(1, Math.min(16, concurrency | 0 || 1));
  const results = new Array(tasks.length);
  const pending = new Map(); // key -> índices esperando o mesmo resultado
  let fromCache = 0, deduped = 0;
  tasks.forEach((task, i) => {
    const key = keyOf(task);
    if (cache.has(key)) { results[i] = cache.get(key); fromCache++; return; }
    if (pending.has(key)) { pending.get(key).push(i); deduped++; return; }
    pending.set(key, [i]);
  });
  const jobs = [...pending.entries()];
  if (jobs.length > maxCalls)
    throw new Error(`teto de chamadas: ${jobs.length} despacho(s) necessários ` +
      `acima do teto ${maxCalls} — parei antes de gastar; o pronto segue guardado.`);
  let calls = 0, usage = 0, usageKnown = true, cursor = 0;
  const lane = async () => {
    while (cursor < jobs.length) {
      if (signal?.aborted) throw new Error('Chamada cancelada.');
      const [key, idxs] = jobs[cursor++];
      calls++;
      onEvent({ type: 'dispatch', key, calls });
      const result = await worker(tasks[idxs[0]]);
      if (result?.usage == null) usageKnown = false;
      else usage += result.usage;
      cache.set(key, result);
      for (const i of idxs) results[i] = result;
      onEvent({ type: 'result', key, calls, accepted: idxs.length });
    }
  };
  await Promise.all(Array.from(
    { length: Math.min(limit, jobs.length) }, lane));
  return { results, stats: {
    calls, fromCache, deduped,
    usage: usageKnown ? usage : null,
    accepted: tasks.length,
  } };
}

// Economia só com denominador e equação visível. Mock medido não
// é campo: quem relata declara onde mediu.
export function economyReport({ baselineCalls, calls, accepted }) {
  const savedCalls = baselineCalls - calls;
  return {
    baselineCalls, calls, accepted, savedCalls,
    callsPerAccepted: accepted ? calls / accepted : null,
    equation: `${baselineCalls} - ${calls} = ${savedCalls} chamada(s) economizada(s); ` +
      `${calls}/${accepted} chamada(s) por unidade aceita`,
  };
}
