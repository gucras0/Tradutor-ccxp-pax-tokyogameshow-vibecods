// v492: bibliografia honesta. A lista "Referências" do README não
// declarava nível de leitura, ao contrário da regra do referencial
// teórico (não lido é NÃO LIDO). Sem inventar leitura de ninguém:
// nível não declarado nesta lista = NÃO LIDO integral declarado.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const ini = readme.indexOf('### Referências');
assert.ok(ini >= 0, 'seção Referências existe');
const fim = readme.indexOf('\n## ', ini);
const secao = readme.slice(ini, fim > ini ? fim : undefined);
const itens = secao.split('\n').filter(l => l.startsWith('- '));
assert.ok(itens.length >= 10, `referências listadas: ${itens.length}`);
assert.match(secao, /NÃO LIDO/, 'seção declara NÃO LIDO sem inventar leitura');
assert.match(secao, /nível de leitura/i, 'seção nomeia nível de leitura');
assert.match(secao, /REFERENCIAL-TEORICO\.md/, 'aponta o referencial com nível por obra');
assert.doesNotMatch(secao, /LIDO integral(?! declarado)/, 'não promove leitura integral sem prova');
console.log(`bibliografia-lido-492: ${itens.length} referências, nível declarado sem inventar fonte`);
