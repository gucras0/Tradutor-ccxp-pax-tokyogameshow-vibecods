// Ticket #15 (1.1.74): leitura cache 869ms, tradução 44/75 em ~3min45.
// Barra contava índice despachado (LPT pula pra trás) e arranque
// adaptativo em 2 cortava o paralelismo provado. 1.1.82 corrige.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enterprisePlan } from '../assets/api.js';
assert.equal(enterprisePlan({}).aimdStart, 2, 'ticket #19: arranque baixo, AIMD sobe sem 429');
assert.equal(enterprisePlan({ enterprise: true }).aimdStart, 8);
const api = readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('done: parts.filter(x => x.translation).length'), 'onProgress leva prontas');
assert.ok(api.includes('elapsedMs: Date.now() - startedAt'), 'onProgress leva tempo');
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok(basico.includes('doneN / Math.max(1, p.total)'), 'barra por prontas');
assert.ok(basico.includes('estimativa pelo ritmo'), 'ETA rotulada estimativa');
assert.ok(!basico.includes('(p.part / p.total) * 72'), 'sem % pelo índice');
console.log('ticket15 ritmo 1.1.82 ok');
