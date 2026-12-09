// Carga: seção Glossário de livro de regras + prosa TXT/MD (revisão do
// Claude conferida no código local, 08/12/2026; .md conferido depois, 1.1.3). Apêndice devolvia 0 termos porque a
// maioria era calculada sobre o livro inteiro; prosa com vírgula virava
// termo porque TXT/MD aceitava tudo que parseGlossary parseava.
import assert from 'node:assert/strict';
import * as basico from '../assets/basico.js';
import * as api from '../assets/api.js';
const run = (filename, text) => {
  const c = basico.glossaryCollector(api, { filename });
  c.push(text);
  return c.finish().map(t => t.original);
};

// Livro de regras: 200 linhas de prosa + apêndice Glossário com 3 termos.
const prose = Array.from({ length: 200 },
  (_, i) => `O vampiro caminhou pela noite escura da cidade, numero ${i}.`).join('\n');
assert.deepEqual(
  run('livro.pdf', prose + '\nApêndice: Glossário\nVampire,Vampiro\nWerewolf,Lobisomem\nMage,Mago\n'),
  ['Vampire', 'Werewolf', 'Mage'], 'apêndice Glossário devolveu 0 termos');
// Título da seção com sufixo e prosa depois dos termos não contamina.
assert.deepEqual(
  run('livro.pdf', prose + '\nApêndice B: Glossário de termos\nVampire,Vampiro\n' +
    'Texto corrido depois da lista, com vírgula e ponto final.\nMage,Mago\n'),
  ['Vampire', 'Mage']);
// Frase de prosa citando glossário não abre seção nem vira termo.
assert.deepEqual(run('livro.pdf', 'Consulte o glossário no fim, por favor\nVampire,Vampiro\n'), []);
// PDF só com glossário (sem prosa antes) segue funcionando.
assert.deepEqual(run('livro.pdf', 'Glossário\nVampire,Vampiro\nWerewolf,Lobisomem'),
  ['Vampire', 'Werewolf']);

// TXT/MD de prosa com vírgula: nenhum termo falso.
assert.deepEqual(run('carga.txt',
  'Era uma vez, numa terra distante e fria\nO heroi partiu, levando sua espada velha\nSeasoned,Experiente\n'),
  [], 'prosa TXT virou termo');
// TXT glossário de verdade e tabela Markdown seguem entrando.
assert.deepEqual(run('glossario.txt', 'Seasoned,Experiente\nSmite,Ferir\nArmor Class,Classe de Armadura\n'),
  ['Seasoned', 'Smite', 'Armor Class']);
assert.deepEqual(run('glossario.md', '| Original | Tradução |\n|---|---|\n| Vampire | Vampiro |\n| Mage | Mago |\n'),
  ['Vampire', 'Mage']);
// Linha acima de 200 caracteres nunca é guardada como termo.
assert.deepEqual(run('glossario.txt', 'Seasoned,Experiente\n' + 'x'.repeat(150) + ',' + 'y'.repeat(80) + '\n'),
  ['Seasoned']);
// CSV explícito mantém termo longo (arquivo tabular é glossário declarado).
assert.equal(run('carga.csv',
  'Termo Longo Com Muitas Palavras Aqui,Traducao Tambem Longa Com Muitas Palavras\n').length, 1);
// Casos do .md do Claude (1.1.3): título Markdown, fim da seção, CSV longo.
assert.deepEqual(run('regras.md', 'Prosa, com virgula aqui.\n# Glossary\nHunter,Cacador\nBeast,Fera\n'),
  ['Hunter', 'Beast']);
assert.deepEqual(run('regras.txt', 'Terminologia\nVampire,Vampiro\n'), ['Vampire']);
assert.deepEqual(run('regras.txt', 'Glossário\nVampire,Vampiro\n' +
  'Isto e prosa comum, sem termo nenhum aqui.\n'.repeat(60) + 'Smite,Ferir\n'), ['Vampire']);
assert.equal(run('g.csv', 'Long,' + 'palavra '.repeat(30).trim() + '\n').length, 1);
console.log('carga: seção Glossário achada, prosa TXT/MD sem termo falso OK');
