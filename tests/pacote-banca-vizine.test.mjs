import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { consensusInspector, pipelineRole, pipelinePlan, rolePenalty, exodiaPlan, isCriticalPart } from '../assets/api.js?v=1.1.129';

const pacote = readFileSync('docs/pacote-banca-vizine.md', 'utf8');
for (const need of ['Consenso explicado', 'trigramas', 'medoide', 'outlier',
  'não** é agrupamento por', 'Métricas: definição', 'Demo offline',
  'Testes de emboscada', 'Checklist de campo', 'não baixar na banca',
  'Fé pública continua sendo do tradutor juramentado'])
  assert.ok(pacote.includes(need), 'pacote sem: ' + need);
// Roteiro não pode voltar a dizer que QR/P2P são roadmap (entraram).
const roteiro = readFileSync('docs/roteiro-banca-5min.md', 'utf8');
assert.ok(!roteiro.includes('imagem é roadmap') && !roteiro.includes('P2P é roadmap'));
assert.ok(roteiro.includes('pacote-banca-vizine'));
// Demo é sintética e diz isso na primeira linha.
const demo = readFileSync('docs/demo-banca-ucraniano.txt', 'utf8');
assert.ok(demo.startsWith('DOCUMENTO SINTÉTICO') && demo.includes('КЗпП'));
// Exemplo da banca: alucinação minoritária vira outlier, não eleita.
const insp = consensusInspector([
  'Rescisão do contrato de trabalho por justa causa conforme o Artigo 40 do KZpP.',
  'Rescisão do contrato de trabalho por justa causa com base no Artigo 40 do KZpP.',
  'Liberação do contrato de negócios por artigo número 40 das regras.']);
assert.notEqual(insp.chosenIndex, 2);
assert.equal(insp.candidates[2].outlier, true);
// Pipeline heterogêneo: papel pelo modelo real da chave.
assert.equal(pipelineRole({ provider: 'watson' }), 'auditor');
assert.equal(pipelineRole({ provider: 'deepseek', model: 'deepseek-reasoner' }), 'juiz');
assert.equal(pipelineRole({ provider: 'chatgpt', model: 'gpt-4o' }), 'redator');
assert.equal(pipelineRole({ provider: 'gemini', model: 'gemini-2.0-flash-lite' }), 'batedor');
const plano = pipelinePlan([{ provider: 'watson' }, { provider: 'gemini', model: 'gemini-2.0-flash-lite' }]);
assert.deepEqual(plano.roles, ['auditor', 'batedor']);
assert.equal(plano.auditores, 1); assert.equal(plano.batedores, 1);
// Êxodia 5 peças: falta juiz/redator é dito, não fingido; completo só com as 5.
assert.deepEqual(plano.exodia.faltando, ['juiz', 'redator']);
assert.equal(plano.exodia.completo, false);
const completo = exodiaPlan([{ provider: 'gemini' }, { provider: 'deepseek', model: 'deepseek-reasoner' },
  { provider: 'claude' }, { provider: 'watson' }]);
assert.equal(completo.completo, true);
assert.deepEqual(exodiaPlan([]).faltando, ['batedor', 'juiz', 'redator', 'muralha', 'operario']);
// Litígio detectado local vira parte crítica sem chamada extra.
assert.ok(isCriticalPart('Звільнення за статтею 40 КЗпП, догана'));
assert.ok(!isCriticalPart('Era uma vez um dragão na montanha.'));
// Narrativa prefere batedor; crítica prefere redator; juiz/auditor reservados.
assert.ok(rolePenalty({ provider: 'gemini', model: 'gemini-2.0-flash-lite' }, false)
  < rolePenalty({ provider: 'watson' }, false));
assert.ok(rolePenalty({ provider: 'chatgpt', model: 'gpt-4o' }, true)
  < rolePenalty({ provider: 'deepseek', model: 'deepseek-reasoner' }, true));
console.log('pacote-banca-vizine ok');
