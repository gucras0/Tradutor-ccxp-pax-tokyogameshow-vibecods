// CI GitHub 1.2.6 falhou 2m37 sem nome da falha na anotacao;
// licencas-js.html local tinha medicoes-ticket.js mas nao entrou
// no snapshot 1.2.4/1.2.6: teste LibreJS barra asset fora da
// tabela no GitHub e passa local. Delta Google auditado: OPFS
// streaming/n_ctx baixo/pipeline bitmap/COOP-COEP/log diagnostico.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const lic = read('licencas-js.html');
for (const f of readdirSync(new URL('assets/', root)).filter(n => n.endsWith('.js')))
  assert.ok(lic.includes(`assets/${f}`), `fora da tabela licencas: ${f}`);
const ci = read('ci-local.mjs');
assert.match(ci, /::error title=/, 'CI nomeia falha em anotacao GitHub');
assert.match(ci, /GITHUB_STEP_SUMMARY/, 'CI escreve resumo diagnostico');
const mod = await import('../assets/modelo-local.js');
assert.equal(typeof mod.perfilContextoBaixo, 'function');
const fraco = mod.perfilContextoBaixo({ deviceMemory: 4, crossOriginIsolated: false });
assert.equal(fraco.nCtx, 1024);
assert.equal(fraco.threads, 'single-thread-honesto-sem-coop-coep');
assert.match(fraco.texto, /OPFS streaming/);
assert.match(fraco.texto, /bitmap\/canvas liberado/);
assert.equal(read('versao.txt').trim(), '1.2.103');
console.log('ci-licencas-126 ok');
