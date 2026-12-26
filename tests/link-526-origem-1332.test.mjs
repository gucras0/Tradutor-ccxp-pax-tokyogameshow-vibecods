import assert from 'node:assert/strict';
import { detectMangaLink, variantesEspelho, LINK_MANGA_PROXY } from '../assets/link-manga.js';
import worker, { variantesOrigem52x } from '../worker/link-manga-worker.mjs';
// Print 26/12 08:41 (v1.2.80): Detectar na serie Rawkuma respondeu
// "O site respondeu 526; nada foi baixado. Tentativas: direto sem
// resposta (CORS/rede); intermedio 526". 526 = certificado SSL
// invalido na origem do site atras do Cloudflare: a serie existe, o
// host colado nao responde. Correcao: intermedio tenta www e o
// espelho conhecido (kumaraw.com) em 520-527 nomeando os hosts, e o
// cliente tenta variantes/espelho tambem em 52x, nao so em 404.
const serie = `<title>Serie Sintetica – Rawkuma</title><img src="/capa.jpg">
<a href="https://kumaraw.com/manga/serie/chapter-1/">Chapter 1</a>
<a href="https://kumaraw.com/manga/serie/chapter-2/">Chapter 2</a>`;
const resp = (status, body = '', url = 'https://rawkuma.net/manga/serie/') => ({
  ok: status >= 200 && status < 300, status, url,
  headers: { get: n => n === 'content-type' ? 'text/html' : null },
  text: async () => body });
// 1) Cliente: direto sem resposta, intermedio 526 no host colado e nas
//    variantes canonicas, espelho responde: detecta sem trocar o link.
const found = await detectMangaLink('https://rawkuma.net/manga/serie/', {
  fetchImpl: async url => { const u = String(url);
    if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('CORS');
    const alvo = decodeURIComponent(u.slice(LINK_MANGA_PROXY.length));
    return alvo.startsWith('https://kumaraw.com/')
      ? resp(200, serie, alvo) : resp(526, '', alvo); } });
assert.equal(found.chapters.length, 2);
// 2) Tudo 526: erro nomeia SSL da origem e as variantes tentadas.
await assert.rejects(
  detectMangaLink('https://rawkuma.net/manga/serie/', {
    fetchImpl: async url => { const u = String(url);
      if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('CORS');
      return resp(526); } }),
  e => e.code === 'http-526' && /certificado SSL da origem/.test(e.message) &&
    /Variantes da URL/.test(e.message));
// 3) Espelho conhecido, sem duplicar host sem espelho.
assert.deepEqual(variantesEspelho('https://rawkuma.net/manga/serie/'),
  ['https://kumaraw.com/manga/serie/']);
assert.deepEqual(variantesEspelho('https://example.com/manga/serie/'), []);
// 4) Worker: upstream 526 no host colado e no www, espelho 200:
//    devolve a pagina e nomeia os hosts tentados no cabecalho.
assert.deepEqual(variantesOrigem52x(new URL('https://rawkuma.net/manga/serie/'))
  .map(u => u.href),
  ['https://www.rawkuma.net/manga/serie/', 'https://kumaraw.com/manga/serie/',
   'https://www.kumaraw.com/manga/serie/', 'http://rawkuma.net/manga/serie/']);
const fetchOriginal = globalThis.fetch;
const hosts = [];
globalThis.fetch = async url => { const u = new URL(String(url)); hosts.push(u.hostname);
  return u.hostname === 'kumaraw.com'
    ? new Response(serie, { status: 200, headers: { 'content-type': 'text/html' } })
    : new Response('erro', { status: 526 }); };
try {
  const r = await worker.fetch(new Request(
    'https://tradutor-link-manga-api.guca0.workers.dev/v1/link-manga?url=' +
    encodeURIComponent('https://rawkuma.net/manga/serie/'),
    { headers: { Origin: 'https://gucras0.github.io' } }));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-link-tentativas') || '',
    /rawkuma\.net 526; www\.rawkuma\.net 526; kumaraw\.com 200/);
  assert.equal(r.headers.get('x-link-final-url'), 'https://kumaraw.com/manga/serie/');
  assert.match(await r.text(), /Serie Sintetica/);
} finally { globalThis.fetch = fetchOriginal; }
assert.deepEqual(hosts, ['rawkuma.net', 'www.rawkuma.net', 'kumaraw.com']);
console.log(JSON.stringify({ cliente526Espelho: true, erro526Nomeado: true,
  worker52xEspelho: true, tentativasNomeadas: true }));
