// Nemotron fila 2/6 (14/12/2026): checkpoint, retomada e
// idempotência — testes baratos locais, sem fichinha e sem campo.
// Não prova aparelho, interrupção real nem G0.
import assert from 'node:assert/strict';
import { mergeCheckpointRecords, resumeStateDecision,
  completenessDecision } from '../assets/ocr-rota.js';
import { identifiedJobKey } from '../assets/basico.js';
import { normalizeBook, documentManifest } from '../assets/document-ir.js';

const p1 = 'Maitei mundo. <!-- página 1 -->';
const p2 = 'Pe oga rokẽ hovy ojepe\'a. <!-- página 2 -->';

// 1) Aba antiga/menor não sobrescreve checkpoint maior nem apaga
// pendente/suspeita do maior.
const maior = { jobKey: 'livro|guarani', parts: [p1, p2],
  pendingRepair: [2], suspectParts: [1], totalParts: 2,
  totalPages: 2, readyParts: 2, readyPages: 2 };
const menor = { jobKey: 'livro|guarani', parts: [p1],
  pendingRepair: [], suspectParts: [], totalParts: 2,
  totalPages: 2, readyParts: 1, readyPages: 1 };
const fundido = mergeCheckpointRecords(maior, menor);
assert.equal(fundido.readyParts, 2, 'menor não regride readyParts');
assert.deepEqual(fundido.parts, [p1, p2], 'menor não perde parte');
assert.deepEqual(fundido.pendingRepair, [2], 'pendente do maior fica');
assert.deepEqual(fundido.suspectParts, [1], 'suspeita do maior fica');

// 2) Duas abas complementares: união sem duplicar nem perder.
const abaA = { jobKey: 'j', parts: [p1, ''], totalParts: 2,
  readyParts: 1, pendingRepair: [], suspectParts: [] };
const abaB = { jobKey: 'j', parts: ['', p2], totalParts: 2,
  readyParts: 1, pendingRepair: [], suspectParts: [] };
assert.deepEqual(mergeCheckpointRecords(abaA, abaB).parts, [p1, p2],
  'abas complementares unem as partes');

// 3) Interromper no meio: retomada conta pronta e falta só a outra;
// Retomar só o que falta, parte confirmada não entra de novo.
const plano = resumeStateDecision({ saved: [p1, ''], totalParts: 2,
  totalPages: 2 });
assert.equal(plano.prontas, 1);
assert.equal(plano.faltam, 1);
const decisao = completenessDecision({ saved: [p1, ''], totalParts: 2 });
assert.deepEqual(decisao.retomar, [2], 'Retomar só a parte que falta');
assert.equal(decisao.complete, false);

// 4) Identidade: mesmo nome/tamanho/língua com conteúdo diferente
// não funde checkpoint; mesmo conteúdo mantém a mesma chave.
const arquivo = { name: 'livro.pdf', size: 12345 };
const idA = 'a'.repeat(32), idB = 'b'.repeat(32);
assert.notEqual(identifiedJobKey(arquivo, 'guarani', idA),
  identifiedJobKey(arquivo, 'guarani', idB),
  'conteúdo diferente, checkpoint diferente');
assert.equal(identifiedJobKey(arquivo, 'guarani', idA),
  identifiedJobKey(arquivo, 'guarani', idA), 'mesma identidade, mesma chave');

// 5) Idempotência do documento: mesmo projeto, mesmo manifest/hash;
// conteúdo mudado muda o hash (identidade do documento muda).
const projeto = { targetLanguage: 'guarani', parts: [
  { source: 'Hello world.', translation: p1, start: 1, end: 1 },
  { source: 'The blue door is open.', translation: p2, start: 2, end: 2 }] };
const m1 = documentManifest(normalizeBook(projeto));
const m2 = documentManifest(normalizeBook(projeto));
assert.deepEqual(m1, m2, 'exportar o documento duas vezes é equivalente');
const mudado = { ...projeto, parts: [projeto.parts[0],
  { ...projeto.parts[1], translation: 'Texto diferente. <!-- página 2 -->' }] };
assert.notEqual(documentManifest(normalizeBook(mudado)).documentHash,
  m1.documentHash, 'conteúdo mudado muda o hash');

// 6) Retomada equivalente à direta no documento: partes hidratadas
// do guardado produzem o mesmo manifest que a execução direta.
const retomado = { targetLanguage: 'guarani', parts: [p1, p2].map((t, i) => ({
  source: projeto.parts[i].source, translation: t, start: i + 1, end: i + 1 })) };
assert.deepEqual(documentManifest(normalizeBook(retomado)), m1,
  'retomada e direta convergem no documento');

console.log('nemotron2-checkpoint: ok');
