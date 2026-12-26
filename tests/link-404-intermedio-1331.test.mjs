import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { detectMangaLink, variantesUrl404, LINK_MANGA_PROXY } from '../assets/link-manga.js';
// Print 26/12 07:19: link da serie Rawkuma (tengoku-daimakyou) colado,
// Detectar respondeu "O site respondeu 404; nada foi baixado" — a serie
// existe. Causa no codigo: erro HTTP direto nao tentava o intermedio
// (so excecao CORS tentava) e 404 nao tentava variante canonica da URL.
const serie = `<title>Serie Sintetica – Rawkuma</title><img src="/capa.jpg">
<a href="https://rawkuma.net/manga/serie/chapter-1.51264/">Chapter 1</a>
<a href="https://rawkuma.net/manga/serie/chapter-2.51298/">Chapter 2</a>`;
const resp = (status, body = '') => ({ ok: status >= 200 && status < 300, status,
  url: 'https://rawkuma.net/manga/serie/',
  headers: { get: n => n === 'content-type' ? 'text/html' : null },
  text: async () => body });
// 1) Direto 404, intermedio 200: detecta os capitulos (o print).
const chamadas = [];
const found = await detectMangaLink('https://rawkuma.net/manga/serie/', {
  fetchImpl: async url => { const u = String(url); chamadas.push(u);
    return u.startsWith(LINK_MANGA_PROXY) ? resp(200, serie) : resp(404); } });
assert.equal(found.chapters.length, 2);
assert.equal(chamadas.length, 2); // direto + intermedio, sem repetir
assert.ok(chamadas[1].startsWith(LINK_MANGA_PROXY));
// 2) Direto e intermedio 404 na forma colada, variante sem barra final
//    responde: detecta sem a pessoa corrigir o link na mao.
const found2 = await detectMangaLink('https://rawkuma.net/manga/serie/', {
  fetchImpl: async url => { const u = String(url);
    const alvo = u.startsWith(LINK_MANGA_PROXY)
      ? decodeURIComponent(u.slice(LINK_MANGA_PROXY.length)) : u;
    return alvo === 'https://rawkuma.net/manga/serie' ? resp(200, serie) : resp(404); } });
assert.equal(found2.chapters.length, 2);
// 3) Tudo 404: erro nomeia as tentativas (direto/intermedio/variantes),
//    nunca so "respondeu 404" sem dizer onde.
await assert.rejects(
  detectMangaLink('https://rawkuma.net/manga/nao-existe/', {
    fetchImpl: async () => resp(404) }),
  e => e.code === 'http-404' && /direto 404/.test(e.message) &&
    /intermédio 404/.test(e.message) && /Variantes da URL/.test(e.message));
// 4) 429 nao e contornado pelo intermedio: esperar e esperar.
let chamadas429 = 0;
await assert.rejects(
  detectMangaLink('https://rawkuma.net/manga/serie/', {
    fetchImpl: async () => { chamadas429++; return resp(429); } }),
  e => e.code === 'limite-do-site');
assert.equal(chamadas429, 1);
// 5) Variantes: barra final e www, sem duplicar a original.
assert.deepEqual(variantesUrl404('https://rawkuma.net/manga/serie/'),
  ['https://rawkuma.net/manga/serie', 'https://www.rawkuma.net/manga/serie/']);
// 6) Worker do intermedio: leitura publica com lingua/referer da origem
//    e UA honesto (sem cookie/login), para o site nao responder 404
//    para serie que existe.
const worker = await readFile(new URL('../worker/link-manga-worker.mjs', import.meta.url), 'utf8');
assert.match(worker, /accept-language/);
assert.match(worker, /referer: target\.origin/);
assert.doesNotMatch(worker, /headers: \{[^}]*cookie/i);
console.log(JSON.stringify({ direto404Intermedio200: true, varianteCanonica: true,
  erroNomeiaTentativas: true, limite429Respeitado: true }));
