// Qwen 16/12/2026: mecanismos conferidos no código local.
// MOBI fica (decisão do Gustavo); spike é estrutural, Kindle real
// continua NÃO PROVADO. Puso dobra só em chave; saída preservada.
import assert from 'node:assert/strict';
import { normalizedChunkKey, extractionGarbagePages, mergeOcrPages } from '../assets/api.js';
import { createLiveGlossary } from '../assets/live-glossary.js';
import { exportEpub, exportMobi } from '../assets/exportar.js';

// Cache de trecho repetido: puso, NBSP e espaços não regastam;
// caixa e pontuação continuam distinguindo (sentido/estilo).
const base = normalizedChunkKey("<!-- página 1 -->\nAva'i  porã.");
for (const variant of [
  '<!-- página 9 -->\nAva\u2019i\u00a0porã.',
  'Ava\u02BCi\t porã.',
  'Ava\uA78Ci porã.',
  'Ava\u0303i porã.'.replace('Ava\u0303i', "Ava'i"),
]) assert.equal(normalizedChunkKey(variant), base, variant);
assert.notEqual(normalizedChunkKey("ava'i porã."), base,
  'caixa não dobra no trecho inteiro');
assert.notEqual(normalizedChunkKey("Ava'i porã!"), base,
  'pontuação não dobra');

// Glossário vivo: oficial com uma grafia barra sessão com outra;
// tradução igual só mudando puso/espaço não vira conflito.
const live = createLiveGlossary([
  { original: "ojepe'a", translation: 'aberto' },
]);
assert.equal(live.observe('ojepe\uA78Ca', 'outro', 2), false,
  'oficial vence mesmo com saltillo');
assert.equal(live.observe('mba\u2019e', 'coisa', 3), true);
assert.equal(live.observe('mba\uA78Ce', 'coisa', 4), false,
  'mesma entrada, sem duplicar');
assert.equal(live.snapshot().count, 1);
assert.equal(live.snapshot().conflicts.length, 0);

// Detector: sinais fortes nomeados sem condenar guarani/conlang.
const goodGn = "Avañe'ẽ g\u0303uarani ojepe'a, hovy ha oñemboty. ".repeat(4);
assert.deepEqual(extractionGarbagePages([goodGn]), []);
const fewPua = `${goodGn} \uE000\uE001`;
assert.deepEqual(extractionGarbagePages([fewPua]), [],
  'PUA legítimo curto não condena a página');
const fffd = `${goodGn} \uFFFD\uFFFD\uFFFD`;
assert.deepEqual(extractionGarbagePages([fffd]).map(x => x.page), [1],
  'três U+FFFD já são camada suspeita');
assert.ok(extractionGarbagePages([fffd])[0].reasons.includes('ufffd'));
const isolatedMarks = `${goodGn} ${'\u0301 '.repeat(12)}`;
assert.ok(extractionGarbagePages([isolatedMarks])[0]?.reasons
  .includes('combinante-isolada'));
const controls = `${goodGn} \u0001\u0002\u0003`;
assert.ok(extractionGarbagePages([controls])[0]?.reasons.includes('controle'));
// OCR curto não apaga página boa só porque ela entrou como lixo
// por sinal localizado; lixo denso continua substituível.
const shortOcr = mergeOcrPages([fffd], [{ page: 1, text: 'curto', confidence: 90 }]);
assert.equal(shortOcr.pages[0], fffd);
assert.deepEqual(shortOcr.failed, [1]);

// EPUB acessível: alt fornecido vence genérico, decorativa vazia,
// tabela com scope, landmarks/page-list e xml:lang.
const epub = exportEpub({ title: 'Livro (1).epub', pages: [
  { number: 1, blocks: [
      { type: 'heading', level: 1, text: 'Capítulo Um' },
      { type: 'table', rows: [['Nome', 'Valor'], ['Porta', 'Azul']] },
    ], images: [
      { bytes: new Uint8Array([1, 2, 3]), format: 'png',
        alt: 'Porta azul aberta ao amanhecer' },
      { bytes: new Uint8Array([4, 5, 6]), format: 'jpg', decorative: true },
    ] },
  { number: 2, blocks: [{ type: 'paragraph', text: "Ava'i porã." }], images: [] },
] }, { language: 'gn' });
const epubText = new TextDecoder().decode(epub);
for (const need of [
  '<dc:title>Livro</dc:title>',
  'xml:lang="gn"',
  'alt="Porta azul aberta ao amanhecer"',
  'alt="" role="presentation"',
  '<th scope="col" dir="auto">Nome</th>',
  'epub:type="landmarks"',
  'epub:type="page-list"',
  'schema:accessibilityFeature">alternativeText',
  'schema:accessModeSufficient">textual',
]) assert.ok(epubText.includes(need), `EPUB sem ${need}`);
assert.ok(!epubText.includes('dcterms:conformsTo'),
  'sem selo de conformidade não auditada');

// MOBI spike: idioma no EXTH, cdetype, guide/sumário com filepos,
// capa/imagem, guarani cruzando bloco e texto recuperável.
const longGn = "Avañe'ẽ g\u0303uarani ojepe\uA78Ca hovy. ".repeat(260);
const mobi = exportMobi({ title: 'Livro Guarani (2).pdf', pages: [
  { number: 1, blocks: [
      { type: 'heading', level: 1, text: 'Capítulo Um' },
      { type: 'paragraph', text: longGn },
    ], images: [{ bytes: new Uint8Array([255, 216, 255, 217]),
      format: 'jpg', alt: 'Capa azul' }] },
  { number: 2, blocks: [
      { type: 'heading', level: 1, text: 'Capítulo Dois' },
      { type: 'paragraph', text: "Ndajapomo'ãi." },
    ], images: [] },
] }, { language: 'gn', author: 'Autora Teste' });
const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
assert.equal(new TextDecoder('latin1').decode(mobi.subarray(60, 68)), 'BOOKMOBI');
const n = mv.getUint16(76);
const offsets = Array.from({ length: n }, (_, i) => mv.getUint32(78 + i * 8));
const rec0 = offsets[0];
const rv = new DataView(mobi.buffer, mobi.byteOffset + rec0, offsets[1] - offsets[0]);
const nText = rv.getUint16(8);
function palmdocDecompress(rec) {
  const overlap = rec[rec.length - 1];
  const data = rec.subarray(0, rec.length - 1 - overlap), out = [];
  for (let i = 0; i < data.length;) {
    const b = data[i++];
    if (b >= 1 && b <= 8) { for (let j = 0; j < b; j++) out.push(data[i++]); }
    else if (b < 0x80) out.push(b);
    else if (b < 0xC0) {
      const v = ((b & 0x3F) << 8) | data[i++], dist = v >> 3, len = (v & 7) + 3;
      for (let j = 0; j < len; j++) out.push(out[out.length - dist]);
    } else out.push(0x20, b ^ 0x80);
  }
  return new Uint8Array(out);
}
const htmlBytes = Buffer.concat(Array.from({ length: nText }, (_, i) =>
  palmdocDecompress(mobi.subarray(offsets[i + 1], offsets[i + 2]))));
const html = new TextDecoder().decode(htmlBytes);
assert.equal(htmlBytes.length, rv.getUint32(4));
for (const need of ['<guide>', 'type="toc"', 'Sumário', 'Capítulo Um',
  'Capítulo Dois', 'recindex="00001"', 'alt="Capa azul"',
  "Ndajapomo'ãi.", 'g\u0303uarani', 'ojepe\uA78Ca'])
  assert.ok(html.includes(need), `MOBI sem ${need}`);
assert.ok(!html.includes('�'), 'UTF-8 íntegro entre blocos');
// filepos do sumário aponta para a âncora do capítulo no HTML.
const filepos = [...html.matchAll(/filepos="0*(\d+)"/g)].map(m => Number(m[1]));
assert.ok(filepos.length >= 3, 'guide + dois capítulos com filepos');
for (const pos of filepos)
  assert.ok(pos >= 0 && pos < htmlBytes.length, `filepos fora do texto: ${pos}`);
assert.ok(filepos.some(pos =>
  new TextDecoder().decode(htmlBytes.subarray(pos, pos + 80)).includes('Capítulo Um')));
// EXTH: autor, título limpo, cdetype e idioma.
const exthAt = rec0 + 16 + 232;
assert.equal(new TextDecoder('latin1').decode(mobi.subarray(exthAt, exthAt + 4)), 'EXTH');
const exthLen = mv.getUint32(exthAt + 4), exthCount = mv.getUint32(exthAt + 8);
const exth = new Map();
for (let p = exthAt + 12, i = 0; i < exthCount; i++) {
  const type = mv.getUint32(p), len = mv.getUint32(p + 4);
  exth.set(type, { value: new TextDecoder().decode(mobi.subarray(p + 8, p + len)).replace(/\0+$/, ''), len });
  p += len;
}
assert.ok(exthAt + exthLen <= offsets[1]);
assert.equal(exth.get(100)?.value, 'Autora Teste');
assert.equal(exth.get(503)?.value, 'Livro Guarani');
assert.equal(exth.get(501)?.value, 'EBOK');
assert.equal(exth.get(524)?.value, 'gn');
assert.equal(exth.get(201)?.len, 12, 'capa offset presente');

console.log('qwen-mecanismos-20261216 ok');
