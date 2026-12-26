// Print 26/12 11:17 (aba v1.2.83): Detectar serie Rawkuma respondeu
// 404, tentativas direto sem resposta (CORS/rede), intermedio 404
// (kumaraw.com 403; www.kumaraw.com 530; rawkuma.net 404), variantes
// tambem falharam. A serie existe (conferida fora do Tradutor): a
// origem esta instavel e responde 403/530/404 em sequencia. Causa:
// a fila de variantes do worker so seguia 403/520-530 — ao chegar no
// 404 do host original a fila parava, sem tentar www/http nem repetir
// o host colado uma vez. Correcao: 404/410 entram na fila do worker,
// repeticao unica do host colado no fim, erro 404 nomeia origem
// instavel sem mandar conferir o link como se ele estivesse errado.
// 401 login e 429 esperar nao contornados.
import assert from 'node:assert/strict';
import { detectMangaLink } from '../assets/link-manga.js';
import worker from '../worker/link-manga-worker.mjs';
const serie = `<title>Serie Sintetica</title><img src="/capa.jpg">
<a href="https://rawkuma.net/manga/serie/chapter-1/">Chapter 1</a>`;
const req = () => new Request(
  'https://tradutor-link-manga-api.guca0.workers.dev/v1/link-manga?url=' +
  encodeURIComponent('https://rawkuma.net/manga/serie/'),
  { headers: { Origin: 'https://gucras0.github.io' } });
const fetchOriginal = globalThis.fetch;
// 1) Sequencia do print: host 404, www 404, espelho 403, www do
//    espelho 530, http 200 — a fila nao pode parar no primeiro 404.
globalThis.fetch = async url => { const u = new URL(String(url));
  if (u.protocol === 'http:' && u.hostname === 'rawkuma.net')
    return new Response(serie, { status: 200, headers: { 'content-type': 'text/html' } });
  const status = u.hostname === 'kumaraw.com' ? 403
    : u.hostname === 'www.kumaraw.com' ? 530 : 404;
  return new Response('erro', { status }); };
try {
  const r = await worker.fetch(req());
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-link-tentativas') || '',
    /rawkuma\.net 404; www\.rawkuma\.net 404; kumaraw\.com 403; www\.kumaraw\.com 530; rawkuma\.net 200/);
  // 2) Todas as variantes falham e a origem volta: repetir o host
  //    colado uma unica vez no fim detecta a serie.
  let chamadasHost = 0;
  globalThis.fetch = async url => { const u = new URL(String(url));
    if (u.protocol === 'https:' && u.hostname === 'rawkuma.net' && ++chamadasHost > 1)
      return new Response(serie, { status: 200, headers: { 'content-type': 'text/html' } });
    return new Response('erro', { status: u.hostname.includes('kumaraw') ? 403 : 404 }); };
  const r2 = await worker.fetch(req());
  assert.equal(r2.status, 200);
  assert.match(r2.headers.get('x-link-tentativas') || '', /rawkuma\.net 200 repete$/);
} finally { globalThis.fetch = fetchOriginal; }
// 3) Cliente: tudo 404 nomeia origem instavel e as tentativas, sem
//    dizer para conferir o link como se a serie nao existisse.
const resp = status => ({ ok: false, status,
  url: 'https://rawkuma.net/manga/serie/',
  headers: { get: n => n === 'content-type' ? 'text/html' : null },
  text: async () => '' });
await assert.rejects(
  detectMangaLink('https://rawkuma.net/manga/serie/', {
    fetchImpl: async () => resp(404) }),
  e => e.code === 'http-404' && /origem estar instável/.test(e.message) &&
    /Variantes da URL/.test(e.message) &&
    !/confira se o link/.test(e.message));
console.log('link-404-fila-1338 ok');
