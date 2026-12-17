import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ticket #139 (v1.1.354): cliques repetidos no Traduzir sem etapa
// nova no log — bloqueio (outra aba com o lock / sem arquivo após
// apagar-remover) só ia pro texto do assistente e o botão parecia
// morto. Bloqueio tem que aparecer na etapa e no erro, e entrar
// no log da sessão.
const basico = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const start = basico.indexOf("$('traduzir').addEventListener('click'");
assert.ok(start > 0, 'handler do Traduzir existe');
const handler = basico.slice(start, start + 14000);

assert.match(handler, /const naoComecou = msg => \{/,
  'helper de bloqueio visível existe no handler');
assert.match(handler, /\$\('etapa'\)\.textContent = 'Não começou: ' \+ msg/,
  'bloqueio aparece na etapa, não só no assistente');
assert.match(handler, /\$\('erro'\)\.className = 'on'; \$\('erro'\)\.textContent = msg/,
  'bloqueio aparece no erro visível');
assert.match(handler, /logUnified\('stage', \{ what: 'Não começou: ' \+ msg \}\)/,
  'bloqueio entra no log da sessão (ticket mostra o motivo)');
assert.match(handler, /if \(erasingSaved\) \{ naoComecou\(/,
  'apagando guardado bloqueia com feedback visível');
assert.match(handler, /if \(problem\) \{[^}]*naoComecou\(problem\)/,
  'validação (sem arquivo/chave) bloqueia com feedback visível');
assert.match(handler, /if \(!releaseRunLock\) \{[\s\S]{0,900}?naoComecou\(/,
  'outra aba com o lock bloqueia com feedback visível');
console.log('botao-traduzir-bloqueio-visivel-354 OK');
