// Padrão de indústria do campo 16/12/2026: CBZ privado de 52 páginas
// vira perfil de teste sem redistribuir página, texto ou nome da obra.
// O CI usa um clone sintético com a mesma estrutura medida; quem tem o
// arquivo privado pode conferir o original localmente com
// CBZ_PADRAO_PRIVADO=/caminho/do/arquivo.cbz node tests/cbz-padrao-industria-334.test.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { expandArchiveFile, sniffArchiveFormat } from '../assets/arquivos.js';
import {
  batchBubbles,
  createMangaOcrSession,
  expandZipBooks,
  groupBubbles,
  groupPageNames,
  innerDocumentsFromZip,
  mangaOcrRoute,
  mangaOcrTargetWidth,
  naturalCompare,
  planMangaRegions,
  withProgressHeartbeat,
} from '../assets/manga.js';

const PROFILE = Object.freeze({
  pages: 52,
  width: 1350,
  height: 1920,
  jpg: 50,
  png: 2,
  uncompressedBytes: 24_426_891,
  chapters: { c001: 22, c002: 19, c003: 11 },
});
let zipExtractions = 0;
const countingJsZip = {
  loadAsync: async (...args) => {
    const zip = await JSZip.loadAsync(...args);
    for (const entry of Object.values(zip.files)) {
      if (entry.dir) continue;
      const extract = entry.async.bind(entry);
      entry.async = (...extractArgs) => { zipExtractions++; return extract(...extractArgs); };
    }
    return zip;
  },
};
const loaders = { loadJsZip: async () => countingJsZip };

function pageSpecs() {
  const specs = [];
  const add = (chapter, token) => specs.push({
    chapter,
    token,
    ext: token === 'p047' || token === 'p048' ? 'png' : 'jpg',
  });
  add('c001', 'p000'); add('c001', 'p000x1'); add('c001', 'p000x2');
  for (let page = 1; page <= 49; page++) {
    const chapter = page <= 19 ? 'c001' : page <= 38 ? 'c002' : 'c003';
    add(chapter, `p${String(page).padStart(3, '0')}`);
  }
  return specs;
}

function imageHeader(ext, width, height) {
  if (ext === 'png') {
    const bytes = Buffer.alloc(33);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes);
    bytes.writeUInt32BE(13, 8);
    bytes.write('IHDR', 12, 'ascii');
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
    bytes[24] = 8; // bit depth
    bytes[25] = 2; // RGB
    return bytes;
  }
  // JPEG mínimo para o parser de dimensões: SOI + SOF0. Não é página
  // desenhada nem arte de terceiros; o restante é enchimento sintético.
  const bytes = Buffer.alloc(21);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08]);
  bytes.writeUInt16BE(height, 7);
  bytes.writeUInt16BE(width, 9);
  bytes[11] = 3;
  bytes.set([1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1], 12);
  return bytes;
}

function syntheticPage(spec, index, size) {
  const bytes = Buffer.alloc(size, 0x5a);
  imageHeader(spec.ext, PROFILE.width, PROFILE.height).copy(bytes);
  // Marca sintética variável sem transformar o enchimento em outro
  // arquivo compactado aninhado nem em conteúdo de obra alguma.
  for (let i = 64; i < bytes.length; i += 4096) bytes[i] = (index + i / 4096) & 0xff;
  return bytes;
}

function imageDimensions(bytes) {
  const b = Buffer.from(bytes);
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  assert.equal(b[0], 0xff); assert.equal(b[1], 0xd8);
  let pos = 2;
  while (pos + 9 < b.length) {
    if (b[pos] !== 0xff) { pos++; continue; }
    const marker = b[pos + 1];
    pos += 2;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = b.readUInt16BE(pos);
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf))
      return { width: b.readUInt16BE(pos + 5), height: b.readUInt16BE(pos + 3) };
    pos += length;
  }
  throw new Error('dimensões JPEG não encontradas');
}

async function assertProfile(file, { exactBytes = false } = {}) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  assert.equal(sniffArchiveFormat(bytes), 'zip', 'CBZ do padrão é ZIP pela assinatura');
  const zip = await JSZip.loadAsync(bytes);
  const entries = Object.values(zip.files).filter(entry => !entry.dir);
  assert.equal(entries.length, PROFILE.pages);
  assert.ok(entries.every(entry => !entry.name.includes('/')), '52 páginas na raiz, sem pastas');
  assert.equal(entries.filter(entry => /\.jpg$/i.test(entry.name)).length, PROFILE.jpg);
  assert.equal(entries.filter(entry => /\.png$/i.test(entry.name)).length, PROFILE.png);

  const ordered = entries.map(entry => entry.name).sort(naturalCompare);
  const tokens = ordered.map(name => {
    const match = name.match(/(c\d+).*?(p\d+(?:x\d+)?)/i);
    assert.ok(match, `nome sem capítulo/página estrutural: ${name}`);
    return [match[1].toLowerCase(), match[2].toLowerCase()];
  });
  assert.deepEqual(tokens, pageSpecs().map(spec => [spec.chapter, spec.token]));
  assert.deepEqual(Object.fromEntries(Object.entries(PROFILE.chapters).map(([chapter]) =>
    [chapter, tokens.filter(([found]) => found === chapter).length])), PROFILE.chapters);

  let total = 0;
  for (const entry of entries) {
    const page = await entry.async('uint8array');
    total += page.length;
    assert.deepEqual(imageDimensions(page), { width: PROFILE.width, height: PROFILE.height }, entry.name);
  }
  if (exactBytes) assert.equal(total, PROFILE.uncompressedBytes);
  else assert.ok(total > 24_000_000 && total < 25_000_000, `clone sintético com ${total} bytes`);

  zipExtractions = 0;
  const found = await expandArchiveFile(file, loaders);
  assert.equal(found.files.length, 1, 'capítulo puro segue um CBZ, sem virar 52 documentos');
  assert.equal(found.files[0], file, 'CBZ puro não é reempacotado nem perde páginas');
  assert.deepEqual(found.ignored, []);
  assert.equal(await innerDocumentsFromZip(file, loaders), null, 'rota mangá recebe o capítulo inteiro');
  const warnings = [];
  const queued = await expandZipBooks([file], message => warnings.push(message), loaders);
  assert.deepEqual(queued.files, [file]);
  assert.deepEqual(warnings, []);
  assert.equal(zipExtractions, 0,
    'capítulo puro decide por metadados; páginas só extraem uma vez no OCR');

  const groups = groupPageNames([...ordered].reverse());
  assert.equal(groups.length, 1);
  assert.equal(groups[0].folder, '');
  assert.deepEqual(groups[0].pages, ordered, 'extras p000x1/p000x2 ficam entre capa e p001');
  return { ordered, total };
}

// Clone sintético: mesma contagem, raiz, nomes estruturais, dimensões,
// extensões, método STORE e ordem de grandeza do arquivo do campo.
{
  const specs = pageSpecs();
  const sizes = specs.map((_, index) => 400_000 + ((index * 79_193) % 140_000));
  sizes[sizes.length - 1] += PROFILE.uncompressedBytes - sizes.reduce((sum, size) => sum + size, 0);
  assert.ok(sizes.every(size => size > 0 && size < 1024 * 1024));
  const zip = new JSZip();
  // Inserção embaralhada: quem manda é a ordem natural das páginas.
  for (const index of [...specs.keys()].reverse()) {
    const spec = specs[index];
    zip.file(`padrao-${spec.chapter}-${spec.token}.${spec.ext}`,
      syntheticPage(spec, index, sizes[index]), { compression: 'STORE' });
  }
  const file = new File([await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' })],
    'padrao-sintetico-52-paginas.cbz', { type: 'application/vnd.comicbook+zip' });
  await assertProfile(file, { exactBytes: true });
}

// OCR no perfil medido: página 1350x1920 em Android/4 GB sobe só até
// 1600px (canvas RGBA ~13,9 MiB), japonês vertical usa jpn+jpn_vert e
// uma trava no meio das 52 não derruba as páginas seguintes.
assert.deepEqual(mangaOcrRoute('japonês'), {
  engine: 'tesseract', language: 'jpn+jpn_vert', specialized: 'manga-ocr-opcional',
});
assert.equal(mangaOcrTargetWidth('Mozilla/5.0 (Linux; Android 14)', 4), 1152); // ticket #136
const ocrHeight = Math.round(PROFILE.height * 1600 / PROFILE.width);
assert.ok(1600 * ocrHeight * 4 < 14 * 1024 * 1024, 'canvas OCR do padrão cabe no orçamento fraco');

{
  let created = 0, terminated = 0;
  const session = createMangaOcrSession({
    timeoutMs: 60,
    retryTimeoutMs: 60,
    createWorker: async () => {
      created++;
      const id = created;
      return {
        setParameters: async () => {},
        recognize: async canvas => {
          if (canvas.page === 27 && id === 1) return new Promise(() => {});
          if (canvas.page === 28) await new Promise(resolve => setTimeout(resolve, 35));
          return { data: { text: `テスト${canvas.page}`, lines: [
            { text: '行くぞ', confidence: 91, bbox: { x0: 1040, y0: 180, x1: 1090, y1: 430 } },
            { text: '待って', confidence: 89, bbox: { x0: 960, y0: 190, x1: 1010, y1: 420 } },
          ] } };
        },
        terminate: async () => { terminated++; },
      };
    },
  });
  const progress = [], bubbles = [], failures = [];
  for (let page = 1; page <= PROFILE.pages; page++) {
    progress.push(page);
    try {
      const data = page === 28
        ? await withProgressHeartbeat(() => session.recognize({ page }),
            { intervalMs: 10, onTick: elapsed => progress.push(`vida-${page}-${elapsed}`) })
        : await session.recognize({ page });
      const pageBubbles = groupBubbles(data.lines, PROFILE.width, 'rtl');
      assert.equal(pageBubbles.length, 1);
      assert.equal(pageBubbles[0].orientation, 'vertical');
      assert.equal(pageBubbles[0].text, '行くぞ待って');
      const regions = planMangaRegions(pageBubbles,
        { pageWidth: PROFILE.width, pageHeight: PROFILE.height });
      pageBubbles.forEach((bubble, index) => {
        bubble.page = page; bubble.order = index + 1; bubble.region = regions[index].kind;
        bubbles.push(bubble, { ...bubble, text: `${bubble.text}・${page}`, order: 2 });
      });
    } catch (error) {
      assert.equal(page, 27);
      assert.equal(error.code, 'ocr-timeout');
      failures.push(page);
    }
  }
  await session.terminate();
  assert.deepEqual(failures, [27], 'só a página travada falha');
  assert.equal(created, 2, 'worker recriado uma vez');
  assert.equal(terminated, 2, 'worker travado e worker final encerrados');
  assert.equal(progress.filter(item => Number.isInteger(item)).length, 52);
  assert.ok(progress.some(item => String(item).startsWith('vida-28-')), 'progresso não fica mudo');
  assert.equal(bubbles.length, 102, '51 páginas lidas x 2 balões sintéticos');
  const batches = batchBubbles(bubbles);
  assert.equal(batches.flat().length, bubbles.length);
  assert.ok(batches.every(batch => batch.length <= 48));
}

// Conferência opcional do arquivo privado, só local e sem imprimir
// nome, página ou texto. Sem a variável, o clone sintético acima é a
// prova executada; OCR real/campo continuam NÃO PROVADOS por este teste.
if (process.env.CBZ_PADRAO_PRIVADO) {
  const bytes = await readFile(process.env.CBZ_PADRAO_PRIVADO);
  await assertProfile(new File([bytes], 'padrao-privado.cbz',
    { type: 'application/vnd.comicbook+zip' }), { exactBytes: true });
  console.log('cbz-padrao-industria-334: clone sintético + CBZ privado local conferidos, sem redistribuir');
} else {
  console.log('cbz-padrao-industria-334: clone sintético 52p 1350x1920 + OCR simulado OK; CBZ privado não informado');
}
