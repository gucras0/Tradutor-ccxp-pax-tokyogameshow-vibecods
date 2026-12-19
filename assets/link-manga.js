// Entrada por link autorizado (tipo MangaDownload, sem lista pirata):
// a pessoa cola a página da série/capítulo que tem direito de baixar,
// o navegador lê só se o site permitir (CORS), sem login/paywall/
// CAPTCHA contornado. Erro é nomeado; nada de proxy escondido.
import { createZip, verifyZipEntries } from './zip.js';

export const LINK_MANGA_MAX_PAGES = 600;
const IMG_EXT = /\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$)/i;
const named = (code, message) => Object.assign(new Error(message), { code });

export function validateAuthorizedUrl(raw) {
  let url;
  try { url = new URL(String(raw || '').trim()); }
  catch { throw named('link-invalido', 'Link inválido: cole o endereço completo da página autorizada.'); }
  if (!['https:', 'http:'].includes(url.protocol))
    throw named('link-invalido', 'Link inválido: só http/https.');
  if (url.username || url.password)
    throw named('link-com-senha', 'Link com usuário/senha não entra: não contornamos login.');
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
    throw named('captcha', 'A página pediu CAPTCHA: não contornamos. Baixe o CBZ no site autorizado e adicione o arquivo.');
  const images = [], seenImg = new Set();
  for (const tag of text.match(/<img\b[^>]*>/gi) || []) {
    const candidates = [attr(tag, 'data-src'), attr(tag, 'data-original'),
      attr(tag, 'src'), ...(attr(tag, 'srcset').split(',').map(x => x.trim().split(/\s+/)[0]))];
    for (const c of candidates) {
      const href = c && abs(c, baseUrl);
      if (href && IMG_EXT.test(href) && !seenImg.has(href)) {
        seenImg.add(href); images.push(href); break;
      }
    }
  }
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

async function fetchNamed(url, fetchImpl, accept) {
  let response;
  try {
    response = await fetchImpl(url, { credentials: 'omit', redirect: 'follow',
      headers: accept ? { accept } : undefined });
  } catch {
    throw named('cors-ou-rede',
      'CORS/rede: o site não permitiu ler esse link neste navegador. ' +
      'Não usamos proxy nem contornamos. Baixe o CBZ no site autorizado e adicione o arquivo.');
  }
  if ([401, 403].includes(response.status))
    throw named('login-ou-paywall',
      `Login/paywall (${response.status}): não contornamos. Baixe o CBZ no site autorizado e adicione o arquivo.`);
  if (response.status === 429)
    throw named('limite-do-site', 'O site pediu para esperar (429). Tente depois, sem insistir.');
  if (!response.ok)
    throw named('http-' + response.status, `O site respondeu ${response.status}; nada foi baixado.`);
  return response;
}

export async function detectMangaLink(rawUrl, { fetchImpl = fetch, authorized = false } = {}) {
  if (!authorized)
    throw named('sem-autorizacao', 'Confirme que você tem direito de baixar esse mangá antes de detectar.');
  const url = validateAuthorizedUrl(rawUrl);
  const response = await fetchNamed(url.href, fetchImpl, 'text/html');
  const html = await response.text();
  const parsed = parseMangaPage(html, response.url || url.href);
  if (!parsed.images.length && !parsed.chapters.length)
    throw named('nada-detectado',
      'Nada detectado: nenhuma imagem de página nem capítulo nesse link (pode precisar de JavaScript/login). Baixe o CBZ no site autorizado e adicione o arquivo.');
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

export async function buildCbzFromLink({ title = 'manga-link', pages = [],
  chapters = [], fetchImpl = fetch, authorized = false, onProgress = null } = {}) {
  if (!authorized)
    throw named('sem-autorizacao', 'Confirme que você tem direito de baixar esse mangá.');
  // Capítulos escolhidos viram um volume só, com pasta por capítulo
  // (ideia própria; nenhum código de projeto arquivado foi copiado).
  const groups = [];
  if (pages.length) groups.push({ label: 'paginas', urls: [...pages] });
  for (const chapter of chapters) {
    const found = await detectMangaLink(chapter.url || chapter,
      { fetchImpl, authorized: true });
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
  const files = []; let done = 0;
  for (let g = 0; g < groups.length; g++) {
    const seen = new Set();
    for (const url of groups[g].urls) {
      if (seen.has(url)) continue; seen.add(url);
      const response = await fetchNamed(url, fetchImpl, 'image/*');
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length || !imageSignatureOk(bytes))
        throw named('imagem-invalida', `Página ${done + 1} não veio como imagem válida; nada foi entregue.`);
      files.push({ name: `capitulo-${String(g + 1).padStart(2, '0')}/p${String(seen.size).padStart(4, '0')}.${extOf(url, response.headers?.get?.('content-type') || '')}`,
        data: bytes });
      onProgress?.({ done: ++done, total: urls.length });
    }
  }
  const xml = s2 => String(s2).replace(/[<>&"']/g, c =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
  files.unshift({ name: 'ComicInfo.xml', data:
    `<?xml version="1.0" encoding="UTF-8"?><ComicInfo><Title>${xml(title)}</Title>` +
    `<PageCount>${files.length}</PageCount><Notes>Volume montado de link autorizado; ` +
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
 return{titulo:found.title||'Link autorizado',paginas:images.length,capitulos:chapters.length,
  miniaturas:images.slice(0,12),restantes:Math.max(0,images.length-12),
  opcoes:['baixar-cbz','usar-para-traduzir','nao-baixar'],
  modos:['pagina','webtoon-vertical','balao-google','balao-ia']};
}
// UI preguiçosa: abertura continua enxuta; controles nascem aqui.
export function mount({ addBooks }) {
  const box = document.getElementById('lm');
  if (!box?.insertAdjacentHTML || document.getElementById('link-manga-url')) return;
  box.insertAdjacentHTML('beforeend',
    '<p class=nota>Cole a página da série/capítulo que você tem direito de baixar. ' +
    'Só lê se o site permitir neste navegador (CORS); sem contornar login, paywall ou CAPTCHA.</p>' +
    '<input id="link-manga-url" type="url" inputmode="url" placeholder="https://site-autorizado/serie" aria-label="Link de mangá autorizado">' +
    '<label class=check><input id="link-manga-direito" type="checkbox"> Tenho direito de baixar este mangá</label>' +
    '<button id="link-manga-detectar" class=mini>Detectar capítulos/páginas</button>' +
    '<div id="link-manga-previa"></div><div id="link-manga-lista"></div><p id="link-manga-status" class=nota aria-live="polite"></p>' +
    '<button id="link-manga-baixar" class=mini hidden>Baixar CBZ escolhido</button> ' +
    '<button id="link-manga-traduzir" class=mini hidden>Usar CBZ para traduzir</button> ' +
    '<button id="link-manga-nao-baixar" class=mini hidden>Não baixar</button>');
  const $ = id => document.getElementById(id);
  let found = null;
  const status = msg => { $('link-manga-status').textContent = msg; };
  $('link-manga-detectar').addEventListener('click', async () => {
    try {
      status('Lendo o link autorizado…');
      found = await detectMangaLink($('link-manga-url').value,
        { authorized: $('link-manga-direito').checked });
      const list = $('link-manga-lista'); list.textContent = '';
      const mk = (label, value, kind) => { const l = document.createElement('label');
        l.className = 'check'; const c = document.createElement('input');
        c.type = 'checkbox'; c.checked = true; c.dataset.kind = kind; c.value = value;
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
      if (found.images.length) mk(`Páginas desta página (${found.images.length})`, '', 'pages');
      for (const ch of found.chapters) mk(ch.label, ch.url, 'chapter');
      $('link-manga-baixar').hidden = false;
      $('link-manga-traduzir').hidden = false; $('link-manga-nao-baixar').hidden = false;
      status(`${found.title || 'Link'}: ${found.chapters.length} capítulo(s), ` +
        `${found.images.length} página(s) aqui. Escolha e baixe o CBZ ou use para traduzir.`);
    } catch (e) { found = null; status(e.message || String(e)); }
  });
  const build = () => {
    const checked = [...document.querySelectorAll('#link-manga-lista input:checked')];
    return buildCbzFromLink({ title: found?.title,
      authorized: $('link-manga-direito').checked,
      pages: checked.some(c => c.dataset.kind === 'pages') ? found.images : [],
      chapters: checked.filter(c => c.dataset.kind === 'chapter')
        .map(c => ({ url: c.value, label: c.parentElement.textContent })),
      onProgress: ({ done, total }) => status(`Baixando página ${done} de ${total}…`) });
  };
  $('link-manga-nao-baixar').addEventListener('click', () => {
    found=null; $('link-manga-previa').textContent=''; $('link-manga-lista').textContent='';
    $('link-manga-baixar').hidden=true; $('link-manga-traduzir').hidden=true;
    $('link-manga-nao-baixar').hidden=true; status('Não baixado. Nada foi baixado nem guardado.');
  });
  $('link-manga-baixar').addEventListener('click', async () => {
    try { const out = await build(); const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.bytes],
        { type: 'application/vnd.comicbook+zip' })); // link-manga CBZ original autorizado
      a.download = out.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      status(`CBZ baixado: ${out.name} (${out.pages} páginas).`);
    } catch (e) { status(e.message || String(e)); }
  });
  $('link-manga-traduzir').addEventListener('click', async () => {
    try { const out = await build();
      status(`CBZ pronto (${out.pages} páginas), entrando na fila de tradução…`);
      await addBooks([new File([out.bytes], out.name,
        { type: 'application/vnd.comicbook+zip' })]);
    } catch (e) { status(e.message || String(e)); }
  });
}
