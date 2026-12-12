// 1.1.132: ticket automático sem conta. O toque no botão é o
// consentimento; sai só o ticket já sanitizado (DIAG/log com teto),
// nunca chave, livro ou nome de arquivo. O token do GitHub vive só
// como segredo do Worker — nunca neste código nem no navegador.
export const TICKET_RELAY_URL =
  'https://tradutor-livros-rpg-api.guca0.workers.dev/v1/ticket';
export const TICKET_RELAY_SITES = ['tradutor', 'sala', 'carrodogolpe', 'fix-my-code'];

export function sanitizeRelayText(text = '', cap = 12000) {
  const hashes = [];
  return String(text || '')
    .replace(/\b[a-f0-9]{64}\b/gi, m => {
      hashes.push(m.toLowerCase()); return '\u0001' + (hashes.length - 1) + '\u0002';
    })
    .replace(/\b(?:gateway|nec|azure|vertex|watson|watsonx|cloudflare|qwen|bailian|tencent|huawei|oracle|bedrock|docai|gemini|claude|chatgpt|openai|openrouter|deepseek|mistral|groq|xai|nvidia|cerebras|sambanova|github|huggingface|custom):[^\s]+/gi, '[chave removida]')
    .replace(/\b(?:sk(?:-proj)?|AIza|AQ\.|nvapi-|gsk_|hf_|xai-|cskb-|csk-|github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)[\w.-]{4,}/g, '[chave removida]')
    .replace(/\bBearer\s+[\w.-]+/gi, '[chave removida]')
    .replace(/\b(?:api[_-]?key|chave|token|senha|password)\s*[:=]\s*[^\s,;]+/gi, '[chave removida]')
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '[e-mail removido]')
    .replace(/["“”']?[\wÀ-ÿ][\wÀ-ÿ .()-]*\.(?:pdf|epub|mobi|cbz|zip|txt|md|docx|srt|vtt|ass|png|jpe?g|webp|csv|tsv|tmx|tbx|xlf|xliff)["“”']?/gi, '[arquivo]')
    .replace(/https?:\/\/\S+/g, '[link removido]')
    .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '[cpf removido]')
    .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, '[cnpj removido]')
    .replace(/"[^"\n]{30,}"/g, '[trecho removido]')
    .replace(/<[^>]+>/g, '')
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200b')
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[token removido]')
    .replace(/\u0001(\d+)\u0002/g, (_, i) => hashes[+i] || '')
    .slice(0, cap);
}

// Esquema fechado: só site/título/corpo. Nada de campo livre novo.
export function ticketRelayPayload(ticket = {}, site = 'tradutor') {
  if (!TICKET_RELAY_SITES.includes(site)) throw new Error('site de ticket desconhecido');
  const title = sanitizeRelayText(ticket.title || '[problema] Tradutor', 120).trim();
  const body = sanitizeRelayText(ticket.body || '', 12000).trim();
  if (!title || body.length < 20) throw new Error('ticket vazio demais para enviar');
  return { site, title, body };
}

const relayInFlight = new Map();
export function sendTicketRelay(ticket, opts = {}) {
  const key = JSON.stringify([ticket?.title || '', ticket?.body || '', opts.site || 'tradutor']);
  if (relayInFlight.has(key)) return relayInFlight.get(key); // duplo clique: 1 envio
  const p = sendTicketRelayOnce(ticket, opts);
  relayInFlight.set(key, p);
  // Sucesso retém 30s contra duplicado (mesmo resultado, sem falso
  // erro); falha libera na hora pra tentar de novo.
  p.then(() => setTimeout(() => {
      if (relayInFlight.get(key) === p) relayInFlight.delete(key); }, 30000),
    () => { if (relayInFlight.get(key) === p) relayInFlight.delete(key); });
  return p;
}
async function sendTicketRelayOnce(ticket, {
  site = 'tradutor', fetchImpl = globalThis.fetch,
  endpoint = TICKET_RELAY_URL, timeoutMs = 20000
} = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('sem rede neste aparelho');
  const payload = ticketRelayPayload(ticket, site);
  let timer = null, signal;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (ctl) { signal = ctl.signal; timer = setTimeout(() => ctl.abort(), timeoutMs); }
    const res = await fetchImpl(endpoint, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const e = new Error(data?.error?.message || ('relay respondeu ' + res.status));
      e.code = data?.error?.code || ('http_' + res.status);
      e.status = res.status;
      throw e;
    }
    const url = String(data.url || '');
    if (!/^https:\/\/github\.com\/gucras0\/[A-Za-z0-9_.-]+\/issues\/\d+$/.test(url))
      throw new Error('relay respondeu sem link de issue válido');
    return { ok: true, number: Number(data.number) || 0, url,
      duplicate: !!data.duplicate };
  } finally { if (timer) clearTimeout(timer); }
}
