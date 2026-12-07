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
import { sanitizeStatEvent, recordStatEvent, readStats, statsPanelHtml, statsSummaryText } from '../assets/estatisticas.js';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    try {
      // Vídeos Moema (WebM VP9 + MP4) servidos do KV: binário não sobe
      // pelo push de texto do GitHub; range para o Android tocar direto.
      // Ícones PWA (PNG) do KV: binário não sobe pelo push de texto.
      if (url.pathname.startsWith('/icons/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const name = url.pathname.slice('/icons/'.length);
        if (!/^icon-(192|512|maskable-512)\.png$/.test(name) || !env?.STATS) return json({ ok: false, error: { message: 'Ícone não encontrado.' } }, 404);
        const buf = await env.STATS.get('icon:' + name, 'arrayBuffer');
        if (!buf) return json({ ok: false, error: { message: 'Ícone não encontrado.' } }, 404);
        return new Response(request.method === 'HEAD' ? null : buf, { headers: { ...cors, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } });
      }
      if (url.pathname.startsWith('/videos/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const name = url.pathname.slice('/videos/'.length);
        if (!/^moema-[a-z0-9-]+\.(webm|mp4)$/.test(name) || !env?.STATS) return json({ ok: false, error: { message: 'Vídeo não encontrado.' } }, 404);
        const buf = await env.STATS.get('video:' + name, 'arrayBuffer');
        if (!buf) return json({ ok: false, error: { message: 'Vídeo não encontrado.' } }, 404);
        const type = name.endsWith('.webm') ? 'video/webm' : 'video/mp4';
        const headers = { ...cors, 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' };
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
        return json({ ok: true, api: API_NAME, version: API_VERSION });
      }
      // Estatísticas agregadas/anônimas (KV STATS): só contadores.
      if (url.pathname === '/v1/stats/event' && request.method === 'POST') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const ev = sanitizeStatEvent(await request.json().catch(() => ({})), request.cf?.country || request.headers.get('CF-IPCountry'));
        if (!ev) return json({ ok: false, error: { message: 'Evento inválido.' } }, 400);
        await recordStatEvent(env.STATS, ev);
        return json({ ok: true });
      }
      if (url.pathname === '/v1/stats' && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        return json({ ok: true, stats: await readStats(env.STATS) });
      }
      if ((['/statistics.md','/statistics.txt','/stats.md','/stats.txt'].includes(url.pathname)) && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        const md = url.pathname.endsWith('.md');
        return new Response(statsSummaryText(await readStats(env.STATS), md), { headers: { ...cors, 'Content-Type': (md ? 'text/markdown' : 'text/plain') + '; charset=utf-8', 'Content-Disposition': `attachment; filename="sumula-estatisticas-tradutor.${md ? 'md' : 'txt'}"` } });
      }
      if (['/statistics','/estatisticas','/stats'].includes(url.pathname) && request.method === 'GET') {
        if (!env?.STATS) return json({ ok: false, error: { message: 'Estatísticas indisponíveis.' } }, 503);
        return new Response(statsPanelHtml(await readStats(env.STATS), url.searchParams.get('lang') || (request.headers.get('Accept-Language') || 'pt').slice(0, 2)), { headers: { ...cors, 'Content-Type': 'text/html; charset=utf-8' } });
      }
      if (request.method !== 'POST') return json({ ok: false, error: { message: 'Método não permitido.' } }, 405);
      const body = await request.json();
      if (env?.STATS) { const rota = url.pathname.replace('/v1/', '').replaceAll('/', '-'); const evApi = sanitizeStatEvent({ event: 'api', rota }); if (evApi) await recordStatEvent(env.STATS, evApi).catch(() => {}); }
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
