import assert from 'node:assert/strict';
import { MODEL_PRICES, PRICE_TABLE_AS_OF, priceFor, formatMoney } from '../assets/providers.js';
import { estimateCallCost, estimateBookTranslation, routeCostPenalty } from '../assets/api.js';
import * as basico from '../assets/basico.js';

// Tabela datada com fonte/moeda/cache em cada linha conhecida.
assert.equal(PRICE_TABLE_AS_OF, '2026-12-09');
for (const [k, v] of Object.entries(MODEL_PRICES)) {
  assert.match(k, /:/, k); assert.equal(v.currency, 'USD', k);
  assert.match(v.source, /^https:\/\//, k); assert.ok(v.inputPer1M > 0 && v.outputPer1M > 0, k);
}
// Modelo padrão do provedor resolve; fora da tabela = desconhecido.
assert.equal(priceFor('chatgpt').model, 'gpt-4.1-mini');
assert.equal(priceFor('nvidia'), null);
assert.equal(priceFor('mistral'), null, 'fonte divergente fica fora, sem chute');
assert.equal(priceFor('ollama').inputPer1M, 0, 'local sem custo de API');
// Injetado (plano da pessoa) vence a tabela.
assert.equal(priceFor('chatgpt', 'gpt-4.1-mini', { 'gpt-4.1-mini': { inputPer1M: 9, outputPer1M: 9 } }).inputPer1M, 9);
// Conta: entrada/saída separados, faixa min<approx<max, cache barateia.
const semCache = estimateCallCost({ prompt: 'x'.repeat(40000), provider: 'claude' });
const comCache = estimateCallCost({ prompt: 'x'.repeat(40000), provider: 'claude', cachedInputChars: 4000 });
assert.ok(semCache.costRange.min < semCache.costRange.approx && semCache.costRange.approx < semCache.costRange.max);
assert.ok(comCache.costRange.approx < semCache.costRange.approx, 'cache reaproveitado barateia');
assert.equal(semCache.price.cachedInputPer1M, 0.30);
assert.equal(semCache.price.cacheWritePer1M, 3.75);
// Batch usa preço de lote quando pedido.
const batch = estimateCallCost({ prompt: 'x'.repeat(40000), provider: 'chatgpt', batch: true });
const normal = estimateCallCost({ prompt: 'x'.repeat(40000), provider: 'chatgpt' });
assert.ok(batch.costRange.approx < normal.costRange.approx);
// Pico DeepSeek entra no máximo da faixa.
const ds = estimateCallCost({ prompt: 'x'.repeat(40000), provider: 'deepseek' });
assert.equal(ds.price.peakMultiplier, 2);
assert.ok(ds.costRange.max > ds.costRange.approx * 2);
// Desconhecido honesto.
const desc = estimateCallCost({ prompt: 'x'.repeat(4000), provider: 'nvidia' });
assert.equal(desc.price.known, false); assert.equal(desc.costRange, null);
// Livro: preço conhecido soma com approx e moeda; desconhecido não inventa.
const proj = { pages: [1, 2], parts: [{ source: 'a'.repeat(8000) }, { source: 'b'.repeat(8000) }], glossary: [] };
const livro = estimateBookTranslation(proj, { provider: 'gemini' });
assert.ok(livro.costRange.approx > 0 && livro.costRange.currency === 'USD' && livro.price.known);
assert.equal(estimateBookTranslation(proj, { provider: 'nvidia' }).costRange, null);
// Roteador de custo usa a tabela (narrativa prefere barata).
assert.ok(routeCostPenalty({ provider: 'claude' }, false) > routeCostPenalty({ provider: 'deepseek' }, false));
assert.equal(routeCostPenalty({ provider: 'claude' }, true), 0);
// Tela básica: com chave conhecida mostra dinheiro; sem, desconhecido.
const files = [{ name: 'livro.pdf', chars: 400000 }];
const comChave = basico.estimateBreakdown(files, 2, [{ provider: 'gemini' }]);
assert.ok(comChave.price.known && comChave.price.cost.max > comChave.price.cost.min);
assert.match(basico.estimateLines(files, 2, [{ provider: 'gemini' }]).join('\n'), /Preço estimado: US\$/);
assert.equal(basico.estimateBreakdown(files, 1, []).price.known, false);
assert.match(basico.estimateLines(files, 1, [{ provider: 'nvidia' }]).join('\n'), /desconhecido/);
assert.equal(formatMoney(1.5), 'US$1,50');
console.log('precos-tokens ok');
