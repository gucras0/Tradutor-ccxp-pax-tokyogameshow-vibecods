import assert from 'node:assert/strict';
import { antonymIssues, negationIssues } from '../assets/api.js';
import { consolidateAudit } from '../assets/basico.js';
import { canonicalReason, cleanNegativeMemory, evidenceIndex }
  from '../assets/evidence.js';
import { gateParts } from '../assets/gate.js';

// Antônimo: "no" português e janela que cruza oração.
assert.equal(antonymIssues('He entered the open hall.', 'Ele entrou no salão aberto.').length, 0);
assert.equal(antonymIssues('Do not touch the open book.', 'Não toque o livro aberto.').length, 0);
assert.equal(antonymIssues('It is not closed, but alive.', 'Está aberto e vivo.').length, 0);
assert.ok(antonymIssues('You cannot enter and never return.', 'Você não pode entrar e sempre voltar.').length >= 1);
assert.equal(antonymIssues('The door is no longer open.', 'A porta está fechada.').length, 0);
assert.ok(antonymIssues('A porta está aberta.', 'The door is not open.').length >= 1);
// Plural, apóstrofo guarani, maioria, mensagem com termo real.
assert.ok(antonymIssues('The doors are open.', 'As portas estão fechadas.').length >= 1);
assert.ok(antonymIssues('Pe rokẽ ojepeʼa.', 'The door is closed.').length >= 1);
assert.ok(antonymIssues('Open open closed.', 'Aberto fechado fechado.').length >= 1);
assert.match(antonymIssues('A porta está aberta.', 'The door is closed.')[0], /aberta/);

// Negação: paráfrase por antônimo preserva; línguas; formas.
assert.equal(negationIssues('The door is not open.', 'A porta está fechada.').length, 0);
assert.equal(negationIssues('He is not dead.', 'Ele está vivo.').length, 0);
assert.equal(negationIssues('The sin is grave.', 'O pecado é grave.').length, 0);
assert.equal(negationIssues('Ele nada no rio.', 'He swims in the river.',
  { sourceLanguage: 'português', targetLanguage: 'inglês' }).length, 0);
assert.ok(negationIssues('You cannot enter the hall.', 'Você pode entrar no salão.',
  { sourceLanguage: 'inglês', targetLanguage: 'português' }).length >= 1);
assert.ok(negationIssues('You shouldn’t enter.', 'Você deve entrar.').length >= 1);
assert.ok(negationIssues('Nenhuns deles vieram.', 'All of them came.').length >= 1);
assert.ok(negationIssues('Ele nao pode entrar.', 'He can enter.').length >= 1);
// Negação acrescentada acusa; paráfrase legítima não.
assert.ok(negationIssues('You can enter.', 'Você não pode entrar.').length >= 1);
assert.equal(negationIssues('He was unable to enter.', 'Ele não conseguiu entrar.').length, 0);
// Perda parcial gritante.
assert.ok(negationIssues('Never, never, never return.', 'Volte uma vez, nunca mais.').length >= 1);

// Evidência: mapas nomeados com teto, suspect nomeado.
const project = { targetLanguage: 'guarani', sourceLanguage: 'inglês',
  verifyFix: { ok: false }, suspectParts: [1], pendingRepair: [],
  metrics: { attempted: 1, firstPassOk: 0, repairCalls: 0, wallMs: 5,
    parts: 1, criticalParts: 1, narrativeParts: 1, noteTerms: [],
    keyStats: [{ provider: 'gemini', calls: 1 }] },
  parts: [{ source: 'Hello world.', translation: 'Hello world.',
    origin: 'mt', start: 1, end: 1 }] };
project.gateRecords = gateParts(project.parts, { targetLanguage: 'guarani' });
const audit = consolidateAudit([project]);
assert.equal(audit.metrics.evidenceHoleStageCounts.usage, 1);
assert.ok(audit.metrics.evidenceSuspectStages.validacao >= 1);
// F5 idempotente na auditoria: re-auditar não infla count.
const count1 = project.negativeMemory[0]?.count;
consolidateAudit([project]); consolidateAudit([project]);
assert.equal(project.negativeMemory[0]?.count, count1);
// reparo com verifyFix reprovado não é ok.
const idx = evidenceIndex(project);
assert.notEqual(idx[0].stages.find(s => s.stage === 'reparo').status, 'ok');
// canonicalReason não apaga escrita não-latina.
assert.notEqual(canonicalReason('QA: 数字不足'), canonicalReason('QA: 翻訳なし'));
// cleanNegativeMemory dedup + formato + teto.
const limpo = cleanNegativeMemory([
  { classSig: 'fnv1a-12345678', exactSig: 'fnv1a-abcdef01', count: 1e9, ts: 1 },
  { classSig: 'fnv1a-12345678', exactSig: 'fnv1a-abcdef01', count: 2, ts: 2 },
  { classSig: 'forjado', exactSig: 'forjado', count: 5, ts: 3 }]);
assert.equal(limpo.length, 1);
assert.ok(limpo[0].count <= 1000);
console.log('corrigir-tudo-211 ok');
