import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { auditoriaCodigoExternoSuperego, ESTADOS_GUARDIAO_AUDITORIA }
  from '../assets/manga-page-pipeline.js';

// Correcao Gustavo 24/12 19:10: final externo estava errado porque
// a Nemotron nao foi alimentada com todas as informacoes como
// superego. ROT13, troca de caixa, placeholder, esqueleto,
// checkpoint de memoria e pedido de credencial para motor local
// nao sao traducao nem prova.
const estados = [...ESTADOS_GUARDIAO_AUDITORIA];
test('codigo externo errado e nomeado defeito a defeito', () => {
  const r = auditoriaCodigoExternoSuperego({
    arquivoReal: 'assets/nllb-qwen-cascata.js', estados,
    codigo: [
      'const t = c => String.fromCharCode(((c - 65 + 13) % 26) + 65);',
      'const flip = c => String.fromCharCode(c ^ 0x20);',
      'return "[" + source + "->" + target + "]" + text + "[/]";',
      'function missingTranslatorImplementation(input) { ... }',
      'throw new Error("NLLB real requer endpoint e credenciais");',
      'const cp = { label, confirmed: true }; // checkpoint em memoria',
      'const cache = new ExactCache(48);',
    ].join('\n'),
  });
  assert.equal(r.ok, false);
  for (const d of ['rot13-nao-traduz', 'troca-caixa-nao-traduz',
    'placeholder-nao-traduz', 'esqueleto-reticencias',
    'credencial-motor-local-falso', 'checkpoint-memoria-fingido',
    'cache-capacidade-inventada'])
    assert.ok(r.defeitos.includes(d), d);
  assert.equal(r.medido, null);
  assert.equal(r.decisaoPendente, true);
  assert.equal(r.fechamentoBloqueado, true);
});

test('codigo real com contrato completo passa sem decidir', () => {
  const r = auditoriaCodigoExternoSuperego({
    arquivoReal: 'assets/nllb-qwen-cascata.js', estados,
    codigo: 'await cascataNllbQwen({ fonte, origem, destino });',
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.defeitos, []);
  assert.equal(r.motorLocalSemCredencial, true);
  assert.equal(r.decisaoPendente, true);
});

test('sem arquivo real ou estado faltante nao vira cobertura', () => {
  const r = auditoriaCodigoExternoSuperego({ codigo: 'x();', estados: [] });
  assert.equal(r.ok, false);
  assert.ok(r.defeitos.includes('arquivo-real-ausente'));
  assert.ok(r.faltantes.includes('codigo-corrigido'));
});

test('diario entrada correcao superego 19:10', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('19:10'));
  assert.ok(d.includes('superego'));
  assert.ok(d.includes('não alimentou'));
});
