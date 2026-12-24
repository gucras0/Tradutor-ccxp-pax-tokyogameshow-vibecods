// 1.1.144: Passo 4 Congresso — pool de Web Workers, teto 2 no
// Android, fila FIFO, AbortSignal e fallback p/ thread principal.
// Módulo preguiçoso (fora da abertura KISS). Zero fetch/rede próprio.
export function androidWorkerCap(userAgent = globalThis.navigator?.userAgent || '',
  cores = globalThis.navigator?.hardwareConcurrency || 2) {
  if (/android/i.test(String(userAgent))) return 2;
  return Math.max(1, Math.min(4, Math.floor(Number(cores) || 2)));
}

export function createWorkerPool({ maxWorkers = androidWorkerCap(),
  workerUrl = new URL('./cpu-worker.js?v='+(new URL(import.meta.url).searchParams.get('v')||'dev'), import.meta.url),
  makeWorker = null } = {}) {
  const cap = Math.max(1, Math.floor(Number(maxWorkers) || 1));
  const WorkerCtor = typeof Worker !== 'undefined' ? Worker : null;
  let seq = 0, active = 0;
  const queue = [];
  const lanes = {}; // aulas professor: lane nomeada, cap igual
  const laneStats = lane => lanes[lane || 'cpu'] ||= { ativas: 0, concluidas: 0, falhas: 0 };
  const canUseWorker = () => typeof makeWorker === 'function' || !!WorkerCtor;
  const spawn = () => typeof makeWorker === 'function'
    ? makeWorker() : new WorkerCtor(workerUrl, { type: 'module' });
  const pump = () => {
    while (active < cap && queue.length) {
      const job = queue.shift();
      if (job.signal?.aborted) {
        job.reject(Object.assign(new Error('Tarefa de worker cancelada.'), { code: 'aborted' }));
        continue;
      }
      active++; laneStats(job.lane).ativas++;
      runJob(job).finally(() => { active = Math.max(0, active - 1);
        laneStats(job.lane).ativas--; pump(); });
    }
  };
  const runJob = job => new Promise((resolve, reject) => {
    let w = null, timer = null, settled = false;
    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (job.signal) job.signal.removeEventListener?.('abort', onAbort);
      try { w?.terminate?.(); } catch {}
      w = null;
    };
    const done = (fn, val) => { if (settled) return; settled = true; cleanup(); fn(val); };
    const onAbort = () => done(reject,
      Object.assign(new Error('Tarefa cancelada.'), { code: 'aborted' }));
    if (job.signal) job.signal.addEventListener?.('abort', onAbort, { once: true });
    try {
      w = spawn();
      if (job.timeoutMs > 0)
        timer = setTimeout(() => done(reject,
          Object.assign(new Error(`Worker excedeu ${job.timeoutMs}ms`), { fallback: true })),
          job.timeoutMs);
      w.onmessage = ev => {
        const d = ev?.data || {};
        if (d.id !== job.id) return;
        if (d.progress) { job.onProgress?.(d.progress); return; }
        if (d.ok) done(resolve, d);
        else {
          const err = new Error(d.error || 'falha no worker');
          err.fallback = !!d.fallback;
          err.inBuffer = d.inBuffer || null;
          done(reject, err);
        }
      };
      w.onerror = ev => done(reject,
        Object.assign(new Error(ev?.message || 'erro interno do worker'), { fallback: true }));
      w.postMessage({ id: job.id, type: job.type, lane: job.lane || 'cpu', ...job.payload }, job.transfer || []);
    } catch (e) { done(reject, e); }
  }).then(v => { laneStats(job.lane).concluidas++; job.resolve(v); },
    e => { laneStats(job.lane).falhas++; job.reject(e); });
  return {
    cap,
    available: canUseWorker,
    stats: () => ({ cap, active, queued: queue.length,
      lanes: JSON.parse(JSON.stringify(lanes)) }),
    run(type, payload = {}, { transfer = [], signal = null,
      timeoutMs = 180000, onProgress = null, lane = 'cpu' } = {}) {
      if (!canUseWorker())
        return Promise.reject(Object.assign(
          new Error('Web Worker indisponível'), { fallback: true }));
      if (signal?.aborted)
        return Promise.reject(Object.assign(
          new Error('Tarefa cancelada.'), { code: 'aborted' }));
      return new Promise((resolve, reject) => {
        queue.push({ id: ++seq, type, payload, transfer, signal,
          timeoutMs, onProgress, lane, resolve, reject });
        pump();
      });
    }
  };
}
