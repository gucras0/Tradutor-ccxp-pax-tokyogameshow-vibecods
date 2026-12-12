// 1.1.195: log de campo otimizado (log real 12/12/2026, 301 páginas,
// OCR p.240 parado em "reconhecendo" >33s). Menos repetição, mais sinal:
// etapa/progresso repetidos coalescem, ocr-etapa da mesma página vira
// uma linha com idade da fase, ocr-page ganha veredito, cabeçalho da
// rodada e tarefas longas com total/máximo. Sem chave/livro no log.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createUnifiedLog, unifiedLogText, logEvent, sanitizeLogEntry }
  from '../assets/terminal.js';

// Etapa+progresso repetidos (extração p.117..301) não expulsam o resto.
{
  const log = createUnifiedLog();
  log.push('progress', { what: 'início da rodada / run started' }, 1000);
  for (let p = 117; p <= 301; p += 5) {
    log.push('stage', { what: `Extraindo o texto do livro… — Página ${p} de 301` }, 1000 + p);
    log.push('progress', { what: '3% · Extraindo o texto do livro…' }, 1000 + p);
  }
  const lines = unifiedLogText(log, 'pt').split('\n');
  assert.ok(lines.length <= 4, 'coalesce etapa/progresso: ' + lines.join(' | '));
  assert.match(lines.at(-1), /Página 297 de 301|3%/);
  assert.match(lines[0], /início da rodada/);
}
// Mudança de etapa de verdade não coalesce.
{
  const log = createUnifiedLog();
  log.push('stage', { what: 'Extraindo… — Página 10 de 301' }, 1);
  log.push('progress', { what: '3% · Extraindo…' }, 2);
  log.push('stage', { what: 'Livro escaneado detectado — 14 páginas' }, 3);
  log.push('progress', { what: '4% · Livro escaneado' }, 4);
  assert.equal(log.size, 4);
}
// ocr-etapa: 4 fases da mesma página = 1 linha, fase atual + idade.
{
  const log = createUnifiedLog();
  for (const [i, phase] of ['cache', 'renderizando', 'preprocessando', 'reconhecendo'].entries())
    log.push('ocr-stage', { what: 'local', page: 240, phase, width: 1600, lane: 0 }, 10000 + i * 1000);
  assert.equal(log.size, 1);
  const line = unifiedLogText(log, 'pt');
  assert.match(line, /p\.240/); assert.match(line, /etapa=reconhecendo/);
  assert.match(line, /faseHa=3s/);
  log.push('ocr-stage', { what: 'local', page: 241, phase: 'cache', width: 1600, lane: 0 }, 20000);
  assert.equal(log.size, 2, 'página nova não coalesce');
}
// ocr-page: veredito derivado dos chars (0 = sem texto, nunca sucesso).
assert.match(logEvent('pt', 'ocr-page', { page: 23, ms: 2365, chars: 0 }), /veredito=sem-texto/);
assert.match(logEvent('pt', 'ocr-page', { page: 17, ms: 2577, chars: 4 }), /veredito=pouco-texto/);
assert.match(logEvent('pt', 'ocr-page', { page: 1, ms: 4583, chars: 49 }), /veredito=ok/);
assert.match(logEvent('pt', 'ocr-page', { page: 1, index: 12, total: 14, chars: 0 }), /12\/14/);
// Cabeçalho da rodada: versão + aparelho em faixas, sem nome/chave.
{
  const e = sanitizeLogEntry('run-header',
    { what: '1.1.195', cores: 8, memGB: 4, online: 1, heapMB: 25, vis: 'visible', chave: 'sk-x' });
  const line = logEvent('pt', e.kind, e.data, 0);
  assert.match(line, /rodada v1\.1\.195/); assert.match(line, /nucleos=8/);
  assert.match(line, /memGB=4/); assert.match(line, /heapMB=25/);
  assert.doesNotMatch(line, /sk-x/);
}
// Tarefas longas: contagem + total + máximo (não só a última).
assert.match(logEvent('pt', 'longtask', { pages: 60, ms: 4200, maxMs: 380 }),
  /tarefas longas >50ms: 60 · totalMs=4200 · maxMs=380/);
// Preparando: heap/visibilidade quando existem (sinal, não sensor).
assert.match(logEvent('pt', 'preparing', { seconds: 33, what: 'página 240', heapMB: 31, vis: 'visible' }),
  /heapMB=31 · vis=visible/);
// Fiação no basico: cabeçalho, longtask com stats, preparing com heap.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /logUnified\('run-header'/);
assert.match(basico, /logUnified\('longtask'/);
assert.match(basico, /heapMB:.*usedJSHeapSize/);
console.log('log-otimizado-11194 ok');
