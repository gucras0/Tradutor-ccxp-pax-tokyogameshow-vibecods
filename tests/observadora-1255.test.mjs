import assert from 'node:assert/strict';
import { observacaoCena, rastrearPontoCena } from '../assets/manga-page-pipeline.js';

// Observadora niveis 1-3 (externa Nemotron auditada): snapshot da
// cena, rastreio de ponto e conclusao honesta. Sem instrumento,
// medido e null (padrao do projeto), nunca undefined nem 0.
const regioes = [{ id_regiao: 'r1', bbox: { x0: 0, y0: 0, x1: 360, y1: 640 } }];

const obs = observacaoCena({ largura: 360, altura: 640, regioes, agora: 123 });
assert.equal(obs.ok, true);
assert.equal(obs.regiaoPresente, true);
assert.equal(obs.medido, null);
assert.equal(obs.instrumento, null);
assert.equal(obs.observadaEm, 123);
assert.equal(Object.isFrozen(obs), true);

// Tamanho ausente nao vira 360x640 inventado nem 0 fingido.
const semTamanho = observacaoCena({ regioes });
assert.equal(semTamanho.ok, false);
assert.equal(semTamanho.largura, null);
assert.equal(semTamanho.medido, null);
assert.match(semTamanho.motivo, /sem-tamanho-inventado/);

// Nivel 2+3: ponto dentro/fora, conclusao com medido null sem
// instrumento e booleano so quando ha instrumento nomeado.
assert.deepEqual(rastrearPontoCena({ x: 180, y: 320, regioes }),
  { ponto: { x: 180, y: 320 }, dentro: true, medido: null,
    instrumento: null, observacaoConcluida: true, motivo: null });
assert.equal(rastrearPontoCena({ x: 999, y: 320, regioes, instrumento: 'toque' }).medido, false);
const semRegiao = rastrearPontoCena({ x: 1, y: 1, regioes: [] });
assert.equal(semRegiao.dentro, false);
assert.equal(semRegiao.medido, null);
assert.equal(semRegiao.motivo, 'regiao-ausente');
console.log('observadora-1255 ok');
