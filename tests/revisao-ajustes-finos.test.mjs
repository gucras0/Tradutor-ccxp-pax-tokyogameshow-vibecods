// Conferência 1.1.9 (IA externa sobre 1.1.7): substring no filtro do
// glossário e guarda NaN do normalizeKeyLimit não existiam na 1.1.8
// (containsTerm já usa fronteira Unicode, melhor que \b ASCII; a
// função não existe). Real: tier só pelo provedor ignorava o modelo.
import assert from 'node:assert';
import { modelTier } from '../assets/providers.js';
import { buildPrompt, containsTerm } from '../assets/api.js';
// termo curto não casa dentro de outra palavra
assert.equal(containsTerm('attack with care', 'ac'), false);
assert.equal(containsTerm('attack with care', 'hit'), false);
assert.equal(containsTerm('armor class (AC) rises', 'ac'), true);
const prompt = buildPrompt({ source: '<!-- página 1 -->\nAttack with care.' },
  [{ original: 'ac', translation: 'CA' }, { original: 'hit', translation: 'acerto' }]);
assert.ok(!prompt.includes('ac = CA') && !prompt.includes('hit = acerto'), 'falso positivo fora do prompt');
// tier pelo nome do modelo, provedor como reserva
assert.equal(modelTier('chatgpt', 'gpt-4o'), 'strong');
assert.equal(modelTier('chatgpt', 'gpt-4o-mini'), 'fast');
assert.equal(modelTier('gemini', 'gemini-2.5-pro'), 'strong');
assert.equal(modelTier('claude', 'claude-haiku-4-5'), 'fast');
assert.equal(modelTier('claude', 'claude-sonnet-4-5'), 'strong');
assert.equal(modelTier('deepseek', 'deepseek-reasoner'), 'strong');
assert.equal(modelTier('chatgpt', ''), 'fast');
assert.equal(modelTier('claude', ''), 'strong');
console.log('ok revisao-ajustes-finos modelTier/borda-de-palavra');
