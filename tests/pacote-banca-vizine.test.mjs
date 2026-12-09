import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { consensusInspector, pipelineRole, pipelinePlan, rolePenalty } from '../assets/api.js?v=1.1.22';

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
assert.deepEqual(pipelinePlan([{ provider: 'watson' }, { provider: 'gemini', model: 'gemini-2.0-flash-lite' }]),
  { roles: ['auditor', 'batedor'], batedores: 1, redatores: 0, juizes: 0, auditores: 1 });
// Narrativa prefere batedor; crítica prefere redator; juiz/auditor reservados.
assert.ok(rolePenalty({ provider: 'gemini', model: 'gemini-2.0-flash-lite' }, false)
  < rolePenalty({ provider: 'watson' }, false));
assert.ok(rolePenalty({ provider: 'chatgpt', model: 'gpt-4o' }, true)
  < rolePenalty({ provider: 'deepseek', model: 'deepseek-reasoner' }, true));
console.log('pacote-banca-vizine ok');
