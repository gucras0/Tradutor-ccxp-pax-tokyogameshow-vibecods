import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(index.includes('id="tickets-diarios">Tickets ~9h44 (Brasília)'));
assert.ok(basico.includes("Tickets checked every day ~9:44am (Brasília)"));
assert.ok(index.includes('v' + V));
console.log('tickets-diarios-11142 ok');
