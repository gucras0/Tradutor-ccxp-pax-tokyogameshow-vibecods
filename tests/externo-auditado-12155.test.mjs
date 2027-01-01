// Patch externo auditado no codigo real, equivalentes seguros.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const boot = readFileSync('assets/boot.js', 'utf8');
assert.match(boot, /recarregandoCoi/, 'COI reload nao importa junto');
const fila = readFileSync('assets/manga-fila-leve.js', 'utf8');
assert.match(fila, /clearTimeout\(t\)/, 'fila limpa timer');
const mesa = readFileSync('mesa-livre.html', 'utf8');
assert.match(mesa, /qtdDano>50/, 'dano teto 50');
const trystero = readFileSync('assets/mesa-trystero.js', 'utf8');
assert.match(trystero, /!mestreUserId \|\| quem === mestreUserId/,
  'mestreUserId nao sobrescreve');
const upscale = readFileSync('assets/upscale-ia.js', 'utf8');
assert.match(upscale, /get quemTrabalhou\(\)/, 'quemTrabalhou vivo backend atual');
console.log('externo-auditado-12155: ok');
