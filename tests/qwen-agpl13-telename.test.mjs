// Qwen ordem 3 / AGPL-13: teleName barra nome com cara de chave.
// Já corrigido na 1.1.64 (Q-050); este teste dedicado verifica.
import assert from 'node:assert/strict';
import { clusterTelemetry } from '../assets/basico.js?v=1.1.147';
for (const bad of ['AQ.Abcd1234','nvapi-x','gsk_x','hf_x','xai-x','cskb-x','csk-x','github_pat_x','sk-x','AIzaX','bearer x','com espaco']) {
  const t = clusterTelemetry({ keys:[{provider:bad, model:bad, role:bad}] });
  assert.equal(t.keys[0].provider, '', bad);
  assert.equal(t.keys[0].model, '', bad);
  assert.equal(t.keys[0].role, '', bad);
}
const good = clusterTelemetry({ keys:[{provider:'gemini', model:'gemini-3.5-flash-lite', role:'redator'}] });
assert.equal(good.keys[0].provider, 'gemini');
assert.equal(good.keys[0].model, 'gemini-3.5-flash-lite');
console.log('qwen-agpl13-telename: ok');
