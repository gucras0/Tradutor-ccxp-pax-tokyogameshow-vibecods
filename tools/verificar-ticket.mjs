#!/usr/bin/env node
// Conferência de integridade do ticket (1.1.133): só ticket
// INALTERADO vale como prova. O corpo da issue leva a linha final
// "Integridade: sha256:<16 hex>" (SHA-256 truncado, sem segredo, do
// título + corpo saneado antes da linha). Hash que não confere =
// ticket alterado/inválido: marcar inválido e não agir como prova.
//
// Uso:
//   node tools/verificar-ticket.mjs "<título da issue>" corpo.txt
//   cat corpo.txt | node tools/verificar-ticket.mjs "<título da issue>"
// Sai 0 se inalterado, 1 se alterado/sem linha.
import { readFileSync } from 'node:fs';
import { verifyTicketIntegrity } from '../assets/basico.js';

const title = process.argv[2] || '';
const body = process.argv[3]
  ? readFileSync(process.argv[3], 'utf8')
  : readFileSync(0, 'utf8');
const r = verifyTicketIntegrity(title, body);
console.log(r.ok
  ? `ticket inalterado (sha256:${r.hash})`
  : `ticket INVÁLIDO: ${r.reason}` +
    (r.hash ? ` (linha ${r.hash}, esperado ${r.expected})` : ''));
process.exit(r.ok ? 0 : 1);
