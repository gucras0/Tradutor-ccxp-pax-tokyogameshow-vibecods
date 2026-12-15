import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { assertProjectExportAllowed, gateParts } from '../assets/gate.js';
import { NLLB_META, checkLocalAiStorage, clearLocalAiCache, loadNllb } from '../assets/local-ia.js';
import { tokenCostSummary } from '../assets/token-base.js';

const check = (source, translation) => semanticContrastCheck({
  source, translation, sourceLanguage: 'en', targetLanguage: 'pt' });

test('LIC-265 detector: imperativo certo, parágrafo pareado, presente e negação', () => {
  assert.deepEqual(check('Open the closed door', 'Abra a porta fechada'), []);
  const long = check(
    'The blue door is open. He walked inside the room quietly and sat on the wooden chair near the old dusty window without saying anything.',
    'A porta preta está fechada. Ele entrou no quarto em silêncio e sentou na cadeira de madeira perto da janela velha empoeirada sem dizer nada.');
  assert.ok(long.some(i => /cor trocada/.test(i)));
  assert.ok(long.some(i => /antônimo/.test(i)));
  assert.ok(check('The door opens', 'A porta fecha').some(i => /antônimo/.test(i)));
  assert.ok(check('The blue door is not open', 'A porta azul está aberta')
    .some(i => /negação pode/.test(i)));
  assert.deepEqual(check('He felt blue all day', 'Ele se sentiu triste o dia todo'), []);
});

test('LIC-265 consumidor: detector alimenta gate e exportação barra', () => {
  const parts = [{ source: 'The blue door is open', translation: 'A porta preta está fechada' }];
  const qaIssuesByIndex = parts.map(p => check(p.source, p.translation));
  const records = gateParts(parts, { targetLanguage: 'pt', sourceLanguage: 'en', qaIssuesByIndex });
  assert.equal(records[0].verdict, 'SUSPEITA');
  assert.throws(() => assertProjectExportAllowed({
    targetLanguage: 'pt', sourceLanguage: 'en', verifyFix: { ok: true },
    parts, gateRecords: records, qaIssuesByIndex,
  }), /Exportação barrada/);
});

test('LIC-265 local-ia: pré-voo disco, confirmação e cancelamento sem baixar', async () => {
  clearLocalAiCache();
  assert.equal(NLLB_META.license, 'CC-BY-NC-4.0');
  assert.ok(NLLB_META.estimatedBytes >= 600 * 1024 * 1024);
  const lowNav = { storage: {
    estimate: async () => ({ quota: 500e6, usage: 200e6 }),
    persisted: async () => false } };
  assert.equal((await checkLocalAiStorage(lowNav)).ok, false);
  await assert.rejects(() => loadNllb({ checkStorage: true, nav: lowNav, confirmDownload: true }),
    /Espaço insuficiente/);
  await assert.rejects(() => loadNllb({ confirmDownload: false }), /confirmação explícita/);
  const ac = new AbortController(); ac.abort();
  await assert.rejects(() => loadNllb({ confirmDownload: true, signal: ac.signal }),
    err => err.name === 'AbortError');
});

test('LIC-265 custo: vetores sempre, dólar só pago declarado com preço', () => {
  const usage = { inputTokens: 1000, outputTokens: 200, cachedTokens: 800,
    thinkingTokens: 100, thinkingInOutput: false, usageIncomplete: false };
  const free = tokenCostSummary(usage, { inputPer1M: 0.1, outputPer1M: 0.4 }, { paidTier: false });
  assert.equal(free.costUSD, null);
  assert.equal(free.vectors.inputNormalTokens, 200);
  assert.equal(free.vectors.cachedTokens, 800);
  assert.equal(free.vectors.thinkingTokens, 100);
  assert.equal(tokenCostSummary(usage, null, { paidTier: true }).costUSD, null);
  const paid = tokenCostSummary(usage,
    { inputPer1M: 0.1, cachePer1M: 0.025, outputPer1M: 0.4 }, { paidTier: true });
  assert.ok(Math.abs(paid.costUSD - 0.00016) < 1e-12);
  assert.equal(tokenCostSummary({ ...usage, usageIncomplete: true },
    { inputPer1M: 0.1, outputPer1M: 0.4 }, { paidTier: true }).costUSD, null);
});
