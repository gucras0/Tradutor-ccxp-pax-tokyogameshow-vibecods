// LIC-247/249: resposta do Google (SWARM-GOOGLE-01) auditada.
// A correção dele preenche qa/gate/checkpoint/exportação e chama
// evidenceForProject, então holes exatos e complete são prováveis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEvidence, evidenceForProject, evidenceIndex } from '../assets/evidence.js';

const usageStatus = row => row.stages.find(s => s.stage === 'usage').status;

test('usage desconhecido, zero ou sentinela nunca prova estágio usage', () => {
  const proj = {
    translationEngine: 'llm',
    metrics: { attempted: 1, usage: false,
      keyStats: [{ calls: 1, tokens: 0, usage: { known: false } }] },
    parts: [{ source: 'Hello', translation: 'Olá',
      targetLanguage: 'pt-BR', translationEngine: 'llm' }],
  };
  const [row] = evidenceIndex(proj, { version: '1.1.288' });
  assert.equal(usageStatus(row), 'nao-provado');
  assert.ok(row.holes.includes('usage'));
});

test('usageMetadata real prova só a parte medida, sem contaminar vizinha', () => {
  const proj = {
    translationEngine: 'llm', checkpointSaved: true,
    exportedAt: '2026-12-15T00:00:00Z', verifyFix: { ok: true },
    gateRecords: [{ verdict: 'ACEITA', reasons: [] },
      { verdict: 'ACEITA', reasons: [] }],
    metrics: { attempted: 2, keyStats: [
      { calls: 1, usage: { promptTokenCount: 120, candidatesTokenCount: 80,
        thoughtsTokenCount: 30, totalTokenCount: 230 } },
      { calls: 1, usage: null }] },
    parts: [
      { source: 'Part 1', translation: 'Parte 1', targetLanguage: 'pt-BR',
        translationEngine: 'gemini',
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 80,
          thoughtsTokenCount: 30, totalTokenCount: 230 } },
      { source: 'Part 2', translation: 'Parte 2', targetLanguage: 'pt-BR',
        translationEngine: 'nvidia', usage: { known: false } }],
  };
  assert.deepEqual(buildEvidence(proj.parts[0]).usage, {
    source: 'usageMetadata', totalTokens: 230, promptTokens: 120,
    candidatesTokens: 80, thoughtsTokens: 30 });
  evidenceForProject(proj, { version: '1.1.288', recordNegative: false });
  const rows = proj.evidenceIndex;
  assert.equal(usageStatus(rows[0]), 'ok');
  assert.deepEqual(rows[0].holes, []);
  assert.equal(rows[0].complete, true);
  assert.equal(usageStatus(rows[1]), 'nao-provado');
  assert.deepEqual(rows[1].holes, ['usage']);
  assert.equal(rows[1].complete, false);
});
