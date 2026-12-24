// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { criarTrace, registrarTempo, progressoFonteUnica, estadoQwenResidente } from '../assets/trace-regiao.js';
const t = criarTrace({ pagina: 9, idRegiao: 'r10' });
assert.equal(t.traceId, 'p9-r10'); assert.equal(t.tempos.googleMs, null);
assert.equal(t.tempos.qwenPrefillMs, null); assert.notEqual(t.tempos.totalMs, 0);
registrarTempo(t, 'googleMs', 120); assert.equal(t.tempos.googleMs, 120);
registrarTempo(t, 'qwenRetryMs', undefined); assert.equal(t.tempos.qwenRetryMs, null);
t.tentativas.qwen = 2; assert.equal(t.tentativas.qwen, 2);
assert.deepEqual(progressoFonteUnica({ pagina:1, paginas:30, regiao:10, regioes:48, etapa:'qwen' }),
 { pagina:1, paginas:30, regiao:10, regioes:48, etapa:'qwen', concluidas:9, total:48, percentual:19 });
assert.equal(estadoQwenResidente(null), 'nao-residente-sem-download-oculto');
assert.equal(estadoQwenResidente({ id:'qwen3-0.6b-gguf' }), 'residente:qwen3-0.6b-gguf');
console.log('trace181-tutorial-1231: ok');
