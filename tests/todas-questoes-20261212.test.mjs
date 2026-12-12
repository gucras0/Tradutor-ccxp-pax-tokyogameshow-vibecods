// Todas as questões (12/12/2026): resolver único com guarda.
// Se uma questão sumir do documento, o teste reprova.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = readFileSync('docs/todas-questoes-20261212.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');

for (const secao of [
  'Equações (NVIDIA/Nemotron, Grok e as outras IAs)',
  'Aula, bibliografia e súmula',
  'Assistente pessoal do livro',
  'Estrutura sugerida pelo Google IA',
  'Passo 3 (boot enxuto)',
]) assert.ok(doc.includes(secao), `seção ausente: ${secao}`);

for (const invariante of [
  'pending nunca some nem subtrai',
  'missing nunca é sucesso',
  'livro restrito nunca sai do aparelho',
  'benchmark queimando',
  'aparelho quente',
  'tr_nucleo_v2',
  'caminho A',
  'Bishop',
  'Goodfellow',
  'Géron',
  'não achei',
  'nextHopProtocol',
  'trial, não servidor',
  'consenso',
  'validação Android',
]) assert.ok(doc.includes(invariante), `invariante ausente: ${invariante}`);

// Sem promessa proibida: equação não garante calor/economia/livro grande.
assert.ok(doc.includes('Frase proibida sem prova'));
assert.ok(!/garante que não esquenta(?!.*proibida)/.test(doc.replace('Frase proibida sem prova: "a equação garante que não esquenta,', '')),
  'promessa de não esquentar fora da frase proibida');
// Sem SaaS como caminho: servidor/banco/gateway só como o que não entra.
assert.ok(doc.includes('O que não entra: servidor nosso'));
assert.ok(readme.includes('docs/todas-questoes-20261212.md'),
  'README deve linkar o resolver de todas as questões');

console.log('todas as questões 12/12/2026: equações, aula, assistente, Google e Passo 3 num resolver só');
