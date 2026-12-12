import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automateTranslation, qaTranslation, untranslatedIssues } from '../assets/api.js';

// Ticket #24 (1.1.89): 83 páginas, "Pronto!" em segundos a cada
// Retomar, usuário: "não traduziu nada". Cópia longa do original só
// era erro no juramentado; fora dele era aceita, guardada no
// checkpoint e pulava a IA para sempre.
const EN = 'The brave hero walks through the dark forest with his sword and shield, '
  + 'looking for the lost treasure that the old king hid under the mountain many years ago. '
  + 'When the night falls, the wolves come out and the hero must fight for his life with courage.';
const PT = 'O herói corajoso caminha pela floresta escura com sua espada e escudo, '
  + 'procurando o tesouro perdido que o velho rei escondeu sob a montanha há muitos anos. '
  + 'Quando a noite cai, os lobos saem e o herói precisa lutar por sua vida com coragem.';
const mk = translation => ({ index: 0, start: 1, end: 1,
  source: `<!-- página 1 -->\n${EN}`, translation, status: 'pendente' });

// QA acusa cópia fora do juramentado também.
assert.ok(untranslatedIssues(EN, EN, 'português brasileiro').length, 'idêntico acusa');
assert.equal(untranslatedIssues(EN, PT, 'português brasileiro').length, 0, 'traduzido não acusa');
assert.equal(untranslatedIssues(EN, EN, 'inglês', 'inglês').length, 0, 'mesma língua não acusa');
const qa = qaTranslation(mk(`<!-- página 1 -->\n${EN}`), [], { targetLanguage: 'português brasileiro' });
assert.ok(qa.issues.some(i => /idêntico ao original/.test(i)), 'QA sem juramentado acusa cópia');

// Parágrafo longo copiado no meio da tradução também acusa.
const mixed = `${EN}\n\n${PT}`;
assert.ok(untranslatedIssues(`${EN}\n\n${EN}`, mixed, 'português brasileiro').length,
  'trecho longo copiado acusa');

const gemini = text => async () => ({ ok: true, status: 200,
  headers: { get: () => 'application/json' },
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) });

// Checkpoint envenenado: parte "pronta" idêntica chama a IA de novo.
let calls = 0;
const poisoned = { parts: [mk(`<!-- página 1 -->\n${EN}`)], pages: [EN], glossary: [] };
await automateTranslation(poisoned, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro',
  fetchImpl: async (...a) => { calls++; return gemini(`<!-- página 1 -->\n${PT}`)(...a); } });
assert.ok(calls >= 1, 'checkpoint com cópia não pula a IA');
assert.match(poisoned.parts[0].translation, /herói corajoso/);

// #70: IA que só devolve cópia fecha como suspeita no relatório,
// sem declarar perfeito e sem bloquear PDF/regastar prontas.
const copycat = { parts: [mk('')], pages: [EN], glossary: [] };
const out70 = await automateTranslation(copycat, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro',
  fetchImpl: gemini(`<!-- página 1 -->\n${EN}`) });
assert.deepEqual(copycat.suspectParts, [1]);
assert.equal(copycat.parts[0].status, 'suspeita');
assert.equal(out70.metrics.suspectParts.length, 1);

// Checkpoint não guarda cópia (fiação no basico.js).
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /idêntic\[ao\] ao original\|sem traduzir/, 'persistParts filtra cópia');
console.log('ticket24-nao-traduziu-1191 ok');
