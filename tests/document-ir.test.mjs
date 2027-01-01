// DocumentIR + Book Validator + canário estrutural (14/12/2026).
// Fronteira de depuração: project.parts -> normalizeBook -> IR ->
// validateDocument. Erro antes do IR != erro de layout.
import assert from 'node:assert/strict';
import { normalizeBook, validateDocument, documentManifest,
  assertDocumentValid } from '../assets/document-ir.js';

const project = {
  pdfName: 'canario.pdf', targetLanguage: 'português brasileiro',
  pages: ['Chapter 1\nHello world.', 'Chapter 2\nThe blue door.'],
  parts: [
    { source: 'Chapter 1\nHello world.', translation: '# Capítulo 1\n\nOlá mundo. A porta azul está aberta — ẽ, ç, ã.', start: 1, end: 1 },
    { source: 'Chapter 2\nThe blue door.', translation: '# Capítulo 2\n\n- item um\n- item dois\n\nFim do livro.', start: 2, end: 2 },
  ],
};
const ir = normalizeBook(project);
assert.equal(ir.type, 'book');
assert.equal(ir.version, 1);
assert.equal(ir.metadata.title, 'Livro traduzido');
assert.ok(!JSON.stringify(ir.metadata).includes('canario.pdf'),
  'nome de arquivo da pessoa nao vira titulo/metadado');
assert.equal(ir.chapters.length, 2, 'um capítulo por parte');
assert.equal(ir.chapters[0].id, 'chapter-001');
assert.equal(ir.chapters[1].id, 'chapter-002');
assert.equal(ir.chapters[0].title, 'Capítulo 1');
const ids = ir.chapters.flatMap(c => c.blocks.map(b => b.id));
assert.equal(new Set(ids).size, ids.length, 'IDs de bloco únicos');
assert.ok(ids.every(id => /^chapter-\d{3}-block-\d{3}$/.test(id)), 'IDs estáveis: ' + ids);
assert.ok(ir.chapters[0].blocks.some(b => b.type === 'heading'));
assert.ok(ir.chapters[1].blocks.some(b => b.type === 'list'));
assert.ok(ir.chapters.flatMap(c => c.blocks).some(b => /ẽ/.test(b.text)), 'Unicode preservado no IR');
// Determinístico/idempotente: normalizar de novo = mesmo IR e hash.
const ir2 = normalizeBook(project);
assert.deepEqual(ir2, ir, 'normalizeBook determinístico');
const man = documentManifest(ir);
assert.equal(man.chapters, 2);
assert.ok(man.blocks >= 4 && man.characters > 0);
assert.match(man.documentHash, /^[0-9a-f]{8}$/);
assert.equal(documentManifest(ir2).documentHash, man.documentHash, 'hash estável');
assert.notEqual(documentManifest(normalizeBook({
  ...project, parts: [{ ...project.parts[0], translation: 'Outro texto.' }]
})).documentHash, man.documentHash, 'hash muda com conteúdo');

const ok = validateDocument(ir);
assert.equal(ok.ok, true, JSON.stringify(ok.errors));
assert.deepEqual(ok.errors, []);

// Validator barra lixo e perda, nomeando o bloco.
for (const [nome, mut] of [
  ['undefined', d => { d.chapters[0].blocks[1].text = 'undefined'; }],
  ['object', d => { d.chapters[0].blocks[1].text = '[object Object]'; }],
  ['sem id', d => { delete d.chapters[0].blocks[0].id; }],
  ['id duplicado', d => { d.chapters[1].blocks[0].id = d.chapters[0].blocks[0].id; }],
  ['capítulo vazio', d => { d.chapters[1].blocks = []; }],
  ['sem capítulos', d => { d.chapters = []; }],
]) {
  const bad = structuredClone(ir); mut(bad);
  const v = validateDocument(bad);
  assert.equal(v.ok, false, nome + ' barra');
  assert.ok(v.errors.length >= 1, nome + ' nomeia erro');
  assert.throws(() => assertDocumentValid(bad), /DocumentIR inválido/, nome);
}
// Parte com fonte e tradução vazia não vira capítulo silencioso.
const vazio = normalizeBook({ pdfName: 'x.pdf', pages: ['Hello.'],
  parts: [{ source: 'Hello.', translation: '', start: 1, end: 1 }] });
assert.equal(validateDocument(vazio).ok, false, 'tradução vazia barra no IR');
// Sem partes, usa páginas traduzidas quando existirem (projeto antigo).
const antigo = normalizeBook({ pdfName: 'a.pdf', pages: ['Um.', 'Dois.'], parts: [] });
assert.equal(antigo.chapters.length, 2);
console.log('document-ir ok chapters=' + man.chapters + ' blocks=' + man.blocks +
  ' hash=' + man.documentHash);
