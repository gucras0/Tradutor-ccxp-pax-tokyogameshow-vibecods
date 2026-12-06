import {
  API_NAME,
  API_VERSION,
  parseGlossary,
  createProject,
  buildPrompt,
  qaTranslation,
  exportMarkdown,
  exportReport
} from '../assets/api.js';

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
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    try {
      if (request.method === 'GET' && url.pathname === '/v1/info') {
        return json({ ok: true, api: API_NAME, version: API_VERSION });
      }
      if (request.method !== 'POST') return json({ ok: false, error: { message: 'Método não permitido.' } }, 405);
      const body = await request.json();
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
        default:
          return json({ ok: false, error: { message: 'Rota não encontrada.' } }, 404);
      }
    } catch (error) {
      return json({ ok: false, error: { message: error.message } }, 400);
    }
  }
};
