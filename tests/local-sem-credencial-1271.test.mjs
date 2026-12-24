import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { auditoriaCodigoExternoSuperego, checkpointLote512 }
  from '../assets/manga-page-pipeline.js';

// Externo 24/12 19:11: corrigiu sem endpoint/credencial, mas
// nllbLocalDraft devolve draft igual a fonte e qwenLocalReview
// devolve reviewed igual ao draft (eco, nao traducao), checkpoint
// em memoria nasce confirmed true, pede autorizacao explicita a
// cada etapa e binario/pasta instalados, e conta ops como medicao.
// Real: peso baixa pro OPFS com tamanho na tela e confirmacao de
// download, runtime wllama/transformers no navegador, eco da fonte
// barrado em validarRevisao, checkpoint confirmado na transacao.
test('draft fonte eco checkpoint confirmed autorizacao etapa nomeados', () => {
  const codigo = [
    'function nllbLocalDraft(text) { return { draft: text, available: false }; }',
    'function qwenLocalReview(draft) { return { reviewed: draft, available: false }; }',
    'this.checkpoints.push({ label, ops: this.ops, state, confirmed: true });',
    '// autorizacao explicita de Gustavo para iniciar a inferencia local',
    '// permissao de execucao na pasta do modelo, binarios ja instalados',
    'accountMeasured = control.ops > 0;',
  ].join('\n');
  const a = auditoriaCodigoExternoSuperego({
    codigo, arquivoReal: 'assets/nllb-qwen-cascata.js',
    estados: ['certo', 'errado', 'falta', 'arquivo-real', 'entrada',
      'saida', 'erro-nomeado', 'teste-sintetico', 'conta-nao-medida',
      'codigo-corrigido'],
  });
  assert.ok(a.defeitos.includes('draft-fonte-eco-nao-traduz'));
  assert.ok(a.defeitos.includes('checkpoint-memoria-fingido'));
  assert.ok(a.defeitos.includes('autorizacao-por-etapa-inventada'));
  assert.ok(a.defeitos.includes('binario-pasta-inventado'));
  assert.ok(a.defeitos.includes('medicao-ops-fingida'));
  assert.equal(a.motorLocalSemCredencial, true);
  assert.equal(a.medido, null);
  assert.equal(a.decisaoPendente, true);
  assert.equal(a.fechamentoBloqueado, true);
});

test('real: eco barrado, OPFS com tamanho, checkpoint transacao', () => {
  const cascata = readFileSync(new URL(
    '../assets/nllb-qwen-cascata.js', import.meta.url), 'utf8');
  assert.ok(cascata.includes('eco-da-fonte'));
  const modelo = readFileSync(new URL('../assets/modelo-local.js',
    import.meta.url), 'utf8');
  assert.ok(modelo.includes('OPFS'));
  assert.ok(modelo.includes('tetoEntradas: 128'));
  assert.ok(!modelo.includes('draft: text'));
  const sem = checkpointLote512({ escopo: 'sintetico', indice: 1 });
  assert.equal(sem.pontoDeRetorno, false);
  const com = checkpointLote512({ escopo: 'sintetico', indice: 1,
    confirmado: true });
  assert.equal(com.pontoDeRetorno, true);
});

test('diario entrada local sem credencial draft eco', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Local sem credencial, draft igual à fonte'));
  assert.ok(d.includes('eco da fonte não é rascunho'));
  assert.ok(d.includes('autorização a cada etapa é trava inventada'));
});
