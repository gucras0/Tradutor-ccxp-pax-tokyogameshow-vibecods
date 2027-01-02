// Arquivos do cliente como eles vêm: ZIP/CBZ, RAR/CBR, 7z/CB7,
// TAR/CBT (e tar comprimido), inclusive arquivo dentro de arquivo.
// CBZ é ZIP com imagens; CBR é RAR com imagens; CB7 é 7z com imagens;
// CBT é TAR com imagens. A extensão é só uma promessa: quem decide o
// leitor é a assinatura dos primeiros bytes (CBR que na verdade é ZIP
// abre como ZIP, e vice-versa). ZIP/CBZ usa JSZip; os outros usam
// libarchive em WebAssembly, carregado preguiçoso e conferido por SRI
// em cdn.js. Nada sai do aparelho para abrir arquivo.
//
// Segurança/memória (celular fraco): orçamento global da expansão
// inteira — profundidade, nº de arquivos, bytes extraídos no total e
// por arquivo. Arquivo-bomba para nomeando o limite, sem fingir que
// traduziu. Link simbólico/duro, aparelho e caminho que escapa
// (../, absoluto, unidade) nunca viram arquivo da fila: ficam nomeados
// em `ignored`. Senha e volume partido (.part2.rar/.r00) não são
// suportados nesta rota e o erro diz isso, sem gastar fichinha.
import { loadJsZip, loadArchiveWasm } from './cdn.js?v=1.2.166';
import { IMAGE_RE, isTranslatorOutputZip } from './tipos.js?v=1.2.166';
import { createZip } from './zip.js?v=1.2.166';

export const ARCHIVE_RE = /\.(zip|cbz|rar|cbr|7z|cb7|tar|cbt|tgz|tar\.gz|tar\.bz2|tar\.xz|tar\.zst|epub)$/i;
export const isArchiveName = (name = '') => ARCHIVE_RE.test(String(name || ''));
export const ARCHIVE_ACCEPT = '.zip,.cbz,.rar,.cbr,.7z,.cb7,.tar,.cbt,.tgz,.tar.gz,.tar.bz2,.tar.xz,.tar.zst,.epub';
export const ARCHIVE_LIMITS = Object.freeze({
  maxDepth: 5,          // arquivo dentro de arquivo, 5 níveis
  maxArchives: 200,     // quantos arquivos compactados abrir no total
  maxEntries: 5000,     // entradas somando todos os níveis
  maxEntryBytes: 300 * 1024 * 1024, // limite escolhido: 300 MB/arquivo
  maxTotalBytes: 300 * 1024 * 1024, // expansão total na memória
});
// Capítulo de imagens vira unidade da fila em pedaços de até ~95 MB,
// abaixo do limite duro de 100 MB/arquivo (GROK-04: CBZ STORE puro
// acima disso seguia inteiro e a fila recusava o capítulo todo).
// Lote de memoria 95 MB, nao limite de entrada (300 MB).
const CHAPTER_CHUNK_BYTES = 95 * 1024 * 1024;

const natural = (a, b) => String(a).localeCompare(String(b), undefined,
  { numeric: true, sensitivity: 'base' });

// Assinatura manda, extensão não: ZIP/CBZ, RAR 4/5, 7z, TAR (ustar),
// gzip/bzip2/xz/zstd (tar comprimido e afins vão p/ libarchive).
export function sniffArchiveFormat(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const starts = sig => sig.every((v, i) => b[i] === v);
  if (starts([0x50, 0x4b, 0x03, 0x04]) || starts([0x50, 0x4b, 0x05, 0x06]) ||
      starts([0x50, 0x4b, 0x07, 0x08])) return 'zip';
  if (starts([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00]) ||
      starts([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00])) return 'rar';
  if (starts([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return '7z';
  if (starts([0x1f, 0x8b])) return 'gzip';
  if (starts([0x42, 0x5a, 0x68])) return 'bzip2';
  if (starts([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00])) return 'xz';
  if (starts([0x28, 0xb5, 0x2f, 0xfd])) return 'zstd';
  if (b.length >= 265 && new TextDecoder().decode(b.subarray(257, 262)) === 'ustar') return 'tar';
  return null;
}

const FORMAT_LABEL = { zip: 'ZIP/CBZ', rar: 'RAR/CBR', '7z': '7z/CB7', tar: 'TAR/CBT',
  gzip: 'gzip', bzip2: 'bzip2', xz: 'xz', zstd: 'zstd' };
export const archiveFormatLabel = format => FORMAT_LABEL[format] || 'arquivo compactado';

// EPUB de mangá (fixed-layout ou spine só de páginas-imagem): a ordem
// das páginas é a do spine do OPF, não a alfabética dos arquivos.
// Ideia conferida no Mangit (Apache-2.0, lido 17/12/2026); parser
// original, sem dependência nova: container.xml -> OPF -> manifest +
// spine; página XHTML contribui a(s) imagem(ns) que ela mostra.
// EPUB de texto não é mangá: quem chama recusa nomeado, sem fingir
// que traduzir a capa é traduzir o livro.
const xmlAttr = (tag, name) => {
  const m = String(tag).match(new RegExp(
    `(?:^|\\s)(?:[\\w-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[1] ?? m[2] ?? '') : '';
};
function resolveEpubHref(baseDir, href) {
  let clean = String(href || '').split('#')[0].split('?')[0].trim();
  if (!clean || /^(?:https?:|data:|blob:)/i.test(clean)) return null;
  try { clean = decodeURIComponent(clean); } catch { /* mantém cru */ }
  const parts = (clean.startsWith('/') ? [] : baseDir.split('/').filter(Boolean))
    .concat(clean.replace(/^\//, '').split('/'));
  const out = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') { if (!out.length) return null; out.pop(); continue; }
    out.push(part);
  }
  return out.length ? out.join('/') : null;
}
const dirOf = path => String(path || '').split('/').slice(0, -1).join('/');

// files: Map caminho -> texto (só XML/XHTML/OPF). Devolve as imagens
// na ordem do spine, quantos itens do spine mostraram imagem e se o
// pacote se declara fixed-layout (pre-paginated).
export function epubImageOrder({ containerXml = '', files = new Map() } = {}) {
  // Caixa diferente (EPUB montado no Windows) não some em silêncio:
  // busca de arquivo XML/OPF/XHTML cai para minúsculas (SWARM-29).
  const byLower = new Map([...files.entries()]
    .map(([k, v]) => [String(k).toLowerCase(), v]));
  const getFile = p => files.get(p) ??
    byLower.get(String(p || '').toLowerCase()) ?? '';
  const rootfile = String(containerXml).match(/<rootfile\b[^>]*>/i)?.[0] || '';
  const opfPath = resolveEpubHref('', xmlAttr(rootfile, 'full-path')) ||
    [...files.keys()].find(p => /\.opf$/i.test(p)) || null;
  const opf = opfPath ? String(getFile(opfPath) || '') : '';
  if (!opf) return { opfPath, images: [], spineItems: 0, spineWithImage: 0,
    fixedLayout: false, proseChars: 0, maxPageProseChars: 0, hasProseText: false };
  const opfDir = dirOf(opfPath);
  const manifest = new Map();
  for (const tag of opf.match(/<item\b[^>]*>/gi) || []) {
    const id = xmlAttr(tag, 'id'), href = xmlAttr(tag, 'href');
    if (id && href) manifest.set(id, {
      path: resolveEpubHref(opfDir, href),
      mediaType: xmlAttr(tag, 'media-type').toLowerCase(),
    });
  }
  const fixedLayout = /rendition:layout[^<]*pre-paginated/i.test(opf) ||
    /name\s*=\s*["']fixed-layout["'][^>]*content\s*=\s*["']true["']/i.test(opf);
  const spineIds = [...opf.matchAll(/<itemref\b[^>]*>/gi)]
    .map(m => xmlAttr(m[0], 'idref')).filter(Boolean);
  const images = [], seen = new Set();
  let spineWithImage = 0, proseChars = 0, xhtmlCount = 0, maxPageProseChars = 0;
  const pushImage = path => {
    if (path && IMAGE_RE.test(path) && !seen.has(path)) {
      seen.add(path); images.push(path); return true;
    }
    return false;
  };
  for (const id of spineIds) {
    const item = manifest.get(id);
    if (!item?.path) continue;
    let found = false;
    if (item.mediaType.startsWith('image/') || IMAGE_RE.test(item.path)) {
      found = pushImage(item.path);
    } else if (/xhtml|html/.test(item.mediaType) || /\.x?html?$/i.test(item.path)) {
      const page = String(getFile(item.path) || '');
      // Prosa visível do spine (sem script/style/title): livro
      // ilustrado reflowable com ornamento por capítulo não é
      // mangá — virar CBZ jogaria o texto fora (SWARM-29).
      // Densidade por página, não soma: mangá longo com rótulo
      // "p. N" em cada XHTML somava >400 e era recusado (SWARM-35).
      xhtmlCount++;
      const pageChars = page
        .replace(/<(script|style|title)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
      proseChars += pageChars;
      if (pageChars > maxPageProseChars) maxPageProseChars = pageChars;
      for (const tag of page.match(/<(?:img|image)\b[^>]*>/gi) || [])
        found = pushImage(resolveEpubHref(dirOf(item.path),
          xmlAttr(tag, 'src') || xmlAttr(tag, 'href'))) || found;
    }
    if (found) spineWithImage++;
  }
  return { opfPath, images, spineItems: spineIds.length, spineWithImage,
    fixedLayout, proseChars, maxPageProseChars,
    hasProseText: !fixedLayout && (maxPageProseChars > 180 ||
      (xhtmlCount > 0 && proseChars / xhtmlCount > 80)) };
}

function safeEntryPath(path = '') {
  const raw = String(path || '').replace(/\\/g, '/');
  if (!raw || raw.includes('\0') || raw.startsWith('/') || /^[a-zA-Z]:/.test(raw)) return null;
  const parts = raw.split('/').filter(p => p && p !== '.');
  if (!parts.length || parts.some(p => p === '..')) return null;
  return parts.join('/');
}
const baseName = path => String(path || '').split('/').filter(Boolean).pop() || 'arquivo';
function flatName(path) {
  const clean = String(path || '').split('/').filter(Boolean)
    .map(p => p.replace(/[<>:"|?*\u0000-\u001f]/g, '_')).join('__') || 'arquivo';
  if (clean.length <= 180) return clean;
  const ext = clean.match(/(\.[^.]{1,12})$/)?.[1] || '';
  return clean.slice(0, 180 - ext.length) + ext;
}
function uniqueName(name, budget) {
  const key = name.toLowerCase();
  if (!budget.names.has(key)) { budget.names.add(key); return name; }
  const ext = name.match(/(\.[^.]{1,12})$/)?.[1] || '';
  const stem = ext ? name.slice(0, -ext.length) : name;
  for (let i = 2; ; i++) {
    const candidate = `${stem}-${i}${ext}`;
    if (!budget.names.has(candidate.toLowerCase())) {
      budget.names.add(candidate.toLowerCase()); return candidate;
    }
  }
}
function budgetError(what) {
  return Object.assign(new Error(
    `Arquivo compactado passou do limite seguro (${what}). Não abri o resto para não travar o aparelho; ` +
    'divida o pacote em partes menores e mande de novo, sem apagar o guardado.'),
    { code: 'arquivo-limite' });
}
function charge(budget, entries, bytes) {
  budget.entries += entries;
  budget.bytes += bytes;
  if (budget.entries > ARCHIVE_LIMITS.maxEntries)
    throw budgetError(`${ARCHIVE_LIMITS.maxEntries} arquivos dentro`);
  if (budget.bytes > ARCHIVE_LIMITS.maxTotalBytes)
    throw budgetError(`${Math.round(ARCHIVE_LIMITS.maxTotalBytes / 1048576)} MB expandidos no total`);
}

async function headBytes(blob, n = 600) {
  return new Uint8Array(await blob.slice(0, n).arrayBuffer());
}

async function readZipEntries(file, budget, loaders) {
  const JSZip = await (loaders.loadJsZip || loadJsZip)();
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch (e) {
    throw Object.assign(new Error(
      `Não consegui abrir “${file.name}” como ZIP/CBZ (${e?.message || e}). ` +
      'Se tem senha ou está quebrado, extraia sem senha e mande de novo.'),
      { code: 'arquivo-invalido' });
  }
  const entries = [], ignored = [], metadata = [];
  for (const name of Object.keys(zip.files).sort(natural)) {
    const entry = zip.files[name];
    if (entry.dir) continue;
    const path = safeEntryPath(name);
    if (!path) { ignored.push(`${name} (caminho inseguro)`); continue; }
    const declared = Number(entry._data?.uncompressedSize);
    // GROK-05: arquivo acima do limite duro fica fora nomeado e o
    // resto do pacote do cliente resolve; derrubar tudo perdia os
    // outros documentos sem necessidade (não extrai, não gasta).
    if (Number.isFinite(declared) && declared > ARCHIVE_LIMITS.maxEntryBytes) {
      ignored.push(`${path} (mais de 300 MB, acima do limite por arquivo; ficou fora)`);
      continue;
    }
    metadata.push({ entry, path, declared,
      stored: declared === Number(entry._data?.compressedSize) &&
        entry._data?.compression?.magic === '\0\0' });
  }
  // Padrão CBZ do campo (52 páginas STORE na raiz): capítulo puro de
  // imagens decide pelos metadados e segue o arquivo original. Extrair todas
  // as páginas só para classificar repetia ~24 MB na adição, na rota e
  // na abertura do OCR, esquentando o celular antes de ler um balão.
  // Pastas que viram capítulos separados ainda extraem para dividir.
  const folders = new Set(metadata.filter(({ path }) => IMAGE_RE.test(path))
    .map(({ path }) => path.includes('/') ? path.split('/')[0] : ''));
  const pureImageChapter = file.size <= CHAPTER_CHUNK_BYTES &&
    !ignored.length && metadata.length > 0 &&
    metadata.some(({ path }) => IMAGE_RE.test(path)) &&
    metadata.every(({ path, declared, stored }) => Number.isFinite(declared) && stored &&
      (IMAGE_RE.test(path) || /(^|\/)comicinfo\.xml$/i.test(path))) &&
    !(folders.size > 1 && !folders.has(''));
  for (const { entry, path, declared } of metadata) {
    if (Number.isFinite(declared)) charge(budget, 1, declared);
    if (pureImageChapter) {
      entries.push({ path, blob: null, size: declared });
      continue;
    }
    let blob;
    try { blob = await entry.async('blob'); }
    catch (e) {
      throw Object.assign(new Error(
        `Não consegui extrair “${path}” de “${file.name}” (${e?.message || e}). ` +
        'Arquivo com senha não abre nesta rota; extraia sem senha e mande de novo.'),
        { code: 'arquivo-invalido' });
    }
    if (!Number.isFinite(declared)) charge(budget, 1, blob.size);
    if (blob.size > ARCHIVE_LIMITS.maxEntryBytes) {
      ignored.push(`${path} (mais de 300 MB, acima do limite por arquivo; ficou fora)`);
      continue;
    }
    entries.push({ path, blob });
  }
  return { entries, ignored, pureImageChapter };
}

async function readLibarchiveEntries(file, format, budget, loaders) {
  const { extractAll } = await (loaders.loadArchiveWasm || loadArchiveWasm)();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const remaining = Math.max(0, ARCHIVE_LIMITS.maxTotalBytes - budget.bytes);
  let raw;
  try {
    raw = extractAll(bytes, { recursive: false, normalize: false,
      sizeLimit: BigInt(remaining) });
  } catch (e) {
    if (/size|limit|exceed/i.test(`${e?.name || ''} ${e?.message || ''}`))
      throw budgetError(`${Math.round(ARCHIVE_LIMITS.maxTotalBytes / 1048576)} MB expandidos no total`);
    if (/passphrase|password|encrypted/i.test(`${e?.name || ''} ${e?.message || ''}`))
      throw Object.assign(new Error(
        `“${file.name}” (${archiveFormatLabel(format)}) parece protegido por senha. ` +
        'Senha de arquivo compactado não abre nesta rota; extraia sem senha e mande de novo.'),
        { code: 'arquivo-senha' });
    throw Object.assign(new Error(
      `Não consegui abrir “${file.name}” como ${archiveFormatLabel(format)} (${e?.message || e}). ` +
      'Pode estar quebrado, com senha, sólido antigo ou faltando um volume (.part2.rar/.r00); ' +
      'junte os volumes, extraia sem senha e mande de novo.'),
      { code: 'arquivo-invalido' });
  }
  const entries = [], ignored = [];
  for (const entry of raw) {
    if (entry.type === 'DIR') continue;
    const path = safeEntryPath(entry.path || '');
    if (!path) { ignored.push(`${entry.path || '(sem nome)'} (caminho inseguro)`); continue; }
    if (entry.type !== 'FILE' || entry.link) {
      ignored.push(`${path} (${entry.link ? 'link' : String(entry.type || 'tipo especial').toLowerCase()}, não traduzo)`);
      continue;
    }
    const size = Number(entry.size ?? entry.data?.byteLength ?? 0);
    if (size > ARCHIVE_LIMITS.maxEntryBytes) {
      ignored.push(`${path} (mais de 300 MB, acima do limite por arquivo; ficou fora)`);
      continue;
    }
    charge(budget, 1, size);
    entries.push({ path, blob: new Blob([entry.data]) });
  }
  entries.sort((a, b) => natural(a.path, b.path));
  return { entries, ignored };
}

async function readEntries(file, budget, loaders) {
  // Teto antes de materializar: compactado acima do total seguro
  // não entra inteiro na RAM do aparelho para depois ser recusado.
  if (Number(file?.size) > ARCHIVE_LIMITS.maxTotalBytes)
    throw budgetError(`${Math.round(ARCHIVE_LIMITS.maxTotalBytes / 1048576)} MB no arquivo compactado`);
  if (/\.part(\d+)\.rar$/i.test(file.name) && !/\.part0*1\.rar$/i.test(file.name) ||
      /\.r\d{2}$/i.test(file.name))
    throw Object.assign(new Error(
      `“${file.name}” é volume seguinte de RAR partido. Mande o primeiro volume ` +
      '(.part1.rar) com todos os volumes juntos, ou extraia e mande o conteúdo.'),
      { code: 'arquivo-volume' });
  const format = sniffArchiveFormat(await headBytes(file)) ||
    (/\.(zip|cbz)$/i.test(file.name) ? 'zip' : null);
  if (!format)
    throw Object.assign(new Error(
      `Não reconheci o formato de “${file.name}”. Entra ZIP/CBZ, RAR/CBR, 7z/CB7 e TAR/CBT, ` +
      'inclusive um dentro do outro.'),
      { code: 'arquivo-invalido' });
  const read = format === 'zip'
    ? await readZipEntries(file, budget, loaders)
    : await readLibarchiveEntries(file, format, budget, loaders);
  return { format, ...read };
}

const DOC_GROUPS = [
  [/\.pdf$/i, 'pdf'],
  [/\.(txt|md|markdown)$/i, 'texto'],
  [/\.(srt|vtt|ass|ssa)$/i, 'legenda'],
];

async function expandInto(file, depth, prefix, budget, loaders, out) {
  if (depth > ARCHIVE_LIMITS.maxDepth)
    throw budgetError(`${ARCHIVE_LIMITS.maxDepth} níveis de arquivo dentro de arquivo (${prefix || file.name})`);
  if (++budget.archives > ARCHIVE_LIMITS.maxArchives)
    throw budgetError(`${ARCHIVE_LIMITS.maxArchives} arquivos compactados dentro`);
  const { format, entries, ignored } = await readEntries(file, budget, loaders);
  out.archives.push({ path: prefix || file.name, format });
  for (const name of ignored) out.ignored.push(prefix ? `${prefix}/${name}` : name);

  const names = entries.map(e => e.path);
  if (isTranslatorOutputZip(names)) {
    if (!prefix)
      throw Object.assign(new Error(
        'Este arquivo parece a saída do Tradutor (Pedra Roseta + auditoria), não um livro para traduzir. ' +
        'Envie o arquivo original, sem apagar o guardado.'), { code: 'saida-tradutor' });
    out.ignored.push(`${prefix} (saída do Tradutor, não é fonte)`);
    return;
  }

  // EPUB: mangá fixed-layout (ou spine só de páginas-imagem) vira
  // capítulo CBZ na ordem do spine; EPUB de texto segue inteiro como
  // livro (capa não transforma romance em mangá).
  const mimetype = entries.find(e => e.path === 'mimetype');
  const isEpub = /\.epub$/i.test(file.name) ||
    (mimetype?.blob && (await mimetype.blob.text()).trim() === 'application/epub+zip');
  if (isEpub) {
    const texts = new Map();
    for (const entry of entries)
      if (entry.blob && /\.(xml|opf|xhtml|html)$/i.test(entry.path) &&
          entry.blob.size <= 2 * 1024 * 1024)
        texts.set(entry.path, await entry.blob.text());
    const containerXml = texts.get('META-INF/container.xml') ||
      [...texts.entries()].find(([k]) =>
        k.toLowerCase() === 'meta-inf/container.xml')?.[1] || '';
    const order = epubImageOrder({ containerXml, files: texts });
    const byPath = new Map(entries.map(e => [e.path, e]));
    const byLowerPath = new Map(entries.map(e => [e.path.toLowerCase(), e]));
    const pages = order.images
      .map(p => byPath.get(p) || byLowerPath.get(p.toLowerCase()))
      .filter(e => e?.blob);
    // GROK-04: página do spine sem arquivo no ZIP não some em
    // silêncio — fica nomeada; sem nenhuma página, é EPUB de imagens
    // incompleto, não "EPUB de texto".
    const missingSpine = order.images.filter(p =>
      !byPath.get(p)?.blob && !byLowerPath.get(p.toLowerCase())?.blob);
    const mangaEpub = pages.length > 0 &&
      (order.fixedLayout || (!order.hasProseText && order.spineItems > 0 &&
        order.spineWithImage === order.spineItems));
    if (!mangaEpub && !pages.length && missingSpine.length &&
        (order.fixedLayout || order.spineWithImage === order.spineItems)) {
      const falta = missingSpine.join(', ');
      if (prefix) {
        out.ignored.push(`${prefix} (EPUB de imagens incompleto: ` +
          `página do spine sem arquivo: ${falta})`);
        return;
      }
      throw Object.assign(new Error(
        `“${file.name}” é EPUB de imagens incompleto: página do spine ` +
        `sem arquivo no pacote (${falta}). Mande o EPUB completo, ` +
        'sem apagar o guardado.'), { code: 'epub-incompleto' });
    }
    if (!mangaEpub) {
      // Sem rota de livro EPUB ainda: recusar nomeado, nunca traduzir
      // só a capa fingindo que é o livro. Aninhado fica fora nomeado
      // sem derrubar o pacote; solto, o erro diz o que entra.
      if (prefix) {
        out.ignored.push(`${prefix} (EPUB de texto, ainda não traduzo como livro)`);
        return;
      }
      throw Object.assign(new Error(
        `“${file.name}” é EPUB de texto: ainda não traduzo EPUB como livro. ` +
        'EPUB de mangá/imagens entra e vira capítulo; para livro, mande PDF ou texto.'),
        { code: 'epub-texto' });
    }
    const stem = flatName(prefix || file.name).replace(/\.epub$/i, '') || 'capitulo';
    const chunks = [];
    let chunk = [], chunkBytes = 0;
    for (let i = 0; i < pages.length; i++) {
      const data = new Uint8Array(await pages[i].blob.arrayBuffer());
      if (chunk.length && chunkBytes + data.length > CHAPTER_CHUNK_BYTES) {
        chunks.push(chunk); chunk = []; chunkBytes = 0;
      }
      const ext = pages[i].path.match(/\.[^.]+$/)?.[0].toLowerCase() || '.jpg';
      chunk.push({ name: `p${String(i).padStart(3, '0')}${ext}`, data });
      chunkBytes += data.length;
    }
    if (chunk.length) chunks.push(chunk);
    chunks.forEach((chunkPages, i) => {
      const suffix = chunks.length > 1 ? `-parte-${i + 1}` : '';
      out.files.push(new File([createZip(chunkPages)],
        uniqueName(`${stem}${suffix}.cbz`, budget),
        { type: 'application/vnd.comicbook+zip' }));
    });
    out.ignored.push(`${prefix || file.name} (EPUB de imagens: ${pages.length} página(s) ` +
      'na ordem do spine viraram capítulo CBZ)');
    for (const p of missingSpine)
      out.ignored.push(`${prefix || file.name} (página do spine sem arquivo: ${p}; ` +
        'capítulo pode estar incompleto)');
    if (order.spineItems > order.spineWithImage)
      out.ignored.push(`${prefix || file.name} (EPUB: ` +
        `${order.spineItems - order.spineWithImage} item(ns) do spine sem imagem ` +
        'encontrada; capítulo pode estar incompleto)');
    return;
  }

  const images = [], docs = [], nested = [], others = [];
  const motivoFora = name => /\.(docx|odt|rtf|pages)$/i.test(name) ? 'documento que ainda não traduzo; exporte PDF ou texto'
    : /\.(tiff?|heic|avif)$/i.test(name) ? 'imagem que ainda não traduzo; converta para JPG/PNG'
    : 'nota/outro tipo, não traduzo';
  let comicInfo = null;
  for (const entry of entries) {
    const full = prefix ? `${prefix}/${entry.path}` : entry.path;
    if (/(^|\/)comicinfo\.xml$/i.test(entry.path)) { comicInfo = entry; continue; }
    if (IMAGE_RE.test(entry.path)) { images.push({ ...entry, full }); continue; }
    const group = DOC_GROUPS.find(([re]) => re.test(entry.path))?.[1];
    if (group) { docs.push({ ...entry, full, group }); continue; }
    // EPUB aninhado só entra se for ZIP de verdade; .epub falso vira
    // item nomeado fora, sem derrubar o pacote inteiro.
    if ((isArchiveName(entry.path) && !/\.epub$/i.test(entry.path)) ||
        sniffArchiveFormat(await headBytes(entry.blob))) {
      nested.push({ ...entry, full }); continue;
    }
    others.push(full);
  }

  // Documento principal manda sobre nota (regra do campo 16/12): com PDF,
  // .md/.txt de nota ficam fora nomeados; sem PDF, todos os textos; sem
  // texto, todas as legendas. Imagem e arquivo aninhado entram sempre:
  // mangá + PDFs + capítulos compactados no mesmo pacote resolvem todos.
  const principal = ['pdf', 'texto', 'legenda'].find(g => docs.some(d => d.group === g));
  const chosenDocs = docs.filter(d => d.group === principal);
  for (const d of docs.filter(d => d.group !== principal))
    out.ignored.push(`${d.full} (nota/outro tipo, não traduzo)`);
  for (const name of others) out.ignored.push(`${name} (${motivoFora(name)})`);

  // Capítulos em pastas (cap1/001.jpg, cap2/001.jpg) são capítulos
  // separados, não um mangá só misturado.
  const imageGroups = (() => {
    const byFolder = new Map();
    for (const image of images) {
      const parts = image.path.split('/');
      const folder = parts.length > 1 ? parts[0] : '';
      if (!byFolder.has(folder)) byFolder.set(folder, []);
      byFolder.get(folder).push(image);
    }
    return byFolder.size > 1 && !byFolder.has('')
      ? [...byFolder.entries()].map(([folder, group]) => ({ folder, group }))
      : [{ folder: '', group: images }];
  })();
  const events = [];
  for (const { folder, group } of imageGroups)
    if (group.length) events.push({ at: group[0].full, kind: 'images', group, folder });
  for (const d of chosenDocs) events.push({ at: d.full, kind: 'doc', entry: d });
  for (const n of nested) events.push({ at: n.full, kind: 'nested', entry: n });
  events.sort((a, b) => natural(a.at, b.at));

  for (const event of events) {
    if (event.kind === 'doc') {
      const name = uniqueName(flatName(event.entry.full), budget);
      out.files.push(new File([event.entry.blob], name,
        { type: event.entry.blob.type || '' }));
      continue;
    }
    if (event.kind === 'nested') {
      const inner = new File([event.entry.blob], baseName(event.entry.path),
        { type: event.entry.blob.type || '' });
      await expandInto(inner, depth + 1, event.entry.full, budget, loaders, out);
      continue;
    }
    // Imagens deste nível = um capítulo. ZIP/CBZ puro segue o arquivo
    // original; RAR/7z/TAR (ou pacote misto) vira CBZ nosso, em pedaços
    // de até ~95 MB para respeitar o limite duro por arquivo da fila.
    const pureZipChapter = format === 'zip' && file.size <= CHAPTER_CHUNK_BYTES &&
      !chosenDocs.length && !nested.length && imageGroups.length === 1;
    if (pureZipChapter) {
      const name = uniqueName(flatName(prefix || file.name), budget);
      out.files.push(name === file.name ? file : new File([file], name, { type: file.type || '' }));
      continue;
    }
    const stem = flatName([prefix, event.folder].filter(Boolean).join('/') ||
      file.name.replace(ARCHIVE_RE, '') || 'capitulo').replace(/\.[^.]+$/, '');
    const chunks = [];
    let chunk = [], chunkBytes = 0;
    const pageEntries = comicInfo && imageGroups.length === 1 ? [...event.group, { ...comicInfo, full: comicInfo.path }] : event.group;
    for (const page of pageEntries) {
      const data = new Uint8Array(await page.blob.arrayBuffer());
      if (chunk.length && chunkBytes + data.length > CHAPTER_CHUNK_BYTES) {
        chunks.push(chunk); chunk = []; chunkBytes = 0;
      }
      chunk.push({ name: page.path, data }); chunkBytes += data.length;
    }
    if (chunk.length) chunks.push(chunk);
    chunks.forEach((pages, i) => {
      const suffix = chunks.length > 1 ? `-parte-${i + 1}` : '';
      const name = uniqueName(`${stem}${suffix}.cbz`, budget);
      out.files.push(new File([createZip(pages)], name,
        { type: 'application/vnd.comicbook+zip' }));
    });
  }
}

// Expande um arquivo compactado (e os de dentro dele) nas unidades que
// a fila traduz: PDF/texto/legenda um por um, capítulo de imagens como
// CBZ. Devolve também o que ficou fora, nomeado — nada some em silêncio.
export async function expandArchiveFile(file, options = {}) {
  const budget = { archives: 0, entries: 0, bytes: 0, names: new Set() };
  const out = { files: [], ignored: [], archives: [] };
  await expandInto(file, 1, '', budget, options, out);
  return { ...out, format: out.archives[0]?.format || null,
    expanded: out.files.length !== 1 || out.files[0] !== file || out.ignored.length > 0 };
}


// Entrada 600 em fluxo OPFS: escreve uma entrada por vez e devolve
// so manifesto (nome/bytes/hash quando dado), sem reter blobs de
// origem na memoria. Sem OPFS, erro nomeado; quem chama decide a
// rota antiga sabendo o limite, sem fingir fluxo.
export async function gravarFluxoOpfs(fonte, { dir = null, prefixo = 'entrada' } = {}) {
  const root = dir || await globalThis.navigator?.storage?.getDirectory?.()
    .catch(() => null);
  if (!root?.getDirectoryHandle)
    throw Object.assign(new Error('OPFS indisponivel para entrada em fluxo neste navegador.'),
      { code: 'opfs-indisponivel' });
  const pasta = await root.getDirectoryHandle(prefixo, { create: true });
  const manifesto = [];
  const iterador = fonte?.[Symbol.asyncIterator] ? fonte[Symbol.asyncIterator]()
    : (async function* () { for (const f of fonte || []) yield f; })();
  for (;;) {
    const proximo = await iterador.next(); if (proximo.done) break;
    const item = proximo.value;
    const nome = flatName(item.name || item.path || `pagina-${manifesto.length + 1}`);
    const handle = await pasta.getFileHandle(nome, { create: true });
    const writable = await handle.createWritable();
    const blob = item.blob || item.file || null;
    const data = item.data || (blob ? new Uint8Array(await blob.arrayBuffer()) : null);
    if (!data) { await writable.abort?.();
      throw new Error('entrada em fluxo sem bytes: ' + nome); }
    for (let i = 0; i < data.length; i += 262144)
      await writable.write(data.subarray ? data.subarray(i, i + 262144) : data.slice(i, i + 262144));
    await writable.close();
    manifesto.push({ nome, bytes: data.length, hash: item.hash || null });
    try { await item.liberar?.(); } catch {}
  }
  return { total: manifesto.length,
    bytes: manifesto.reduce((n, x) => n + x.bytes, 0), manifesto };
}
