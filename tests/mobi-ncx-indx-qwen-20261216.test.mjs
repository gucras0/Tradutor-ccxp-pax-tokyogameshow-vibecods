// Qwen 16/12/2026: MOBI tinha sumário visível/filepos, mas NCX
// nativo nenhum (campo 0xF4 = 0xFFFFFFFF) — Kindle não navegava
// por capítulo. Este teste decodifica o INDX/CNCX gerado de
// forma independente: meta TAGX, entradas, rótulos e offsets
// têm que bater com o HTML descomprimido. Kindle real continua
// NÃO PROVADO; aqui é estrutura.
import assert from 'node:assert/strict';
import { createDocument, parseMarkdownBlocks } from '../assets/layout.js';
import { exportMobi } from '../assets/exportar.js';

const doc = createDocument({ kind: 'livro', title: 'Livro NCX', pages: [
  { width: 486, height: 747, number: 1, columns: 1, images: [],
    blocks: parseMarkdownBlocks('# Ñemombe’u peteĩ\n\nChe ndajapói.') },
  { width: 486, height: 747, number: 2, columns: 1, images: [],
    blocks: parseMarkdownBlocks('# Capítulo Dois\n\nA porta azul está aberta.') },
  { width: 486, height: 747, number: 3, columns: 1, images: [],
    blocks: parseMarkdownBlocks('Sem título nesta página, só corpo.') },
]});
const mobi = exportMobi(doc, { language: 'guarani' });
const mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
const n = mv.getUint16(76);
const offsets = Array.from({ length: n }, (_, i) => mv.getUint32(78 + i * 8));
const record = i => mobi.subarray(offsets[i], offsets[i + 1] ?? mobi.length);
const ascii = (bytes, o, l) =>
  new TextDecoder('latin1').decode(bytes.subarray(o, o + l));
const rv = new DataView(mobi.buffer, mobi.byteOffset + offsets[0],
  offsets[1] - offsets[0]);
const textLen = rv.getUint32(4), nText = rv.getUint16(8);
const ncxIndex = rv.getUint32(0xF4);
assert.notEqual(ncxIndex, 0xFFFFFFFF, 'NCX declarado no cabeçalho MOBI');
assert.equal(ncxIndex, nText + 1, 'NCX logo após o texto (sem imagens)');

// Meta INDX: tipo 0, TAGX plano tags 1-4, total e CNCX contados.
const meta = record(ncxIndex);
const dv = new DataView(meta.buffer, meta.byteOffset, meta.byteLength);
assert.equal(ascii(meta, 0, 4), 'INDX');
assert.equal(dv.getUint32(4), 0xC0, 'headerLength INDX');
assert.equal(dv.getUint32(12), 0, 'meta é tipo 0');
assert.equal(dv.getUint32(28), 65001, 'UTF-8 no INDX');
assert.equal(dv.getUint32(36), 2, 'total de entradas = 2 capítulos');
const cncxCount = dv.getUint32(52);
assert.equal(cncxCount, 1, 'um registro CNCX');
const tagxOff = dv.getUint32(180);
assert.equal(ascii(meta, tagxOff, 4), 'TAGX');
assert.deepEqual([...meta.subarray(tagxOff + 8, tagxOff + 32)],
  [0, 0, 0, 1, 1, 1, 1, 0, 2, 1, 2, 0, 3, 1, 4, 0, 4, 1, 8, 0, 0, 0, 0, 1],
  'TAGX chapter: controle 1, tags 1/2/3/4 máscaras 1/2/4/8, fim');
const metaIdxtOff = dv.getUint32(20), metaIdxtCount = dv.getUint32(24);
assert.equal(ascii(meta, metaIdxtOff, 4), 'IDXT');
assert.equal(metaIdxtCount, 1, 'um registro de entradas resumido');
const summaryOff = dv.getUint16(metaIdxtOff + 4);
assert.equal(meta[summaryOff], 4, 'chave do resumo tem 4 bytes');
assert.equal(ascii(meta, summaryOff + 1, 4), '0001', 'última chave');
assert.equal(dv.getUint16(summaryOff + 5), 2, 'contagem acumulada');

// Entradas: chave, controle 0x0F, vwi offset/comprimento/rótulo/0.
const readVwi = (bytes, pos) => {
  let value = 0;
  for (;;) {
    const b = bytes[pos++];
    value = (value << 7) | (b & 0x7F);
    if (b & 0x80) return [value, pos];
  }
};
const data = record(ncxIndex + 1);
const dd = new DataView(data.buffer, data.byteOffset, data.byteLength);
assert.equal(ascii(data, 0, 4), 'INDX');
assert.equal(dd.getUint32(12), 1, 'entradas são tipo 1');
const idxtOff = dd.getUint32(20), idxtCount = dd.getUint32(24);
assert.equal(ascii(data, idxtOff, 4), 'IDXT');
assert.equal(idxtCount, 2);
const cncx = record(ncxIndex + 2);
const entries = [];
for (let i = 0; i < idxtCount; i++) {
  let pos = dd.getUint16(idxtOff + 4 + i * 2);
  const keyLen = data[pos++];
  const key = ascii(data, pos, keyLen); pos += keyLen;
  assert.equal(data[pos++], 0x0F, 'controle chapter 0x0F');
  let offset, length, labelOff, depth;
  [offset, pos] = readVwi(data, pos);
  [length, pos] = readVwi(data, pos);
  [labelOff, pos] = readVwi(data, pos);
  [depth, pos] = readVwi(data, pos);
  const cncxRec = Math.floor(labelOff / 0x10000);
  assert.equal(cncxRec, 0, 'rótulo no primeiro CNCX');
  let [labelLen, labelPos] = readVwi(cncx, labelOff % 0x10000);
  const label = new TextDecoder().decode(
    cncx.subarray(labelPos, labelPos + labelLen));
  entries.push({ key, offset, length, depth, label });
}
assert.deepEqual(entries.map(e => e.key), ['0000', '0001']);
assert.deepEqual(entries.map(e => e.label),
  ['Ñemombe’u peteĩ', 'Capítulo Dois'],
  'rótulo guarani UTF-8 íntegro no CNCX');
assert.ok(entries.every(e => e.depth === 0), 'índice plano, profundidade 0');
assert.ok(entries[0].offset < entries[1].offset, 'offsets crescem');
assert.equal(entries[0].offset + entries[0].length, entries[1].offset,
  'comprimento fecha no próximo capítulo');
assert.equal(entries[1].offset + entries[1].length, textLen,
  'último capítulo fecha no fim do HTML');

// Offset aponta para a âncora do capítulo no HTML descomprimido.
function palmdocDecompress(rec) {
  const overlap = rec[rec.length - 1];
  const bytes = rec.subarray(0, rec.length - 1 - overlap), out = [];
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i++];
    if (b >= 1 && b <= 8) { for (let j = 0; j < b; j++) out.push(bytes[i++]); }
    else if (b < 0x80) out.push(b);
    else if (b < 0xC0) {
      const v = ((b & 0x3F) << 8) | bytes[i++], dist = v >> 3, len = (v & 7) + 3;
      for (let j = 0; j < len; j++) out.push(out[out.length - dist]);
    } else out.push(0x20, b ^ 0x80);
  }
  return new Uint8Array(out);
}
const htmlBytes = Buffer.concat(Array.from({ length: nText },
  (_, i) => palmdocDecompress(record(i + 1))));
assert.equal(htmlBytes.length, textLen);
for (const [i, entry] of entries.entries())
  assert.equal(ascii(htmlBytes, entry.offset, 16),
    `<a name="cap-${i + 1}"></a>`.slice(0, 16),
    'offset NCX cai na âncora do capítulo ' + (i + 1));

// FLIS/FCIS/EOF continuam depois do índice, apontados certos.
const flisRec = rv.getUint32(0xD0), fcisRec = rv.getUint32(0xC8);
assert.equal(flisRec, ncxIndex + 3, 'FLIS depois de meta+entradas+CNCX');
assert.equal(ascii(record(flisRec), 0, 4), 'FLIS');
assert.equal(ascii(record(fcisRec), 0, 4), 'FCIS');
assert.equal(rv.getUint16(0xC2), ncxIndex + 2, 'lastContent = último CNCX');
assert.deepEqual([...record(n - 1)], [0xE9, 0x8E, 0x0D, 0x0A], 'EOF');

// Sem capítulo e sem página: nenhum NCX inventado.
const vazio = exportMobi(createDocument(
  { kind: 'livro', title: 'Vazio', pages: [] }));
const vv = new DataView(vazio.buffer, vazio.byteOffset, vazio.byteLength);
const voff = Array.from({ length: vv.getUint16(76) },
  (_, i) => vv.getUint32(78 + i * 8));
const vrv = new DataView(vazio.buffer, vazio.byteOffset + voff[0],
  voff[1] - voff[0]);
assert.equal(vrv.getUint32(0xF4), 0xFFFFFFFF, 'sem entrada, sem NCX');

console.log('mobi-ncx-indx-qwen-20261216 ok');
