import assert from 'node:assert/strict';
import { checkpointLote512, descarregarJanelaLote, respiroEntreLotes } from '../assets/manga-page-pipeline.js';

// Observadora 4-6 auditada: 512 e fila logica, nunca 512 imagens
// residentes. Checkpoint so e ponto de retorno apos confirmacao
// do checkpoint real; descarregar nao finge memoria liberada;
// respiro cede a thread de verdade e so libera apos checkpoint.
const cp = checkpointLote512({ escopo: 'obra-x', total: 512, indice: 8, janelaResidente: 1, confirmado: true });
assert.equal(cp.ok, true);
assert.equal(cp.pontoDeRetorno, true);
assert.equal(cp.filaLogica, 512);
assert.equal(cp.janelaResidente, 1);
assert.equal(cp.restantes, 504);
assert.deepEqual(cp.medidas, { fios: null, memoriaMB: null, calorC: null, loteMs: null });
assert.equal(Object.isFrozen(cp), true);

const semConfirmar = checkpointLote512({ escopo: 'obra-x', total: 512, indice: 8, janelaResidente: 1 });
assert.equal(semConfirmar.ok, false);
assert.equal(semConfirmar.pontoDeRetorno, false);
assert.equal(semConfirmar.motivo, 'checkpoint-nao-confirmado');
assert.equal(checkpointLote512({ total: 512, indice: 0, janelaResidente: 1, confirmado: true }).motivo, 'checkpoint-sem-escopo');
assert.equal(checkpointLote512({ escopo: 'x', total: 512, indice: 513, janelaResidente: 1, confirmado: true }).motivo, 'indice-fora-do-lote');
assert.equal(checkpointLote512({ escopo: 'x', total: 512, indice: 0, janelaResidente: 512, confirmado: true }).motivo, 'janela-residente-invalida');

let fechadas = 0;
const janela = { carregada: true, imagens: [{ close() { fechadas++; } }, { release() { fechadas++; } }, null] };
const bloqueada = descarregarJanelaLote({ janela, checkpoint: semConfirmar });
assert.equal(bloqueada.ok, false);
assert.equal(janela.imagens.length, 3);
assert.equal(fechadas, 0);
const descarga = descarregarJanelaLote({ janela, checkpoint: cp });
assert.equal(descarga.ok, true);
assert.equal(descarga.referenciasLiberadas, 2);
assert.equal(descarga.memoriaLiberadaMB, null);
assert.equal(janela.carregada, false);
assert.deepEqual(janela.imagens, []);
assert.equal(fechadas, 2);

let cedeu = 0;
const respiro = await respiroEntreLotes({ loteConcluido: true, checkpoint: cp, yieldFn: async () => { cedeu++; } });
assert.equal(cedeu, 1);
assert.equal(respiro.prontoParaProximoLote, true);
assert.equal(respiro.pausaMs, null);
const semRespiro = await respiroEntreLotes({ loteConcluido: false, checkpoint: cp, yieldFn: async () => { cedeu++; } });
assert.equal(semRespiro.ok, false);
assert.equal(semRespiro.prontoParaProximoLote, false);
assert.equal(cedeu, 1);
console.log('observadora-lote512 ok');
