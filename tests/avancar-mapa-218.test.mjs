import assert from 'node:assert/strict';
import { pixelEyeCheck } from '../assets/api.js';

// LIC-218: colisão de arte não medida nunca lê como limpa.
// Caminho com outro aviso: a mensagem nomeia NÃO MEDIDA, sem colisão=-.
const comAviso = pixelEyeCheck({
  inspected: 1, totalPages: 1, sampled: false,
  blankPages: [], edgeClipPages: [1], artCollisionPages: [],
  artCollision: 'nao-medido'
});
assert.match(comAviso.message, /colisão de arte NÃO MEDIDA/);
assert.doesNotMatch(comAviso.message, /colisão=-/);
assert.equal(comAviso.level, 'aviso');

// Caminho sem outro aviso: não medida também não vira nível ok.
const semAviso = pixelEyeCheck({
  inspected: 1, totalPages: 1, sampled: false,
  blankPages: [], edgeClipPages: [], artCollisionPages: [],
  artCollision: 'nao-medido'
});
assert.match(semAviso.message, /colisão de arte NÃO MEDIDA/);
assert.equal(semAviso.level, 'aviso');

// Quando um dia medir de verdade e não houver páginas, ok continua ok.
const medida = pixelEyeCheck({
  inspected: 1, totalPages: 1, sampled: false,
  blankPages: [], edgeClipPages: [], artCollisionPages: [],
  artCollision: 'medido'
});
assert.match(medida.message, /colisão de arte medida/);
assert.equal(medida.level, 'ok');

console.log('avancar-mapa-218 ok');
