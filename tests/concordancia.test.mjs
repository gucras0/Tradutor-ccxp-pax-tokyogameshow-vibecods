// Concordância: casos reais do Rifts + SAMPLE, incluindo falsos positivos.
// Rodar: node tests/concordancia.test.mjs
import assert from 'node:assert';
import { applyConcordance, concordanceIssues, correctionsReport } from '../assets/concordancia.js';

const glossary = [
  { original: 'Strain', translation: 'Tensão Máxima', gender: 'f' },
  { original: 'Rail Gun', translation: 'Canhão de Trilho', gender: 'm' },
  { original: 'Power Armor', translation: 'Armadura Energizada', gender: 'f' }
];
const fix = text => applyConcordance([text], glossary).texts[0];

// Artigo/possessivo colado e com distância
assert.equal(fix('seu Tensão Máxima subiu'), 'sua Tensão Máxima subiu');
assert.equal(fix('seu antiga Tensão Máxima'), 'sua antiga Tensão Máxima');
assert.equal(fix('uma nova Canhão de Trilho'), 'um novo Canhão de Trilho');
// Adjetivo/particípio depois do termo
assert.equal(fix('O Canhão de Trilho Média dispara'), 'O Canhão de Trilho Médio dispara');
assert.equal(fix('um Tensão Máxima alcançado'), 'uma Tensão Máxima alcançada');
assert.equal(fix('uma Armadura Energizada danificado e pesado'), 'uma Armadura Energizada danificada e pesada');
// Predicativo com cópula e relativo
assert.equal(fix('A Tensão Máxima foi alcançado ontem'), 'A Tensão Máxima foi alcançada ontem');
assert.equal(fix('Tensão Máxima que foi causado pelo tiro'), 'Tensão Máxima que foi causada pelo tiro');
// Plural/singular e numeral
assert.equal(fix('dois Canhão de Trilho'), 'dois Canhões de Trilho');
assert.equal(fix('os Tensão Máxima'), 'a Tensão Máxima');
assert.equal(fix('a Tensões Máximas foram alcançados'), 'as Tensões Máximas foram alcançadas');
assert.equal(fix('Canhões de Trilho são pesada'), 'Canhões de Trilho são pesados');
assert.equal(fix('um Canhões de Trilho'), 'um Canhão de Trilho');
// Pronome de retomada
assert.equal(fix('A Tensão Máxima subiu. Ele caiu.'), 'A Tensão Máxima subiu. Ela caiu.');
assert.equal(fix('O Canhão de Trilho, ela dispara.'), 'O Canhão de Trilho, ele dispara.');
// Título/tabela/maiúsculas
assert.equal(fix('CANHÃO DE TRILHO MÉDIA'), 'CANHÃO DE TRILHO MÉDIO');
assert.equal(fix('| Canhão de Trilho | Média |'), '| Canhão de Trilho | Médio |');
// SAMPLE
assert.equal(fix('SAMPLE: seu Tensão Máxima foi alcançado'), 'SAMPLE: sua Tensão Máxima foi alcançada');

// Falsos positivos: o que está certo não muda
for (const ok of [
  'sua Tensão Máxima alcançada',
  'o Canhão de Trilho médio',
  'A média do Canhão de Trilho é alta',
  'Canhão de Trilho média distância',
  'a força da Tensão Máxima é grande',
  'dois Canhões de Trilho pesados',
  'as Tensões Máximas foram alcançadas'
]) assert.equal(fix(ok), ok, ok);

// Relatório lista cada correção
const r = applyConcordance(['seu Tensão Máxima foi alcançado'], glossary);
assert.equal(r.fixes, 2);
assert.ok(correctionsReport(r.corrections).includes('"seu" → "sua"'));
assert.ok(concordanceIssues('seu Tensão Máxima', glossary).length === 1);
assert.equal(r.after.length, 0);

console.log('concordancia.test.mjs OK — Rifts + SAMPLE, sem falso positivo');
