// Passo 3 (12/12/2026): boot enxuto atrás de flag, sem apagar dado.
// Vermelho antes da 1.1.213: modelo-local entrava em import estático
// no topo de basico.js e o loader do index usava ?r=Date.now().
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const basico = readFileSync('assets/basico.js', 'utf8');
const index = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

assert.ok(!/^import .*modelo-local\.js/m.test(basico),
  'modelo-local não pode entrar em import estático no boot');
assert.ok(basico.includes("import('./modelo-local.js?v=" + V + "')"),
  'modelo-local deve carregar sob demanda, versionado');
assert.ok(basico.includes('tr_nucleo_v2'), 'flag tr_nucleo_v2 ausente');
assert.ok(basico.includes('nucleo=1'), 'flag por ?nucleo=1 ausente');
assert.ok(!index.includes('?r='+''), 'loader não pode usar timestamp aleatório');
assert.ok(!index.includes('Date.now()'), 'loader não pode misturar versão com Date.now()');
assert.ok(index.includes('v' + V + ' estável'), 'rodapé deve dizer v' + V + ' estável');
assert.ok(basico.includes("APP_VERSION = '" + V + "'"), 'APP_VERSION deve ser ' + V);
// Invariantes que a flag nunca desliga: continuam no código do núcleo.
for (const termo of ['pending', 'Retomar', 'missionOn'])
  assert.ok(basico.includes(termo), `invariante ${termo} sumiu`);
// Service worker: modelo-local continua no pacote offline completo,
// mas não no pré-cache essencial da abertura.
const core = sw.slice(sw.indexOf('CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
assert.ok(!core.includes('modelo-local'), 'modelo-local não entra no CORE_ESSENTIAL');
assert.ok(sw.includes("'modelo-local'"), 'modelo-local continua no offline completo');

console.log('passo3 boot núcleo 1.1.213: flag desligada por padrão, modelo local sob demanda, sem timestamp');
