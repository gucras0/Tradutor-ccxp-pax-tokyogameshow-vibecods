import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { VOZES_SWARMY, NIVEIS_SWARMY,
  auditoriaCodigoExternoSuperego }
  from '../assets/manga-page-pipeline.js';

// Correcao externa 24/12 20:08: acertou ticket aberto/decisao,
// mas renomeou as sete vozes e os catorze niveis da capsula e
// trouxe Python conceitual sem arquivo real. Real: guardiao do
// enquadre, trabalhadora, revisora, adversaria, bibliotecaria,
// observador do processo, integradora; niveis entrada..licenca
// e campo. Campo novo segue teste de campo, nao campo de dados.
test('nomes reais sete vozes e catorze niveis', () => {
  assert.deepEqual([...VOZES_SWARMY], ['guardiao', 'trabalhadora',
    'revisora', 'adversaria', 'bibliotecaria', 'observador',
    'integradora']);
  assert.deepEqual([...NIVEIS_SWARMY], ['entrada', 'deteccao',
    'ordem', 'plano', 'rascunho-sai-residencia',
    'residente-contexto-fechado', 'barreira-geometria',
    'teto-cancelamento', 'mascara', 'reconstrucao', 'letra',
    'controle-tipo', 'medicao-honesta', 'licenca-campo']);
});

test('vozes/niveis renomeados e python conceitual nomeados', () => {
  const codigo = [
    'Voz Tecnica, Voz Operacional, Voz de Auditoria',
    'Nivel 1 Sintaxe token, Nivel 14 Ecossistema',
    'class Campo: pass # exemplo ilustrativo conceitual',
    'campo gravado e campo de dados, nao teste de campo',
  ].join('\n');
  const a = auditoriaCodigoExternoSuperego({ codigo,
    arquivoReal: '', estados: ['certo', 'errado', 'falta',
      'arquivo-real', 'entrada', 'saida', 'erro-nomeado',
      'teste-sintetico', 'conta-nao-medida', 'codigo-corrigido'] });
  assert.ok(a.defeitos.includes('vozes-swarmy-renomeadas'));
  assert.ok(a.defeitos.includes('niveis-swarmy-renomeados'));
  assert.ok(a.defeitos.includes('python-conceitual-sem-arquivo-real'));
  assert.ok(a.defeitos.includes('campo-novo-como-campo-dados'));
  assert.equal(a.decisaoPendente, true);
  assert.equal(a.fechamentoBloqueado, true);
  assert.equal(a.medido, null);
});

test('diario entrada correcao relatorio vozes niveis', () => {
  const d = readFileSync(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('Correção externa do relatório swarmy'));
  assert.ok(d.includes('guardiã do enquadre'));
  assert.ok(d.includes('licença e campo'));
});
