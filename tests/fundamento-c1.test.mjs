// Fundamento C1 (14/12/2026, plano fechado): a camada 1 só fecha
// quando o software abre em ambiente limpo e encontra todas as peças.
// C1-001 imports locais existem; C1-002 package==lock; C1-003 versão
// única; C1-004 módulos críticos no CORE do SW; C1-005/006 workflow
// CI local existe e roda ci-local; C1-007 estrutural é falha, não
// aviso (ci-local); C1-008 persistência→recuperação é provada nos
// testes de checkpoint/Retomar, aqui só o contrato de presença.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

// C1-001: todo import local relativo em assets/*.js aponta p/ arquivo real.
const missing = [];
for (const f of readdirSync(new URL('assets/', root)).filter(x => x.endsWith('.js'))) {
  const text = read('assets/' + f);
  for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*)['"](\.\/[\w.-]+\.js)(?:\?v=[^'"]*)?['"]/g))
    if (!existsSync(new URL('assets/' + m[1].slice(2), root)))
      missing.push(`assets/${f} -> ${m[1]}`);
}
assert.deepEqual(missing, [], 'imports locais quebrados: ' + missing.join('; '));

// C1-002 + C1-003: package, lock, APP_VERSION e index na mesma versão.
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
assert.equal(lock.version, pkg.version, 'lock.version == package.version');
assert.equal(lock.packages?.['']?.version, pkg.version, 'lock.packages[""] == package');
assert.match(read('assets/basico.js'),
  new RegExp(`APP_VERSION = '${pkg.version.replaceAll('.', '\\.')}'`), 'APP_VERSION única');
assert.ok(read('index.html').includes('?v=' + pkg.version), 'index ?v= única');

// C1-004: módulos críticos do boot/exportação no CORE_ESSENTIAL do SW,
// incluindo document-ir (import estático novo do api.js).
const sw = read('sw.js');
const core = sw.slice(sw.indexOf('CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
for (const mod of ['basico', 'api', 'layout', 'gate', 'document-ir', 'hash', 'zip', 'exportar'])
  assert.ok(core.includes(`v('assets/${mod}.js')`), `SW CORE sem assets/${mod}.js`);
// E todo módulo importado estaticamente pelo api.js está no CORE.
const api = read('assets/api.js');
for (const m of api.matchAll(/from '\.\/([\w-]+)\.js\?v=/g))
  assert.ok(core.includes(`v('assets/${m[1]}.js')`),
    `api.js importa ${m[1]}.js fora do SW CORE`);

// C1-005/006: workflow local existe, Node 22, npm ci, ci-local.
assert.ok(existsSync(new URL('.github/workflows/ci.yml', root)), 'workflow ci.yml local');
const wf = read('.github/workflows/ci.yml');
for (const need of ["node-version: '22'", 'cache: npm',
  'npm ci --ignore-scripts --no-audit --no-fund', 'node ci-local.mjs'])
  assert.ok(wf.includes(need), 'workflow sem ' + need);

// C1-007: ci-local trata workflow ausente como FALHA, não aviso.
const ci = read('ci-local.mjs');
assert.ok(!/aviso: \.github\/workflows\/ci\.yml ausente/.test(ci),
  'ci-local não pode só avisar workflow ausente');
assert.ok(/throw new Error\('[^']*ci\.yml/.test(ci),
  'ci-local lança erro nomeando ci.yml ausente');

console.log('fundamento-c1 ok versao=' + pkg.version);
