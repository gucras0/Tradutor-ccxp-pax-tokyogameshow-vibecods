import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(index.includes('id="tickets-diarios">Ticket entra na hora; o código evolui a partir do ticket')); // ticket #146: nada de esperar 9h44
assert.ok(!index.includes('9h44') && !basico.includes('9h44'));
assert.ok(basico.includes("Ticket enters instantly; code evolves from the ticket"));
assert.ok(index.includes('v' + V));
console.log('tickets-diarios-11142 ok');
