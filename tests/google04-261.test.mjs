// LIC-261: SWARM-GOOGLE-04 auditada — usage por parte/chave,
// despachado=respondido+falhou, fronteira do sensor, zero fingido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPartUsage, recordKeyUsage, settleKeyCall } from '../assets/api.js';
import { sinaisDoLog, sliceLogFromProjectBoundary } from '../assets/sensores-ticket.js';
import { createTokenBaseline, formatTokenBaseline } from '../assets/token-base.js';
import { diagBlock } from '../assets/terminal.js';

test('part.usage acumula reparo e desconhecido não vira zero', () => {
  const part = {};
  attachPartUsage(part, { inputTokens: 100, outputTokens: 50, totalTokens: 150 });
  attachPartUsage(part, { inputTokens: 20, outputTokens: null, totalTokens: 20, usageIncomplete: true });
  assert.equal(part.usage.totalTokens, 170);
  assert.equal(part.usage.usageIncomplete, true);
  assert.equal(part.usageAttempts, 2);
  const sem = {}; attachPartUsage(sem, null);
  assert.equal(sem.usage, undefined);
  assert.equal(sem.usageUnknownAttempts, 1);
});

test('keyStats usage serializável e invariante despachado=respondido+falhou', () => {
  const ks = [{ calls: 0, failures: 0 }, { calls: 0, failures: 0 }];
  settleKeyCall(ks, [0, 1], 1, { inputTokens: 10, outputTokens: 5, totalTokens: 15 });
  assert.equal(ks[0].calls, 1); assert.equal(ks[0].failed, 1); assert.equal(ks[0].usageUnknown, 1);
  assert.equal(ks[1].calls, 1); assert.equal(ks[1].responded, 1);
  assert.equal(ks[1].usage.totalTokens, 15); assert.equal(ks[1].usage.measuredCalls, 1);
  for (const st of ks) assert.equal(st.calls, (st.responded || 0) + (st.failed || 0));
  recordKeyUsage(ks, 1, null); assert.equal(ks[1].usageUnknown, 1);
});

test('sensor isola rodada nova e log truncado mantém positivo', () => {
  const sessao = ['[09:05:00] ▶ rodada v1.1.286','[09:05:02] ⇢ despacho parte 1/2 nvidia',
    '[09:05:03] ✗ fetch HTTP 429','[09:07:10] ▶ rodada v1.1.286',
    '[09:07:10] 💾 checkpoint guardado: 1 parte(s) pronta(s)'].join('\n');
  const s = sinaisDoLog(sessao);
  assert.equal(s.erros429, 0); assert.equal(s.tentativasTotais, 0);
  const trunc = '[09:10:15] ⇢ fetch parte 3/10\n[09:10:18] ✗ fetch HTTP 429';
  assert.match(sliceLogFromProjectBoundary(trunc), /HTTP 429/);
  assert.equal(sinaisDoLog(trunc).erros429, 1);
});

test('token-base e diag não imprimem zero fingido', () => {
  const b = createTokenBaseline();
  b.record({ unit: 1, provider: 'x', usage: null, ok: false });
  const line = formatTokenBaseline(b.summary());
  assert.match(line, /entrada=nao-medido/); assert.match(line, /total=nao-medido/);
  assert.doesNotMatch(line, /total=0/);
  assert.match(diagBlock({}), /persist=nao-medido/);
});
