// Mock local de API de IA para testes — código próprio, ideia do
// aimock (CopilotKit, MIT; documentação oficial lida em 18/12/2026,
// https://github.com/CopilotKit/aimock). Nenhum código de lá foi
// copiado e nenhuma dependência entra no site: isto vive só em
// tests/, roda no Node do CI e nunca vai para o navegador da pessoa.
//
// O que a ideia resolve aqui: teste de IA sem rede, sem chave real
// e sem gastar fichinha, com resposta determinística por fixture.
// - fixture casa pedido (método/URL/corpo/modelo) → resposta;
// - sequência de respostas exercita 429→sucesso, 500, JSON quebrado;
// - strict: pedido sem fixture falha nomeado, nunca cai na rede;
// - journal registra método/host/caminho/status/fixture/modelo —
//   nunca chave, nunca texto do livro, nunca query da URL;
// - shapeOf/compareShapes detectam drift de formato do provedor
//   (campo novo, removido ou com tipo trocado) sem chamar a API.
//
// Limite honesto: mock verde prova o nosso caminho contra o formato
// gravado na fixture; não prova a API real de hoje. Drift de verdade
// só aparece comparando com resposta real autorizada — aqui, nunca
// com livro da pessoa nem chave dela em fixture.

const SECRET_KEY = /^(api[-_]?key|authorization|x-api-key|x-goog-api-key|token|secret|password)$/i;
const SECRET_VALUE = /\b(?:sk(?:-proj)?|AIza|nvapi-|gsk_|hf_|xai-|github_pat_)[\w.-]{4,}/;

function findSecret(value, path = '') {
  if (typeof value === 'string')
    return SECRET_VALUE.test(value) ? path || '(valor)' : null;
  if (!value || typeof value !== 'object') return null;
  for (const [k, v] of Object.entries(value)) {
    if (SECRET_KEY.test(k) && v != null && v !== '') return path + k;
    const hit = findSecret(v, path + k + '.');
    if (hit) return hit;
  }
  return null;
}

const isCatchAll = f => {
  const m = f?.match || {};
  return !m.method && !m.urlIncludes && !m.bodyIncludes && !m.model;
};
const signature = f => JSON.stringify(f?.match || {});

// Validação offline do conjunto de fixtures (ideia do
// `aimock validate`): erro nomeado antes de qualquer teste rodar.
export function validateFixtureSet(fixtures = []) {
  const errors = [];
  if (!Array.isArray(fixtures) || !fixtures.length)
    return ['fixtures: conjunto vazio'];
  const seen = new Map();
  fixtures.forEach((f, i) => {
    const label = f?.name || `fixture ${i}`;
    if (!f?.name) errors.push(`fixture ${i}: sem nome`);
    const steps = Array.isArray(f?.respond) ? f.respond : [f?.respond];
    if (!f?.respond || !steps.length || steps.some(s => !s || typeof s !== 'object'))
      errors.push(`${label}: sem respond`);
    for (const step of steps) {
      if (!step || typeof step !== 'object') continue;
      const status = step.status ?? 200;
      if (!Number.isInteger(status) || status < 100 || status > 599)
        errors.push(`${label}: status inválido ${status}`);
      if (step.json !== undefined && step.rawText !== undefined)
        errors.push(`${label}: json e rawText ao mesmo tempo`);
      const secret = findSecret(step.json) || findSecret(step.headers);
      if (secret) errors.push(`${label}: segredo em fixture (${secret}) — chave nunca entra em fixture`);
    }
    const sig = signature(f);
    if (seen.has(sig)) errors.push(`${label}: fixture duplicada de ${seen.get(sig)} (mesmo match)`);
    else seen.set(sig, label);
    if (isCatchAll(f) && i !== fixtures.length - 1)
      errors.push(`${label}: pega-tudo fora do fim esconde as fixtures seguintes`);
  });
  return errors;
}

// Formato (schema) de um valor: tipo por caminho, sem guardar valor.
export function shapeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value))
    return value.length ? [shapeOf(value[0])] : ['vazio'];
  if (typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = shapeOf(value[k]);
    return out;
  }
  return typeof value;
}

// Drift entre formato gravado e formato novo: lista nomeada.
export function compareShapes(recorded, current, path = '') {
  const drift = [];
  const here = path || '(raiz)';
  if (typeof recorded === 'string' || typeof current === 'string') {
    if (recorded !== current)
      drift.push(`${here}: tipo ${JSON.stringify(recorded)} → ${JSON.stringify(current)}`);
    return drift;
  }
  if (Array.isArray(recorded) || Array.isArray(current)) {
    if (!Array.isArray(recorded) || !Array.isArray(current))
      return [`${here}: lista virou não-lista (ou o contrário)`];
    return compareShapes(recorded[0], current[0], path + '[]');
  }
  for (const k of Object.keys(recorded))
    if (!(k in current)) drift.push(`${path}${k}: campo removido`);
  for (const k of Object.keys(current))
    if (!(k in recorded)) drift.push(`${path}${k}: campo novo`);
  for (const k of Object.keys(recorded))
    if (k in current) drift.push(...compareShapes(recorded[k], current[k], path + k + '.'));
  return drift;
}

function responseLike(step, seq) {
  const status = step.status ?? 200;
  const headers = new Map(Object.entries(step.headers || {})
    .map(([k, v]) => [k.toLowerCase(), String(v)]));
  if (!headers.has('x-request-id')) headers.set('x-request-id', `mock-${seq}`);
  const rawText = step.rawText !== undefined ? String(step.rawText)
    : JSON.stringify(step.json ?? {});
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => headers.get(String(name).toLowerCase()) ?? null },
    json: async () => JSON.parse(rawText),
    text: async () => rawText,
    body: null
  };
}

function matches(fixture, req) {
  const m = fixture.match || {};
  if (m.method && m.method.toUpperCase() !== req.method) return false;
  if (m.urlIncludes && !req.url.includes(m.urlIncludes)) return false;
  if (m.bodyIncludes && !req.bodyText.includes(m.bodyIncludes)) return false;
  if (m.model && m.model !== req.model) return false;
  return true;
}

// Cria o mock. fetchImpl tem a mesma cara do fetch que o api.js usa.
export function createApiMock(fixtures = []) {
  const errors = validateFixtureSet(fixtures);
  if (errors.length)
    throw new Error('api-mock fixture inválida: ' + errors.join('; '));
  const state = fixtures.map(f => ({
    fixture: f,
    steps: Array.isArray(f.respond) ? [...f.respond] : [f.respond],
    used: 0
  }));
  const journal = [];
  let seq = 0;

  const fetchImpl = async (url, init = {}) => {
    seq++;
    const bodyText = typeof init.body === 'string' ? init.body : '';
    let model = null;
    try { model = JSON.parse(bodyText || '{}').model || null; } catch { /* corpo não-JSON */ }
    const req = { method: (init.method || 'GET').toUpperCase(),
      url: String(url), bodyText, model };
    let hostPath = req.url;
    try { const u = new URL(req.url); hostPath = u.origin + u.pathname; } catch { /* mantém */ }
    const hit = state.find(s => s.steps.length && matches(s.fixture, req));
    if (!hit) {
      journal.push({ seq, method: req.method, url: hostPath, model,
        fixture: null, status: 599 });
      // 599 nomeado, não throw: throw vira "network/CORS" no
      // fetchWithRetry e esconde que faltou fixture no teste.
      return responseLike({ status: 599, json: { error: {
        message: `api-mock-sem-fixture: ${req.method} ${hostPath} sem fixture — teste não cai na rede de verdade` } } }, seq);
    }
    const step = hit.steps.shift();
    hit.used++;
    journal.push({ seq, method: req.method, url: hostPath, model,
      fixture: hit.fixture.name, status: step.status ?? 200 });
    return responseLike(step, seq);
  };

  return {
    fetchImpl,
    journal,
    // Fixture declarada e não usada = teste que não exercitou o que
    // prometeu; sobra de sequência idem. Denuncia nomeado.
    assertExhausted() {
      const unused = state.filter(s => !s.used).map(s => s.fixture.name);
      if (unused.length)
        throw new Error('api-mock fixture não usada: ' + unused.join(', '));
      const left = state.filter(s => s.steps.length)
        .map(s => `${s.fixture.name} (${s.steps.length} resposta(s) sobrando)`);
      if (left.length)
        throw new Error('api-mock sequência não esgotada: ' + left.join(', '));
    }
  };
}

// Fixtures prontas nos três fios que o api.js fala. Texto sintético,
// usage inventado e declarado — nunca resposta real de provedor.
export const openAiChatFixture = ({ name, bodyIncludes, urlIncludes, model, text, usage }) => ({
  name,
  match: { ...(bodyIncludes ? { bodyIncludes } : {}),
    ...(urlIncludes ? { urlIncludes } : {}), ...(model ? { model } : {}) },
  respond: { status: 200, json: {
    id: 'chatcmpl-mock', object: 'chat.completion', model: model || 'modelo-mock',
    choices: [{ index: 0, message: { role: 'assistant', content: text },
      finish_reason: 'stop' }],
    ...(usage ? { usage } : {})
  } }
});

export const anthropicFixture = ({ name, bodyIncludes, urlIncludes, text, usage }) => ({
  name,
  match: { ...(bodyIncludes ? { bodyIncludes } : {}),
    ...(urlIncludes ? { urlIncludes } : {}) },
  respond: { status: 200, json: {
    id: 'msg-mock', type: 'message', role: 'assistant',
    content: [{ type: 'text', text }], stop_reason: 'end_turn',
    usage: usage || { input_tokens: 5, output_tokens: 5 }
  } }
});

export const geminiFixture = ({ name, bodyIncludes, urlIncludes, text, usage }) => ({
  name,
  match: { ...(bodyIncludes ? { bodyIncludes } : {}),
    ...(urlIncludes ? { urlIncludes } : {}) },
  respond: { status: 200, json: {
    candidates: [{ content: { role: 'model', parts: [{ text }] },
      finishReason: 'STOP' }],
    usageMetadata: usage || { promptTokenCount: 5, candidatesTokenCount: 5,
      totalTokenCount: 10 }
  } }
});
