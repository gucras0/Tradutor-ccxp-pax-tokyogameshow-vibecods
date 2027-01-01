// Ticket #40 (1.1.118): PDF gerado na 1.1.114, mas ticket sem
// prova da ordem. Três buracos: (1) job pronto zera currentProject
// (Q-007) antes de renderOutputs — prova lia null e sumia da tela
// e do log; (2) allowlist do log unificado apagava os números da
// prova e logEvent não tinha caso 'order-proof' (só o nome);
// (3) corpo do ticket >6000 cortava o fim no meio da linha.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildTicket, ticketIssueUrl } from '../assets/basico.js';
import { createUnifiedLog, unifiedLogText } from '../assets/terminal.js';

// (2) números da prova sobrevivem allowlist + formatação
const log = createUnifiedLog();
log.push('order-proof', { what: 'front-matter: original da p.1 já é licença/designação',
  pages: 83, ready: 11, parts: 11, firstLicense: 1, originalFirstLicense: 1,
  frontMatter: 1, matchPage: 1, matchScore: 42, lastLicense: 1 });
const line = unifiedLogText(log, 'pt');
for (const frag of ['prova da ordem', 'páginas=83', 'partes=11/11',
  'firstLicense=1', 'originalFirstLicense=1', 'frontMatter=1',
  'matchPage=1', 'matchScore=42', 'lastLicense=1'])
  assert.ok(line.includes(frag), 'log da prova sem ' + frag + ': ' + line);

// (1) prova vem das saídas, não só de currentProject zerado
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes('outs.map(o => o.project)'),
  'renderOutputs deriva projeto das saídas');
assert.ok(!basico.includes('const proof = currentProject && api.orderProof'),
  'prova não depende só de currentProject');

// (3) ticket grande preserva cabeça e cauda, com marca do corte
const events = Array.from({ length: 40 }, (_, i) => ({
  t: 1700000000000 + i * 1000, type: 'stage',
  label: 'etapa numero ' + i + ' ' + 'palavra '.repeat(12) }));
const t = buildTicket({ version: '1.1.118', stage: 'PDF pronto v1.1.122',
  tried: 'tentei '.repeat(120), happened: 'aconteceu '.repeat(100),
  events, unifiedLog: line + '\n' + 'linha de log '.repeat(300) });
assert.ok(t.body.length > 6000, 'fixture passa do teto: ' + t.body.length);
const url = ticketIssueUrl(t, { previewed: true });
const body = decodeURIComponent(url.split('&body=')[1]);
assert.ok(body.length <= 6000, 'corpo cabe no teto: ' + body.length);
assert.ok(body.includes('Versão: 1.1.118'), 'cabeça preservada');
assert.ok(body.includes('ID curto: TKT-') && body.includes('-completo.md'), 'resumo ligado ao completo local');
assert.ok(body.includes('etapa numero 39'), 'cauda (evento recente) preservada');
assert.ok(body.includes('Sem chave e sem texto do livro neste ticket.'),
  'fecho preservado');
console.log('ticket40-prova-ordem-log-11115: prova nas saídas, números no log, ticket sem cortar o fim — ok');
