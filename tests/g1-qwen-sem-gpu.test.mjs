// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { detectarWebGPU, travaSemGpu, MODELO_PRINCIPAL_ID } from '../assets/modelo-local.js';

const preso = { gpu: { requestAdapter: () => new Promise(() => {}) } };
assert.equal((await detectarWebGPU(preso, { prazoMs: 20 })).ok, false);
const semGpu = async () => ({ ok: false });
assert.match(await travaSemGpu('qwen3.5-2b', semGpu), /precisa de GPU/);
assert.equal(await travaSemGpu(MODELO_PRINCIPAL_ID, semGpu), '');
assert.equal(await travaSemGpu('qwen3.5-2b', async () => ({ ok: true })), '');
console.log('g1 qwen sem gpu: ok');
