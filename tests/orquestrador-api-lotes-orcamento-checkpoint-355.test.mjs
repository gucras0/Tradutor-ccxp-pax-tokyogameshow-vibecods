// Orquestrador de APIs (17/12/2026): parte coerente continua sendo
// a unidade da LLM rápida; lote é unidade de orçamento/checkpoint.
// Sem orçamento declarado não nasce teto novo (regressão travada).
import assert from 'node:assert/strict';
import { planApiBatches, apiBudgetSnapshot, resumeMissingParts }
  from '../assets/api-orquestrador.js';
import { createProject, automateTranslation } from '../assets/api.js';

// Plano puro: 52 partes -> lotes de no máximo 12, ordem preservada.
{
  const pending = Array.from({ length: 52 }, (_, i) => i);
  const parts = pending.map(i => ({ source: 'x'.repeat(100 + i) }));
  const batches = planApiBatches(pending, parts, { maxPartsPerBatch: 12 });
  assert.deepEqual(batches.map(b => b.parts.length), [12, 12, 12, 12, 4]);
  assert.deepEqual(batches.flatMap(b => b.indices), pending);
  assert.ok(batches.every(b => b.checkpointAfter === true));
  assert.equal(batches[0].chars, parts.slice(0, 12)
    .reduce((n, p) => n + p.source.length, 0));
  assert.deepEqual(resumeMissingParts(
    [{ translation: 'ok' }, {}, { translation: 'ok' }, {}]), [2, 4]);
  assert.deepEqual(apiBudgetSnapshot(null),
    { declared: false, state: 'sem-teto-declarado', used: null,
      remaining: null });
  assert.deepEqual(apiBudgetSnapshot({ used: 2, remaining: 0 }),
    { declared: true, state: 'esgotado', used: 2, remaining: 0 });
}

const srcPart = n => `<!-- página ${n} -->\n` +
  `The brave knight number ${n} crossed the wide river and found the old castle gate open wide. `.repeat(6);
const trPart = n => `<!-- página ${n} -->\n` +
  `O cavaleiro valente número ${n} atravessou o rio largo e achou o portão do castelo antigo aberto. `.repeat(6);
const okReply = text => ({ ok: true, status: 200,
  headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

// Caminho real: 25 partes, lotes 12/12/1, checkpoint aguardado
// entre lotes, uma chamada por parte coerente (nunca por palavra).
{
  let calls = 0; const checkpoints = []; const phases = [];
  const fetchImpl = async () => okReply(trPart(++calls));
  const project = createProject({
    pages: Array.from({ length: 25 }, (_, i) => srcPart(i + 1)),
    glossary: [], pagesPerPart: 1 });
  const out = await automateTranslation(project, {
    provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl,
    concurrency: 2, maxFixRounds: 0, sleepImpl: async () => {},
    onCheckpoint: async snap => { checkpoints.push(snap); },
    onProgress: p => { if (p.phase?.startsWith('api-')) phases.push(p); },
  });
  assert.equal(calls, 25, 'uma chamada por parte, sem fatiar palavra');
  assert.deepEqual(checkpoints.map(c => c.batch), [1, 2, 3]);
  assert.deepEqual(checkpoints.map(c => c.doneParts.length), [12, 24, 25]);
  assert.deepEqual(checkpoints.at(-1).missingParts, []);
  assert.equal(out.metrics.apiOrchestrator.batches, 3);
  assert.equal(out.metrics.apiOrchestrator.checkpoints, 3);
  assert.equal(out.metrics.apiOrchestrator.budget.state,
    'sem-teto-declarado', 'sem orçamento declarado, sem teto inventado');
  assert.ok(phases.some(p => p.phase === 'api-plano' && p.batches === 3));
  assert.ok(phases.some(p => p.phase === 'api-lote' && p.batch === 3));
}

// Orçamento declarado manda: 2 fetches para 5 partes para no teto,
// checkpoint guarda as prontas e Retomar chama só as 3 que faltam.
{
  let calls = 0; const checkpoints = [];
  const fetchImpl = async () => okReply(trPart(++calls));
  const project = createProject({
    pages: Array.from({ length: 5 }, (_, i) => srcPart(i + 1)),
    glossary: [], pagesPerPart: 1 });
  const fetchBudget = { remaining: 2, used: 0 };
  const err = await automateTranslation(project, {
    provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl, fetchBudget,
    apiBatchSize: 2, concurrency: 1, maxFixRounds: 0,
    sleepImpl: async () => {}, highDemandWaitMs: 0,
    onCheckpoint: async snap => { checkpoints.push(snap); },
  }).catch(e => e);
  assert.ok(err instanceof Error, 'orçamento esgotado não finge pronto');
  assert.equal(calls, 2, 'nenhum fetch além do orçamento');
  assert.equal(fetchBudget.used, 2);
  assert.equal(project.parts.filter(p => p.translation).length, 2);
  assert.deepEqual(err.apiOrchestrator.missingParts, [3, 4, 5]);
  assert.equal(err.apiOrchestrator.budget.state, 'esgotado');
  assert.ok(checkpoints.length >= 1, 'lote pronto passou pelo checkpoint');

  const before = calls;
  await automateTranslation(project, {
    provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl,
    concurrency: 1, maxFixRounds: 0, sleepImpl: async () => {},
  });
  assert.equal(calls - before, 3, 'Retomar só chama o que falta');
  assert.ok(project.parts.every(p => p.translation));
}

// Checkpoint que falha para antes do próximo lote: não gasta mais
// fichinha sem conseguir guardar o pronto.
{
  let calls = 0;
  const fetchImpl = async () => okReply(trPart(++calls));
  const project = createProject({
    pages: Array.from({ length: 5 }, (_, i) => srcPart(i + 1)),
    glossary: [], pagesPerPart: 1 });
  const err = await automateTranslation(project, {
    provider: 'gemini', apiKey: 'g0',
    keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
    targetLanguage: 'português brasileiro', fetchImpl,
    apiBatchSize: 2, concurrency: 1, maxFixRounds: 0,
    sleepImpl: async () => {},
    onCheckpoint: async () => { throw new Error('sem espaço'); },
  }).catch(e => e);
  assert.equal(err.code, 'checkpoint');
  assert.equal(calls, 2, 'próximo lote não despachou sem checkpoint');
  assert.deepEqual(err.apiOrchestrator.missingParts, [3, 4, 5]);
}
console.log('ok orquestrador-api-lotes-orcamento-checkpoint-355');
