// Auditoria Nemotron 13/12/2026: log a cada saneamento inunda o
// buffer de 300 e expulsa evidência; falta origem fechada.
import assert from 'node:assert/strict';
import { progressPctSafe, progressSanitizeStats, setProgressSanitizeLogger } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';

const seen = [];
setProgressSanitizeLogger(e => seen.push(e));
const base = progressSanitizeStats.count;
// 1000 saneamentos mesma origem/tipo: contador total conta tudo,
// log só primeira ocorrência + resumos em potência de 10.
for (let i = 0; i < 1000; i++) assert.equal(progressPctSafe(NaN, 'estagio'), 0);
assert.equal(progressSanitizeStats.count, base + 1000, 'contador total mantido');
assert.ok(seen.length <= 5, `log limitado, veio ${seen.length}`);
assert.equal(seen[0].origin, 'estagio');
assert.equal(seen[0].kind, 'nan');
assert.ok(seen.some(e => e.resumo === 1 && e.pairCount === 1000), 'resumo em 1000');
// Origem fora da lista fechada vira desconhecida, sem texto livre.
const before = seen.length;
progressPctSafe(undefined, 'segredo-do-livro-xyz');
assert.equal(seen.length, before + 1, 'primeira da origem nova loga');
assert.equal(seen.at(-1).origin, 'desconhecida');
assert.ok(!JSON.stringify(seen).includes('segredo'), 'sem texto livre');
setProgressSanitizeLogger(null);

const entry = sanitizeLogEntry('progresso-saneado',
  { count: 1000, code: 'nan', origin: 'estagio', pairCount: 1000, resumo: 1, what: 'segredo' });
assert.equal(entry.data.origin, 'estagio');
assert.equal(entry.data.pairCount, 1000);
const line = logEvent('pt', 'progresso-saneado', entry.data);
assert.match(line, /progresso-saneado count=1000 tipo=nan origem=estagio par=1000 resumo=1/);
assert.ok(!line.includes('segredo'));
console.log('progresso-saneado-log-limitado: log limitado com origem fechada ok');
