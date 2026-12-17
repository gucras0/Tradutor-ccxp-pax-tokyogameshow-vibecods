// Aleatoriedade verdadeira via RANDOM.ORG (decisão do Gustavo,
// 17/12/2026: "implementar o random.org sempre que precisar de
// alguma aleatoriedade").
//
// Como funciona sem machucar o Moto G15 nem a quota, seguindo as
// diretrizes oficiais de clientes automatizados do RANDOM.ORG
// (auditoria Grok-01, 17/12/2026):
// - Nunca pedidos simultâneos (single-flight) e lote grande de uma
//   vez: UM lote de 32 inteiros (0..1e9); cada sorteio consome um
//   número do lote, sem chamada de rede por sorteio.
// - Quota conferida ANTES do lote (GET /quota/?format=plain, em
//   bits): sem bits suficientes, nem pede inteiros.
// - Timeout longo (60s) na chamada, como a diretriz pede, mas em
//   segundo plano: o sorteio espera no máximo 2,5s pelo lote e,
//   se a rede estiver lenta, usa a reserva nomeada na hora; o lote
//   que chegar depois fica guardado para os próximos sorteios.
// - Sem rede, offline, quota estourada ou modo restrito/só-local:
//   reserva crypto.getRandomValues do aparelho, NOMEADA
//   ('crypto-local') — nunca finge que veio do random.org e nunca
//   usa Math.random.
// - Pausa classificada em memória: quota/503 = 1h; falha de rede,
//   timeout ou outro HTTP = 5min (não pune 1h por rede lenta).
// - Nenhum dado da pessoa/livro vai na chamada: só num/min/max.
// - ID de segurança/sessão NÃO usa random.org: continua
//   crypto.randomUUID local (rede não entra em segredo).
// - Honesto: a interface HTTP plain é a antiga (o RANDOM.ORG marca
//   como substituída pela JSON-RPC, que exige chave de API da
//   pessoa). Sem chave embutida no site, esta é a rota sem chave;
//   se ela cair, a reserva crypto nomeada assume sem travar nada.
const BATCH = 32, MAX = 1000000000, TIMEOUT_MS = 60000, WAIT_MS = 2500;
const COOLDOWN_QUOTA_MS = 3600000, COOLDOWN_NET_MS = 300000;
const BITS_NEEDED = BATCH * 30; // ~30 bits por inteiro 0..1e9
export const RANDOM_ORG_LIMITS = Object.freeze({
  batch: BATCH, timeoutMs: TIMEOUT_MS, waitMs: WAIT_MS,
  cooldownQuotaMs: COOLDOWN_QUOTA_MS, cooldownNetMs: COOLDOWN_NET_MS,
});
let pool = [], flight = null, cooldownUntil = 0, lastSource = 'crypto-local';

export function parseRandomOrgIntegers(text, expected) {
  const lines = String(text || '').trim().split(/\s+/).filter(Boolean);
  const nums = lines.map(Number);
  if (nums.length !== expected || nums.some(n => !Number.isInteger(n) || n < 0 || n > MAX))
    throw new Error('random.org: resposta inesperada');
  return nums;
}
function cryptoFloat() {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
export function lastRandomSource() { return lastSource; }
export function randomFloatSync() {
  if (pool.length) { lastSource = 'random.org'; return pool.shift() / (MAX + 1); }
  lastSource = 'crypto-local';
  return cryptoFloat();
}
async function fetchText(fetchImpl, url) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null;
  try {
    const res = await fetchImpl(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (!res?.ok) {
      const err = new Error(`random.org HTTP ${res?.status || 'sem resposta'}`);
      err.status = res?.status || 0;
      throw err;
    }
    return await res.text();
  } finally { if (timer) clearTimeout(timer); }
}
export async function primeRandomOrg({ fetchImpl = globalThis.fetch, allowNetwork = true } = {}) {
  if (!allowNetwork || pool.length >= 8) return pool.length > 0;
  if (flight) return flight;
  if (Date.now() < cooldownUntil || typeof fetchImpl !== 'function') return false;
  flight = (async () => {
    try {
      const quota = Number(String(await fetchText(fetchImpl,
        'https://www.random.org/quota/?format=plain')).trim());
      if (!Number.isFinite(quota)) throw new Error('random.org: quota ilegível');
      if (quota < BITS_NEEDED) { cooldownUntil = Date.now() + COOLDOWN_QUOTA_MS; return false; }
      const text = await fetchText(fetchImpl,
        `https://www.random.org/integers/?num=${BATCH}&min=0&max=${MAX}&col=1&base=10&format=plain&rnd=new`);
      pool.push(...parseRandomOrgIntegers(text, BATCH));
      return true;
    } catch (err) {
      cooldownUntil = Date.now() + (err?.status === 503 ? COOLDOWN_QUOTA_MS : COOLDOWN_NET_MS);
      return false;
    } finally { flight = null; }
  })();
  return flight;
}
// Sorteio com proveniência: { value, source } — quem mostra na
// tela/log diz de onde veio, sem fingir. Espera curta pelo lote
// (waitMs); a chamada longa continua em segundo plano.
export async function trueRandomInt(min, max, options = {}) {
  const lo = Math.ceil(min), hi = Math.floor(max);
  if (!(hi >= lo)) throw new Error('random.org: faixa inválida');
  const waitMs = options.waitMs ?? WAIT_MS;
  let timer;
  await Promise.race([
    primeRandomOrg(options),
    new Promise(r => { timer = setTimeout(r, waitMs); }),
  ]);
  clearTimeout(timer);
  const value = lo + Math.min(hi - lo, Math.floor(randomFloatSync() * (hi - lo + 1)));
  return { value, source: lastSource };
}
export async function trueRandomPick(items, options = {}) {
  if (!items?.length) return { value: undefined, source: lastSource };
  const { value, source } = await trueRandomInt(0, items.length - 1, options);
  return { value: items[value], source };
}
export function _resetRandomOrgForTest() { pool = []; flight = null; cooldownUntil = 0; lastSource = 'crypto-local'; }
