// O repositório abre dizendo a verdade do estado: ainda não está
// pronto e a comunidade é convidada a testar. A frase exata pedida
// pelo Gustavo fica no topo dos dois READMEs principais.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const frase = 'Not Ready Yet. Please try it for us.';
for (const arquivo of ['README.md', 'README.en.md']) {
  const texto = readFileSync(new URL('../' + arquivo, import.meta.url), 'utf8');
  assert.ok(texto.includes(frase), arquivo + ' sem a frase exata no topo');
  assert.ok(texto.indexOf(frase) < texto.indexOf('## '),
    arquivo + ': frase precisa vir antes da primeira seção');
}
const pt = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
assert.ok(pt.includes('Ainda não está pronto. Por favor, testem para a gente.'),
  'README.md sem a tradução em português da frase');

console.log('ok: Not Ready Yet. Please try it for us. no topo dos READMEs');
