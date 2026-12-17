// P0.5 (17/12/2026) — Retomar à prova de reenvio: parte com
// checkpoint confirmado não volta para a fila depois de interrupção.
// Prova negativa explícita: aiCalls=0 e fetches=0 para o confirmado;
// só pendente chama; exportação passa pela trava do P0.
import assert from 'node:assert/strict';
import { createProject, automateTranslation, exportBookFormats,
  assertDeliveredExportFiles } from '../assets/api.js';

const srcPart = n => `<!-- página ${n} -->\n` +
  `The brave knight number ${n} crossed the wide river and found the old castle gate open wide. `.repeat(6);
const trPart = n => `<!-- página ${n} -->\n` +
  `O cavaleiro valente número ${n} atravessou o rio largo e achou o portão do castelo antigo aberto. `.repeat(6);
const okReply = text => ({ ok: true, status: 200,
  headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });
const opts = fetchImpl => ({ provider: 'gemini', apiKey: 'g0',
  keyPool: [{ provider: 'gemini', apiKey: 'g0' }],
  targetLanguage: 'português brasileiro', fetchImpl,
  concurrency: 1, maxFixRounds: 0, sleepImpl: async () => {},
  highDemandWaitMs: 0 });

// 1) Traduz a parte 1, checkpoint confirma, interrupção (orçamento
// acaba = celular fechou no meio): 1 confirmada, 2 pendentes.
let calls = 0; const checkpoints = [];
const fetch1 = async () => okReply(trPart(++calls));
const project = createProject({
  pages: [srcPart(1), srcPart(2), srcPart(3)],
  glossary: [], pagesPerPart: 1 });
const err = await automateTranslation(project, { ...opts(fetch1),
  fetchBudget: { remaining: 1, used: 0 }, apiBatchSize: 1,
  onCheckpoint: async snap => { checkpoints.push(snap); },
}).catch(e => e);
assert.ok(err instanceof Error, 'interrupção não finge pronto');
assert.equal(calls, 1);
assert.ok(project.parts[0].translation, 'parte 1 confirmada no checkpoint');
assert.ok(checkpoints.some(c => c.doneParts.includes(1)),
  'checkpoint registrou a parte 1 como pronta');
const confirmedText = project.parts[0].translation;

// 2) Reconstrói o estado do guardado (JSON, como fechar e reabrir)
// e Retomar: só as pendentes 2 e 3 chamam; a confirmada não reenvia.
const retomado = JSON.parse(JSON.stringify(project));
let aiCalls = 0; const sentBodies = [];
const fetch2 = async (url, init) => {
  aiCalls++;
  const body = String(init?.body || '');
  sentBodies.push(body);
  const fonte = body.slice(body.lastIndexOf('<<<FONTE>>>'));
  const n = Number(fonte.match(/knight number (\d)/)?.[1] || 0);
  return okReply(trPart(n));
};
await automateTranslation(retomado, opts(fetch2));
assert.equal(aiCalls, 2, 'Retomar chama só as 2 pendentes');
// A confirmada pode aparecer como contexto de leitura ("NÃO traduza");
// o que não pode é entrar de novo no trecho <<<FONTE>>> a traduzir.
const fonteOf = b => b.slice(b.lastIndexOf('<<<FONTE>>>'));
const retranslatedConfirmedParts = sentBodies
  .filter(b => fonteOf(b).includes('knight number 1 ')).length;
assert.equal(retranslatedConfirmedParts, 0,
  'parte confirmada nunca volta para a fila');
assert.equal(retomado.parts[0].translation, confirmedText,
  'tradução confirmada intacta, sem retradução');
assert.ok(retomado.parts.every(p => p.translation));

// 3) Retomar com tudo confirmado: zero chamada, zero fetch.
let fetches = 0;
const deNovo = JSON.parse(JSON.stringify(retomado));
await automateTranslation(deNovo, opts(async () => {
  fetches++; throw new Error('não devia chamar');
}));
assert.equal(fetches, 0, 'tudo confirmado: nenhum fetch no Retomar');

// 4) Exportação do retomado passa pelo P0: artefato real validado.
const pdfLib = await import('pdf-lib');
const files = assertDeliveredExportFiles(
  await exportBookFormats(deNovo, ['pdf'],
    { enforceExportGate: true, pdfLib }), 1);
assert.match(files[0].name, /\.pdf$/);
assert.equal(new TextDecoder().decode(files[0].data.slice(0, 5)), '%PDF-');

console.log('retomar-prova-reenvio-p05-357 OK');
