// Print 26/12 09:36: Detectar serie Rawkuma respondeu 530,
// tentativas direto sem resposta (CORS/rede), intermedio 530
// (kumaraw.com 403; www.kumaraw.com 530). 530 = erro de origem/DNS
// do site atras do Cloudflare. A fila de variantes parava no 530:
// worker so seguia 403/520-527 e cliente so 403/404/52x. Correcao:
// 530 entra na fila dos dois lados (http e a proxima variante);
// 401 login e 429 esperar nao contornados.
import assert from 'node:assert/strict';
import { detectMangaLink, LINK_MANGA_PROXY } from '../assets/link-manga.js';
import worker from '../worker/link-manga-worker.mjs';
const serie = `<title>Serie Sintetica</title><img src="/capa.jpg">
<a href="https://kumaraw.com/manga/serie/chapter-1/">Chapter 1</a>`;
const resp = (status, body = '', url = 'https://rawkuma.net/manga/serie/') => ({
  ok: status >= 200 && status < 300, status, url,
  headers: { get: n => n === 'content-type' ? 'text/html' : null },
  text: async () => body });
// Cliente: intermedio 530 no host colado e variantes barra/www,
// espelho 200.
const found = await detectMangaLink('https://rawkuma.net/manga/serie/', {
  fetchImpl: async url => { const u = String(url);
    if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('CORS');
    const alvo = decodeURIComponent(u.slice(LINK_MANGA_PROXY.length));
    return alvo.startsWith('https://kumaraw.com/')
      ? resp(200, serie, alvo) : resp(530, '', alvo); } });
assert.equal(found.chapters.length, 1);
// Worker: 526 host, 526 www, 403 espelho, 530 www do espelho,
// 200 http do host colado (variante seguinte da fila).
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async url => { const u = new URL(String(url));
  if (u.protocol === 'http:' && u.hostname === 'rawkuma.net')
    return new Response(serie, { status: 200, headers: { 'content-type': 'text/html' } });
  const status = u.hostname === 'kumaraw.com' ? 403
    : u.hostname === 'www.kumaraw.com' ? 530 : 526;
  return new Response('erro', { status }); };
try {
  const r = await worker.fetch(new Request(
    'https://tradutor-link-manga-api.guca0.workers.dev/v1/link-manga?url=' +
    encodeURIComponent('https://rawkuma.net/manga/serie/'),
    { headers: { Origin: 'https://gucras0.github.io' } }));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-link-tentativas') || '',
    /www\.kumaraw\.com 530; rawkuma\.net 200/);
} finally { globalThis.fetch = fetchOriginal; }
console.log('link-530-origem-1337 ok');
