// Auditoria Nemotron 13/12/2026: saneamento para 0 não pode mascarar
// defeito em silêncio — contador + log sanitizado (só tipo/contagem).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressPctSafe, progressSanitizeStats, setProgressSanitizeLogger } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';

const seen = [];
setProgressSanitizeLogger(e => seen.push(e));
const base = progressSanitizeStats.count;
assert.equal(progressPctSafe(94), 94);
assert.equal(progressPctSafe(150), 100, 'clamp não é saneamento');
assert.equal(progressSanitizeStats.count, base, 'válido não conta');
assert.equal(progressPctSafe(NaN), 0);
assert.equal(progressPctSafe(undefined), 0);
assert.equal(progressPctSafe(Infinity), 0);
assert.equal(progressSanitizeStats.count, base + 3);
assert.deepEqual(seen.map(e => e.kind), ['nan', 'ausente', 'infinito']);
assert.deepEqual(seen.map(e => e.count), [base + 1, base + 2, base + 3]);
setProgressSanitizeLogger(null);

const entry = sanitizeLogEntry('progresso-saneado', { count: 3, code: 'nan', what: 'segredo-do-livro' });
assert.equal(entry.data.count, 3);
assert.equal(entry.data.code, 'nan');
const line = logEvent('pt', 'progresso-saneado', entry.data);
assert.match(line, /progresso-saneado count=3 tipo=nan/);
assert.ok(!line.includes('segredo'), 'log sem texto livre');

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /setProgressSanitizeLogger\(/, 'fiação do log no app');
console.log('progresso-saneado-contador: saneamento contado e logado ok');
