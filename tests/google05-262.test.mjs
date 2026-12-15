// LIC-262: SWARM-GOOGLE-05 auditada — retry na mesma chave não
// some, summary sem zero fingido, inversão barra gateComplete.
import test from 'node:test';
import assert from 'node:assert/strict';
import { settleKeyCall } from '../assets/api.js';
import { createTokenBaseline, formatTokenBaseline } from '../assets/token-base.js';
import { completeByVerdict, assertProjectExportAllowed } from '../assets/gate.js';
import { consolidateAudit } from '../assets/basico.js';

test('settleKeyCall preserva retry na mesma chave', () => {
  const ks = [{ calls: 0, failures: 0 }];
  settleKeyCall(ks, [0, 0], 0, { inputTokens: 100, outputTokens: 50, totalTokens: 150 });
  assert.equal(ks[0].calls, 2);
  assert.equal(ks[0].responded, 1);
  assert.equal(ks[0].failed, 1);
  assert.equal(ks[0].calls, ks[0].responded + ks[0].failed);
  assert.equal(ks[0].usage.totalTokens, 150);
  assert.equal(ks[0].usageUnknown, 1);
  const ks2 = [{ calls: 0, failures: 0 }];
  settleKeyCall(ks2, [], 0, { inputTokens: 40, outputTokens: 20, totalTokens: 60 });
  assert.equal(ks2[0].calls, 1); assert.equal(ks2[0].responded, 1);
  const ks3 = [{ calls: 0, failures: 0 }];
  settleKeyCall(ks3, [-1, 0], null, null);
  assert.equal(ks3[0].calls, 1); assert.equal(ks3[0].failed, 1);
});

test('token-base summary: campo nunca medido é null, não zero', () => {
  const b = createTokenBaseline();
  b.record({ unit: 1, provider: 'x', usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 }, ok: true });
  const s = b.summary();
  assert.equal(s.inputTokens, 10);
  assert.equal(s.cachedTokens, null);
  assert.equal(s.thinkingTokens, null);
  assert.match(formatTokenBaseline(s), /cache=nao-medido/);
  const b2 = createTokenBaseline();
  b2.record({ unit: 1, provider: 'x', usage: null, ok: false });
  const s2 = b2.summary();
  assert.equal(s2.totalTokens, null);
  assert.equal(s2.usefulTokens, null);
  assert.equal(s2.retryTokens, null);
});

test('ZIP28: inversão de sentido barra complete e exportação', () => {
  const records = [{ index: 1, verdict: 'ACEITA', reasons: [] }];
  const verifyFix = { ok: false, issues: ['Possível inversão de sentido (antônimo): original diz "open", tradução traz o oposto — conferir e corrigir.'] };
  const comp = completeByVerdict(records, { totalParts: 1, verifyFix });
  assert.equal(comp.complete, false);
  assert.equal(comp.verifyFixOk, false);
  assert.throws(() => assertProjectExportAllowed({
    parts: [{ source: 'Hello world. The blue door is open.', translation: "Maitei ko yvy ape ári. Pe rokẽ hũ oñemboty." }],
    gateRecords: records, verifyFix, targetLanguage: 'guarani', sourceLanguage: 'inglês',
  }), /Exportação barrada/);
});

test('auditoria consolidada não diz gateComplete=1 com verifyFix reprovado', () => {
  const project = {
    parts: [{ source: 'Hello world. The blue door is open.', translation: "Maitei ko yvy ape ári. Pe rokẽ hũ oñemboty.", translationEngine: 'gemini' }],
    gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
    gateComplete: { complete: true },
    verifyFix: { ok: false, issues: ['Possível inversão de sentido (antônimo): oposto'] },
    metrics: { attempted: 0, firstPassOk: 0, repairCalls: 0, wallMs: 1, parts: 1, keyStats: [] },
    targetLanguage: 'guarani',
  };
  const audit = consolidateAudit([project], { exportedAt: '2026-12-15T00:00:00Z' });
  assert.equal(audit.metrics.verifyFixOk, 0);
  assert.equal(audit.metrics.gateComplete, 0);
});
