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
// 526 (print 26/12 08:41): certificado SSL invalido na origem do site
// atras do Cloudflare. A serie existe; o host colado e que nao responde.
// Em erro de origem 520-527 o intermedio tenta o mesmo caminho no host
// variante (www) e no espelho conhecido, um de cada vez, nomeando.
const ESPELHOS = { 'rawkuma.net': 'kumaraw.com', 'kumaraw.com': 'rawkuma.net' };
export function variantesOrigem52x(u) {
  const out = [], seen = new Set([u.href]);
  const add = v => { if (v && !seen.has(v.href)) { seen.add(v.href); out.push(v); } };
  const www = new URL(u.href);
  www.hostname = www.hostname.startsWith('www.') ? www.hostname.slice(4) : 'www.' + www.hostname;
  add(www);
  const espelhoHost = ESPELHOS[u.hostname.toLowerCase().replace(/^www\./, '')];
  if (espelhoHost) { const e = new URL(u.href); e.hostname = espelhoHost; add(e);
    const ew = new URL(u.href); ew.hostname = 'www.' + espelhoHost; add(ew); }
  if (u.protocol === 'https:') { const h = new URL(u.href); h.protocol = 'http:'; add(h); }
  return out;
}
export default { async fetch(request) {
  const origin = request.headers.get('Origin') || '';
  const cors = { 'Access-Control-Allow-Origin': originOk(origin) ? origin : 'https://gucras0.github.io',
    'Access-Control-Allow-Methods': 'GET,OPTIONS', Vary: 'Origin',
    'Access-Control-Expose-Headers': 'X-Link-Final-Url,X-Link-Proxy,X-Link-Tentativas' };
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  const req = new URL(request.url);
  if (request.method !== 'GET' || req.pathname !== '/v1/link-manga')
    return Response.json({ ok: false, error: 'rota' }, { status: 404, headers: cors });
  if (!originOk(origin))
    return Response.json({ ok: false, error: 'origem-nao-permitida' }, { status: 403, headers: cors });
  let target = validateProxyUrl(req.searchParams.get('url') || '');
  if (!target) return Response.json({ ok: false, error: 'link-invalido-ou-privado' }, { status: 400, headers: cors });
  const tentativas = [];
  const tentar = async inicial => {
  let upstream, target = inicial;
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
    if (!upstream) return { erro: Response.json({ ok: false, error: 'rede-do-site' }, { status: 502, headers: cors }) };
    if (![301,302,303,307,308].includes(upstream.status)) break;
    const next = validateProxyUrl(new URL(upstream.headers.get('location') || '', target).href);
    if (!next) return { erro: Response.json({ ok: false, error: 'redirect-privado' }, { status: 400, headers: cors }) };
    target = next;
  }
  return { upstream, target };
  };
  let { upstream, target: alvoFinal, erro } = await tentar(target);
  if (erro) return erro;
  tentativas.push(alvoFinal.hostname + ' ' + upstream.status);
  // Print 26/12 09:20: rawkuma 526 -> espelho kumaraw 403 e a fila
  // parava no 403. 403 de host publico tambem tenta as variantes
  // restantes (www do espelho/http); 401 login e 429 nao.
  // Print 26/12 09:36: espelho 403 -> www do espelho 530 (erro de
  // origem/DNS atras do Cloudflare) e a fila parava no 530 sem
  // tentar o http. 530 entra na fila de variantes.
  // Print 26/12 11:17: kumaraw 403 -> www.kumaraw 530 -> rawkuma 404
  // e a fila parava no 404, sem www/http. A serie existe e a origem
  // esta instavel (403/530/404 em sequencia): 404/410 tambem seguem
  // a fila e, se tudo falhar, o host colado repete uma unica vez.
  const tentaVariante = st => [403, 404, 410].includes(st) || (st >= 520 && st <= 530);
  if (tentaVariante(upstream.status)) {
    for (const variante of variantesOrigem52x(target)) {
      const r = await tentar(variante);
      if (r.erro) continue;
      tentativas.push(r.target.hostname + ' ' + r.upstream.status);
      upstream = r.upstream; alvoFinal = r.target;
      if (!tentaVariante(upstream.status)) break;
    }
    if (tentaVariante(upstream.status)) {
      const r = await tentar(target);
      if (!r.erro) {
        tentativas.push(r.target.hostname + ' ' + r.upstream.status + ' repete');
        upstream = r.upstream; alvoFinal = r.target;
      }
    }
  }
  target = alvoFinal;
  cors['X-Link-Tentativas'] = tentativas.join('; ');
  if ([401,403,429].includes(upstream.status))
    return Response.json({ ok: false, error: upstream.status === 429 ? 'limite-do-site' : 'login-ou-paywall' },
      { status: upstream.status, headers: cors });
  if (!upstream.ok)
    return Response.json({ ok: false, error: upstream.status === 526 ? 'origem-ssl-526'
      : upstream.status === 530 ? 'origem-dns-530' : 'http-' + upstream.status,
      tentativas }, { status: upstream.status, headers: cors });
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
