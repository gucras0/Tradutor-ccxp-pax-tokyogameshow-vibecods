// Entrada por link de mangá: a pessoa cola a série/capítulo e o
// Tradutor faz o intermédio — lê direto, se CORS bloquear usa o
// proxy público do próprio Tradutor automaticamente, sem caixa
// para marcar e sem trava inventada. Erro do site é nomeado.
import { createZip, verifyZipEntries } from './zip.js';

export const LINK_MANGA_MAX_PAGES = 600;
export const LINK_MANGA_PROXY = 'https://tradutor-link-manga-api.guca0.workers.dev/v1/link-manga?url=';
export function fetchComProxyOptIn(fetchImpl = fetch, useProxy = true) {
  const viaIntermedio = async (url, options, tentativas) => {
    const r = await fetchImpl(LINK_MANGA_PROXY + encodeURIComponent(url), options);
    const finalUrl = r.headers?.get?.('x-link-final-url') || url;
    return { ok: r.ok, status: r.status, url: finalUrl, headers: r.headers,
      tentativas: [...tentativas, 'intermédio ' + r.status +
        (r.headers?.get?.('x-link-tentativas') ? ' (' + r.headers.get('x-link-tentativas') + ')' : '')],
      text: () => r.text(), arrayBuffer: () => r.arrayBuffer(),
      json: r.json ? () => r.json() : undefined };
  };
  return async (url, options) => {
    let direto;
    try { direto = await fetchImpl(url, options); }
    catch (e) {
      if (!useProxy || e?.name === 'AbortError') throw e;
      return viaIntermedio(url, options, ['direto sem resposta (CORS/rede)']);
    }
    if (direto.ok || !useProxy) return direto;
    // Print 26/12 07:19: a série existe, mas a leitura respondeu 404 e
    // nada foi tentado depois. Erro HTTP direto (403/404/410/5xx) não é
    // resposta final: o intermédio lê a mesma URL pública antes de
    // nomear a falha. 401 (login) e 429 (esperar) não são contornados.
    if (![403, 404, 410].includes(direto.status) && direto.status < 500) return direto;
    try {
      return await viaIntermedio(url, options, ['direto ' + direto.status]);
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
      direto.tentativas = ['direto ' + direto.status, 'intermédio sem resposta (CORS/rede)'];
      return direto;
    }
  };
}
// 404 em série/capítulo muitas vezes é forma da URL (barra final ou
// www), não série inexistente: variantes canônicas, uma de cada vez.
export function variantesUrl404(rawUrl) {
  let u; try { u = new URL(rawUrl); } catch { return []; }
  const out = [], seen = new Set([u.href]);
  const add = v => { if (v && !seen.has(v.href)) { seen.add(v.href); out.push(v.href); } };
  const barra = new URL(u.href);
  barra.pathname = barra.pathname.endsWith('/') && barra.pathname.length > 1
    ? barra.pathname.slice(0, -1) : barra.pathname + '/';
  add(barra);
  const www = new URL(u.href);
  www.hostname = www.hostname.startsWith('www.')
    ? www.hostname.slice(4) : 'www.' + www.hostname;
  add(www);
  return out;
}
// Espelho conhecido do mesmo site (print 26/12 08:41: rawkuma.net
// respondeu 526, certificado SSL da origem; a série existe).
const ESPELHOS_LINK = { 'rawkuma.net': 'kumaraw.com', 'kumaraw.com': 'rawkuma.net' };
export function variantesEspelho(rawUrl) {
  let u; try { u = new URL(rawUrl); } catch { return []; }
  const host = ESPELHOS_LINK[u.hostname.toLowerCase().replace(/^www\./, '')];
  if (!host) return [];
  const e = new URL(u.href); e.hostname = host; return [e.href];
}
const IMG_EXT = /\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$)/i;
const named = (code, message) => Object.assign(new Error(message), { code });

export function validateAuthorizedUrl(raw) {
  let url;
  try { url = new URL(String(raw || '').trim()); }
  catch { throw named('link-invalido', 'Link inválido: cole o endereço completo da página do capítulo.'); }
  if (!['https:', 'http:'].includes(url.protocol))
    throw named('link-invalido', 'Link inválido: só http/https.');
  if (url.username || url.password)
    throw named('link-com-senha', 'Link com usuário/senha na URL: cole o link público da página.');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') ||
      /^(?:10\.|127\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.)/.test(host) || host === '::1')
    throw named('link-privado', 'Link de rede privada/local não entra.');
  return url;
}

const decode = s => String(s || '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return decode(m?.[1] ?? m?.[2] ?? m?.[3] ?? '');
};
const abs = (value, base) => {
  try { const u = new URL(decode(value), base);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
};

export function parseMangaPage(html, baseUrl) {
  const text = String(html || '');
  if (/captcha|verify you are human|are you a robot/i.test(text))
    throw named('captcha', 'O site pediu verificação humana nesta leitura. Tente o link de novo ou adicione o arquivo.');
  const images = [], seenImg = new Set();
  const decorativa = u => /(?:logo|avatar|icon|favicon|banner|sprite|placeholder|loading|thumb(?:nail)?[-_]?small)/i.test(u);
  const addImg = c => { const href = c && abs(String(c).replace(/\\\//g, '/'), baseUrl);
    if (href && IMG_EXT.test(href) && !decorativa(href) && !seenImg.has(href)) {
      seenImg.add(href); images.push(href); } };
  for (const tag of text.match(/<(?:img|source)\b[^>]*>/gi) || []) {
    const candidates = ['data-lazy-src','data-src','data-original','data-cfsrc','data-url','src']
      .map(n => attr(tag, n));
    for (const n of ['data-srcset','srcset'])
      candidates.push(...attr(tag, n).split(',').map(x => x.trim().split(/\s+/)[0]));
    for (const c of candidates) if (c && !/^(?:data:|blob:)/i.test(c)) { addImg(c); break; }
  }
  // Leitores JS guardam paginas em JSON/script escapado, sem <img> inicial.
  for (const m of text.matchAll(/https?:\\?\/\\?\/[^"'<>\s]+?\.(?:jpe?g|png|webp|gif|avif)(?:\?[^"'<>\s]*)?|\/(?:[^"'<>\s]+\/)?[^"'<>\s]+?\.(?:jpe?g|png|webp|gif|avif)(?:\?[^"'<>\s]*)?/gi))
    addImg(m[0]);
  const numeroPagina = u => { const m = decodeURIComponent(u).match(/(\d{1,4})(?=\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$))/i);
    return m ? Number(m[1]) : null; };
  if (images.length > 2 && images.every(u => numeroPagina(u) !== null))
    images.sort((a,b) => numeroPagina(a) - numeroPagina(b));
  const chapters = [], seenCh = new Set();
  for (const m of text.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = abs(attr(m[1], 'href'), baseUrl);
    const label = decode(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (!href || seenCh.has(href) || href === baseUrl) continue;
    if (!/(?:chapter|cap[ií]tulo|chapitre|episode|epis[oó]dio)\s*#?\s*\d|[/_-](?:chapter|capitulo|cap)[/_-]?\d/i.test(label + ' ' + href)) continue;
    seenCh.add(href);
    chapters.push({ url: href, label: label || href });
  }
  const title = decode((text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
    .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  return { title, images: images.slice(0, LINK_MANGA_MAX_PAGES), chapters };
}

async function fetchNamed(url, fetchImpl, accept, signal) {
  let response;
  try {
    response = await fetchImpl(url, { credentials: 'omit', redirect: 'follow', referrerPolicy: 'no-referrer', signal,
      headers: accept ? { accept } : undefined });
  } catch (e) {
    if (e?.name === 'AbortError') throw named('parado', 'Parado por você. O progresso deste link fica para Retomar; nada guardado foi apagado.');
    throw named('cors-ou-rede',
      'CORS/rede: nem direto nem pelo intermédio do Tradutor o site respondeu. ' +
      'Confira o link e tente de novo, ou adicione o arquivo.');
  }
  const tentativas = response.tentativas?.length > 1
    ? ` Tentativas: ${response.tentativas.join('; ')}.` : '';
  if ([401, 403].includes(response.status))
    throw Object.assign(named('site-recusou',
      `O site recusou a leitura (${response.status}).${tentativas} Tente de novo daqui a pouco, outro link da mesma série, ou adicione o arquivo.`),
      { status: response.status });
  if (response.status === 429)
    throw named('limite-do-site', 'O site pediu para esperar (429). Tente depois, sem insistir.');
  if (response.status === 526)
    throw named('http-526',
      `O site respondeu 526 (certificado SSL da origem do site, não é o link nem o Tradutor); nada foi baixado.${tentativas}`);
  if (response.status === 530)
    throw named('http-530',
      `O site respondeu 530 (erro de origem/DNS do site, não é o link nem o Tradutor); nada foi baixado.${tentativas}`);
  if (response.status === 404)
    throw named('http-404',
      `O site respondeu 404; nada foi baixado.${tentativas} A série pode existir e a origem estar instável: tente de novo daqui a pouco ou adicione o arquivo.`);
  if (!response.ok)
    throw named('http-' + response.status, `O site respondeu ${response.status}; nada foi baixado.${tentativas}`);
  return response;
}

export async function detectMangaLink(rawUrl, { fetchImpl = fetch, authorized = true, useProxy = true } = {}) {
  const rawFetch = fetchImpl;
  fetchImpl = fetchComProxyOptIn(fetchImpl, useProxy);
  const url = validateAuthorizedUrl(rawUrl);
  const md = url.hostname.endsWith('mangadex.org') &&
    url.pathname.match(/\/(title|chapter)\/([0-9a-f-]{36})/i);
  if (md) {
    const apiJson = async path => {
      // api.mangadex.org não manda Access-Control-Allow-Origin: no
      // navegador a leitura direta morre em CORS. O intermédio do
      // Tradutor lê a API oficial e devolve com CORS; direto é reserva.
      const viaIntermedio = fetchComProxyOptIn(rawFetch, true);
      try {
        const r = await fetchNamed('https://api.mangadex.org' + path, viaIntermedio, 'application/json');
        return r.json ? r.json() : JSON.parse(await r.text());
      } catch (e) {
        if (e?.code !== 'cors-ou-rede') throw e;
        const r = await fetchNamed('https://api.mangadex.org' + path, rawFetch, 'application/json');
        return r.json ? r.json() : JSON.parse(await r.text());
      }
    };
    if (md[1] === 'chapter') {
      const at = await apiJson('/at-home/server/' + md[2]);
      const images = (at.chapter?.data || []).map(f => `${at.baseUrl}/data/${at.chapter.hash}/${f}`);
      if (!images.length) throw named('capitulo-sem-imagens', 'MangaDex API: capítulo sem páginas públicas.');
      return { title: 'MangaDex capítulo', images, chapters: [], sourceUrl: url.href };
    }
    const [meta, feed] = await Promise.all([
      apiJson('/manga/' + md[2]),
      apiJson(`/manga/${md[2]}/feed?limit=100&order[chapter]=asc&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic`)]);
    const titles = meta.data?.attributes?.title || {};
    const title = titles['pt-br'] || titles.en || titles.ja || Object.values(titles)[0] || 'MangaDex';
    const chapters = (feed.data || []).filter(c => c.attributes?.pages > 0).map(c => ({
      url: 'https://mangadex.org/chapter/' + c.id, apiChapterId: c.id,
      label: `Capítulo ${c.attributes.chapter || '?'}${c.attributes.title ? ' — ' + c.attributes.title : ''} (${c.attributes.translatedLanguage || '?'}, ${c.attributes.pages} páginas)` }));
    if (!chapters.length) throw named('nada-detectado', 'MangaDex API: nenhum capítulo público com páginas nesta série.');
    return { title, images: [], chapters, sourceUrl: url.href };
  }
  if (IMG_EXT.test(url.href)) return { title: url.pathname.split('/').pop(), images: [url.href], chapters: [], sourceUrl: url.href };
  let response;
  try {
    response = await fetchNamed(url.href, fetchImpl, 'text/html,application/json');
  } catch (e) {
    const recusou403 = e?.code === 'site-recusou' && e?.status === 403;
    if (!recusou403 && !/^http-(404|52\d|530)$/.test(e?.code || '')) throw e;
    // 403/404/52x/530 depois de direto+intermédio: tenta a forma canônica
    // da URL (barra final, www) e o espelho conhecido do site antes de
    // dizer que nada foi baixado. 526 é SSL da origem (print 08:41);
    // 530 é erro de origem/DNS (print 09:36, fila parava no 530).
    let ultimo = e;
    for (const variante of [...variantesUrl404(url.href), ...variantesEspelho(url.href)]) {
      try { response = await fetchNamed(variante, fetchImpl, 'text/html,application/json'); break; }
      catch (e2) { if (!(e2?.code === 'site-recusou' && e2?.status === 403) &&
          !/^http-(404|52\d|530)$/.test(e2?.code || '')) throw e2; ultimo = e2; }
    }
    if (!response) throw named(e.code,
      ultimo.message + ' Variantes da URL (barra final/www/espelho) também falharam.');
  }
  const tipo = response.headers?.get?.('content-type') || '';
  if (/^image\//i.test(tipo)) return { title: url.pathname.split('/').pop(), images: [response.url || url.href], chapters: [], sourceUrl: response.url || url.href };
  const html = await response.text();
  const parsed = parseMangaPage(html, response.url || url.href);
  if (!parsed.images.length && !parsed.chapters.length)
    throw named('nada-detectado',
      'Nada detectado: nenhuma imagem de página nem capítulo nesse link. Tente o link do capítulo ou adicione o arquivo.');
  return { ...parsed, sourceUrl: response.url || url.href };
}

const extOf = (url, type = '') => {
  const m = String(url).match(/\.(jpe?g|png|webp|gif|avif)(?:[?#]|$)/i);
  if (m) return m[1].toLowerCase().replace('jpeg', 'jpg');
  return ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
    'image/avif': 'avif' })[type.split(';')[0]] || 'jpg';
};
export function imageSignatureOk(bytes) {
  const b = bytes;
  return (b[0] === 0xff && b[1] === 0xd8) || // jpeg
    (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || // png
    (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' &&
     String.fromCharCode(...b.slice(8, 12)) === 'WEBP') ||
    String.fromCharCode(...b.slice(0, 4)) === 'GIF8' ||
    String.fromCharCode(...b.slice(4, 12)).includes('ftypavif');
}

export function linkCheckpoint(cp = {}) {
  return { done: Array.isArray(cp.done) ? cp.done.filter(x => x?.url && x?.data) : [],
    sourceUrl: cp.sourceUrl || '', updatedAt: cp.updatedAt || null };
}
export async function buildCbzFromLink({ title = 'manga-link', pages = [],
  chapters = [], fetchImpl = fetch, authorized = true, onProgress = null,
  checkpoint = null, signal = null, useProxy = true } = {}) {
  const rawFetchForBuild = fetchImpl;
  fetchImpl = fetchComProxyOptIn(fetchImpl, useProxy);
  // Capítulos escolhidos viram um volume só, com pasta por capítulo
  // (ideia própria; nenhum código de projeto arquivado foi copiado).
  const groups = [];
  if (pages.length) groups.push({ label: 'paginas', urls: [...pages] });
  for (const chapter of chapters) {
    const found = chapter.apiChapterId
      ? await detectMangaLink('https://mangadex.org/chapter/' + chapter.apiChapterId,
          { fetchImpl: rawFetchForBuild, authorized: true })
      : await detectMangaLink(chapter.url || chapter,
          { fetchImpl, authorized: true, useProxy });
    if (!found.images.length)
      throw named('capitulo-sem-imagens',
        `Capítulo sem imagens detectáveis: ${chapter.label || chapter.url || chapter}`);
    groups.push({ label: chapter.label || 'capitulo', urls: found.images });
  }
  const urls = groups.flatMap(g => g.urls);
  if (!urls.length) throw named('nada-selecionado', 'Escolha ao menos uma página/capítulo.');
  if (urls.length > LINK_MANGA_MAX_PAGES)
    throw named('paginas-demais',
      `São ${urls.length} páginas; o limite por vez é ${LINK_MANGA_MAX_PAGES} para não esquentar o celular. Escolha menos capítulos.`);
  const cp = linkCheckpoint(checkpoint || {}); const cache = new Map(cp.done.map(x => [x.url, x]));
  const files = []; let done = 0;
  for (let g = 0; g < groups.length; g++) {
    const seen = new Set();
    for (const url of groups[g].urls) {
      if (seen.has(url)) continue; seen.add(url);
      let item = cache.get(url);
      if (!item) {
        let response;
        try { response = await fetchNamed(url, fetchImpl, 'image/*', signal); }
        catch (e) { e.checkpoint = linkCheckpoint(cp); throw e; }
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!bytes.length || !imageSignatureOk(bytes)) {
          const e = named('imagem-invalida', `Página ${done + 1} não veio como imagem válida; Retomar tenta esta página de novo.`);
          e.checkpoint = linkCheckpoint(cp); throw e; }
        item = { url, data: bytes, type: response.headers?.get?.('content-type') || '' };
        cp.done.push(item); cp.updatedAt = new Date().toISOString(); cache.set(url, item);
      }
      files.push({ name: `capitulo-${String(g + 1).padStart(2, '0')}/p${String(seen.size).padStart(4, '0')}.${extOf(url, item.type || '')}`,
        data: item.data });
      onProgress?.({ done: ++done, total: urls.length, checkpoint: linkCheckpoint(cp) });
    }
  }
  const xml = s2 => String(s2).replace(/[<>&"']/g, c =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
  files.unshift({ name: 'ComicInfo.xml', data:
    `<?xml version="1.0" encoding="UTF-8"?><ComicInfo><Title>${xml(title)}</Title>` +
    `<PageCount>${files.length}</PageCount><Notes>Volume montado de link; ` +
    `OCR/PDF selecionável e compressão seguem as rotas próprias do Tradutor.</Notes></ComicInfo>` });
  const cbz = createZip(files);
  verifyZipEntries(cbz, files.map(f => f.name)); // reabre e confere o conjunto
  const safe = String(title || 'manga-link').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'manga-link';
  return { name: safe + '.cbz', bytes: cbz, pages: files.length - 1, chapters: groups.length };
}

// Prévia antes de baixar: a pessoa vê o arquivo/páginas e escolhe
// baixar, usar para traduzir ou não baixar. Nada baixa na detecção.
export function previewModel(found={}){
 const images=found.images||[],chapters=found.chapters||[];
 return{titulo:found.title||'Link',paginas:images.length,capitulos:chapters.length,
  miniaturas:images.slice(0,12),restantes:Math.max(0,images.length-12),
  opcoes:['baixar-cbz','usar-para-traduzir','nao-baixar'],
  modos:['pagina','webtoon-vertical','balao-google','balao-ia']};
}
// UI preguiçosa: abertura continua enxuta; controles nascem aqui.
export function mount({ addBooks }) {
  const box = document.getElementById('lm');
  if (!box?.insertAdjacentHTML || document.getElementById('link-manga-url')) return;
  box.insertAdjacentHTML('beforeend',
    '<p class=nota>Cole o link da série/capítulo e aperte Detectar, depois Traduzir agora. ' +
    'O Tradutor faz o intermédio sozinho: lê direto e, se o site bloquear, lê pelo intermédio público do Tradutor. ' +
    'Funciona com links assim: Rawkuma (https://rawkuma.net/manga/tengoku-daimakyou/) e MangaDex.</p>' +
    '<input id="link-manga-url" type="url" inputmode="url" placeholder="https://site/serie" aria-label="Link de mangá">' +
    '<button id="link-manga-detectar" class=mini>Detectar capítulos/páginas</button>' +
    '<div id="link-manga-previa"></div><div id="link-manga-lista"></div><p id="link-manga-status" class=nota aria-live="polite"></p>' +
    '<button id="link-manga-traduzir" class=mini hidden>Traduzir agora</button> ' +
    '<button id="link-manga-baixar" class=mini hidden>Baixar CBZ (opcional)</button> ' +
    '<button id="link-manga-nao-baixar" class=mini hidden>Não baixar</button> ' +
    '<button id="link-manga-parar" class=mini hidden>Parar</button> ' +
    '<button id="link-manga-retomar" class=mini hidden>Retomar link</button>');
  const $ = id => document.getElementById(id);
  let found = null, checkpoint = null, controller = null, ultimaAcao = null;
  try { const salvo = JSON.parse(localStorage.getItem('tradutor-link-manga-v1') || 'null');
    if (salvo?.url) { $('link-manga-url').value = salvo.url; setTimeout(() => status(`Link guardado para Retomar: ${salvo.done || 0} página(s) já vistas. Detecte de novo; guardado/chaves/modelo intactos.`)); } } catch {}
  const status = msg => { $('link-manga-status').textContent = msg; };
  $('link-manga-detectar').addEventListener('click', async () => {
    try {
      status('Lendo o link…'); $('link-manga-lista').textContent = '';
      $('link-manga-previa').textContent = '';
      found = await detectMangaLink($('link-manga-url').value,
        { useProxy: true });
      const list = $('link-manga-lista'); list.textContent = '';
      let primeiro = true;
      const mk = (label, value, kind, apiId) => { const l = document.createElement('label');
        l.className = 'check'; const c = document.createElement('input');
        c.type = 'checkbox'; c.checked = primeiro; primeiro = false;
        c.dataset.kind = kind; c.value = value; if (apiId) c.dataset.api = apiId;
        l.append(c, document.createTextNode(label)); list.append(l); };
      const pv=previewModel(found);const box2=$('link-manga-previa');box2.textContent='';
      const head=document.createElement('p');head.className='nota';
      head.textContent=`Prévia (página ou webtoon-vertical; tradução direto no balão via Google ou IA da pessoa na rota de traduzir):  ${pv.titulo} — ${pv.paginas} página(s), ${pv.capitulos} capítulo(s). Veja antes: baixar é escolha sua.`;
      box2.append(head);
      for(const src of pv.miniaturas){const img=document.createElement('img');
        img.src=src;img.loading='lazy';img.referrerPolicy='no-referrer';img.alt='Página do mangá (prévia)';
        img.style.cssText='width:72px;height:auto;margin:2px;border-radius:6px';img.dataset.modo='webtoon-vertical';img.onclick=()=>{const w=img.style.width==='100%';img.style.width=w?'72px':'100%';img.style.display=w?'':'block'};box2.append(img);}
      if(pv.restantes){const more=document.createElement('p');more.className='nota';
        more.textContent=`+ ${pv.restantes} página(s) sem miniatura para não esquentar o celular.`;box2.append(more);}
      if (found.images.length && !found.chapters.length) mk(`Páginas desta página (${found.images.length})`, '', 'pages');
      for (const ch of found.chapters) mk(ch.label, ch.url, 'chapter', ch.apiChapterId);
      $('link-manga-baixar').hidden = false;
      $('link-manga-traduzir').hidden = false; $('link-manga-nao-baixar').hidden = false;
      status(`${found.title || 'Link'}: ${found.chapters.length} capítulo(s), ` +
        `${found.images.length} página(s) aqui. Escolha e baixe o CBZ ou use para traduzir.`);
    } catch (e) { found = null; status(e.message || String(e)); }
  });
  const build = () => { controller = new AbortController(); $('link-manga-parar').hidden = false;
    const checked = [...document.querySelectorAll('#link-manga-lista input:checked')];
    return buildCbzFromLink({ title: found?.title,
      useProxy: true,
      pages: checked.some(c => c.dataset.kind === 'pages') ? found.images : [],
      chapters: checked.filter(c => c.dataset.kind === 'chapter')
        .map(c => ({ url: c.value, apiChapterId: c.dataset.api || undefined, label: c.parentElement.textContent })),
      checkpoint, signal: controller?.signal,
      onProgress: ({ done, total, checkpoint: cp }) => { checkpoint = cp;
        try { localStorage.setItem('tradutor-link-manga-v1', JSON.stringify({ url: $('link-manga-url').value, done, total })); } catch {}
        status(`Baixando página ${done} de ${total}… uma por vez.`); } });
  };
  $('link-manga-nao-baixar').addEventListener('click', () => {
    found=null; $('link-manga-previa').textContent=''; $('link-manga-lista').textContent='';
    $('link-manga-baixar').hidden=true; $('link-manga-traduzir').hidden=true;
    $('link-manga-nao-baixar').hidden=true; status('Não baixado. Nada foi baixado nem guardado.');
  });
  $('link-manga-parar').addEventListener('click', () => controller?.abort());
  $('link-manga-retomar').addEventListener('click', () => { $('link-manga-retomar').hidden = true; ultimaAcao?.(); });
  $('link-manga-baixar').addEventListener('click', async () => { ultimaAcao = () => $('link-manga-baixar').click();
    try { const out = await build(); const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.bytes],
        { type: 'application/vnd.comicbook+zip' })); // link-manga CBZ original
      a.download = out.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000); // CBZ grande: 4s cancelava no Android
      status(`CBZ baixado: ${out.name} (${out.pages} páginas).`);
    } catch (e) { checkpoint = e.checkpoint || checkpoint; $('link-manga-retomar').hidden = !checkpoint?.done?.length; status(e.message || String(e)); }
    finally { $('link-manga-parar').hidden = true; }
  });
  $('link-manga-traduzir').addEventListener('click', async () => { ultimaAcao = () => $('link-manga-traduzir').click();
    try { const out = await build();
      status(`CBZ pronto (${out.pages} páginas), entrando na fila de tradução…`);
      await addBooks([new File([out.bytes], out.name,
        { type: 'application/vnd.comicbook+zip' })]);
    } catch (e) { checkpoint = e.checkpoint || checkpoint; $('link-manga-retomar').hidden = !checkpoint?.done?.length; status(e.message || String(e)); }
    finally { $('link-manga-parar').hidden = true; }
  });
}
