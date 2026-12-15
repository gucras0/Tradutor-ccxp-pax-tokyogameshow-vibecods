import assert from 'node:assert/strict';
import { antonymIssues } from '../assets/api.js';
import { consolidateAudit } from '../assets/basico.js';
import { gateParts } from '../assets/gate.js';

// LIC-210: antônimo negado não é inversão. "not open" -> fechada
// está certo; "não fechada" -> aberta está certo. Acusar aqui
// gasta reparo à toa e pode empurrar a tradução para o erro.
assert.equal(antonymIssues('The door is not open.', 'A porta está fechada.').length, 0,
  'not open -> fechada não acusa');
assert.equal(antonymIssues('A porta não está fechada.', 'The door is open.').length, 0,
  'não fechada -> aberta não acusa');
assert.equal(antonymIssues('The door is never closed.', 'A porta está sempre aberta.').length, 0);
// Inversão de verdade segue acusando.
assert.ok(antonymIssues('The door is open.', 'A porta está fechada.').length >= 1);
assert.ok(antonymIssues('The door is not closed.', 'A porta está fechada.').length >= 1,
  'not closed -> fechada é inversão');
// "mas" português (porém) não é "más" espanhol (mais).
assert.equal(antonymIssues('Ele veio, mas ficou menos tempo.', 'He came, but stayed less time.').length, 0,
  'mas=porém não vira polo mais');

// F6: auditoria nomeia os estágios buraco, não só a contagem
// (campo v1.1.267: evidenceIndexHoles=3 sem dizer quais).
const project = { targetLanguage: 'guarani', sourceLanguage: 'inglês',
  verifyFix: { ok: true }, suspectParts: [], pendingRepair: [],
  metrics: { attempted: 1, firstPassOk: 1, repairCalls: 0, wallMs: 5,
    parts: 1, criticalParts: 0, narrativeParts: 1, noteTerms: [],
    keyStats: [{ provider: 'gemini', calls: 1 }] },
  parts: [{ source: 'Hello world. The blue door is open.',
    translation: "Maitei mundora. Pe rokẽ hovy ojepe'a.",
    origin: 'mt', start: 1, end: 1 }] };
project.gateRecords = gateParts(project.parts, { targetLanguage: 'guarani' });
const audit = consolidateAudit([project]);
assert.ok(Array.isArray(audit.metrics.evidenceHoleStages),
  'auditoria nomeia estágios buraco');
assert.ok(audit.metrics.evidenceHoleStages.includes('usage'));
assert.ok(audit.metrics.evidenceHoleStages.includes('exportacao'));
assert.equal(audit.metrics.evidenceHoleStages.length,
  audit.metrics.evidenceIndexHoles, 'nomes batem com a contagem');
console.log('pode-fazer3-210 ok');

// Hash velho não amarra texto novo (mesma regra LIC-181/186):
// texto presente manda, hash recalcula; guardado só sem texto.
import { buildEvidence } from '../assets/evidence.js';
const evNovo = buildEvidence({ source: 'Texto novo aqui.', translation: 'Tradução nova.',
  sourceHash: 'fnv1a-velho000', translationHash: 'fnv1a-velho111',
  engine: 'gemini', targetLanguage: 'guarani' });
assert.notEqual(evNovo.sourceHash, 'fnv1a-velho000');
assert.notEqual(evNovo.translationHash, 'fnv1a-velho111');
const evSemTexto = buildEvidence({ sourceHash: 'fnv1a-guardado',
  engine: 'gemini', targetLanguage: 'guarani' });
assert.equal(evSemTexto.sourceHash, 'fnv1a-guardado');
console.log('hash-210 ok');

// Olho canvas: colisão não medida não vira zero medido.
import { inspectPdfPixels } from '../assets/api.js';
const olho = await inspectPdfPixels(new Uint8Array([1]), [true],
  { inspectPage: async () => ({ inkRatio: 0.1, edgeInkRatio: 0 }) });
assert.equal(olho.artCollision, 'nao-medido');
assert.deepEqual(olho.artCollisionPages, []);

// Manifesto: origem + tipo do hash, aditivo sem mudar documentHash.
import { documentManifest } from '../assets/document-ir.js';
const man = documentManifest({ language: 'guarani', chapters: [
  { id: 'c1', sourceCharacters: 35, blocks: [
    { id: 'b1', type: 'paragraph', text: 'Maitei.' }] }] });
assert.equal(man.sourceCharacters, 35);
assert.equal(man.language, 'guarani');
assert.match(man.hashKind, /fnv1a/);
assert.equal(man.schemaVersion, 1);

// OPFS: metadados aditivos, compatível com {savedAt,parts}.
import { opfsCheckpoint } from '../assets/basico.js';
let gravado = '';
const fakeNav = { storage: { getDirectory: async () => ({
  getFileHandle: async () => ({ createWritable: async () => ({
    write: async s => { gravado = s; }, close: async () => {} }) }) }) } };
assert.equal(await opfsCheckpoint(['a', ''], fakeNav,
  { targetLanguage: 'guarani' }), true);
const opfs = JSON.parse(gravado);
assert.equal(opfs.schemaVersion, 1);
assert.equal(opfs.targetLanguage, 'guarani');
assert.equal(opfs.partsCount, 2);
assert.deepEqual(opfs.parts, ['a', '']);
console.log('tudo-210 ok');
