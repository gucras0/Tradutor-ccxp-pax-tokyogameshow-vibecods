// LIC-117: fechamento do gate local (14/12/2026). verifyFix falso
// barra, parte não avaliada barra, preflight com erro barra;
// diagnóstico (só diagramar) é caminho separado e marcado, nunca
// entrega disfarçada. Aviso de preflight não barra.
import assert from 'node:assert/strict';
import { completeByVerdict, exportDecision, assertProjectExportAllowed } from '../assets/gate.js';
import { exportDocument } from '../assets/exportar.js';

const okRecords = [{ index: 1, verdict: 'ACEITA', reasons: [] }];
const preErro = { ok: false, summary: { errors: 1, warnings: 0 },
  checks: [{ id: 'overflow', level: 'erro', message: 'linhas cortadas' }] };
const preAviso = { ok: true, summary: { errors: 0, warnings: 1 },
  checks: [{ id: 'tofu', level: 'aviso', message: 'fonte unicode' }] };

// verifyFix.ok === false barra mesmo com veredito aceito
assert.equal(exportDecision(okRecords, { verifyFix: { ok: false } }).allowed, false);
assert.equal(exportDecision(okRecords, { verifyFix: { ok: false } }).code, 'VERIFY_FIX');
assert.equal(completeByVerdict(okRecords, { verifyFix: { ok: false } }).complete, false);
assert.throws(() => assertProjectExportAllowed(
  { gateRecords: okRecords, verifyFix: { ok: false,
    issues: ['Parte 1: Falta marcador de página.'] } }), /verifyFix|conferência/i);
assert.throws(() => assertProjectExportAllowed({ verifyFix: { ok: false } }), /verifyFix|conferência/i);
assert.equal(exportDecision(okRecords, { verifyFix: { ok: true } }).allowed, true);
// Aviso "conferir" sozinho não tranca o livro; crítico/faltante barra
assert.equal(exportDecision(okRecords, { verifyFix: { ok: false,
  issues: ['Parte 1: Nome próprio/sigla do original sumiu: Knight — conferir.'],
  missingParts: [], pendingRepair: [] } }).allowed, true);
assert.equal(exportDecision(okRecords, { verifyFix: { ok: false,
  issues: ['Parte 1: Falta marcador de página.'],
  missingParts: [], pendingRepair: [] } }).allowed, false);
assert.equal(exportDecision(okRecords, { verifyFix: { ok: false,
  issues: [], missingParts: [1], pendingRepair: [] } }).allowed, false);

// parte não avaliada barra: veredito desconhecido e registro faltando
const semVeredito = [{ index: 1, verdict: 'NAO_AVALIADA', reasons: [] }];
assert.deepEqual(completeByVerdict(semVeredito).naoAvaliadas, [1]);
assert.equal(completeByVerdict(semVeredito).complete, false);
assert.equal(exportDecision(semVeredito).code, 'NAO_AVALIADA');
assert.deepEqual(completeByVerdict(okRecords, { totalParts: 2 }).naoAvaliadas, [2]);
assert.throws(() => assertProjectExportAllowed(
  { parts: [{}, {}], gateRecords: okRecords }), /não avaliada|VERIFY_NOT_RUN/i); // LIC-181 reavalia texto atual; sem verifyFix barra igual
// LIC-144: sem gateRecords, gate avalia as partes na hora (0 chamadas)
assert.equal(assertProjectExportAllowed(
  { parts: [{ source: 'Hello world.', translation: 'Maitei mundora.' }],
    verifyFix: { ok: true }, targetLanguage: 'guarani' }).allowed, true);

// preflight com erro barra; só aviso não barra
assert.equal(exportDecision(okRecords, { preflight: preErro }).allowed, false);
assert.equal(exportDecision(okRecords, { preflight: preErro }).code, 'PREFLIGHT');
assert.equal(exportDecision(okRecords, { preflight: preAviso }).allowed, true);
assert.throws(() => assertProjectExportAllowed(
  { gateRecords: okRecords, preflight: preErro }), /preflight/i);
const doc = { title: 'Teste', pages: [{ number: 1, blocks: [{ type: 'paragraph', text: 'Oi' }] }] };
assert.throws(() => exportDocument(doc, 'txt',
  { gateRecords: okRecords, verifyFix: { ok: false } }), /verifyFix|conferência/i);
assert.throws(() => exportDocument(doc, 'txt',
  { gateRecords: okRecords, preflight: preErro }), /preflight/i);

// diagnóstico separado: passa marcado, nunca como entrega
const diag = assertProjectExportAllowed(
  { gateRecords: semVeredito, verifyFix: { ok: false }, preflight: preErro },
  { diagnostic: true });
assert.equal(diag.allowed, true);
assert.equal(diag.diagnostic, true);
assert.equal(diag.code, 'DIAGNOSTIC');
const diagDoc = exportDocument(doc, 'txt',
  { gateRecords: semVeredito, diagnostic: true });
assert.ok(diagDoc.data.length > 0);

// pendente sozinho (sem registro) também barra
assert.throws(() => assertProjectExportAllowed({ pendingRepair: [2] }), /pendente|reparo/i);

console.log('gate-fechamento-117 OK');
