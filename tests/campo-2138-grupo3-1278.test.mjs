// Relatorio Claude Code 21:38 sobre ZIP campo v1.2.57: proposta
// Qwen de 3 em 3 falas, tempo proprio por grupo, guardar o que ja
// saiu, gravar erro/tempo real. Timeout de lote nao abandona o
// capitulo inteiro: uma tentativa menor nomeada antes de morto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agruparLotesPagina, sfxNotaForaDaLinguaDestino }
  from '../assets/manga-page-pipeline.js?v=1.2.127';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js?v=1.2.127';

test('lote local agrupa no maximo 3 falas por pagina', () => {
  const bs = Array.from({ length: 7 }, (_, i) =>
    ({ text: 'fala ' + i, page: 25 }));
  const lotes = agruparLotesPagina(bs);
  assert.deepEqual(lotes.map(l => l.length), [3, 3, 1]);
});

test('timeout de lote pede grupo menor antes de declarar morto', async () => {
  let chamadas = 0;
  const seq = criarSequenciaMotores({ descansoMs: 0, motores: [{
    id: 'qwen3-0.6b-gguf', confirmado: true, disponivel: true,
    carregar: async () => {}, descarregar: async () => {},
    cancelar: () => {},
    traduzirLote: async (textos) => { chamadas++;
      if (textos.length > 1) return new Promise(() => {});
      return ['oi']; },
    traduzir: async () => 'oi',
  }]});
  const r = await seq.traduzirLote(['a', 'b', 'c'], { timeoutMs: 30 });
  assert.equal(r.morto, false);
  assert.match(String(r.erro), /timeout-lote/);
  assert.equal(r.recuperacao, 'tentar-grupo-menor');
  const r2 = await seq.traduzirLote(['a'], { timeoutMs: 1000 });
  assert.deepEqual(r2.textos, ['oi']);
  assert.ok(chamadas >= 2);
});

test('nota SFX em ingles nao e destino portugues', () => {
  assert.equal(sfxNotaForaDaLinguaDestino('Caw\nCaw', 'português brasileiro'), true);
  assert.equal(sfxNotaForaDaLinguaDestino('Clack clack', 'português brasileiro'), true);
  assert.equal(sfxNotaForaDaLinguaDestino('Nhac', 'português brasileiro'), false);
  assert.equal(sfxNotaForaDaLinguaDestino('Caw', 'inglês'), false);
});
