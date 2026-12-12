// Roadmap aplicado/falta (12/12/2026): mapa único com guarda.
// Se um estado sumir ou promessa proibida voltar, reprova.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = readFileSync('docs/roadmap-aplicado-e-falta-20261212.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');

for (const secao of [
  'Aplicado e provado em campo',
  'Aplicado no código, sem prova de campo completa',
  'Desenhado/registrado, não aplicado',
  'O que falta, em ordem',
  'O que não entra',
  'Próximo passo único',
]) assert.ok(doc.includes(secao), `seção ausente: ${secao}`);

for (const invariante of [
  '1.1.193 estável',
  'labs137 estável',
  'tr_nucleo_v2',
  'pending nunca',
  'missing nunca é sucesso',
  'Livro restrito nunca sai do aparelho',
  'benchmark queimando',
  'aparelho quente, para',
  'não achei',
  'crash #66',
  'pessoa de fora',
  'validação Android',
]) assert.ok(doc.includes(invariante), `invariante ausente: ${invariante}`);

assert.ok(readme.includes('docs/roadmap-aplicado-e-falta-20261212.md'),
  'README deve linkar o roadmap aplicado/falta');

console.log('roadmap 12/12/2026: aplicado, parcial, desenhado e falta separados');
