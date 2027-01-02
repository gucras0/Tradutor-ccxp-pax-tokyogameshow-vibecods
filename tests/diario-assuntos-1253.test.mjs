import test from 'node:test'; import assert from 'node:assert'; import { readFileSync } from 'node:fs';
const diario = readFileSync(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
test('diario assuntos fatias entradas proprias', () => {
  for (const trecho of ['Assuntos 31–40','Assuntos 41–50','Assuntos 51–60','Assuntos 61–70','Assuntos 71–80','Assuntos 81–90','Assuntos 91–120','Assuntos 121–156','Lista eco 157–200 sem cobertura','Assuntos 157–200 completos']) assert.ok(diario.includes(trecho), trecho);
  assert.ok(diario.includes('Eco/lista não conta como cobertura'));
  assert.ok(diario.includes('ticket nunca acumula não é descartar ticket'));
});
test('versao 1.2.96', () => { assert.equal(readFileSync(new URL('../versao.txt', import.meta.url),'utf8').trim(),'1.2.174'); });
