import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseMangaPage, detectMangaLink, LINK_MANGA_PROXY } from '../assets/link-manga.js';
// Fixture sintetica no formato Rawkuma (serie chapter-N.id, capitulo
// com imagens lazy). Medido fora do aparelho 24/12: serie real via
// intermedio 200, 88 capitulos; capitulo 1, 35 imagens. Nenhuma
// pagina real baixada/publicada aqui.
const serie = `<title>Serie Sintetica – Rawkuma</title><img src="/capa.jpg">
<a href="https://rawkuma.net/manga/serie/chapter-1.51264/">Chapter 1</a>
<a href="https://rawkuma.net/manga/serie/chapter-2.51298/">Chapter 2</a>`;
const p = parseMangaPage(serie, 'https://rawkuma.net/manga/serie/');
assert.equal(p.chapters.length, 2);
assert.match(p.chapters[0].url, /chapter-1\.51264/);
const capitulo = `<title>Serie Chapter 1</title>` +
  Array.from({ length: 35 }, (_, i) =>
    `<img data-src="/pages/${String(i + 1).padStart(3, '0')}.jpg">`).join('');
const fetchImpl = async url => {
  const u = String(url);
  if (!u.startsWith(LINK_MANGA_PROXY)) throw new TypeError('cors');
  const target = decodeURIComponent(u.slice(LINK_MANGA_PROXY.length));
  return { ok: true, status: 200, url: target, headers: { get: n => n === 'content-type' ? 'text/html' : null },
    text: async () => target.includes('chapter-1') ? capitulo : serie };
};
const foundSerie = await detectMangaLink('https://rawkuma.net/manga/serie/', { fetchImpl });
assert.equal(foundSerie.chapters.length, 2);
const foundCap = await detectMangaLink(foundSerie.chapters[0].url, { fetchImpl });
assert.equal(foundCap.images.length, 35);
const link = await readFile(new URL('../assets/link-manga.js', import.meta.url), 'utf8');
assert.match(link, /rawkuma\.net\/manga\/tengoku-daimakyou/); // referencia na tela
assert.match(link, /found\.images\.length && !found\.chapters\.length/); // capa da serie nao vira pagina marcada
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
assert.match(readme, /rawkuma\.net\/manga\/tengoku-daimakyou/);
console.log(JSON.stringify({ rawkumaSerie: 2, rawkumaCapituloPaginas: 35, referencia: true }));
