// Campo 13/12/2026 15:12:49: reparo-resumo (sem part/total) caía
// no cálculo da barra, pct virava NaN e barra.value lançava
// "provided double value is non-finite", derrubando o fechamento
// com 39/39 guardadas. Progresso não-finito nunca chega ao DOM.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weightedBar, createTracker } from '../assets/terminal.js';
import { repairStage, progressPctSafe } from '../assets/basico.js';

for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'x']) {
  assert.ok(Number.isFinite(weightedBar({ extractFrac: bad, translateFrac: bad, qaFrac: bad })),
    'weightedBar finito para ' + String(bad));
  assert.ok(Number.isFinite(progressPctSafe(bad)), 'progressPctSafe finito');
}
assert.equal(progressPctSafe(94), 94);
assert.equal(progressPctSafe(150), 100);
assert.equal(progressPctSafe(-5), 0);
assert.equal(weightedBar({ extractFrac: 1, translateFrac: 1, qaFrac: 1 }), 96);

const tracker = createTracker();
tracker.setJob('j', { total: 2, weights: [Infinity, NaN] });
tracker.markDone('j', [1, 2]);
assert.ok(Number.isFinite(tracker.global().frac), 'tracker frac finito com peso torto');

let stagePct = null;
repairStage({ fixTotal: NaN, fixIndex: Infinity, part: undefined, total: undefined },
  (stage, pct) => { stagePct = pct; });
assert.ok(Number.isFinite(stagePct), 'repairStage pct finito');

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /p\.phase\?\.startsWith\('reparo-'\)\)return;/,
  'evento de reparo sem part/total não cai no cálculo da barra (livro)');
assert.ok((basico.match(/startsWith\('reparo-'\)/g) || []).length >= 2, 'livro e texto');
assert.match(basico, /\$\('barra'\)\.value = pctSafe\(barMax\)/,
  'barra só recebe valor finito');
assert.match(basico, /\$\('barra'\)\.value = pctSafe\(form\.pct,'formulario'\)/,
  'restaurar formulário não injeta pct não-finito');

console.log('progresso-nao-finito: reparo-resumo não derruba a barra ok');
