import {
  API_NAME,
  API_VERSION,
  parseGlossary,
  createProject,
  buildPrompt,
  qaTranslation,
  exportMarkdown,
  exportReport,
  auditGlossary,
  resolveGlossaryConflicts,
  findRejectedVariants,
  uniformizeProject,
  diagnosePages,
  alignmentRecord,
  provenanceReport,
  fullAudit,
  automateProject
} from '../assets/api.js';
import { sanitizeStatEvent, recordStatEvents, readStats, statsPanelHtml, statsSummaryText } from '../assets/estatisticas.js';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', ...extra }
  });
}

// --- Economia de KV (plano gratuito) ---
// Vídeos/ícones: Cache API da borda primeiro; KV só no miss de cada
// datacenter. Range é fatiado da cópia em cache, sem tocar o KV.
async function cachedBuffer(env, ctx, cacheUrl, kvKey) {
  let cache = null;
  try { cache = caches.default; } catch { /* sem Cache API: cai pro KV */ }
  if (cache) {
    try {
      const hit = await cache.match(cacheUrl);
      if (hit) return { buf: await hit.arrayBuffer(), from: 'cache' };
    } catch { /* segue pro KV */ }
  }
  const buf = await env.STATS.get(kvKey, 'arrayBuffer');
  if (!buf) return { buf: null, from: 'kv' };
  if (cache) {
    const stored = new Response(buf.slice(0), {
      headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable' }
    });
    const put = cache.put(cacheUrl, stored).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
  }
  return { buf, from: 'kv' };
}

// Estatísticas: eventos acumulam na memória do isolate e gravam em
// lote (documento único: 1 get + 1 put por lote, não por evento).
// Flush a cada 20s ou 200 eventos, o que vier primeiro. O lote
// grande vem do cliente (fila no aparelho, um POST a cada 5 min);
// aqui só junta o que cair no mesmo isolate na mesma janela.
let pendingStats = [];
let statsFlush = null;
function queueStats(env, ctx, events) {
  if (!env?.STATS || !events.length) return;
  pendingStats.push(...events);
  if (pendingStats.length >= 200) { flushStats(env, ctx); return; }
  if (statsFlush) return;
  statsFlush = new Promise(resolve => setTimeout(resolve, 20000)).then(() => flushStats(env, ctx, true));
  if (ctx?.waitUntil) ctx.waitUntil(statsFlush);
}
function flushStats(env, ctx) {
  statsFlush = null;
  const batch = pendingStats.splice(0, pendingStats.length);
  if (!batch.length) return Promise.resolve();
  const done = recordStatEvents(env.STATS, batch).catch(() => { pendingStats.unshift(...batch); });
  if (ctx?.waitUntil) ctx.waitUntil(done);
  return done;
}

async function cachedText(ctx, cacheUrl, produce, headers) {
  let cache = null;
  try { cache = caches.default; } catch { /* sem cache */ }
  if (cache) {
    try {
      const hit = await cache.match(cacheUrl);
      if (hit) return new Response(await hit.text(), { headers: { ...headers, 'X-Stats-Cache': 'hit' } });
    } catch { /* segue */ }
  }
  const text = await produce();
  if (cache) {
    const put = cache.put(cacheUrl, new Response(text, {
      headers: { 'Content-Type': headers['Content-Type'], 'Cache-Control': 'public, max-age=300' }
    })).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(put);
  }
  return new Response(text, { headers: { ...headers, 'X-Stats-Cache': 'miss' } });
}

// --- Ticket automático (1.1.131): relay sem conta pro GitHub ---
// Token SÓ como segredo do Worker (GITHUB_TICKET_TOKEN, fine-grained,
// Issues read/write nos repos do dono). Nunca no site/navegador.
// Esquema fechado site/título/corpo, saneamento repetido aqui,
// dedupe + limite por IP hasheado (IP nunca guardado) no KV.
export const TICKET_REPOS = {
  tradutor: 'Tradutor-ccxp-pax-tokyogameshow-vibecods',
  sala: 'sala-de-agentes',
  carrodogolpe: 'carrodogolpe.com',
  'fix-my-code': 'fix-my-code'
};
export function sanitizeTicketRelayText(text = '', cap = 12000) {
  const hashes = [];
  return String(text || '')
    .replace(/\b[a-f0-9]{64}\b/gi, m => { hashes.push(m.toLowerCase()); return '\u0001' + (hashes.length - 1) + '\u0002'; })
    .replace(/\b(?:gateway|nec|azure|vertex|watson|watsonx|cloudflare|qwen|bailian|tencent|huawei|oracle|bedrock|docai|gemini|claude|chatgpt|openai|openrouter|deepseek|mistral|groq|xai|nvidia|cerebras|sambanova|github|huggingface|custom):[^\s]+/gi, '[chave removida]')
    .replace(/\b(?:sk(?:-proj)?|AIza|AQ\.|nvapi-|gsk_|hf_|xai-|cskb-|csk-|github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)[\w.-]{4,}/g, '[chave removida]')
    .replace(/\bBearer\s+[\w.-]+/gi, '[chave removida]')
    .replace(/\b(?:api[_-]?key|chave|token|senha|password)\s*[:=]\s*[^\s,;]+/gi, '[chave removida]')
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '[e-mail removido]')
    .replace(/["“”']?[\wÀ-ÿ][\wÀ-ÿ .()-]*\.(?:pdf|epub|mobi|cbz|zip|txt|md|docx|srt|vtt|ass|png|jpe?g|webp|csv|tsv|tmx|tbx|xlf|xliff)["“”']?/gi, '[arquivo]')
    .replace(/https?:\/\/\S+/g, '[link removido]')
    .replace(/<[^>]+>/g, '')
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200b')
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[token removido]')
    .replace(/\u0001(\d+)\u0002/g, (_, i) => hashes[+i] || '')
    .slice(0, cap);
}
export function ticketRelayPayload(body = {}) {
  const keys = Object.keys(body || {});
  if (keys.some(k => !['site', 'title', 'body'].includes(k))) return null;
  const site = String(body.site || '');
  if (!TICKET_REPOS[site]) return null;
  const title = sanitizeTicketRelayText(body.title || '', 120).trim();
  const text = sanitizeTicketRelayText(body.body || '', 12000).trim();
  if (!title || text.length < 20) return null;
  return { site, repo: TICKET_REPOS[site], title, body: text };
}
const ticketOriginOk = origin =>
  origin === 'https://gucras0.github.io' ||
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function handleTicketRelay(request, env) {
  const origin = request.headers.get('Origin') || '';
  const corsT = { 'Access-Control-Allow-Origin': ticketOriginOk(origin) ? origin : 'https://gucras0.github.io', Vary: 'Origin' };
  const fail = (status, code, message) =>
    json({ ok: false, error: { code, message } }, status, corsT);
  if (!ticketOriginOk(origin)) return fail(403, 'origin_not_allowed', 'Origem não permitida para ticket automático.');
  if (!env?.GITHUB_TICKET_TOKEN)
    return fail(503, 'relay_not_configured', 'Envio automático ainda não ligado no servidor (falta o segredo do GitHub no Worker). Use copiar ou abrir no GitHub.');
  const raw = await request.text();
  if (raw.length > 24000) return fail(413, 'ticket_too_large', 'Ticket grande demais.');
  let parsed; try { parsed = JSON.parse(raw); } catch { return fail(400, 'bad_json', 'Ticket inválido.'); }
  const t = ticketRelayPayload(parsed);
  if (!t) return fail(400, 'bad_ticket', 'Ticket fora do esquema fechado (site/título/corpo).');
  const diag = (t.body.match(/^DIAG:[^\n]+/m) || [''])[0];
  const dedupeKey = 'ticket:dedupe:' + await sha256Hex(t.site + '|' + t.title + '|' + (diag || t.body));
  if (env?.STATS) {
    const seen = await env.STATS.get(dedupeKey, 'json').catch(() => null);
    if (seen?.url) return json({ ok: true, duplicate: true, number: seen.number, url: seen.url }, 200, corsT);
    const day = new Date().toISOString().slice(0, 10);
    const ip = request.headers.get('CF-Connecting-IP') || 'sem-ip';
    // 1.1.229 (Nemotron parte 14): contador por IP só com o secret
    // IP_SALT. Sem sal, sha256(dia|IP) com dia público na chave é
    // hash de IPv4 reversível por força bruta — "IP nunca guardado"
    // viraria mentira. Sem sal manda só o contador global do dia.
    const rateKey = env.IP_SALT
      ? 'ticket:rate:' + day + ':' + await sha256Hex(env.IP_SALT + '|' + day + '|' + ip)
      : null;
    const allKey = 'ticket:rate:' + day + ':all';
    const [mine, all] = await Promise.all([
      rateKey ? env.STATS.get(rateKey).catch(() => null) : null,
      env.STATS.get(allKey).catch(() => null)]);
    if ((Number(mine) || 0) >= 10 || (Number(all) || 0) >= 100)
      return fail(429, 'rate_limited', 'Muitos tickets hoje deste aparelho/rede. Copie o ticket ou tente amanhã.');
    await Promise.all([
      ...(rateKey ? [env.STATS.put(rateKey, String((Number(mine) || 0) + 1), { expirationTtl: 172800 })] : []),
      env.STATS.put(allKey, String((Number(all) || 0) + 1), { expirationTtl: 172800 })]).catch(() => {});
  }
  const code = (diag.match(/\|code=([A-Z_]+)/) || [])[1] || '';
  const labels = ['ticket-automatico', ...(code ? ['sintoma:' + code.toLowerCase()] : [])];
  const body = t.body + '\n\n---\nEnviado automaticamente pelo botão “Não funcionou? Clique aqui” (site: ' +
    t.site + ', sem conta, sem chave, sem livro, sem nome de arquivo).';
  const gh = labelsToSend => fetch('https://api.github.com/repos/gucras0/' + t.repo + '/issues', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.GITHUB_TICKET_TOKEN,
      Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json', 'User-Agent': 'tradutor-ticket-relay' },
    body: JSON.stringify({ title: t.title, body, ...(labelsToSend ? { labels } : {}) })
  });
  let res = await gh(true).catch(() => null);
  if (res?.status === 422) res = await gh(false).catch(() => null); // label inexistente não barra
  if (!res?.ok) return fail(502, 'github_failed', 'O GitHub não aceitou o ticket agora. Copie ou abra no GitHub.');
  const issue = await res.json().catch(() => ({}));
  if (!issue.html_url || !issue.number) return fail(502, 'github_failed', 'O GitHub respondeu sem número de issue.');
  if (env?.STATS) await env.STATS.put(dedupeKey,
    JSON.stringify({ number: issue.number, url: issue.html_url }), { expirationTtl: 86400 }).catch(() => {});
  return json({ ok: true, duplicate: false, number: issue.number, url: issue.html_url }, 201, corsT);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    try {
      // Vídeos Moema (WebM VP9 + MP4) e ícones PWA servidos do KV via
      // Cache API: binário não sobe pelo push de texto do GitHub.
      if (url.pathname.startsWith('/icons/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const name = url.pathname.slice('/icons/'.length);
        if (!/^icon-(192|512|maskable-512)\.png$/.test(name) || !env?.STATS) return json({ ok: false, error: { message: 'Ícone não encontrado.' } }, 404);
        const { buf, from } = await cachedBuffer(env, ctx, url.origin + url.pathname, 'icon:' + name);
        if (!buf) return json({ ok: false, error: { message: 'Ícone não encontrado.' } }, 404);
        const etag = `"${name}-${buf.byteLength}"`;
        const headers = { ...cors, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable', ETag: etag, 'X-KV-Source': from };
        if (request.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers });
        return new Response(request.method === 'HEAD' ? null : buf, { headers: { ...headers, 'Content-Length': String(buf.byteLength) } });
      }
      if (url.pathname.startsWith('/videos/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const name = url.pathname.slice('/videos/'.length);
        if (!/^moema-[a-z0-9-]+\.(webm|mp4)$/.test(name) || !env?.STATS) return json({ ok: false, error: { message: 'Vídeo não encontrado.' } }, 404);
        const { buf, from } = await cachedBuffer(env, ctx, url.origin + url.pathname, 'video:' + name);
        if (!buf) return json({ ok: false, error: { message: 'Vídeo não encontrado.' } }, 404);
        const type = name.endsWith('.webm') ? 'video/webm' : 'video/mp4';
        const etag = `"${name}-${buf.byteLength}"`;
        const headers = { ...cors, 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', ETag: etag, 'X-KV-Source': from };
        if (request.headers.get('If-None-Match') === etag && !request.headers.get('Range')) return new Response(null, { status: 304, headers });
        const range = request.headers.get('Range');
        const m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
        if (m && (m[1] || m[2])) {
          const start = m[1] ? parseInt(m[1]) : Math.max(0, buf.byteLength - parseInt(m[2]));
          const end = m[1] && m[2] ? Math.min(parseInt(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
          if (start > end) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${buf.byteLength}` } });
          return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1) } });
        }
        return new Response(request.method === 'HEAD' ? null : buf, { headers: { ...headers, 'Content-Length': String(buf.byteLength) } });
      }
      if (request.method === 'GET' && url.pathname === '/v1/info') {
        return json({ ok: true, api: API_NAME, version: API_VERSION }, 200, { 'Cache-Control': 'public, max-age=300' });
      }
      // Estatísticas agregadas/anônimas: só contadores, em lote.
      if (url.pathname === '/v1/stats/event' && request.method === 'POST') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const body = await request.json().catch(() => ({}));
        const country = request.cf?.country || request.headers.get('CF-IPCountry');
        const raw = Array.isArray(body.events) ? body.events.slice(0, 200) : [body];
        const events = raw.map(e => sanitizeStatEvent(e, country)).filter(Boolean);
        if (!events.length) return json({ ok: false, error: { message: 'Evento inválido.' } }, 400);
        queueStats(env, ctx, events);
        return json({ ok: true, queued: events.length });
      }
      // Contador de visitas por site: leitura leve, sem cache, pra
      // atualizar na tela conforme o pessoal entra. Só totais agregados.
      if (url.pathname === '/v1/ticket/health' && request.method === 'GET') {
        return json({ ok: true, configured: !!env?.GITHUB_TICKET_TOKEN }, 200, { 'Cache-Control': 'no-store' });
      }
      if (url.pathname === '/v1/ticket' && request.method === 'POST') {
        return handleTicketRelay(request, env);
      }
      if (url.pathname === '/v1/visitas' && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const stats = await readStats(env.STATS);
        return json({ ok: true, porSite: stats.porSite }, 200, { 'Cache-Control': 'no-store' });
      }
      if (url.pathname === '/v1/stats' && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        return cachedText(ctx, url.origin + '/v1/stats', async () => JSON.stringify({ ok: true, stats: await readStats(env.STATS) }),
          { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      }
      if ((['/statistics.md','/statistics.txt','/stats.md','/stats.txt'].includes(url.pathname)) && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const md = url.pathname.endsWith('.md');
        return cachedText(ctx, url.origin + url.pathname, async () => statsSummaryText(await readStats(env.STATS), md),
          { ...cors, 'Content-Type': (md ? 'text/markdown' : 'text/plain') + '; charset=utf-8', 'Content-Disposition': `attachment; filename="sumula-estatisticas-tradutor.${md ? 'md' : 'txt'}"`, 'Cache-Control': 'public, max-age=300' });
      }
      if (['/statistics','/estatisticas','/stats'].includes(url.pathname) && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const lang = url.searchParams.get('lang') || (request.headers.get('Accept-Language') || 'pt').slice(0, 2);
        return cachedText(ctx, url.origin + '/statistics?lang=' + lang, async () => statsPanelHtml(await readStats(env.STATS), lang),
          { ...cors, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      }
      if (request.method !== 'POST') return json({ ok: false, error: { message: 'Método não permitido.' } }, 405);
      const body = await request.json();
      if (env?.STATS) { const rota = url.pathname.replace('/v1/', '').replaceAll('/', '-'); const evApi = sanitizeStatEvent({ event: 'api', rota }); if (evApi) queueStats(env, ctx, [evApi]); }
      switch (url.pathname) {
        case '/v1/glossary/parse':
          return json({ ok: true, glossary: parseGlossary(body.text || '') });
        case '/v1/projects':
          return json({ ok: true, project: createProject(body) });
        case '/v1/prompts':
          return json({ ok: true, prompt: buildPrompt(body.part, body.glossary, body.options) });
        case '/v1/qa': {
          const qa = qaTranslation(body.part, body.glossary);
          return json({ ok: qa.ok, issues: qa.issues, report: qa.report });
        }
        case '/v1/export/markdown':
          return json({ ok: true, markdown: exportMarkdown(body.project) });
        case '/v1/export/report':
          return json({ ok: true, report: exportReport(body.project) });
        case '/v1/glossary/audit':
          return json({ ok: true, audit: auditGlossary(body.glossary) });
        case '/v1/glossary/resolve':
          return json({ ok: true, ...resolveGlossaryConflicts(body.glossary) });
        case '/v1/uniformize': {
          const result = uniformizeProject(body.project);
          return json({ ok: true, project: body.project, ...result });
        }
        case '/v1/diagnose':
          return json({ ok: true, diagnosis: diagnosePages(body.pages) });
        case '/v1/audit':
          return json({ ok: true, audit: fullAudit(body.project) });
        case '/v1/provenance':
          return json({ ok: true, report: provenanceReport(body.project) });
        case '/v1/alignment':
          return json({ ok: true, report: alignmentRecord(body.project) });
        case '/v1/automate': {
          const result = automateProject(body.project);
          return json({ ok: true, project: body.project, ...result });
        }
        default:
          return json({ ok: false, error: { message: 'Rota não encontrada.' } }, 404);
      }
    } catch (error) {
      return json({ ok: false, error: { message: error.message } }, 400);
    }
  }
};
