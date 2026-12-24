import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { detectMangaLink, LINK_MANGA_PROXY } from '../assets/link-manga.js';
// Campo v1.2.43: MangaDex no aparelho nao detectava (api sem ACAO,
// leitura direta morre em CORS) e status velho 403 ficava na tela.
// Intermedio automatico: direto falha, proxy do Tradutor le a API.
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const fetchImpl = async url => {
  const u = String(url);
  if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('cors');
  const target = decodeURIComponent(u.slice(LINK_MANGA_PROXY.length));
  const json = obj => ({ ok: true, status: 200, url: target,
    headers: { get: () => 'application/json' }, json: async () => obj, text: async () => '' });
  if (target.includes('/feed')) return json({ data: [
    { id: '223e4567-e89b-12d3-a456-426614174000', attributes: { chapter: '1', title: 'Inicio', translatedLanguage: 'pt-br', pages: 35 } },
    { id: '323e4567-e89b-12d3-a456-426614174000', attributes: { chapter: '1', title: '', translatedLanguage: 'ar', pages: 34 } }] });
  if (target.includes('/manga/')) return json({ data: { attributes: { title: { 'pt-br': 'Serie Sintetica' } } } });
  return { ok: true, status: 200, url: target, headers: { get: () => 'image/jpeg' },
    arrayBuffer: async () => jpg.buffer, text: async () => '' };
};
const md = await detectMangaLink(
  'https://mangadex.org/title/123e4567-e89b-12d3-a456-426614174000/serie', { fetchImpl });
assert.equal(md.title, 'Serie Sintetica');
assert.equal(md.chapters.length, 2);
assert.equal(md.chapters[0].apiChapterId, '223e4567-e89b-12d3-a456-426614174000');
// Site que recusa (403 do proprio site): erro nomeado simples, sem trava.
await assert.rejects(
  detectMangaLink('https://exemplo.test/manga/serie/chapter-1', {
    fetchImpl: async () => ({ ok: false, status: 403, url: 'https://exemplo.test/',
      headers: { get: () => 'text/html' }, text: async () => '' }) }),
  e => e.code === 'site-recusou' && /403/.test(e.message) && !/paywall/i.test(e.message));
const link = await readFile(new URL('../assets/link-manga.js', import.meta.url), 'utf8');
assert.doesNotMatch(link, /link-manga-proxy|Tenho direito|direito de baixar|paywall/i);
assert.match(link, /c\.checked = primeiro/); // so o primeiro capitulo marcado
assert.match(link, /c\.dataset\.api/); // apiChapterId preservado ate o build
assert.match(link, /Traduzir agora/);
console.log(JSON.stringify({ intermedioAutomatico: true, mangadexViaProxy: 2, semTrava: true }));
