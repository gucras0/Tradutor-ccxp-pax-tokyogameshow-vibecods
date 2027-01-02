// Única fonte das dependências externas (antes: URLs soltas em api/manga/app).
// Carregamento preguiçoso: nada baixa até o fluxo precisar.
const CDN = {
  pdfjs: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs',
  pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs',
  pdfLib: 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js',
  // JSZip mora no próprio site (análise evolução 02/01/2027): CBZ
  // não pode falhar porque o jsDelivr caiu. Bytes idênticos ao dist
  // 3.10.1, SRI abaixo confere; licença em assets/vendor/.
  jsZip: 'assets/vendor/jszip-3.10.1.min.js',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js',
  tesseractWorker: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  tesseractCore: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0',
  tessdata: 'https://tessdata.projectnaptha.com/4.0.0',
  fontkit: 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.es.js',
  pako: 'https://cdn.jsdelivr.net/npm/pako@1.0.11/dist/pako.min.js',
  hebrewFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Regular.ttf',
  hebrewFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansHebrew/NotoSansHebrew-Bold.ttf',
  unicodeFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSans/NotoSans-Regular.ttf',
  unicodeFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSans/NotoSans-Bold.ttf',
  ethiopicFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Regular.ttf',
  ethiopicFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansEthiopic/NotoSansEthiopic-Bold.ttf',
  devanagariFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf',
  devanagariFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Bold.ttf',
  bengaliFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansBengali/NotoSansBengali-Regular.ttf',
  bengaliFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansBengali/NotoSansBengali-Bold.ttf',
  tamilFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansTamil/NotoSansTamil-Regular.ttf',
  tamilFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansTamil/NotoSansTamil-Bold.ttf',
  thaiFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansThai/NotoSansThai-Regular.ttf',
  thaiFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansThai/NotoSansThai-Bold.ttf',
  arabicFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansArabic/NotoSansArabic-Regular.ttf',
  arabicFontBold: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@ffebf8c1ee449e544955a7e813c54f9b73848eac/hinted/ttf/NotoSansArabic/NotoSansArabic-Bold.ttf',
  // CJK preguiçosa: ~16 MB cada, só baixa a do bloco presente e fica
  // no cache de fontes; negrito reusa a regular (não baixar 2x16 MB).
  cjkScFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf',
  cjkJpFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/OTF/Japanese/NotoSansCJKjp-Regular.otf',
  cjkKrFont: 'https://cdn.jsdelivr.net/gh/googlefonts/noto-cjk@f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans/OTF/Korean/NotoSansCJKkr-Regular.otf'
};
// SRI (1.1.46): sha384 dos arquivos reais baixados das URLs fixadas
// acima. import() dinâmico não aceita atributo integrity, então o
// caminho é fetch -> confere hash -> blob -> import. Hash não bateu:
// fecha a porta com erro honesto, sem executar código nenhum.
// Bundles +esm do jsDelivr são gerados na hora ("Do NOT use SRI"):
// saíram; entram os dist fixos das versões. Fontes fixadas por commit.
export const CDN_INTEGRITY = {
  pdfjs: 'sha384-ZCFxELU1bvPx4evkYZ+4CxkApXPjaMxGVdWGuBjqwJe5aBdx8oSItpalx5V4e5Yh',
  pdfWorker: 'sha384-VmWqohaIr0TG8Z7jJ6XGckbkf8x1MwGKHoL/4uTODvpnyUCDVNhQfrEmWTvzn0Os',
  pdfLib: 'sha384-zLjz0wyamZ9fUxTFyrzCYwGprnweF4gGevYdGIw/bptum5NQvuZPNHFx/ItkRseg',
  jsZip: 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG',
  tesseract: 'sha384-QQzZA46xA/VjjQvj6owZDvSOm5wwh/sb9wG3cf1XT2fC/4FT9H9BEhCur31NYnos',
  tesseractWorker: 'sha384-zxn+VqofFzXpH99dUb3fa4ywoSBQJPy6/6oEaJHPlblZXr53a0g1Jl6720vgSzB7',
  fontkit: 'sha384-EgcTltlsMPeSVJxgY9BNf6j1peSUDSGXf4d30rnd4OcE01aP2J7Wp9husyLwa5nU',
  pako: 'sha384-4NCF4sE5VX/W8Juvr+V9At6hCk146OuwgRSD6r857Tlar3RMK6IkyQ7W0xnNCZnG',
  hebrewFont: 'sha384-YNkGHzAUxVzjtCiIJCsx3CfyG5QAdDBbPWnaMZdwxgFZiVRtTZgN347nlljXr/T7',
  hebrewFontBold: 'sha384-Hxk9IFqOtO5jyFeXNShBFtPpg1qYBzqaUqXJQFXvZrXmrtqNH63XBeETISkRchnG',
  unicodeFont: 'sha384-IU9bwXV9U4u+/d6SAnnIQjFJ4+0tJ0sAB6ap2p+hUOcOuBwRSfny47aTQfxV+rx1',
  unicodeFontBold: 'sha384-VDC4hbpvx59NJmiRdD7dUbhC49xZXsmQD2PaGXG6G/uXDD/kdnSAd6cEPnIeVtYE',
  ethiopicFont: 'sha384-AF4q3Q55dthspduLuH8iFNSqKv4nCgojcKdNfGelZE9/T/GDM5tiG+yQdjMH284e',
  ethiopicFontBold: 'sha384-Le9RfrFaM59E4d0Dxjp49jW222eZ1kBYtz4EfoWo6viwAQftGHRoEllyRJ4RHBMm',
  devanagariFont: 'sha384-sJyBel8yVirXhAbVGGKnTaQLUMJ/Zb+v+EojENZodCYQH9DVLDvmjoIx6aMNbci8',
  devanagariFontBold: 'sha384-X7ErKT6swb55V/ISL+XncrIfFW4qgxPs4WY8IlB9FdTd/+pxOWl77OZzhphuGfth',
  bengaliFont: 'sha384-KdbsTy/seHcBPWzBN01Fbp0WGoGJd2prSEPeTfG2A1jGT7LRG5RZOUa2+4QpfxyB',
  bengaliFontBold: 'sha384-ih3o3QNH/mhzb+ZSJyHFUitd4N/OWv+iyXyixPzOohiGYPwGYYIO1AXNSkruaIRS',
  tamilFont: 'sha384-Hrn2ey+ANBTRPl5PpVHVIETuiVbLkfBvsEEH/zPrtxxL3GevokCsF8BnsxC5cS/v',
  tamilFontBold: 'sha384-VQN/i0XHNjE5aF6ulIBKJaciF+c8b49uMtCOa7KShyvx/KmmulutlThis2LBLnQC',
  thaiFont: 'sha384-H+SYN4ccDSfWirbV8NBFtL3cyrA/YfSzzv4z469OA/mtqGTsCKew28iZO6Ii8JmW',
  thaiFontBold: 'sha384-ui78isrTPFm4+I1jrZPy1iJ8yzAyP+b4pKhYLiwUODkIDuTec/COZXsCdzqG3kgZ',
  arabicFont: 'sha384-7iJ62MHaykPoWSq+HKiss8QSpobV6os5RNXe7DO/2TabkqIwK4CUVm7BusTixnhs',
  arabicFontBold: 'sha384-PIRSvdnWPBo5H4CpcmxTd4qUOpbXNtX3maAzauWDa6xUUmOj0nooucn9yTwqoMQ/',
  cjkScFont: 'sha384-Wb7Eftm90sqyUJAeQeENNhM8yh5ciOdm2MsnXLWxcHxlnRLTaKfw5Fi0+SsKeuvd',
  cjkJpFont: 'sha384-rRVayyK0LIKzZqITFhEOM8rYOoL477LEsHaF8mAkeg6ZLaJqgv3MAEVX2u3RLVJ2',
  cjkKrFont: 'sha384-8VRd+41skKGvDFyMqU3Kui8bklb/x3DGi4WrvbUfPrOFWLLMR8x/MWWAhQCw/vuC',
};
const cache = new Map();
const b64 = buf => { let bin = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin); };
// Confere sha384 de bytes contra o SRI esperado. Exportado p/ teste.
export async function verifySri(bytes, integrity, subtle = globalThis.crypto?.subtle) {
  if (!integrity) return false; // fail-closed: sem hash, não executa
  const expected = String(integrity).replace(/^sha384-/, '');
  if (!subtle) throw new Error('Sem Web Crypto neste navegador: não dá pra conferir a integridade da biblioteca do CDN.');
  const digest = await subtle.digest('SHA-384', bytes);
  return b64(digest) === expected;
}
// Baixa e confere ANTES de executar. Falha de hash = erro nomeando a
// biblioteca, nada roda. fetchFn/subtle injetáveis p/ teste com mock.
export async function fetchVerifiedBytes(url, integrity,
  { fetchFn = fetch, subtle, cacheStorage = globalThis.caches, label = url } = {}) {
  // Offline de verdade (Google SWARM-34): cópia já guardada pelo SW
  // serve sem rede, mas só depois de o SRI conferir — cache envenenado
  // não executa; se não conferir, tenta a rede e fecha honesto.
  try {
    const hit = await cacheStorage?.match?.(url);
    if (hit?.ok !== false) {
      const cached = new Uint8Array(await hit.arrayBuffer());
      if (await verifySri(cached, integrity, subtle)) return cached;
    }
  } catch { /* sem CacheStorage ou cópia ilegível: segue p/ rede */ }
  const res = await fetchFn(url, { credentials: 'omit' });
  if (!res.ok) throw new Error(`Biblioteca ${label} não baixou do CDN (HTTP ${res.status}).`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!(await verifySri(bytes, integrity, subtle)))
    throw new Error(`Integridade SRI não conferiu para ${label}: o arquivo do CDN não é o esperado e não foi executado.`);
  return bytes;
}
export async function fetchVerified(key, options = {}) {
  return fetchVerifiedBytes(CDN[key], CDN_INTEGRITY[key],
    { ...options, label: key });
}
const blobUrl = (bytes, type = 'text/javascript') =>
  URL.createObjectURL(new Blob([bytes], { type }));
// UMD (JSZip/pako) vira ESM embrulhado DEPOIS da conferência de hash.
const umdToEsm = bytes => new TextEncoder().encode(
  'const self=globalThis;const module={exports:{}};const exports=module.exports;\n' +
  new TextDecoder().decode(bytes) + '\nexport default module.exports;');
function load(key, pick = mod => mod, transform = null) {
  if (!cache.has(key)) { const job = (async () => {
    let bytes = await fetchVerified(key);
    if (transform) bytes = await transform(bytes);
    try { return pick(await import(blobUrl(bytes))); } catch (e) { if (e?.code !== 'ERR_UNSUPPORTED_ESM_URL_SCHEME') throw e; return pick(await import('data:text/javascript;base64,' + b64(bytes))); }
  })(); job.catch(() => cache.delete(key)); cache.set(key, job); }
  return cache.get(key);
}
export async function loadPdfJs() {
  const [pdfjs, workerBytes] = await Promise.all([load('pdfjs'), fetchVerified('pdfWorker')]);
  pdfjs.GlobalWorkerOptions.workerSrc = blobUrl(workerBytes);
  return pdfjs;
}
export const loadPdfLib = () => load('pdfLib');
// 1.1.392 (ChatGPT-33 auditado): PDF único acima de 100 MB sem copiar
// o arquivo inteiro pra RAM. Um transporte só, reusado por todas as
// rotas de leitura (api/basico/manga): Blob.slice em janelas de no
// máximo 1 MiB via PDFDataRangeTransport do PDF.js 4.2.67.
// Auditoria: erro dentro de requestDataRange NÃO rejeita a abertura
// no PDF.js — sem resposta ele espera a faixa pra sempre. Por isso o
// transporte expõe `failed` e openPdfBlob corre a abertura contra
// ele, destruindo a tarefa na falha (erro nomeado, sem travar).
// Pedido maior que a janela é fatiado em sub-janelas, nunca throw.
// Isto limita cada leitura individual; o consumo total do parser e
// do canvas continua NÃO MEDIDO no aparelho.
export const PDF_RANGE_WINDOW = 1048576;
export const PDF_WHOLE_COPY_MAX_BYTES = 100 * 1048576;
export function createBlobPdfRangeTransport(pdfjsLib, file, { signal, onRange } = {}) {
  const Base = pdfjsLib?.PDFDataRangeTransport;
  if (!Base || !file || typeof file.slice !== 'function' || !Number.isFinite(file.size)) return null;
  let fail;
  const failed = new Promise((_, reject) => { fail = reject; });
  failed.catch(() => {}); // quem corre contra é openPdfBlob; sem ouvinte não vira unhandled
  const stats = { ranges: 0, maxWindow: 0, totalRead: 0 };
  class BlobRangeTransport extends Base {
    constructor() { super(file.size, null, false, file.name || null); }
    async requestDataRange(begin, end) {
      try {
        if (signal?.aborted)
          throw Object.assign(new Error('Leitura do PDF cancelada.'), { code: 'aborted' });
        let at = Math.max(0, Math.floor(begin) || 0);
        const stop = Math.min(file.size, Math.floor(end) || 0);
        while (at < stop) {
          if (signal?.aborted)
            throw Object.assign(new Error('Leitura do PDF cancelada.'), { code: 'aborted' });
          const next = Math.min(stop, at + PDF_RANGE_WINDOW);
          const bytes = new Uint8Array(await file.slice(at, next).arrayBuffer());
          stats.ranges++; stats.totalRead += bytes.byteLength;
          stats.maxWindow = Math.max(stats.maxWindow, next - at);
          this.onDataRange(at, bytes);
          onRange?.({ begin: at, end: next, bytes: bytes.byteLength });
          at = next;
        }
      } catch (cause) {
        fail(cause?.code === 'aborted' ? cause : Object.assign(
          new Error(`Faixa do PDF grande não leu (${begin}–${end}): ${cause?.message || cause}. Nada foi copiado inteiro; tente de novo ou divida o PDF.`),
          { code: 'pdf-range-leitura-falhou', cause }));
      }
    }
  }
  const transport = new BlobRangeTransport();
  transport.failed = failed;
  transport.stats = stats;
  return transport;
}
// Porta única de abertura de PDF local (Blob/File/ArrayBuffer/bytes).
// Blob entra por faixas; cópia inteira só como reserva de arquivo
// pequeno (<=100 MB) quando o transporte não existe. Arquivo grande
// sem transporte é nomeado fora, nunca copiado. disableStream e
// disableAutoFetch vêm DEPOIS dos params: quem chama não desliga.
export async function openPdfBlob(pdfjsLib, input, params = {}, { signal, onRange } = {}) {
  if (input instanceof ArrayBuffer || input instanceof Uint8Array) {
    const data = input instanceof ArrayBuffer ? input
      : input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
    return pdfjsLib.getDocument({ ...params, data }).promise;
  }
  const range = createBlobPdfRangeTransport(pdfjsLib, input, { signal, onRange });
  if (!range) {
    if ((input?.size || 0) > PDF_WHOLE_COPY_MAX_BYTES)
      throw Object.assign(new Error(
        'PDF acima de 100 MB não abriu sem leitura por faixas neste navegador; não copiei o arquivo inteiro para a memória. Divida o PDF em partes menores e mande de novo, sem apagar o guardado.'),
        { code: 'pdf-range-indisponivel' });
    const data = await input.arrayBuffer();
    return pdfjsLib.getDocument({ ...params, data }).promise;
  }
  const task = pdfjsLib.getDocument({ ...params, range,
    rangeChunkSize: PDF_RANGE_WINDOW, disableStream: true, disableAutoFetch: true });
  try {
    return await Promise.race([task.promise, range.failed]);
  } catch (e) {
    try { await task.destroy?.(); } catch {}
    throw e;
  }
}
// fontkit só quando exporta PDF com fonte original p/ reembutir (lazy).
// O dist importa 'pako' (bare): troca pelo blob do pako já conferido.
export const loadFontkit = () => load('fontkit', mod => mod.default || mod, async bytes => {
  const pakoUrl = blobUrl(umdToEsm(await fetchVerified('pako')));
  return new TextEncoder().encode(new TextDecoder().decode(bytes)
    .replace(/from\s*'pako'/, `from '${pakoUrl}'`));
});
// Fonte hebraica (Noto Sans Hebrew, OFL) só ao exportar PDF p/ hebraico.
const fontCache=new Map();
// 1.1.248 G0: *FontBold termina em Bold, não Font — o filtro
// /Font$/ deixava as 8 Bold fora do mapa e o SRI fail-closed
// rejeitava o par regular+bold sempre (causa do '?' da 245 e do
// erro honesto da 246). Exportado p/ teste da classe inteira.
export const FONT_INTEGRITY = Object.fromEntries(Object.entries(CDN)
  .filter(([k]) => CDN_INTEGRITY[k] && /Font(Bold)?$/.test(k)).map(([k, url]) => [url, CDN_INTEGRITY[k]]));
export async function cachedFont(url){
 if(fontCache.has(url))return fontCache.get(url);
 const job=(async()=>{
  const integrity = FONT_INTEGRITY[url];
  const checked = async bytes => { // fonte trocada no CDN não entra no PDF
    if (!(await verifySri(bytes, integrity))) throw new Error('fonte: integridade SRI não conferiu');
    return bytes; };
  try{const c=await caches.open('tradutor-fontes-v1');const hit=await c.match(url);
   if(hit)return checked(new Uint8Array(await hit.arrayBuffer()));
   const r=await fetch(url);if(!r.ok)throw new Error('fonte');
   const bytes=await checked(new Uint8Array(await r.arrayBuffer()));
   c.put(url,new Response(bytes)).catch(()=>{});return bytes;
  }catch(e){ if(/SRI/.test(e?.message||''))throw e;
   const r=await fetch(url);if(!r.ok)throw new Error('fonte');
   return checked(new Uint8Array(await r.arrayBuffer()));}
 })();
 fontCache.set(url,job);job.catch(()=>{if(fontCache.get(url)===job)fontCache.delete(url);});return job; // 1.1.246 G0: falha de fonte não fica cacheada na sessão
}
export async function loadHebrewFonts() {
  const [regular, bold] = await Promise.all([CDN.hebrewFont, CDN.hebrewFontBold].map(cachedFont));
  return { regular, bold };
}
export const loadJsZip = () => load('jsZip', mod => mod.default, umdToEsm);
// archive-wasm 2.1.0 (libarchive em WASM, GPL-3.0-or-later): só baixa
// quando entra RAR/CBR, 7z/CB7 ou TAR/CBT. São 8 arquivos com import
// relativo entre si: TODOS são baixados e conferidos por SRI antes de
// qualquer execução, os imports relativos viram blob dos bytes já
// conferidos e o .wasm conferido entra como wasmBinary — nenhum byte
// do CDN executa sem hash bater (mesma régua do resto deste arquivo).
export const ARCHIVE_WASM_FILES = [
  ['src/path.mjs', 'sha384-aKMq8TACudfqKql22fz+P8JZSQevZovRx2+1C4AoQ/BAPCJMkcYsVoFOpdg/GNcF', []],
  ['src/wasm/enums.mjs', 'sha384-s/pG9aVyDtxKPyX4JdMgZWxGJnUVuGxUjl08sIlrngO3DpGcC94EWF+0eMFR+VA+', []],
  ['src/wasm/errors.mjs', 'sha384-jQQK2A4hN2tf5m69iBwrimIQCNgLjRJqR+rr8Yi+6FaGUSGhn93VvlEK2iOBOukT', []],
  ['src/wasm/libarchive.mjs', 'sha384-zLvBW9a1+iVqhwV27rllpLpV8yUN2pzBlrkobHVoMxGBwoFqxr8BWpog9g8E90VT', []],
  ['src/wasm/pointer.mjs', 'sha384-ifdlpNeAxzy01f9Y46M8jXbhpkCx7zNzyyv7x5yIjT5n/NEiTOodE7uxOQlEUgn5',
    ['./errors.mjs', './libarchive.mjs']],
  ['src/wasm/bridge.mjs', 'sha384-tioaPN8mJFeIJNFvIp+SYnYMGqD0Q49j7oRfWY/ob3WyGsiJfR7fdBdtewAaASa0',
    ['./enums.mjs', './errors.mjs', './libarchive.mjs', './pointer.mjs']],
  ['src/archive.mjs', 'sha384-z+OAexTRQYGli2gM4F5uOd8x5Jc1NtowtTgTygUGPz5RYyrbVP/VKTRnjLRkVwg9',
    ['./path.mjs', './wasm/bridge.mjs', './wasm/enums.mjs', './wasm/errors.mjs', './wasm/pointer.mjs']],
];
export const ARCHIVE_WASM_BINARY = ['src/wasm/libarchive.wasm',
  'sha384-1KU+uBLey/TG/Xz5vEjviLxE0Bfli3yiBAPGCCdo9I0ame2b2oVUAycQ4JaGHou6'];
const ARCHIVE_WASM_BASE = 'https://cdn.jsdelivr.net/npm/archive-wasm@2.1.0/';
let archiveWasmJob = null;
export function loadArchiveWasm({ fetchFn = fetch, subtle } = {}) {
  if (!archiveWasmJob) {
    archiveWasmJob = (async () => {
      const fetchOne = async ([path, integrity]) => {
        const res = await fetchFn(ARCHIVE_WASM_BASE + path, { credentials: 'omit' });
        if (!res.ok) throw new Error(`Biblioteca archive-wasm (${path}) não baixou do CDN (HTTP ${res.status}).`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (!(await verifySri(bytes, integrity, subtle)))
          throw new Error(`Integridade SRI não conferiu para archive-wasm (${path}): o arquivo do CDN não é o esperado e não foi executado.`);
        return bytes;
      };
      const [wasmBytes, ...moduleBytes] = await Promise.all(
        [ARCHIVE_WASM_BINARY, ...ARCHIVE_WASM_FILES].map(fetchOne));
      const urls = new Map();
      const resolveSpec = (fromPath, spec) => {
        const dir = fromPath.split('/').slice(0, -1);
        for (const part of spec.split('/')) {
          if (part === '..') dir.pop();
          else if (part && part !== '.') dir.push(part);
        }
        return dir.join('/');
      };
      ARCHIVE_WASM_FILES.forEach(([path, , deps], i) => {
        let text = new TextDecoder().decode(moduleBytes[i]);
        for (const spec of deps)
          text = text.split(`'${spec}'`).join(`'${urls.get(resolveSpec(path, spec))}'`);
        if (path === 'src/wasm/libarchive.mjs')
          text = text.replace('export const wasm = await wasmFactory()',
            'export const wasm = await wasmFactory({ wasmBinary: globalThis.__tradutorArchiveWasmBytes })');
        urls.set(path, blobUrl(new TextEncoder().encode(text)));
      });
      globalThis.__tradutorArchiveWasmBytes = wasmBytes;
      try { return await import(urls.get('src/archive.mjs')); }
      finally { delete globalThis.__tradutorArchiveWasmBytes; }
    })();
    archiveWasmJob.catch(() => { archiveWasmJob = null; });
  }
  return archiveWasmJob;
}
export const loadTesseract = () => load('tesseract', mod => mod.default);
export const tesseractPaths = () => ({
  workerPath: CDN.tesseractWorker, corePath: CDN.tesseractCore, langPath: CDN.tessdata
});
// Worker do OCR conferido por hash antes de subir (blob). Core WASM e
// traineddata são baixados pelo próprio worker de corePath/langPath
// (vários arquivos por língua): não SRI-fixados — dito no diário/roadmap.
export async function tesseractPathsVerified(options = {}) {
  const lang = String(options?.lang || 'por');
  if (!/^[a-z0-9_]+(\+[a-z0-9_]+)*$/i.test(lang))
    throw new Error(`Língua de OCR inválida: ${lang}`);
  const workerBytes = await fetchVerified('tesseractWorker', options);
  return { workerPath: blobUrl(workerBytes), corePath: CDN.tesseractCore, langPath: CDN.tessdata };
}
// Fonte Unicode (Noto Sans, OFL) só quando o texto sai do WinAnsi
// (guarani, tupi, grego, cirílico...): sem ela viraria '?' no PDF.
// Script que a fonte precisa cobrir: Noto Sans cobre cirílico
// (ucraniano Є І Ї Ґ) e Latin Extended Additional (iorubá ẹ ọ ṣ),
// mas NÃO etiópico (amárico/tigrínia ሀ ለ ሐ) — esse baixa a Noto
// Sans Ethiopic, preguiçosa, só quando o texto tem o bloco.
export function scriptNeeds(text = '') {
  const t = String(text || '');
  if (/[\u1200-\u137F]/.test(t)) return 'ethiopic';
  if (/[\u0900-\u097F]/.test(t)) return 'devanagari';
  if (/[\u0980-\u09FF]/.test(t)) return 'bengali';
  if (/[\u0B80-\u0BFF]/.test(t)) return 'tamil';
  if (/[\u0E00-\u0E7F]/.test(t)) return 'thai';
  if (/[\u0A00-\u0A7F]/.test(t)) return 'gurmukhi';
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(t)) return 'arabic';
  if (/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(t)) return 'cjk';
  if (/[\u0400-\u04FF]/.test(t)) return 'cyrillic';
  if (/[\u0100-\u024F\u1E00-\u1EFF]/.test(t)) return 'latin-ext';
  return 'latin';
}
// Fonte por script, preguiçosa: só baixa a do bloco presente.
// CJK entra preguiçosa (1.1.20): kana→JP, hangul→KR, han→SC.
const SCRIPT_FONTS = {
  ethiopic: ['ethiopicFont', 'ethiopicFontBold'],
  devanagari: ['devanagariFont', 'devanagariFontBold'],
  bengali: ['bengaliFont', 'bengaliFontBold'],
  tamil: ['tamilFont', 'tamilFontBold'],
  thai: ['thaiFont', 'thaiFontBold'],
  arabic: ['arabicFont', 'arabicFontBold'],
  'cjk-sc': ['cjkScFont', 'cjkScFont'], 'cjk-jp': ['cjkJpFont', 'cjkJpFont'],
  'cjk-kr': ['cjkKrFont', 'cjkKrFont']
};
// Gurmukhi reconhecido, mas sem fonte com SRI real ainda: suporte
// declarado falso, nunca URL/hash inventado (ChatGPT-34 auditado).
export const hasScriptFontSupport = script => script !== 'gurmukhi';
export function cjkScript(text = '') {
  const t = String(text || '');
  if (/[\u3040-\u30FF]/.test(t)) return 'cjk-jp';
  if (/[\uAC00-\uD7AF]/.test(t)) return 'cjk-kr';
  if (/[\u4E00-\u9FFF]/.test(t)) return 'cjk-sc';
  return null;
}
export async function loadUnicodeFonts(text = '') {
  const [r, b] = SCRIPT_FONTS[cjkScript(text) || scriptNeeds(text)] || ['unicodeFont', 'unicodeFontBold'];
  const [regular, bold] = await Promise.all([CDN[r], CDN[b]].map(cachedFont));
  return { regular, bold };
}
// 1.1.246 G0: \n/\t NÃO pedem fonte Unicode (a regex antiga pedia
// p/ qualquer texto com quebra de linha; se o CDN falhasse, até
// português virava refém da fonte). Tipográficos do safeText idem.
export const needsUnicodeFont = (text = '') => /[^\s\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u25CF\u25CB\u25C6\u25A0\u25A1\u25B2\u25BC\u2192]/.test(String(text || ''));
