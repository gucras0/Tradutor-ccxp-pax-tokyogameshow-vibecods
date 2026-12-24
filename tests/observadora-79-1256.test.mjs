import assert from 'node:assert/strict';
import { checkpointLote512 } from '../assets/manga-page-pipeline.js';
import { janelaResidenteLote } from '../assets/fila.js';
import { metricaHonesta } from '../assets/estatisticas.js';

// Observadora 7-9 auditada: arquivos reais em assets/, nao raiz.
// 512 e fila logica; janela residente pequena (max. 6, padrao 1);
// sem instrumento medido e null honesto, nunca undefined/zero.
const cp = checkpointLote512({ escopo: 'obra-x', total: 512, indice: 8,
  janelaResidente: 1, confirmado: true });
assert.equal(cp.ok, true);
assert.equal(cp.pontoDeRetorno, true);
assert.equal(checkpointLote512({ escopo: 'obra-x', total: 512, indice: 8,
  janelaResidente: 1 }).motivo, 'checkpoint-nao-confirmado');

const itens = Array.from({ length: 512 }, (_, i) => i);
const jan = janelaResidenteLote(itens, 8);
assert.deepEqual(jan.bloco, [8]);
assert.equal(jan.prox, 9);
assert.equal(jan.fim, false);
assert.equal(jan.janelaPequena, true);
assert.equal(janelaResidenteLote(itens, 0, 8).motivo, 'janela-residente-invalida');
assert.equal(janelaResidenteLote(itens, 512, 1).fim, true);
assert.equal(janelaResidenteLote('nao-array', 0, 1).motivo, 'lote-invalido');
assert.equal(janelaResidenteLote(itens, -1, 1).motivo, 'indice-fora-do-lote');

assert.deepEqual(metricaHonesta({ valor: 120 }),
  { medido: null, fonte: 'nao-medido', valido: null, motivo: 'sem-instrumento' });
assert.deepEqual(metricaHonesta({ valor: 120, instrumento: null }).medido, null);
assert.deepEqual(metricaHonesta({ valor: 120, instrumento: 'performance.now' }),
  { medido: 120, fonte: 'performance.now', valido: true, motivo: null });
assert.equal(metricaHonesta({ valor: NaN, instrumento: 'x' }).medido, null);
assert.equal(metricaHonesta({ valor: NaN, instrumento: 'x' }).motivo, 'valor-invalido');
console.log('observadora-79-1256 ok');
