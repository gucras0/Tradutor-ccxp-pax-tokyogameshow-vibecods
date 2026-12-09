// Revisão externa Q-048 (1.1.38): casamento guloso em entityIssues.
// "$1,000 for 1 item" — "1,000" vale 1 ou 1000 (locale); consumindo o
// "1" da tradução primeiro, o "1" do original virava falso positivo
// quando a tradução invertia a ordem. Não ambíguo casa primeiro.
import assert from 'node:assert/strict';
import { entityIssues } from '../assets/api.js';

assert.deepEqual(entityIssues('$1,000 for 1 item', '1 item por US$ 1000'), [],
  'ordem invertida com ambíguo não acusa');
assert.deepEqual(entityIssues('$1,000 for 1 item', 'US$ 1000 por 1 item'), [],
  'mesma ordem continua ok');
assert.deepEqual(entityIssues('1 item for $1,000', 'US$ 1000 por 1 item'), [],
  'ambíguo depois também ok');
assert.ok(entityIssues('$1,000 for 1 item', '1 item por US$ 999').length,
  'número realmente diferente continua acusado');
assert.ok(entityIssues('$1,000 for 2 items', '1 item por US$ 1000').length,
  'ocorrência que some continua acusada');
console.log('revisao-q048 ok');
