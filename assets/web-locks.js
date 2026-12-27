// SPDX-License-Identifier: AGPL-3.0-only
// navigator.locks auditado 26/12: coordena abas da mesma origem
// antes de tocar OPFS/checkpoint. Diferente da proposta externa:
// erro da fn propaga (nao vira erro de lock), timeout so conta na
// espera (fn longa apos concessao nao vira lock-timeout), steal
// proibido, capitulo sem id barra em vez de colidir todo mundo em
// capitulo:desconhecido, listarLocks nao expoe clientId e o nome
// OPFS e o ja usado na ponte (opfs:tradutor-sync/<path>).
// Sem API: roda nomeado sem-api-locks, held false, sem fingir.
// Lock nao e reentrante: capitulo por fora, path por dentro,
// nunca o mesmo nome aninhado. Campo G15 NAO PROVADO.
import { validarCaminhoOpfsSync, OPFS_SYNC_PREFIX }
  from './opfs-sync-core.js?v=1.2.145';

const erro = code => Object.assign(new Error(code), { code });

export function locksDisponivel(locks = globalThis.navigator?.locks) {
  return typeof locks?.request === 'function';
}

export async function comLock(name, fn, opts = {}) {
  const { mode = 'exclusive', ifAvailable = false, timeoutMs = null,
    signal = null, locks = globalThis.navigator?.locks } = opts;
  if (opts.steal) throw erro('lock-steal-proibido');
  if (typeof fn !== 'function') throw erro('lock-fn-obrigatoria');
  const nome = String(name || '').trim();
  if (!nome || nome.length > 200 || nome.startsWith('-') ||
      /[\u0000-\u001f]/.test(nome)) throw erro('lock-nome-vazio');
  if (mode !== 'exclusive' && mode !== 'shared')
    throw erro('lock-modo-invalido');
  if (!locksDisponivel(locks))
    return { ok: true, modo: 'sem-api-locks', held: false,
      valor: await fn(null) };

  // Timeout/abort so enquanto espera concessao: o timer e limpo
  // quando o callback entra, entao fn longa nao e cortada.
  let timer = null, timedOut = false, concedido = false;
  const controller = typeof AbortController === 'function'
    ? new AbortController() : null;
  if (signal?.aborted) controller?.abort();
  else signal?.addEventListener?.('abort',
    () => controller?.abort(), { once: true });
  if (controller && Number.isFinite(timeoutMs) && timeoutMs > 0)
    timer = setTimeout(() => { timedOut = true; controller.abort(); },
      timeoutMs);
  const lockOpts = { mode, ifAvailable };
  if (controller) lockOpts.signal = controller.signal;
  else if (signal) lockOpts.signal = signal;
  try {
    const valor = await locks.request(nome, lockOpts, async lock => {
      if (timer) { clearTimeout(timer); timer = null; }
      if (ifAvailable && lock === null) return { __naoDisponivel: true };
      concedido = true;
      return { __valor: await fn(lock) };
    });
    if (valor?.__naoDisponivel)
      return { ok: false, modo: mode, held: false,
        code: 'lock-nao-disponivel', erro: 'lock-nao-disponivel',
        valor: null };
    return { ok: true, modo: mode, held: true, valor: valor?.__valor };
  } catch (e) {
    if (concedido) throw e; // erro da fn, nao do lock
    const abortado = e?.name === 'AbortError' || signal?.aborted;
    return { ok: false, modo: mode, held: false,
      code: timedOut ? 'lock-timeout'
        : abortado ? 'lock-abortado' : (e?.code || e?.name || 'lock-erro'),
      erro: String(e?.message || e).slice(0, 200), valor: null };
  } finally { if (timer) clearTimeout(timer); }
}

export async function comLockOpfs(path, fn, opts = {}) {
  validarCaminhoOpfsSync(path);
  return comLock(`opfs:${OPFS_SYNC_PREFIX}/${path}`, fn,
    { mode: 'exclusive', ...opts });
}

export function comLockCapitulo(livroId, fn, opts = {}) {
  const id = String(livroId || '').trim();
  if (!id) return Promise.reject(erro('lock-capitulo-sem-id'));
  return comLock(`capitulo:${id}`, fn, { mode: 'exclusive', ...opts });
}

// locks.query auditado 26/12: snapshot de diagnostico, nunca
// mutex (entre query e request o mundo muda; quem decide e o
// request). Sem clientId no log, entrada malformada cai, modo
// fora de exclusive/shared vira null, listas com teto. Sem
// clientId nao da para dizer 'outra aba' nem 'esta aba': o
// resumo honesto e 'segurado' com dono nao identificado.
const LOCKS_SNAPSHOT_TETO = 100;
export async function listarLocks(locks = globalThis.navigator?.locks,
    { agora = () => Date.now() } = {}) {
  const ts = agora();
  if (!locksDisponivel(locks) || typeof locks.query !== 'function')
    return { ok: false, code: 'locks-query-indisponivel',
      held: [], pending: [], ts };
  try {
    const q = await locks.query();
    const limpo = lista => (Array.isArray(lista) ? lista : [])
      .filter(l => typeof l?.name === 'string' && l.name)
      .slice(0, LOCKS_SNAPSHOT_TETO)
      .map(l => ({ name: l.name.slice(0, 200),
        mode: l.mode === 'exclusive' || l.mode === 'shared'
          ? l.mode : null }));
    const held = limpo(q?.held), pending = limpo(q?.pending);
    return { ok: true, held, pending, ts,
      truncado: (q?.held?.length || 0) > held.length ||
        (q?.pending?.length || 0) > pending.length };
  } catch (e) {
    return { ok: false, code: 'locks-query-erro',
      erro: String(e?.message || e).slice(0, 160),
      held: [], pending: [], ts };
  }
}

export async function locksPorNome(nomeOuPrefixo,
    { prefixo = false, locks, agora } = {}) {
  const nome = String(nomeOuPrefixo || '').trim();
  if (!nome) return { ok: false, code: 'lock-nome-vazio',
    held: [], pending: [], ts: (agora || (() => Date.now()))() };
  const snap = await listarLocks(locks, { agora });
  if (!snap.ok) return snap;
  const casa = l => prefixo ? l.name.startsWith(nome)
    : l.name === nome;
  return { ok: true, ts: snap.ts,
    held: snap.held.filter(casa), pending: snap.pending.filter(casa) };
}

// Interesses reais deste site: opfs: (ponte), capitulo:
// (comLockCapitulo) e tradutor-rodada (acquireRunLock no basico).
export async function diagnosticoLocks(
    { interesses = ['opfs:', 'capitulo:', 'tradutor-rodada'],
      locks, agora } = {}) {
  const snap = await listarLocks(locks, { agora });
  if (!snap.ok) return { ok: false, code: snap.code,
    erro: snap.erro || null, ts: snap.ts,
    resumo: 'query-indisponivel-ou-erro',
    uso: 'diagnostico-snapshot' };
  const lista = (Array.isArray(interesses) ? interesses : [])
    .map(i => String(i || '').trim()).filter(Boolean);
  const relevante = l => lista.some(p => l.name === p ||
    (p.endsWith(':') && l.name.startsWith(p)));
  const held = snap.held.filter(relevante);
  const pending = snap.pending.filter(relevante);
  return { ok: true, ts: snap.ts, held, pending,
    totalHeld: held.length, totalPending: pending.length,
    resumo: held.length ? 'segurado'
      : pending.length ? 'fila-pendente' : 'livre',
    uso: 'diagnostico-snapshot' };
}
