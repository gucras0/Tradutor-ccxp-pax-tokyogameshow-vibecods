// Proxy publico opt-in do Tradutor para link autorizado bloqueado por CORS.
// Nao contorna login/paywall/CAPTCHA: sem cookies/credenciais, so URL publica,
// origem do site, tipos/tamanhos limitados e SSRF privado barrado.
const originOk = o => o === 'https://gucras0.github.io' ||
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || '');
export function validateProxyUrl(raw) {
  let u; try { u = new URL(raw); } catch { return null; }
  if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) return null;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h === '::1' ||
      /^(?:10\.|127\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|0\.)/.test(h)) return null;
  return u;
}
export default { async fetch(request) {
  const origin = request.headers.get('Origin') || '';
  const cors = { 'Access-Control-Allow-Origin': originOk(origin) ? origin : 'https://gucras0.github.io',
    'Access-Control-Allow-Methods': 'GET,OPTIONS', Vary: 'Origin',
    'Access-Control-Expose-Headers': 'X-Link-Final-Url,X-Link-Proxy' };
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  const req = new URL(request.url);
  if (request.method !== 'GET' || req.pathname !== '/v1/link-manga')
    return Response.json({ ok: false, error: 'rota' }, { status: 404, headers: cors });
  if (!originOk(origin))
    return Response.json({ ok: false, error: 'origem-nao-permitida' }, { status: 403, headers: cors });
  let target = validateProxyUrl(req.searchParams.get('url') || '');
  if (!target) return Response.json({ ok: false, error: 'link-invalido-ou-privado' }, { status: 400, headers: cors });
  let upstream;
  for (let hop = 0; hop < 5; hop++) {
    upstream = await fetch(target.href, { redirect: 'manual',
      // Leitura pública pedida pela pessoa: UA honesto do Tradutor,
      // língua e referer da própria origem do site (sem cookie/login).
      // Sem accept-language/referer alguns sites de mangá respondem
      // 404 para a série que existe (print 26/12 07:19).
      headers: { accept: 'text/html,application/json,image/*',
        'accept-language': 'pt-BR,ja;q=0.8,en;q=0.7',
        referer: target.origin + '/',
        'user-agent': 'Tradutor-link-autorizado/1.3 (+https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/)' },
      signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!upstream) return Response.json({ ok: false, error: 'rede-do-site' }, { status: 502, headers: cors });
    if (![301,302,303,307,308].includes(upstream.status)) break;
    const next = validateProxyUrl(new URL(upstream.headers.get('location') || '', target).href);
    if (!next) return Response.json({ ok: false, error: 'redirect-privado' }, { status: 400, headers: cors });
    target = next;
  }
  if ([401,403,429].includes(upstream.status))
    return Response.json({ ok: false, error: upstream.status === 429 ? 'limite-do-site' : 'login-ou-paywall' },
      { status: upstream.status, headers: cors });
  if (!upstream.ok)
    return Response.json({ ok: false, error: 'http-' + upstream.status }, { status: upstream.status, headers: cors });
  const type = upstream.headers.get('content-type') || '';
  if (!/^(?:text\/html|application\/(?:json|xhtml\+xml)|image\/(?:jpeg|png|webp|gif|avif))/i.test(type))
    return Response.json({ ok: false, error: 'tipo-nao-permitido' }, { status: 415, headers: cors });
  const cap = type.startsWith('image/') ? 25 * 1024 * 1024 : 3 * 1024 * 1024;
  const declared = Number(upstream.headers.get('content-length') || 0);
  if (declared > cap) return Response.json({ ok: false, error: 'grande-demais' }, { status: 413, headers: cors });
  const body = await upstream.arrayBuffer();
  if (body.byteLength > cap) return Response.json({ ok: false, error: 'grande-demais' }, { status: 413, headers: cors });
  return new Response(body, { headers: { ...cors, 'Content-Type': type,
    'Cache-Control': 'no-store', 'X-Link-Final-Url': target.href, 'X-Link-Proxy': 'tradutor-opt-in' } });
} };
