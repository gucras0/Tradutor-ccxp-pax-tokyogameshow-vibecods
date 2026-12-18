// SWARM-GROK-06 (parte 6 de 8 do circuito): bytes de toda saída
// amarrados ao carimbo da geração, resíduo inglês também com origem
// não-inglesa, Markdown entrega o ZIP prometido e rótulo tupi honesto.
import assert from 'node:assert/strict';
import { createZip } from '../assets/zip.js';
const PK_REAL = createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'},{name:'p001.jpg',data:new Uint8Array([0xff,0xd8,0xff,0xd9])}]);
import { deliveredExportReady, gateParts, stampDeliveredArtifacts }
  from '../assets/gate.js';
import { translationQualityGate } from '../assets/translation-quality-gate.js';
import { EXPORT_FORMATS, exportDocument } from '../assets/exportar.js';
import { LANGUAGES } from '../assets/idioma.js';

const epub = PK_REAL;
const project = {
  parts: [{ source: 'こんにちは世界。', translation: 'Olá, mundo.' }],
  targetLanguage: 'português brasileiro', sourceLanguage: 'japonês',
  verifyFix: { ok: true }, completion: { complete: true },
};
project.gateRecords = gateParts(project.parts,
  { targetLanguage: project.targetLanguage,
    sourceLanguage: project.sourceLanguage });

// Sem carimbo da geração, EPUB não herda Pronto.
assert.equal(deliveredExportReady(project,
  [{ name: 'livro.epub', data: epub }], ['epub']), false,
  'EPUB sem carimbo de geração não é Pronto');
// Carimbado na geração: Pronto; byte trocado depois: não.
stampDeliveredArtifacts(project, [{ name: 'livro.epub', data: epub }]);
assert.equal(deliveredExportReady(project,
  [{ name: 'livro.epub', data: epub }], ['epub']), true,
  'EPUB carimbado e íntegro pode dizer Pronto');
const swapped = Uint8Array.from(epub); swapped[swapped.length - 1] ^= 1;
assert.equal(deliveredExportReady(project,
  [{ name: 'livro.epub', data: swapped }], ['epub']), false,
  'EPUB trocado depois do carimbo não herda Pronto');
assert.equal(deliveredExportReady(project,
  [{ name: 'outro.epub', data: epub }], ['epub']), false,
  'nome diferente do carimbo não herda Pronto');

// Origem japonês, destino português: resíduo inglês reprova.
const mixed = translationQualityGate({
  source: '彼は青いドアを開けて家に入った。',
  translation: 'Ele abriu the door and entrou na house azul.',
  sourceLanguage: 'ja', targetLanguage: 'pt',
});
assert.equal(mixed.ok, false, 'resíduo inglês com origem ja reprova');
assert.equal(mixed.reason, 'mixed-language');
// Português limpo com origem ja continua aprovado.
const clean = translationQualityGate({
  source: '彼は青いドアを開けて家に入った。',
  translation: 'Ele abriu a porta azul e entrou na casa silenciosa.',
  sourceLanguage: 'ja', targetLanguage: 'pt',
});
assert.equal(clean.ok, true, 'português limpo com origem ja aprova');

// Markdown: catálogo promete ZIP, arquivo entregue é ZIP.
const meta = EXPORT_FORMATS.find(f => f.id === 'markdown');
assert.equal(meta.ext, 'zip');
const doc = { title: 'Livro', pages: [{ number: 1, blocks: [
  { type: 'heading', level: 1, text: 'Capítulo 1' },
  { type: 'paragraph', text: 'Texto traduzido do capítulo.' }] }],
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  verifyFix: { ok: true }, totalParts: 1 };
const md = exportDocument(doc, 'markdown');
assert.ok(md.name.endsWith('.zip'), 'markdown sai .zip: ' + md.name);
assert.equal(md.mime, 'application/zip');
assert.deepEqual([...md.data.slice(0, 2)], [80, 75], 'bytes são ZIP (PK)');
assert.ok(new TextDecoder('latin1').decode(md.data).includes('.md'),
  'ZIP contém arquivo .md');

// Rótulo tupi não é a frase do guarani.
const gn = LANGUAGES.find(l => l.code === 'gn');
const tup = LANGUAGES.find(l => l.code === 'tup');
assert.notEqual(tup.label, gn.label, 'rótulo tupi difere do guarani');
assert.equal(tup.label, tup.name);
console.log('grok06-saidas-qualidade-380 OK');
