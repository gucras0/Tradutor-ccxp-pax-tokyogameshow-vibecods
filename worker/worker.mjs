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
