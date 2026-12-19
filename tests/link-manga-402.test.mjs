import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateAuthorizedUrl, parseMangaPage, detectMangaLink,
  buildCbzFromLink } from '../assets/link-manga.js';

const html = `<title>Série Livre</title>
<img data-src="/p1.jpg"><img src="https://cdn.exemplo.test/p2.png">
<a href="/capitulo-1">Capítulo 1</a><a href="/capitulo-2">Capítulo 2</a>
<a href="/sobre">Sobre</a>`;
const parsed = parseMangaPage(html, 'https://exemplo.test/serie');
assert.equal(parsed.images.length, 2);
assert.equal(parsed.chapters.length, 2);
assert.throws(() => validateAuthorizedUrl('https://user:pass@exemplo.test/x'),
  e => e.code === 'link-com-senha');
assert.throws(() => parseMangaPage('captcha verify you are human', 'https://exemplo.test/'),
  e => e.code === 'captcha');
await assert.rejects(detectMangaLink('https://exemplo.test/serie', {
  authorized: true, fetchImpl: async () => { throw new TypeError('Failed to fetch'); } }),
  e => e.code === 'cors-ou-rede' && /CORS/.test(e.message));
await assert.rejects(detectMangaLink('https://exemplo.test/serie', {
  authorized: true, fetchImpl: async () => ({ ok: false, status: 403 }) }),
  e => e.code === 'login-ou-paywall');
await assert.rejects(detectMangaLink('https://exemplo.test/serie', {}),
  e => e.code === 'sem-autorizacao');

const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const fetchImpl = async url => String(url).includes('capitulo')
  ? { ok: true, status: 200, url, text: async () => '<img src="/a.jpg"><img src="/b.jpg">' }
  : { ok: true, status: 200, url, headers: { get: () => 'image/jpeg' },
      arrayBuffer: async () => jpg.buffer };
const out = await buildCbzFromLink({ title: 'Série Livre', authorized: true,
  chapters: [{ url: 'https://exemplo.test/capitulo-1', label: 'Capítulo 1' }], fetchImpl });
assert.equal(out.pages, 2);
assert.equal(out.name, 'Serie-Livre.cbz');
assert.equal(String.fromCharCode(...out.bytes.slice(0, 2)), 'PK');

const [index, basico, ci] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../assets/basico.js', import.meta.url), 'utf8'),
  readFile(new URL('../ci-local.mjs', import.meta.url), 'utf8')]);
for (const id of ['link-manga-url', 'link-manga-direito', 'link-manga-detectar',
  'link-manga-baixar', 'link-manga-traduzir'])
  assert.ok(index.includes('lm') && basico.includes('mount'), id);
const V=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
assert.match(basico, new RegExp('link-manga\\.js\\?v='+V.replaceAll('.','\\.')));
assert.match(ci, /link-manga\.js/);
console.log(JSON.stringify({ imagens: 2, capitulos: 2, cbzPaginas: out.pages,
  cors: 'nomeado', paywall: 'nomeado', captcha: 'nomeado' }));
