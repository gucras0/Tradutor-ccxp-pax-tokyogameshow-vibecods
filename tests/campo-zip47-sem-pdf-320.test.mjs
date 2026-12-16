// Campo ZIP47 (livro com foto, v1.1.318): ZIP sem PDF/EPUB/MOBI.
// Gate barrou "parte(s) suspeita(s): 1" com suspectParts=[],
// pendingRepair=[], repairCalls=0, fetches=0 e gate ACEITA — beco
// sem saída: Retomar não tinha o que reparar. Causa: o único QA da
// parte era aviso "conferir" (CHAPTER ONE traduzido p/ CAPÍTULO UM
// acusado como nome próprio sumido), que por desenho (LIC-117) fica
// no relatório e não tranca o livro; mas a evidência marcava
// suspect por qa.ok===false e o gate de exportação barrava por
// evidência, furando a regra do verifyFix. Crítico e dúvida sem
// motivo seguem barrando (LIC-263/264).
import assert from 'node:assert/strict';
import { assertProjectExportAllowed, reconcileGateRecords }
  from '../assets/gate.js';
import { magicGate } from '../assets/magic-gate.js';
import { qaTranslation } from '../assets/api.js';

const source = '<!-- página 1 -->\nCHAPTER ONE\n\n' +
  'The river was open and the road was closed by the rain.\n\n' +
  'Figure 1. The blue door by the river at dawn. Maria opened ' +
  'the blue door and saw the green field beyond the old stone ' +
  'wall. The village slept under a quiet sky while the river ' +
  'sang below.';
const translation = '<!-- página 1 -->\nCAPÍTULO UM\n\n' +
  'O rio estava aberto e a estrada estava fechada pela chuva.\n\n' +
  'Figura 1. A porta azul à beira do rio ao amanhecer. Maria ' +
  'abriu a porta azul e viu o campo verde além do velho muro de ' +
  'pedra. O vilarejo dormia sob um céu tranquilo enquanto o ' +
  'rio cantava abaixo.';
const part = { start: 1, end: 1, source, translation };
const qa = qaTranslation(part, [], { targetLanguage: 'português brasileiro' });
assert.equal(qa.ok, false, 'QA acusa o aviso conferir');
assert.ok(qa.issues.length && qa.issues.every(i =>
  /Nome próprio\/sigla do original sumiu/.test(i)),
  `só aviso conferir, nenhum crítico: ${JSON.stringify(qa.issues)}`);

const evidence = { status: 'suspect',
  reasons: qa.issues.map(i => `QA: ${i}`),
  qa: { ok: false, issues: qa.issues }, gateVerdict: 'ACEITA' };
const project = {
  targetLanguage: 'português brasileiro', sourceLanguage: 'inglês',
  gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
  suspectParts: [], pendingRepair: [],
  verifyFix: { ok: false, issues: qa.issues.map(i => `Parte 1: ${i}`),
    missingParts: [], pendingRepair: [] },
  parts: [{ ...part, evidence }],
};
// Aviso conferir sozinho não barra a entrega (LIC-117 vale também
// pelo caminho da evidência, não só pelo verifyFix).
assert.equal(assertProjectExportAllowed(project).allowed, true,
  'ZIP47: aviso conferir não deixa o livro sem PDF');
assert.equal(reconcileGateRecords(project.parts, project.gateRecords,
  { targetLanguage: 'português brasileiro' })[0].verdict, 'ACEITA',
  'evidência só-aviso não derruba ACEITA p/ SUSPEITA');
assert.equal(magicGate(project).status, 'PASS',
  'Magic Gate herda a mesma régua');

// Crítico segue barrando mesmo com reasons só de QA.
const critico = { ...project, parts: [{ ...part, evidence: {
  status: 'suspect', reasons: ['QA: sentido oposto ao original'],
  qa: { ok: false, issues: ['sentido oposto ao original'] } } }] };
assert.throws(() => assertProjectExportAllowed(critico),
  /Exportação barrada/, 'sentido oposto continua barrando');
// Dúvida sem motivo nomeado segue barrando (LIC-264).
const duvida = { ...project, parts: [{ ...part, evidence: {
  status: 'suspect', qa: { ok: false, issues: [] } } }] };
assert.throws(() => assertProjectExportAllowed(duvida),
  /Exportação barrada/, 'suspeita sem motivo não libera');
// Motivo fora do QA (procedência) segue barrando.
const procedencia = { ...project, parts: [{ ...part, evidence: {
  status: 'suspect',
  reasons: ['motor não registrado', ...evidence.reasons],
  qa: { ok: false, issues: qa.issues } } }] };
assert.throws(() => assertProjectExportAllowed(procedencia),
  /Exportação barrada/, 'motivo além do aviso conferir barra');

console.log('campo-zip47-sem-pdf-320 ok');
