// Escapes Qwen E1–E5 (17/12/2026, auditoria v1.1.363): produtor
// do miolo, IR da capa persistido, fingerprint obrigatório,
// evidência nomeada à pessoa e menores (blankConfirmed nu,
// tradução sem texto, artPreserved fixo, catch silencioso).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildCoverEditorialIR, validateCoverEditorial,
  validateInteriorPages, buildEditorialManifest,
  editorialManifestFromProject, interiorPagesFromMeasurements,
  registrarEvidenciaEditorial,
} from '../assets/editorial-g123.js';

const pagina = { page: 1, width: 595, height: 842,
  originalWidth: 595, originalHeight: 842, chars: 120,
  unicodeOk: true, boxes: [], artRects: [] };

// E5: branco confirmado é registro {por, quando}, nunca booleano nu.
assert.equal(validateInteriorPages(
  [{ ...pagina, chars: 0, blankConfirmed: true }]).ok, false,
  'blankConfirmed:true nu não prova página em branco');
assert.equal(validateInteriorPages([{ ...pagina, chars: 0,
  blankConfirmed: { por: 'olho-canvas', quando: '2026-12-17' } }]).ok,
  true, 'branco com registro nomeado passa');

// E5: tradução sem texto medido não passa na capa.
const semFonte = buildCoverEditorialIR({ width: 959, height: 1400,
  art: { preserved: true }, blocks: [
    { role: 'titulo', confidence: 0.9, text: '', translation: 'Título inventado',
      x: 90, y: 60, w: 780, h: 150 }] });
assert.equal(validateCoverEditorial(semFonte).ok, false);
assert.match(validateCoverEditorial(semFonte).errors.join(' '),
  /tradução sem texto medido/);

// E3: fingerprint ausente nunca vira PROVADO, mesmo com registro
// nomeado completo e código ok.
const capaOk = buildCoverEditorialIR({ width: 959, height: 1400,
  art: { preserved: true }, blocks: [
    { role: 'titulo', confidence: 0.9, text: '週刊少年', translation: 'Shonen Semanal',
      x: 90, y: 60, w: 780, h: 150 }] });
const registro = { por: 'Gustavo', quando: '2026-12-17',
  fingerprint: '123:abc' };
const semFingerprint = buildEditorialManifest({
  cover: { ir: capaOk, visualChecked: registro, inPdf: registro },
  interior: { pages: [pagina], expectedPages: 1,
    visualChecked: registro },
  pdf: { bytes: 123, pages: 1, reopenedPages: 1, ready: true },
  outsider: { approved: registro } });
assert.equal(semFingerprint.editorialReady, false,
  'sem fingerprint do PDF nada é PROVADO');
for (const stage of Object.values(semFingerprint.stages))
  assert.equal(stage.status, 'NAO_PROVADO');
assert.match(JSON.stringify(semFingerprint.stages), /fingerprint/);

// E1: produtor puro do miolo a partir das medições que a
// reabertura do gate já faz (tamanho físico, chars por página,
// branco medido pelo olho canvas, Unicode conferido).
const produzidas = interiorPagesFromMeasurements({
  sizes: [{ width: 595, height: 842 }, { width: 595, height: 842 }],
  originalSizes: [{ width: 595, height: 842 },
    { width: 595, height: 842 }],
  pageChars: [400, 0], blankPages: [2], unicodeOk: true,
  quando: '2026-12-17T18:00:00Z' });
assert.equal(produzidas.length, 2);
assert.equal(produzidas[0].chars, 400);
assert.deepEqual(produzidas[1].blankConfirmed,
  { por: 'olho-canvas', quando: '2026-12-17T18:00:00Z' });
const miolo = validateInteriorPages(produzidas, { expectedPages: 2 });
assert.equal(miolo.ok, true, miolo.reasons.join('; '));
assert.equal(miolo.measured, 2);
// Sem medição de branco, página sem chars continua não provada.
const semBranco = interiorPagesFromMeasurements({
  sizes: [{ width: 595, height: 842 }],
  originalSizes: [{ width: 595, height: 842 }],
  pageChars: [0], blankPages: [], unicodeOk: true });
assert.equal(validateInteriorPages(semBranco,
  { expectedPages: 1 }).ok, false);

// E4: registrador de evidência amarra ao fingerprint entregue e
// recusa sem ele; manifesto recalculado reconhece o registro.
const projeto = { coverEditorial: capaOk, interiorPages: [pagina],
  pdfReal: { bytes: 123, physicalPages: 1, reopenedPages: 1,
    fingerprint: '123:abc' } };
assert.throws(() => registrarEvidenciaEditorial(
  { pdfReal: {} }, 'capa-visual', { por: 'Gustavo' }), /fingerprint/);
for (const tipo of ['capa-visual', 'capa-pdf', 'miolo-visual',
  'outsider'])
  registrarEvidenciaEditorial(projeto, tipo,
    { por: 'Gustavo', quando: '2026-12-17' });
assert.equal(projeto.coverVisualEvidence.fingerprint, '123:abc');
assert.equal(projeto.outsiderEvidence.por, 'Gustavo');
const manifesto = editorialManifestFromProject(projeto,
  { pdfReady: true });
assert.equal(manifesto.editorialReady, true,
  JSON.stringify(manifesto.stages));

// E2/E4 fiação no caminho real (comportamental onde dá; o resto
// é presença nomeada no caminho, não regex de import solto):
const manga = readFileSync(new URL('../assets/manga.js',
  import.meta.url), 'utf8');
assert.match(manga, /coverEditorialIR:\s*stats\.coverEditorialIR/,
  'makeManga devolve o IR da capa, não só o resumo');
assert.match(manga, /coverEditorialError/,
  'erro do produtor da capa é nomeado, não catch silencioso');
assert.doesNotMatch(manga, /artPreserved:\s*true/,
  'artPreserved não é declaração fixa: é medição fora da máscara');
const api = readFileSync(new URL('../assets/api.js',
  import.meta.url), 'utf8');
assert.match(api, /project\.interiorPages\s*=\s*interiorPagesFromMeasurements/,
  'exportPdfBook produz as páginas reais do miolo na reabertura');
assert.match(api, /registrarEvidenciaEditorial/,
  'registrador exportado pela API');
const basico = readFileSync(new URL('../assets/basico.js',
  import.meta.url), 'utf8');
assert.match(basico, /coverEditorialIR/,
  'fila do mangá carrega o IR da capa até a saída');
assert.match(basico, /editorial-ui\.js/,
  'tela carrega a prova editorial preguiçosa');
const editorialUi = readFileSync(new URL('../assets/editorial-ui.js',
  import.meta.url), 'utf8');
assert.match(editorialUi, /registrarEvidenciaEditorial/);
assert.match(editorialUi, /Registrar inspeção da capa/,
  'pessoa tem como registrar a inspeção na tela');
console.log('qwen-e1-e5-miolo-evidencia-365 ok');
