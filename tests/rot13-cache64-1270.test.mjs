import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { auditoriaCodigoExternoSuperego, checkpointLote512 }
  from '../assets/manga-page-pipeline.js';

// Preenchimento externo 24/12 19:04: ROT13 como "traducao real",
// ExactCache(64) inventado, checkpoint so objeto em memoria,
// qwenReview QWEN_STRUCTURE sem modelo, mascara ASCII que descarta
// nao-ASCII (japones some) e calor por contagem de operacoes.
// Nada disso vira produto: ROT13 nao traduz, cache real e o exato
// validado teto 128, checkpoint so confirmado na transacao.
test('ROT13 cache64 checkpoint memoria nomeados defeito', () => {
  const codigo = [
    'const cache = new ExactCache(64);',
    'translated = String.fromCharCode(((code - 65 + 13) % 26) + 65);',
    'return { reviewedBy: "QWEN_STRUCTURE" };',
    '// checkpoint em memoria',
  ].join('\n');
  const a = auditoriaCodigoExternoSuperego({
    codigo, arquivoReal: 'assets/modelo-local.js',
    estados: ['certo', 'errado', 'falta', 'arquivo-real', 'entrada',
      'saida', 'erro-nomeado', 'teste-sintetico', 'conta-nao-medida',
      'codigo-corrigido'],
  });
  assert.ok(a.defeitos.includes('rot13-nao-traduz'));
  assert.ok(a.defeitos.includes('cache-capacidade-inventada'));
  assert.ok(a.defeitos.includes('placeholder-nao-traduz'));
  assert.ok(a.defeitos.includes('checkpoint-memoria-fingido'));
  assert.equal(a.medido, null);
  assert.equal(a.decisaoPendente, true);
  assert.equal(a.fechamentoBloqueado, true);
});

test('checkpoint so ponto de retorno confirmado, cache real 128', () => {
  const sem = checkpointLote512({ escopo: 'sintetico', indice: 3 });
  assert.equal(sem.pontoDeRetorno, false);
  assert.equal(sem.motivo, 'checkpoint-nao-confirmado');
  const com = checkpointLote512({ escopo: 'sintetico', indice: 3,
    confirmado: true });
  assert.equal(com.pontoDeRetorno, true);
  assert.equal(com.medidas.calorC, null);
  const modelo = readFileSync(new URL('../assets/modelo-local.js',
    import.meta.url), 'utf8');
  assert.ok(modelo.includes('tetoEntradas: 128'));
  assert.ok(!modelo.includes('ExactCache(64)'));
  assert.ok(!modelo.includes('QWEN_STRUCTURE'));
});

test('diario entrada preenchimento ROT13 cache64', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Preenchimento da função vazia, ROT13'));
  assert.ok(d.includes('ROT13 não traduz'));
  assert.ok(d.includes('checkpoint só em memória não confirma'));
});
