import assert from 'node:assert/strict';
import { thermalPlan, speedPlan, keyOptions, coalesceTokens } from '../assets/basico.js';
// Moto G15: 4GB, Android — teto térmico, sem rajada de 12
const moto = { deviceMemoryGB: 4, cores: 8, userAgent: 'Mozilla/5.0 (Linux; Android 15; moto g15)' };
assert.equal(thermalPlan(moto).weak, true);
const plan = speedPlan(Array(6).fill({ provider: 'gemini' }), moto);
assert.ok(plan.concurrency <= 2, `concorrência ${plan.concurrency} esquenta`);
assert.equal(plan.aimdStart, 1);
assert.equal(plan.tokenWaitMs, 1000);
// Desktop com folga mantém velocidade
assert.equal(speedPlan([{ provider: 'gemini' }], { deviceMemoryGB: 16, cores: 16, userAgent: 'Windows' }).concurrency, 6);
// Mock carga térmica: 20 partes, nunca >2 em voo no fraco
let inFlight = 0, maxInFlight = 0, done = 0;
await Promise.all(Array.from({ length: plan.concurrency }, async () => {
  while (done < 20) { done++; inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise(r => setTimeout(r, 2)); inFlight--; }
}));
assert.ok(maxInFlight <= 2);
// Streaming agrupado 1s: 100 tokens viram 1 redesenho
let paints = 0; const push = coalesceTokens(() => paints++, plan.tokenWaitMs);
for (let i = 0; i < 100; i++) push({ part: 1, text: 'x'.repeat(i) });
push.flush(); assert.equal(paints, 1);
console.log('calor-celular-296 ok');
