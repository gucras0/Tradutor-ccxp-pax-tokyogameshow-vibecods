import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { auditoriaCodigoExternoSuperego }
  from '../assets/manga-page-pipeline.js';

// Relatorio swarmy externo 24/12 20:06 sobre CI v1.2.55.
// Certo: commit final verde, 403 workflows pendente.
// Derivas: campo novo virou campo de dados/API; [skip ci] em
// parte intermediaria virou ponto cego; IA nao fechar ticket
// virou backlog parado; qualidade intocada virou sem melhoria.
// Real: campo novo e teste de campo no Moto G15; intermediaria
// e arvore incompleta substituida, final roda suite inteira;
// IA nunca fecha ticket por decisao/prova do Gustavo;
// qualidade.js intocado e arquivo nao editado, suite 23/23.
test('derivas do relatorio swarmy CI nomeadas', () => {
  const codigo = [
    'campo novo consumido por integracoes, APIs, formularios',
    'skip ci cria ponto cego, reexecutar CI da parte 3/4 sem skip ci',
    'fechar tickets da rodada, backlog parado, IA nao fechou',
    'qualidade intocada significa sem melhoria ativa',
  ].join('\n');
  const a = auditoriaCodigoExternoSuperego({
    codigo, arquivoReal: 'docs/diario-de-desenvolvimento.md',
    estados: ['certo', 'errado', 'falta', 'arquivo-real', 'entrada',
      'saida', 'erro-nomeado', 'teste-sintetico', 'conta-nao-medida',
      'codigo-corrigido'],
  });
  assert.ok(a.defeitos.includes('campo-novo-como-campo-dados'));
  assert.ok(a.defeitos.includes('skip-ci-intermediario-ponto-cego'));
  assert.ok(a.defeitos.includes('ia-fechar-ticket-backlog'));
  assert.ok(a.defeitos.includes('qualidade-intocada-sem-melhoria'));
  assert.equal(a.decisaoPendente, true);
  assert.equal(a.fechamentoBloqueado, true);
  assert.equal(a.ticketAberto, true);
  assert.equal(a.medido, null);
});

test('real: skip ci so intermediario, final CI inteiro', () => {
  const d = readFileSync(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('partes intermediárias levam [skip ci]'));
  assert.ok(d.includes('só a parte final dispara CI e Pages'));
  assert.ok(d.includes('permissão workflows'));
  assert.ok(d.includes('campo novo é teste de campo'));
  assert.ok(d.includes('IA nunca fecha ticket'));
});

test('diario entrada relatorio swarmy CI derivas', () => {
  const d = readFileSync(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('Relatório swarmy externo do CI'));
  assert.ok(d.includes('não é campo de dados'));
});
