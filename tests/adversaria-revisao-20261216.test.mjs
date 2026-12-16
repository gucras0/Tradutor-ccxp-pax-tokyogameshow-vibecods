// Adversária 16/12/2026: puso, negação guarani, EPUB a11y,
// extração lixo e licença de embutimento de fonte.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizeText, segmentId, glossarySignature } from '../assets/memoria.js';
import { containsTerm, negationIssues, extractionGarbagePages,
  scannedPageNumbers, wholePageOcrPageNumbers, mergeOcrPages,
  diagnosePages } from '../assets/api.js';
import { unicodeAudit } from '../assets/qualidade.js';
import { exportEpub } from '../assets/exportar.js';
import { fontEmbeddingPermission, hyphenationPoints } from '../assets/layout.js';

// Puso: as quatro grafias casam só na chave/busca. O texto de
// saída não é reescrito por normalizeText/containsTerm.
const pusos = ["'", '\u2019', '\u02BC', '\uA78C'];
for (const puso of pusos) {
  assert.equal(normalizeText(`ava${puso}i`), normalizeText("ava'i"), puso);
  assert.equal(segmentId(`ava${puso}i`, 'gn'), segmentId("ava'i", 'gn'), puso);
  assert.ok(containsTerm(`peva${puso}e ojepe${puso}a`, "ojepe'a"), puso);
  assert.ok(containsTerm("ojepe'a", `ojepe${puso}a`), puso);
}
assert.equal(
  glossarySignature([{ original: 'door', translation: 'ojepe\uA78Ca' }]),
  glossarySignature([{ original: 'door', translation: "ojepe'a" }]));
// NFC/NFD misturados: ã/ñ compõem; g+til continua dois codepoints,
// mas a chave reconhece a mesma sequência nas duas entradas.
assert.equal(normalizeText('avañe\u0303'), normalizeText('avañe\u0303'.normalize('NFC')));
assert.equal(normalizeText('g\u0303uarani'), normalizeText('g\u0303uarani'.normalize('NFC')));
assert.notEqual('g\u0303'.normalize('NFC').length, 1);
assert.ok(unicodeAudit("ava'i ava\uA78Ci").issues.some(x => /apóstrofo|puso/i.test(x)),
  'auditoria enxerga mistura com saltillo');
for (const puso of pusos) {
  const word = `avañe${puso}ẽporã`;
  for (const point of hyphenationPoints(word, 'gn'))
    assert.ok(word[point - 1] !== puso && word[point] !== puso,
      `hifenização não parte puso ${puso}`);
}

// Negação guarani é circunfixo, não palavra solta de PT/EN.
for (const [source, translation, sourceLanguage, targetLanguage] of [
  ['I will not do it.', "Ndajapomo'ãi.", 'inglês', 'guarani'],
  ['I do not do it.', "Che ndajapói.", 'inglês', 'guarani'],
  ['You do not walk.', 'Ndereguatái.', 'inglês', 'guarani'],
  ['We do not extract it.', 'Nañohêi.', 'inglês', 'guarani'],
  ['I do not go up.', 'Ndajupíri.', 'inglês', 'guarani'],
  ['Do not go to town.', 'Ani reho távappe.', 'inglês', 'guarani'],
  ['No.', 'Nahániri.', 'inglês', 'guarani'],
  ['No.', 'Ỹhỹ.', 'inglês', 'guarani'],
  ["Che ndajapói.", 'Eu não faço.', 'guarani', 'português brasileiro'],
  ["Ndajapomo'ãi.", 'Eu não farei.', 'guarani', 'português brasileiro'],
]) assert.deepEqual(negationIssues(source, translation,
  { sourceLanguage, targetLanguage }), [], `${source} -> ${translation}`);

for (const [source, translation, sourceLanguage, targetLanguage] of [
  ['I will not do it.', 'Ajapóta.', 'inglês', 'guarani'],
  ['Do not go.', 'Eho.', 'inglês', 'guarani'],
  ["Che ndajapói.", 'Eu faço.', 'guarani', 'português brasileiro'],
  ['I do it.', "Che ndajapói.", 'inglês', 'guarani'],
]) assert.ok(negationIssues(source, translation,
  { sourceLanguage, targetLanguage }).length, `${source} -> ${translation}`);
// Afirmativo guarani com nd/n inicial não vira negação por prefixo.
assert.deepEqual(negationIssues('Your house is beautiful.',
  'Nde róga iporã.', { sourceLanguage: 'inglês', targetLanguage: 'guarani' }), []);

// Extração lixo: página longa em PUA/CID não escapa por ter
// mais de 20 caracteres; OCR pode substituir só essa camada.
const garbage = Array.from({ length: 80 }, (_, i) =>
  String.fromCodePoint(0xE000 + (i % 40))).join(' ');
const cid = Array.from({ length: 30 }, (_, i) => `(cid:${100 + i})`).join(' ');
const good = 'The blue door is open and the village is quiet today.';
const pages = [good, garbage, cid];
assert.deepEqual(extractionGarbagePages(pages).map(x => x.page), [2, 3]);
assert.deepEqual(scannedPageNumbers(pages, [
  { images: [] }, { images: [] }, { images: [] }]), [2, 3]);
assert.ok(wholePageOcrPageNumbers(pages).includes(2));
const merged = mergeOcrPages(pages, [
  { page: 1, text: 'OCR menor', confidence: 90 },
  { page: 2, text: 'Texto lido da imagem da página dois.', confidence: 88 },
]);
assert.equal(merged.pages[0], good, 'camada boa não é trocada por OCR menor');
assert.match(merged.pages[1], /Texto lido da imagem/);
assert.equal(merged.ocrPages.find(x => x.page === 2).replacedGarbage, true);
const diagnosis = diagnosePages(pages);
assert.equal(diagnosis.garbage, 2);
assert.deepEqual(diagnosis.garbagePages, [2, 3]);
assert.ok(diagnosis.warnings.some(x => /extração lixo|ToUnicode|CID/i.test(x)));

// EPUB: metadados obrigatórios de descoberta, sem declarar
// conformidade WCAG que não foi auditada.
const epub = exportEpub({ title: 'Livro', pages: [
  { number: 1, blocks: [{ type: 'heading', text: 'Capítulo' },
    { type: 'paragraph', text: 'Texto.' }],
    images: [{ bytes: new Uint8Array([1, 2, 3]), format: 'png' }] },
  { number: 2, blocks: [{ type: 'paragraph', text: 'Arte.' }],
    images: [{ bytes: new Uint8Array([4, 5, 6]), format: 'jpg' }] },
] }, { language: 'pt-BR' });
const epubText = new TextDecoder().decode(epub);
for (const meta of [
  'schema:accessMode">textual',
  'schema:accessMode">visual',
  'schema:accessibilityFeature">tableOfContents',
  'schema:accessibilityFeature">readingOrder',
  'schema:accessibilityHazard">none',
  'schema:accessibilitySummary',
]) assert.ok(epubText.includes(meta), meta);
assert.ok(!epubText.includes('dcterms:conformsTo'),
  'sem declaração de conformidade não auditada');
assert.match(epubText, /descriç|alternativ/i,
  'resumo declara limite das imagens');

// fsType: parser determinístico de TTF/OTF/TTC.
function fakeFont(fsType) {
  const bytes = new Uint8Array(256);
  const view = new DataView(bytes.buffer);
  bytes.set([0, 1, 0, 0], 0); // TrueType
  view.setUint16(4, 1); // numTables
  bytes.set(new TextEncoder().encode('OS/2'), 12);
  view.setUint32(20, 64); // offset
  view.setUint32(24, 96); // length
  view.setUint16(64, 4); // OS/2 version
  view.setUint16(64 + 8, fsType);
  return bytes;
}
assert.deepEqual(fontEmbeddingPermission(fakeFont(0)),
  { fsType: 0, level: 'installable', subsetAllowed: true,
    embedAllowed: true, reason: 'fsType-installable' });
assert.equal(fontEmbeddingPermission(fakeFont(0x0002)).embedAllowed, false);
assert.equal(fontEmbeddingPermission(fakeFont(0x0004)).embedAllowed, false,
  'preview/print não entra em PDF editável');
assert.equal(fontEmbeddingPermission(fakeFont(0x0008)).embedAllowed, true);
assert.equal(fontEmbeddingPermission(fakeFont(0x0108)).subsetAllowed, false);
assert.equal(fontEmbeddingPermission(fakeFont(0x0208)).embedAllowed, false);
assert.equal(fontEmbeddingPermission(new Uint8Array([1, 2, 3])).level, 'unknown');

// A revisão corrigida não repete as alegações derrubadas.
const reviewUrl = new URL(
  '../../../../../your_files/revisao-bibliografica-tradutor-livro-20261216/revisao-bibliografica-tradutor-livro.md',
  import.meta.url);
if (fs.existsSync(reviewUrl)) {
  const review = fs.readFileSync(reviewUrl, 'utf8');
  assert.match(review, /REC-epub-33-20260113|13\/01\/2026/);
  assert.doesNotMatch(review, /pontuando tradução incompleta/);
  assert.match(review, /NAACL 2025 Student Research Workshop/);
  assert.match(review, /EPUB Accessibility 1\.1/);
  assert.match(review, /18\/03\/2025/);
  assert.match(review, /DECISAO-GUSTAVO:` em branco/);
}

console.log('adversaria-revisao-20261216 ok');
