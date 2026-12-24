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
const { notaModeloAvancado, gatesQwenLocal } = await import('../assets/modelo-local.js');
assert.equal(gatesQwenLocal({ modeloId: 'qwen3.5-2b', deviceMemory: 4 }).aviso35, true);
assert.match(notaModeloAvancado('qwen3.5-2b', MODELO_PRINCIPAL_ID, 4), /Aviso 4GB.*continua usando Qwen3 0\.6B GGUF/);
assert.equal(notaModeloAvancado(MODELO_PRINCIPAL_ID, MODELO_PRINCIPAL_ID, 4), '');
console.log('aviso 2B e modelo que traduz: ok');
