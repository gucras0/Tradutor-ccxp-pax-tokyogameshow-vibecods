import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUsageSummary, hasMeasuredUsage, evidenceForProject } from '../assets/evidence.js';
import { consolidateAudit, metricsPanelText } from '../assets/basico.js';

// LIC-253 (resposta Google SWARM-GOOGLE-02, auditada): usageIncomplete
// nunca marca usage ok; firstPassRate com attempted=0 é null (sem
// amostra), nunca 100 inventado.
test('usageIncomplete fica visível mas não prova estágio usage', () => {
  const partial = extractUsageSummary({ inputTokens: 140, thinkingTokens: 20, usageIncomplete: true, totalTokens: 160 });
  assert.equal(partial.incomplete, true);
  assert.equal(hasMeasuredUsage({ inputTokens: 140, usageIncomplete: true, totalTokens: 140 }), false);
  assert.equal(hasMeasuredUsage({ input: 140, output: 90, totalTokens: 230 }), true);
  const proj = { translationEngine: 'llm', checkpointSaved: true,
    exportedAt: '2026-12-15T09:08:00Z', verifyFix: { ok: true },
    gateRecords: [{ verdict: 'ACEITA', reasons: [] }, { verdict: 'ACEITA', reasons: [] }],
    parts: [
      { source: 'A', translation: 'A1', targetLanguage: 'pt-BR', translationEngine: 'gemini',
        usage: { inputTokens: 140, outputTokens: 90, totalTokens: 230 } },
      { source: 'B', translation: 'B1', targetLanguage: 'pt-BR', translationEngine: 'gemini',
        usage: { inputTokens: 140, usageIncomplete: true, totalTokens: 140 } } ] };
  evidenceForProject(proj, { version: '1.1.283', recordNegative: false });
  assert.deepEqual(proj.evidenceIndex[0].holes, []);
  assert.deepEqual(proj.evidenceIndex[1].holes, ['usage']);
});

test('firstPassRate sem tentativas é null, painel diz sem amostra', () => {
  const audit = consolidateAudit([{ parts: [], metrics: { attempted: 0, firstPassOk: 0, repairCalls: 0, wallMs: 68, parts: 1 } }]);
  assert.equal(audit.metrics.firstPassRate, null);
  assert.match(metricsPanelText({ attempted: 0, firstPassOk: 0, firstPassRate: null, repairCalls: 0, wallMs: 68 }), /sem amostra/);
});
