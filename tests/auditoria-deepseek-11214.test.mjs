import assert from 'node:assert/strict';
import { verifyFixLoop, untranslatedIssues } from '../assets/api.js';
import { liveEta, progressBackup, parseProgressBackup, restoreCopyDecision,
  estimateGuardDecision, usageUnknownDecision, estimateTimeWithHistory,
  hashJobKey, timeHistoryDecision } from '../assets/basico.js';
import { resumeStateDecision, mergePartsMonotonic } from '../assets/ocr-rota.js';

const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
const mkParts = n => Array.from({ length: n }, (_, i) => ({
  source: `<!-- página ${i + 1} -->\n${src}`, translation: bad,
  start: i + 1, end: i + 1, status: 'com problema' }));
const err503 = (retryAfter = null) => ({ ok: false, status: 503,
  headers: { get: name => name.toLowerCase() === 'retry-after' ? retryAfter : null },
  json: async () => ({ error: { message: 'high demand' } }) });

// E5 teto: 12 partes reparáveis, 503 sempre. Retry da mesma parte
// não pode deixar as seguintes furarem MAX_REPAIR_CALLS=12.
let calls = 0;
const p1 = { parts: mkParts(12), pages: [src], glossary: [],
  targetLanguage: 'português brasileiro' };
const out1 = await verifyFixLoop(p1, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro', repairWaitMs: 1,
  fetchImpl: async () => { calls++; return err503(); } });
assert.ok(calls <= 12, 'teto global reparo furado: ' + calls + ' chamadas');
assert.equal(out1.aiCalls, calls);
assert.deepEqual(p1.pendingRepair, [1,2,3,4,5,6,7,8,9,10,11,12],
  'todas pendentes, nenhuma some no teto');

// E5 reserva: alternates internos não furam o teto por fora da conta.
calls = 0;
const p1b = { parts: mkParts(12), pages: [src], glossary: [],
  targetLanguage: 'português brasileiro' };
await verifyFixLoop(p1b, { provider: 'gemini', apiKey: 'a',
  keyPool: [{ provider: 'gemini', apiKey: 'a' },
    { provider: 'gemini', apiKey: 'b' }, { provider: 'gemini', apiKey: 'c' }],
  targetLanguage: 'português brasileiro', repairWaitMs: 1,
  fetchImpl: async () => { calls++; return err503(); } });
assert.ok(calls <= 12, 'reserva interna furou teto reparo: ' + calls);

// E5 Retry-After: provedor mandou esperar 90s; reparo não martela em 20s.
calls = 0; const waits = [];
const p2 = { parts: mkParts(1), pages: [src], glossary: [],
  targetLanguage: 'português brasileiro' };
await verifyFixLoop(p2, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro',
  sleepImpl: async ms => { waits.push(ms); },
  fetchImpl: async () => { calls++; return calls === 1 ? err503('90')
    : { ok: true, status: 200, json: async () => ({
      candidates: [{ content: { parts: [{ text: `<!-- página 1 -->\n${bad}` }] } }] }) }; } });
assert.ok(waits[0] >= 90000, 'Retry-After ignorado no reparo: ' + waits[0]);

// CF3: Cópia leva meta por jobKey e restaura sem inventar total.
const full8 = Array.from({ length: 8 }, (_, i) => `tradução ${i + 1}`);
const backup = progressBackup({ parts: { 'livro|pt': full8 },
  pendingRepair: { 'livro|pt': [45] }, suspectParts: { 'livro|pt': [86] },
  meta: { 'livro|pt': { totalParts: 88, totalPages: 301,
    readyParts: 88, readyPages: 301 } } });
const restored = parseProgressBackup(JSON.stringify(backup));
assert.equal(restored.meta['livro|pt'].totalParts, 88);
assert.equal(restored.meta['livro|pt'].totalPages, 301);
assert.equal(restored.meta['livro|pt'].readyParts, 88);
assert.deepEqual(restored.pendingRepair['livro|pt'], [45]);
assert.deepEqual(restored.suspectParts['livro|pt'], [86]);

// E11: 88/88 traduzidas com reparo pendente não é "falta 0 tokens".
const live = liveEta({ startedAt: 0, now: 1000, done: 88, totalParts: 88,
  totalTokens: [88000, 176000], repairPending: 12 });
assert.ok(live.remaining[0] > 0, 'reparo pendente some da estimativa');
assert.ok(live.remaining[1] > live.remaining[0]);
// B precedência: curta texto-real idêntica acusa; mesma língua não;
// ficha/tabela continua fora mesmo curta.
const curta = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the quiet river at dawn.';
assert.ok(curta.length <= 200);
assert.ok(untranslatedIssues(curta, curta, 'português brasileiro', 'inglês').length,
  'curta idêntica escapava pelo corte de 200');
assert.deepEqual(untranslatedIssues(curta, curta, 'deutsch', 'alemão'), [],
  'mesma língua alemão/deutsch acusada como cópia');
const fichaCurta = 'STR 18 DEX 14 CON 16 | HP 42 | AC 15 | Init +3\nSTR 12 DEX 16 CON 14 | HP 30 | AC 14 | Init +2';
assert.deepEqual(untranslatedIssues(fichaCurta, fichaCurta, 'português brasileiro', 'inglês'), []);

// D schema/form: v2 com meta; v1 antiga ainda restaura; form e
// glossário da Cópia não carregam campo estranho/chave.
assert.equal(backup.v, 1, 'Cópia continua v1, meta é sidecar opcional');
const suja = parseProgressBackup(JSON.stringify({ tipo: 'tradutor-progresso', v: 1,
  parts: { 'livro|pt': full8 }, form: { language: 'inglês', apiKey: 'segredo', chave: 'x' },
  glossary: [{ original: 'Die', translation: 'Dado', apiKey: 'segredo' }] }));
assert.equal(suja.form.language, 'inglês');
assert.equal('apiKey' in suja.form, false);
assert.equal('apiKey' in suja.glossary[0], false);
assert.throws(() => parseProgressBackup(JSON.stringify(
  { tipo: 'tradutor-progresso', v: 99, parts: {} })), /versão|inválida/i);
// D legitEmpty: 87 prontas + 1 branco legítimo = só reparo, e a
// Cópia leva/restaura a lista na meta.
const quase = Array.from({ length: 88 }, (_, i) => i === 10 ? '<!-- página 31 -->' : `tradução ${i + 1}`);
const planoVazio = resumeStateDecision({ saved: quase, totalParts: 88,
  totalPages: 301, pendingRepair: [11, 45], legitEmpty: [11] });
assert.equal(planoVazio.onlyRepair, true, 'branco legítimo travava Retomar');
assert.deepEqual(planoVazio.pendingRepair, [45]);
const copiaVazia = parseProgressBackup(JSON.stringify(progressBackup({
  parts: { 'livro|pt': quase },
  meta: { 'livro|pt': { totalParts: 88, totalPages: 301, legitEmpty: [11] } } })));
assert.deepEqual(copiaVazia.meta['livro|pt'].legitEmpty, [11]);
// D restore outro livro: avisa e não troca glossário do atual.
const outro = restoreCopyDecision({ restoredJobs: ['outro|pt'], currentJobKey: 'livro|pt' });
assert.equal(outro.otherBook, true); assert.equal(outro.replaceGlossary, false);
assert.match(outro.message, /outro livro/i);
const mesmo = restoreCopyDecision({ restoredJobs: ['livro|pt'], currentJobKey: 'livro|pt' });
assert.equal(mesmo.otherBook, false); assert.equal(mesmo.replaceGlossary, true);
// Merge qualidade sem score inventado: marcador de página é o
// indicador existente; novo sem marcador não apaga bom com marcador.
const comMarcador = '<!-- página 1 -->\n' + 'texto bom '.repeat(60)
  + '\n<!-- página 2 -->\n' + 'texto bom '.repeat(60);
const semMarcador = 'texto novo pior '.repeat(80);
assert.deepEqual(mergePartsMonotonic([comMarcador], [semMarcador]), [comMarcador]);
// 4 decisões Gustavo: guard pelo máximo, usage desconhecido,
// tempo provedor base/job >=3, quality sidecar opcional na meta.
assert.equal(estimateGuardDecision([100, 300], 250).exceeds, true);
assert.equal(estimateGuardDecision([100, 300], 300).blocked, false,
  'max <= budget passa');
const guardZero = estimateGuardDecision([0, 0], 300);
assert.equal(guardZero.blocked, true, 'max0/desconhecido bloqueia');
assert.match(guardZero.message, /0.*300/);
const uso = usageUnknownDecision({ usageUnknown: 2 });
assert.equal(uso.needsReconcile, true);
assert.match(uso.message, /conciliar|continuar cego/i);
assert.equal(usageUnknownDecision({}).needsReconcile, false);
const tempoBase = estimateTimeWithHistory({ chars: 160000, languages: 1,
  providerSamplesMs: [10000, 20000], jobSamplesMs: [60000] });
assert.equal(tempoBase.source, 'provedor');
const tempoJob = estimateTimeWithHistory({ chars: 160000, languages: 1,
  providerSamplesMs: [10000, 20000], jobSamplesMs: [60000, 60000, 60000] });
assert.equal(tempoJob.source, 'job');
assert.ok(tempoJob.seconds[0] > tempoBase.seconds[0]);
const copiaQ = parseProgressBackup(JSON.stringify(progressBackup({
  parts: { 'livro|pt': quase },
  meta: { 'livro|pt': { totalParts: 88, quality: { 1: { markers: 2, len: 900 } },
    usageUnknown: 2, timeHistory: [{ provider: 'gemini', msPerPart: 20000 }] } } })));
assert.equal(copiaQ.meta['livro|pt'].quality[1].markers, 2);
assert.equal(copiaQ.meta['livro|pt'].usageUnknown, 2);
assert.equal(copiaQ.meta['livro|pt'].timeHistory[0].msPerPart, 20000);
assert.ok(!hashJobKey('livro-secreto.pdf|123|pt').includes('livro'));
const storeTempo = { providerModel: { 'gemini|m1': [10000, 20000], 'gemini|m2': [90000] },
  jobs: { [hashJobKey('livro|pt')]: [60000, 60000, 60000] } };
assert.equal(timeHistoryDecision(storeTempo, { provider: 'gemini', model: 'm1',
  jobKey: 'outro|pt' }).source, 'provedor');
assert.equal(timeHistoryDecision(storeTempo, { provider: 'gemini', model: 'm1',
  jobKey: 'livro|pt' }).source, 'job');
import { STR } from '../assets/terminal.js';
assert.match(STR.pt.spent('1 mil tokens', '2 mil tokens'), /estimado/,
  'usage real não entra no liveEta: rótulo não pode fingir medição');
console.log('auditoria-deepseek-11214 ok');
