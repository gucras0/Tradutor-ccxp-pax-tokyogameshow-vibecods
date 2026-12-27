import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gateBenchmarkQwenG15 } from '../assets/modelo-local.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Patch benchmark-qwen-g15 auditado inteiro: duplica a decisao da
// v1.2.134 e nao entra como modulo novo. O que faltava era botao
// ligado ao gate, sem selecao silenciosa do modelo principal.
test('gate exige modelo escolhido e confirmacao explicita', () => {
  assert.equal(gateBenchmarkQwenG15({}).ok, false);
  assert.match(gateBenchmarkQwenG15({}).motivo, /modelo-nao-escolhido/);
  assert.equal(gateBenchmarkQwenG15({ modeloId:'inventado', confirmado:true }).ok, false);
  assert.equal(gateBenchmarkQwenG15({ modeloId:'qwen3-0.6b-gguf' }).ok, false);
  const ok = gateBenchmarkQwenG15({ modeloId:'qwen3-0.6b-gguf', confirmado:true });
  assert.equal(ok.ok, true); assert.equal(ok.modeloId, 'qwen3-0.6b-gguf');
});
test('botao usa selecao da tela, nunca principal silencioso', () => {
  const s = read('assets/modelo-local.js');
  assert.match(s, /id="modelo-local-benchmark-qwen"/);
  assert.match(s, /gateBenchmarkQwenG15\(\{ modeloId: sel\?\.value/);
  assert.doesNotMatch(s, /medirGanhoGpuQwenGguf\(\{\s*modeloId: MODELO_PRINCIPAL_ID/);
  assert.match(read('assets/basico.js'), /modelo-local-benchmark-qwen/);
});
console.log('benchmark qwen botao gate ok');
