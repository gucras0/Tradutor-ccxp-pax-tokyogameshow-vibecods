// Patch cirúrgico G0-recovery (13/12/2026): propriedade, não causa.
// Nenhum não-finito chega ao <progress>; snapshot de completude
// determinístico; saída/PDF instrumentados sem texto/chave/nome.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressPctSafe } from '../assets/basico.js';
import { completenessDecision } from '../assets/ocr-rota.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'abc', Symbol('x'), 10n,
  { valueOf() { throw new Error('x'); } }, -5, 100.5]) {
  const r = progressPctSafe(bad, 'job');
  assert.ok(Number.isInteger(r) && r >= 0 && r <= 100, 'finito 0..100: ' + String(typeof bad));
  assert.equal(progressPctSafe(r), r, 'idempotente');
}
// Snapshot: mesmos inputs, mesma decisão e contagens nomeadas.
const d = completenessDecision({ parts: [{ translation: 'ok' }, { translation: '' }],
  totalParts: 2, pendingRepair: [2], suspectParts: [], uncertain: [], legitEmpty: [] });
assert.equal(d.complete, false);
assert.deepEqual(d.snapshot, { total: 2, prontas: 1, faltando: 1, invarianteOk: true, repair: 1,
  suspect: 0, uncertain: 0, legitEmpty: 0, complete: false });
const ok = completenessDecision({ parts: [{ translation: 'ok' }], totalParts: 1 });
assert.equal(ok.snapshot.complete, true);
// Instrumentação de saída/PDF e pintura com diagnóstico (sem silêncio).
for (const ev of ['output-ready', 'pdf-click', 'pdf-build-success', 'pdf-build-error', 'pintura-erro'])
  assert.ok(basico.includes(`'${ev}'`), 'log ' + ev);
// Identidade única da candidata.
const v = pkg.version.replaceAll('.', '\\.');
assert.match(basico, new RegExp(`APP_VERSION = '${v}'`));
assert.match(index, new RegExp(`v${v}`));
assert.match(index, new RegExp(`boot\\.js\\?v=${v}`));
// Hardening 14/12/2026: gate publicado, no CORE do SW, lock alinhado.
// Workflow NÃO exigido aqui: ele sobe pela interface do GitHub (403 na
// integração) e exigi-lo neste teste deixaria a suíte publicada vermelha
// sem defeito do produto; a ausência segue avisada no ci-local.
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const gate = readFileSync(new URL('../assets/gate.js', import.meta.url), 'utf8');
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
assert.match(api, new RegExp(`from ['"]\\.\/gate\\.js\\?v=${v}['"]`));
assert.ok(gate.includes('assertProjectExportAllowed'));
assert.ok(gate.includes('assertExportedPdfGate'));
assert.match(sw, /CORE_ESSENTIAL[\s\S]*v\('assets\/gate\.js'\)/);
assert.equal(lock.version, pkg.version);
assert.equal(lock.packages[''].version, pkg.version);
console.log('g0-recovery-1244 ok');
