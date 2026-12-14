import assert from 'node:assert/strict';
import { buildTicket } from '../assets/basico.js';
import { progressoTicketGuardado, coletarSensores } from '../assets/sensores-ticket.js';

// Ticket #109 (14/12/2026, v1.1.253): Retomar 1/1 complete=1, mas o
// DIAG saiu pts=0/0 maxPts=1/0 code=NO_PROOF. Causa: sensores com
// partesTotal=0/partesProntas=0 e partesSessao=1/paginas=1 apagavam
// a prova do log (partes=1/1). Denominador nunca menor que o numerador.
const progresso = progressoTicketGuardado({
  guardadas: { parts: 0, pages: 0 }, info: { parts: 0 },
  sessaoParts: 1, sessaoPages: 0, total: 0, totalPages: 1 });
assert.equal(progresso.partesTotal, 1, 'total não pode ser 0 com 1 parte da sessão');
assert.equal(progresso.invarianteOk, 1, 'invariante fecha com total efetivo');

const ticket = buildTicket({ version: '1.1.253', stage: 'Tradução conferida — baixe o PDF',
  unifiedLog: 'prova da ordem: páginas=1 partes=1/1 pdfPath=nao-gerado',
  sensores: { ...(await coletarSensores({ versao: '1.1.253' })),
    progresso: { paginas: 1, partesGuardadas: 0, partesPendentes: 0,
    pendentesExplicitas: 0, invarianteSoma: 0, invarianteOk: 0, partesProntas: 0,
    partesTotal: 0, partesSessao: 1, paginasSessao: 0, partesMax: 1,
    guardadoAntesPartes: 0, guardadoAntesPaginas: 0, apagadoPartes: 0,
    apagadoPaginas: 0, partesVoo: 0, partesSuspeitas: 0, suspeitasGuardadas: 0,
    qaProblemas: 0, reparoPendentes: 0, reparoPendentesGuardado: 0 } } });
assert.ok(ticket.body.includes('|pts=1/1|'), 'DIAG mostra 1/1, não 0/0: ' + ticket.body.split('\n').find(l => l.startsWith('DIAG')));
assert.ok(!ticket.body.includes('maxPts=1/0'), 'maxPts nunca com denominador 0');
// Sem PDF gerado, NO_PROOF continua honesto: pronto para baixar não é PDF provado.
assert.ok(ticket.body.includes('code=NO_PROOF'), 'sem PDF, código segue NO_PROOF');
console.log('ticket109-diag-pts ok');
