import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { gateParts } from '../assets/gate.js';
import { createNeuralTranslator } from '../assets/neurotranslation.js';
import { clearLocalAiCache } from '../assets/local-ia.js';
import { createTokenBaseline, normalizeUsage, tokenBaselineVerdict, tokenCostSummary } from '../assets/token-base.js';

const check = (source, translation) => semanticContrastCheck({
  source, translation, sourceLanguage: 'en', targetLanguage: 'pt' });

test('LIC-266 detector: misto certo não acusa, ponto-e-vírgula não esconde', () => {
  assert.deepEqual(check('Closed eyes, open mind', 'Olhos fechados, mente livre'), []);
  assert.deepEqual(check('Red wine and dark bread', 'Vinho tinto e pão preto'), []);
  const parts = [{
    source: 'The blue door is open. He walked slowly into the dark hall and looked at the old painting on the wall for a very long time.',
    translation: 'A porta preta está fechada; ele entrou devagar no corredor escuro e olhou para a pintura antiga na parede por muito tempo.',
  }];
  const qaIssuesByIndex = parts.map(p => check(p.source, p.translation));
  assert.ok(qaIssuesByIndex[0].some(i => /cor trocada/.test(i)));
  assert.ok(qaIssuesByIndex[0].some(i => /antônimo/.test(i)));
  assert.equal(gateParts(parts, { targetLanguage: 'pt', sourceLanguage: 'en', qaIssuesByIndex })[0].verdict, 'SUSPEITA');
});

test('LIC-266 neurotradução: adaptador real exige confirmação e disco', async () => {
  clearLocalAiCache();
  await assert.rejects(
    () => createNeuralTranslator({ sourceLanguage: 'inglês', targetLanguage: 'guarani' }),
    /confirmação explícita/);
});

test('LIC-266 custo: preço inválido ou cache sem preço não vira dólar', () => {
  const u = normalizeUsage({ promptTokenCount: 1000, candidatesTokenCount: 200,
    cachedContentTokenCount: 800, totalTokenCount: 1200 });
  assert.equal(tokenCostSummary(u, { inputPer1M: NaN, outputPer1M: 0.4 }, { paidTier: true }).costUSD, null);
  assert.equal(tokenCostSummary(u, { inputPer1M: -5, outputPer1M: 0.4, cachePer1M: 0.025 }, { paidTier: true }).costUSD, null);
  const semCache = tokenCostSummary(u, { inputPer1M: 0.1, outputPer1M: 0.4 }, { paidTier: true });
  assert.equal(semCache.costUSD, null);
  assert.equal(semCache.reason, 'sem-preco-cache');
});

test('LIC-266 economia: mesmas unidades avaliadas e custo decide com preço', () => {
  const mk = (usage) => {
    const tb = createTokenBaseline();
    tb.record({ unit: 'p1', usage, ok: true });
    tb.markQuality('p1', true);
    return tb.summary();
  };
  const before = mk({ inputTokens: 1000, outputTokens: 200, cachedTokens: 0, totalTokens: 1200 });
  const after = mk({ inputTokens: 1000, outputTokens: 200, cachedTokens: 800, totalTokens: 1200 });
  assert.deepEqual(before.qualityUnits, ['p1']);
  const price = { inputPer1M: 0.1, cachePer1M: 0.025, outputPer1M: 0.4 };
  const v = tokenBaselineVerdict(before, after, { paidTier: true, priceBefore: price, priceAfter: price });
  assert.equal(v.economy, true);
  assert.ok(v.savedUSD > 0);
  const outra = { ...after, qualityUnits: ['p2'] };
  assert.equal(tokenBaselineVerdict(before, outra, { paidTier: true, priceBefore: price, priceAfter: price }).economy, false);
});
