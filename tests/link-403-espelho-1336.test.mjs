// Print 26/12 09:20: Detectar serie Rawkuma respondeu 403,
// tentativas direto CORS/rede, intermedio 403 (kumaraw.com 403).
// A fila de variantes parava no 403 do espelho. Correcao: worker
// segue variantes em 403 (www do espelho/http) e cliente tenta
// barra/www/espelho tambem em 403; 401 login nao contornado.
import assert from 'node:assert/strict';
import { detectMangaLink, LINK_MANGA_PROXY } from '../assets/link-manga.js';
import worker from '../worker/link-manga-worker.mjs';
const serie = `<title>Serie Sintetica</title><img src="/capa.jpg">
<a href="https://kumaraw.com/manga/serie/chapter-1/">Chapter 1</a>`;
const resp = (status, body = '', url = 'https://rawkuma.net/manga/serie/') => ({
  ok: status >= 200 && status < 300, status, url,
  headers: { get: n => n === 'content-type' ? 'text/html' : null },
  text: async () => body });
// Cliente: intermedio 403 no host colado/variantes, espelho 200.
const found = await detectMangaLink('https://rawkuma.net/manga/serie/', {
  fetchImpl: async url => { const u = String(url);
    if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('CORS');
    const alvo = decodeURIComponent(u.slice(LINK_MANGA_PROXY.length));
    return alvo.startsWith('https://kumaraw.com/')
      ? resp(200, serie, alvo) : resp(403, '', alvo); } });
assert.equal(found.chapters.length, 1);
// Worker: 526 host, 526 www, 403 espelho, 200 www do espelho.
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async url => { const u = new URL(String(url));
  if (u.hostname === 'www.kumaraw.com')
    return new Response(serie, { status: 200, headers: { 'content-type': 'text/html' } });
  return new Response('erro', { status: u.hostname === 'kumaraw.com' ? 403 : 526 }); };
try {
  const r = await worker.fetch(new Request(
    'https://tradutor-link-manga-api.guca0.workers.dev/v1/link-manga?url=' +
    encodeURIComponent('https://rawkuma.net/manga/serie/'),
    { headers: { Origin: 'https://gucras0.github.io' } }));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-link-tentativas') || '',
    /kumaraw\.com 403; www\.kumaraw\.com 200/);
} finally { globalThis.fetch = fetchOriginal; }
console.log('link-403-espelho-1336 ok');
