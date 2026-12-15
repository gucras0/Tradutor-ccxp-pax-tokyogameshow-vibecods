// LIC-247: resposta do Google (SWARM-GOOGLE-01) auditada e aplicada
// com adaptação — o teste dela afirmava holes==['usage'] numa parte
// sem qa/gate/checkpoint/exportação, o que é falso neste índice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEvidence, evidenceIndex } from '../assets/evidence.js';

const usageStatus = row => row.stages.find(s => s.stage === 'usage').status;

test('usage desconhecido, zero ou sentinela nunca prova estágio usage', () => {
  const proj = {
    translationEngine: 'llm',
    metrics: { attempted: 1, usage: false,
      keyStats: [{ calls: 1, tokens: 0, usage: { known: false } }] },
    parts: [{ source: 'Hello', translation: 'Olá',
      targetLanguage: 'pt-BR', translationEngine: 'llm' }],
  };
  const [row] = evidenceIndex(proj, { version: '1.1.282' });
  assert.equal(usageStatus(row), 'nao-provado');
  assert.ok(row.holes.includes('usage'));
});

test('usageMetadata real prova só a parte medida, sem contaminar vizinha', () => {
  const proj = {
    translationEngine: 'llm',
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
  const rows = evidenceIndex(proj, { version: '1.1.282' });
  assert.equal(usageStatus(rows[0]), 'ok');
  assert.equal(usageStatus(rows[1]), 'nao-provado');
  assert.ok(rows[1].holes.includes('usage'));
});
