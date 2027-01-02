// Pool observavel v1.2.167: patch externo auditado. Medir chunk/
// regiao/yield sem mudar resultado; signal chega ao trabalhador;
// abort durante a ultima regiao nao promove resultado; resumo
// honesto (vazio = nao medido, nunca zero fingido de medicao).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { processarPoolRegioes, resumirEventosPool }
  from '../assets/manga-page-pipeline.js';

let t = 0;
const agora = () => (t += 5);
const vistos = [];
const eventosFora = [];
const r = await processarPoolRegioes(
  Array.from({ length: 10 }, (_, i) => i),
  async (item, indice, ctx) => {
    assert.equal(ctx.signal, null);
    assert.equal(ctx.nome, 'pool-teste');
    assert.ok(ctx.chunk >= 1 && ctx.chunk <= 4);
    vistos.push({ item, indice });
    return item * 2;
  },
  { tamanho: 3, nome: 'pool-teste', agora,
    ceder: async () => ({ via: 'teste' }),
    onEvento: e => eventosFora.push(e) });
assert.deepEqual(r.resultados, [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]);
assert.deepEqual(vistos.map(v => v.indice), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.equal(r.chunks, 4); assert.equal(r.cedidas, 3); assert.equal(r.total, 10);
assert.deepEqual(eventosFora, r.eventos);
const resumo = resumirEventosPool(r.eventos);
assert.equal(resumo.chunks, 4); assert.equal(resumo.yields, 3);
assert.equal(resumo.regioes, 10); assert.deepEqual(resumo.viasYield, ['teste']);
assert.ok(resumo.maiorChunkMs >= resumo.mediaChunkMs && resumo.mediaChunkMs > 0);
assert.equal(resumo.medido, true);
assert.deepEqual(resumirEventosPool([]),
  { chunks: 0, yields: 0, regioes: 0, maiorChunkMs: null,
    mediaChunkMs: null, viasYield: [], medido: false });

// Abort no meio: nao executa o resto e o erro carrega a evidencia.
const c1 = new AbortController(); let feitos1 = 0;
await assert.rejects(processarPoolRegioes(
  Array.from({ length: 100 }, (_, i) => i),
  async (item, indice, { signal }) => {
    assert.equal(signal, c1.signal);
    feitos1++; if (feitos1 === 5) c1.abort();
    return item;
  },
  { tamanho: 2, signal: c1.signal, ceder: async () => ({ via: 'teste' }) }),
  e => e?.code === 'aborted' && Array.isArray(e.eventos) &&
    e.eventos.some(x => x.tipo === 'pool-abort'));
assert.equal(feitos1, 5);

// Abort durante a ULTIMA regiao: resultado nao e promovido.
const c2 = new AbortController();
await assert.rejects(processarPoolRegioes([1],
  async () => { c2.abort(); return 99; },
  { signal: c2.signal }),
  e => e?.code === 'aborted');

// Abort durante o yield: proximo chunk nao comeca.
const c3 = new AbortController(); let feitos3 = 0;
await assert.rejects(processarPoolRegioes([1, 2, 3],
  async x => { feitos3++; return x; },
  { tamanho: 1, signal: c3.signal,
    ceder: async () => { c3.abort(); return { via: 'teste' }; } }),
  e => e?.code === 'aborted');
assert.equal(feitos3, 1);

// onEvento quebrado nao derruba o pool; ceder sem via = desconhecida.
const r2 = await processarPoolRegioes([1, 2], async x => x,
  { tamanho: 1, ceder: async () => undefined,
    onEvento: () => { throw new Error('observador quebrado'); } });
assert.deepEqual(r2.resultados, [1, 2]);
assert.deepEqual(resumirEventosPool(r2.eventos).viasYield, ['desconhecida']);

// Chamador real consome: signal do contexto e resumo na linha POOL.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /processarPoolRegioes\(drawOrder, async \(bubble, indicePool, \{ signal: signalPool \} = \{\}\)/);
assert.match(manga, /resumirEventosPool\(poolDesenho\.eventos\)/);
assert.match(manga, /POOL_REGIOES[^\n]*maior_chunk_ms=/);
console.log('pool-observabilidade-12165: PASS');
