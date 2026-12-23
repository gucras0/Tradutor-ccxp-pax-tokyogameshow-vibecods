import test from 'node:test';
import assert from 'node:assert/strict';
import { CANDIDATO_QWEN, podeTestarQwen } from '../assets/qwen-candidato.js';

test('Qwen maior candidato Apache sem baixar sozinho', () => {
  assert.equal(CANDIDATO_QWEN.licenca, 'Apache-2.0');
  assert.equal(CANDIDATO_QWEN.downloadMB, 378);
  assert.equal(podeTestarQwen({ confirmadoTamanho: false }), false);
  assert.equal(podeTestarQwen({ confirmadoTamanho: true }), true);
});
import { escolherMotorLocal } from '../assets/qwen-candidato.js';
test('um ou outro nunca dois', () => {
  assert.equal(escolherMotorLocal({ qwenConfirmado: true }), 'qwen3-0.6b-gguf');
  assert.equal(escolherMotorLocal({}), 'smollm2-135m-instruct');
});
