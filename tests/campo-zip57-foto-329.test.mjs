// Campo ZIP57 (livro com foto, v1.1.327): PDF entregue, foto/faixa/
// legenda/colunas nas posições do original, gateComplete=1 e
// verifyFixOk=1 — mas a auditoria saiu evidenceSuspect=1,
// evidenceImpossible=1 (validada-com-qa-reprovado), buracos
// reparo/checkpoint/pronto e negativeMemory=1. O único QA é aviso
// "conferir" de nome traduzido (CHAPTER ONE -> CAPÍTULO UM), que
// pela LIC-117/293 não barra, não é reparo e não é falha: a
// evidência usava qa.ok cru, régua diferente da do gate.
// Render comparado: geometria igual (x/y das colunas a ~2pt), mas
// corpo em Helvetica 14pt com caixa alta de ~19px@150dpi contra
// ~25px do original. Passo entre linhas medido ~17,7pt com banda
// de glifo ~14,9pt (entrelinha apertada do original); fonte =
// passo/1,22 encolhia p/ 14,5pt ignorando a banda maior.
import assert from 'node:assert/strict';
import { buildEvidence, evidenceForProject, evidenceIndex, partState }
  from '../assets/evidence.js';
import { reconstructBoxes } from '../assets/layout.js';

const avisos = [
  'Nome próprio/sigla do original sumiu: CHAPTER — conferir.',
  'Nome próprio/sigla do original sumiu: ONE — conferir.',
];
const part = { start: 1, end: 1, source: 'CHAPTER ONE',
  translation: 'CAPÍTULO UM', targetLanguage: 'português brasileiro',
  translationEngine: 'gemini', saved: true };
const ev = buildEvidence(part, { qa: { ok: false, issues: avisos },
  gateRecord: { verdict: 'ACEITA', reasons: [] } });
assert.equal(ev.status, 'ok',
  `aviso conferir não é evidência suspeita: ${JSON.stringify(ev)}`);
assert.equal(ev.qa.criticos, 0, 'nenhum QA crítico');
assert.equal(ev.qa.avisos, avisos.length, 'avisos contados à parte');
assert.ok(ev.reasons.length, 'aviso continua relatado, não apagado');

const project = { targetLanguage: 'português brasileiro',
  sourceLanguage: 'inglês', exportedAt: 1, checkpointSaved: true,
  suspectParts: [], pendingRepair: [],
  verifyFix: { ok: false, issues: avisos, missingParts: [],
    pendingRepair: [] },
  gateRecords: [{ verdict: 'ACEITA', reasons: [] }],
  parts: [{ ...part, qaIssues: avisos }] };
evidenceForProject(project, { version: '1.1.329' });
assert.equal(project.parts[0].evidence.status, 'ok');
assert.equal((project.negativeMemory || []).length, 0,
  'aviso não entra na memória negativa como falha');
const idx = evidenceIndex(project, { version: '1.1.329' })[0];
assert.deepEqual(idx.impossible, [],
  `sem impossível falso: ${JSON.stringify(idx)}`);
for (const stage of ['qa', 'reparo', 'checkpoint', 'pronto'])
  assert.equal(idx.stages.find(s => s.stage === stage).status, 'ok',
    `estágio ${stage} ok com aviso só`);
assert.equal(partState(project, project.parts[0], 0).state, 'exportada');

// QA crítico segue suspeito/impossível (não enfraquecer o gate).
const crit = buildEvidence(part, {
  qa: { ok: false, issues: ['Possível inversão de sentido (antônimo)'] },
  gateRecord: { verdict: 'ACEITA', reasons: [] } });
assert.equal(crit.status, 'suspect');
assert.equal(crit.qa.criticos, 1);
const projCrit = structuredClone(project);
projCrit.parts[0].evidence = crit;
assert.ok(partState(projCrit, projCrit.parts[0], 0).impossible
  .includes('validada-com-qa-reprovado'));
// QA reprovado sem detalhe segue dúvida que não entrega.
assert.equal(buildEvidence(part, { qa: { ok: false, issues: [] } }).status,
  'suspect');

// Fonte do corpo pela banda de glifo quando a entrelinha é
// apertada: linhas OCR do campo (passo 0,021 da página, banda
// 0,0177) têm que dar fonte ~16pt (caixa alta do original), não
// 14,5pt do passo/1,22.
const L = (text, x, y, width, height = 0.0177) =>
  ({ text, x, y, width, height, bgColor: '#ffffff', color: '#111111' });
const maria = [0.515, 0.536, 0.557, 0.578].map((y, i) =>
  L(['Maria opened the blue', 'door and saw the',
    'green field beyond', 'the old stone wall.'][i], 0.08, y, 0.30));
const boxes = reconstructBoxes(maria, 595.2, 841.92, 1, []);
assert.equal(boxes.length, 1);
assert.ok(boxes[0].fontSize >= 15.8,
  `fonte do corpo na banda do original: ${boxes[0].fontSize}pt`);
// Entrelinha normal (banda baixa, passo folgado) não infla:
// banda 0,014 + passo 0,021 segue no passo/1,22 (~14,5pt).
const folgado = maria.map(l => ({ ...l, height: 0.014 }));
const boxes2 = reconstructBoxes(folgado, 595.2, 841.92, 1, []);
assert.ok(boxes2[0].fontSize < 15,
  `entrelinha normal não infla: ${boxes2[0].fontSize}pt`);

console.log('campo-zip57-foto-329 ok');
