// LIC-145 — contrato de renderer + benchmark justo (Nemotron 4/6).
// Mesmo DocumentIR (hash) p/ todos, limiar pré-declarado por quem
// chama (número sem fonte não vira regra), memória/calor null =
// NÃO MEDIDO, candidato ausente = NÃO MEDIDO, nunca inventado.
import assert from 'node:assert/strict';
import { normalizeBook, documentManifest } from '../assets/document-ir.js';
import { runRenderer, benchmarkRenderers, inspectSlots }
  from '../assets/renderer-contract.js';

const project = { targetLanguage: 'Guarani', parts: [
  { source: 'Hello.', translation: 'Maitei mundora.\n\nPe oga rokẽ hovy.' },
  { source: 'Door.', translation: 'Ojepe\'a.' } ] };
const ir = normalizeBook(project);
const hashBefore = documentManifest(ir).documentHash;
const viewport = { widthPt: 595, heightPt: 842 };

// Renderer honesto: um slot por capítulo, ids na ordem, sem mutar IR.
const honest = { name: 'layout-atual', paginate: doc =>
  doc.chapters.map((c, i) => ({ pageIndex: i, direction: 'ltr',
    blockIds: c.blocks.map(b => b.id) })) };
const r1 = runRenderer(honest, ir, viewport);
assert.equal(r1.ok, true);
assert.equal(r1.documentHash, hashBefore);
assert.equal(documentManifest(ir).documentHash, hashBefore, 'IR mutado');

// Renderer que perde bloco: barrado nomeando o bloco.
const lossy = { name: 'perde', paginate: doc =>
  [{ pageIndex: 0, direction: 'ltr', blockIds: [doc.chapters[0].blocks[0].id] }] };
const r2 = runRenderer(lossy, ir, viewport);
assert.equal(r2.ok, false);
assert.match(r2.errors.join(' '), /ausente/);

// Renderer que duplica bloco: barrado.
const dup = { name: 'duplica', paginate: doc => {
  const ids = doc.chapters.flatMap(c => c.blocks.map(b => b.id));
  return [{ pageIndex: 0, direction: 'ltr', blockIds: [...ids, ids[0]] }]; } };
assert.equal(runRenderer(dup, ir, viewport).ok, false);

// Renderer que muta o IR: barrado pelo hash.
const mutator = { name: 'muta', paginate: doc => {
  doc.chapters[0].blocks[0].text += ' X';
  return honest.paginate(doc); } };
const ir2 = normalizeBook(project);
assert.equal(runRenderer(mutator, ir2, viewport).ok, false);

// RTL: bloco árabe em slot ltr vira suspeito, nunca aprovado calado.
const rtlIr = normalizeBook({ targetLanguage: 'Árabe', parts: [
  { source: 'x', translation: 'بضع كلمات هنا' }] });
const rtlSlots = [{ pageIndex: 0, direction: 'ltr',
  blockIds: [rtlIr.chapters[0].blocks[0].id] }];
const insp = inspectSlots(rtlIr, rtlSlots);
assert.equal(insp.ok, false);
assert.match(insp.errors.join(' '), /RTL/);
assert.equal(inspectSlots(rtlIr,
  [{ ...rtlSlots[0], direction: 'rtl' }]).ok, true);

// Benchmark: mesmo hash, relógio injetado, limiar de quem chama.
let t = 0;
const bench = benchmarkRenderers({ ir, viewport,
  renderers: [honest, { name: 'paged-js', paginate: null }],
  thresholds: { maxSlowdownRatio: 1.15 },
  now: () => (t += 10) });
assert.equal(bench.documentHash, hashBefore);
assert.equal(bench.results[0].status, 'MEDIDO');
assert.equal(bench.results[0].memoryBytes, null, 'memória inventada');
assert.equal(bench.results[0].heat, null, 'calor inventado');
assert.equal(bench.results[1].status, 'NAO_MEDIDO',
  'candidato ausente virou número');
assert.equal(bench.winner, null, 'vencedor sem candidato medido');

console.log('renderer-contract-145: ok');
