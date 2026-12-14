// Fiação da ponte (Swarm 14/12/2026): importar casos.jsonl gera o
// glossário revisado guardado; o Tradutor mistura sem substituir o
// glossário oficial/carga, e só na língua de destino do caso.
import assert from 'node:assert';
import { importReviewedCases, mergeReviewedGlossary,
  reviewedEntriesForLanguage, REVIEWED_GLOSSARY_KEY } from '../assets/casos-falante.js';

const jsonl = [
  JSON.stringify({ id:'gn-001', from:'en', to:'gn', src:'TERM-X aparece.',
    ref:'TERMO-REVISADO ojehu.', glossary:{ 'TERM-X':'TERMO-REVISADO' },
    revisadoPor:'SPEAKER-X', revisadoEm:'2026-12-14' }),
  JSON.stringify({ id:'rascunho-1', from:'en', to:'gn', src:'TERM-Y', ref:'Y',
    glossary:{ 'TERM-Y':'Y-IA' } }),
  '{json quebrado',
].join('\n');

const { cases, errors, entries, contested } = importReviewedCases(jsonl);
assert.equal(cases.length, 2);
assert.equal(errors.length, 1); // linha quebrada não derruba o resto
assert.equal(entries.length, 1); // rascunho fora
assert.equal(entries[0].caseId, 'gn-001');
assert.equal(entries[0].reviewer, 'SPEAKER-X');
assert.equal(contested.length, 0);
assert.equal(typeof REVIEWED_GLOSSARY_KEY, 'string');

// Escopo por língua: nome da tela ("guarani") e código ("gn") casam;
// outra língua não recebe o termo (sem autoridade global).
assert.equal(reviewedEntriesForLanguage(entries, 'guarani').length, 1);
assert.equal(reviewedEntriesForLanguage(entries, 'gn').length, 1);
assert.equal(reviewedEntriesForLanguage(entries, 'português brasileiro').length, 0);

// Mistura: glossário oficial/carga manda; revisado só preenche o que
// falta e nunca substitui termo já presente.
const official = [{ original:'TERM-X', translation:'DO-LIVRO-OFICIAL', forbidden:[] }];
const merged = mergeReviewedGlossary(official, entries);
assert.equal(merged.length, 1);
assert.equal(merged[0].translation, 'DO-LIVRO-OFICIAL');
const filled = mergeReviewedGlossary([], entries);
assert.equal(filled[0].translation, 'TERMO-REVISADO');
assert.equal(filled[0].caseId, 'gn-001');
console.log('ok casos-fiacao-importacao');
