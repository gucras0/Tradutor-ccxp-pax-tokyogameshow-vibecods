import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok(index.includes('id="tickets-diarios">Tickets ~9h44 (Brasília)'));
assert.ok(basico.includes("Tickets checked every day ~9:44am (Brasília)"));
assert.ok(index.includes('v1.1.244'));
console.log('tickets-diarios-11142 ok');
