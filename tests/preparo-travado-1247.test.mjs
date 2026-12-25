import assert from 'node:assert/strict';
import { criarSequenciaMotores } from '../assets/motor-sequencia.js';
import { ordenarLeituraPainelSpread, glossarioObraCheckpoint, fonteMinimaLegivel } from '../assets/manga-page-pipeline.js';

// Campo v1.2.46: pagina 1/36, 180s, nenhuma chamada nomeada.
// Lote local pendurado tem teto, cancela, marca morto e devolve
// vazio (visao/needs_review fica) em vez de prender o capitulo.
let cancelou = 0;
const seq = criarSequenciaMotores({ descansoMs: 0, motores: [{
  id: 'qwen3-0.6b-gguf', confirmado: true, disponivel: true,
  carregar: async () => {},
  traduzirLote: () => new Promise(() => {}),
  traduzir: async () => 'nunca',
  cancelar: () => { cancelou++; },
  descarregar: async () => {},
}]});
const t0 = Date.now();
const r = await seq.traduzirLote(['a', 'b'], { timeoutMs: 120 });
assert.ok(Date.now() - t0 < 2000, 'lote pendurado nao prende');
assert.deepEqual(r.textos, ['', '']);
assert.equal(r.motorId, null);
assert.ok(cancelou >= 1, 'timeout cancela de verdade');
assert.equal(r.recuperacao, 'tentar-grupo-menor');
// Grupo menor tambem pendura: ai sim morto nomeado, nao repete.
const r2 = await seq.traduzirLote(['c'], { timeoutMs: 120 });
assert.deepEqual(r2.textos, ['']);
assert.ok(seq.estado().mortos.includes('qwen3-0.6b-gguf'));

// P0 painel/spread RTL: spread largo, direita antes da esquerda,
// dentro do painel cima->baixo.
const regs = [
  { id_regiao: 'esq', bbox: { x0: 10, y0: 10, x1: 100, y1: 60 } },
  { id_regiao: 'dir-baixo', bbox: { x0: 900, y0: 300, x1: 990, y1: 360 } },
  { id_regiao: 'dir-cima', bbox: { x0: 900, y0: 10, x1: 990, y1: 60 } },
];
const ord = ordenarLeituraPainelSpread(regs, { largura: 1000, altura: 700, direcao: 'rtl' });
assert.equal(ord.spread, true);
assert.deepEqual(ord.regioes.map(x => x.id_regiao), ['dir-cima', 'dir-baixo', 'esq']);

// Glossario da obra: checkpoint merge, decisao da pessoa manda,
// termo novo entra com procedencia, duplicado nao duplica.
const g = glossarioObraCheckpoint(
  [{ original: 'Tokio', translation: 'Tokio', fonte: 'pessoa' }],
  [{ original: 'Tokio', translation: 'Tóquio' }, { original: 'Anzu', translation: 'Anzu' }]);
assert.equal(g.length, 2);
assert.equal(g.find(x => x.original === 'Tokio').translation, 'Tokio');
assert.ok(g.find(x => x.original === 'Anzu').fonte);

// Fonte minima: nao espreme abaixo do piso; nao cabe = needs_review.
assert.equal(fonteMinimaLegivel({ tamanho: 6, piso: 9 }).cabe, false);
assert.equal(fonteMinimaLegivel({ tamanho: 11, piso: 9 }).cabe, true);
console.log('preparo-travado-1247 ok');
