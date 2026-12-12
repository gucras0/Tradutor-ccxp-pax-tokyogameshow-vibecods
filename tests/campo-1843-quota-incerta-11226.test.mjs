import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const api=readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
// Print 18:43: PerDay desativa chave; fatal não pode virar 401 auth.
assert.match(api,/disabledReason.*quotaDaily|quotaDaily.*disabledReason/s,'motivo quota guardado');
assert.match(api,/quota diária.*todas|todas.*quota diária/is,'fatal quota honesto');
assert.doesNotMatch(api,/if \(!live\.length\) throw providerError\('Todas as chaves falharam/,'fatal cego 401 removido');
// Falha definitiva conhecida limpa incerta; sucesso já limpava.
assert.match(api,/status: 'falhou'/,'worker avisa falha definitiva');
assert.match(basico,/e\.status === 'falhou'/,'basico limpa incerta na falha');
assert.match(basico,/Estimativa antes de gastar:.*livro inteiro/s,'estimativa total rotulada');
assert.match(basico,/por parte/,'estimativa por parte rotulada');
console.log('ok campo-1843-quota-incerta-11226');
