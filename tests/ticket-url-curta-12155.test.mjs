// 1.2.156: GitHub recusou ticket com "URL is too long" (Whoa there).
// URL codificada tem teto seguro; corte nomeado; log completo local.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ticketIssueUrl, verifyTicketIntegrity } from '../assets/basico.js';

const body = 'DIAG: v=1.2.154|code=ERR_SUDDEN_DEATH\n'
  + 'página tradução balão japonês medição coração ação sessão não funcionou etapa upscale chegada '.repeat(300)
  + '\nprova da ordem pages=36 ready=0\nfim do log';
const url = ticketIssueUrl({ title: '[problema] tradução página não funcionou', body });
assert.ok(url.length <= 3800, 'URL codificada cabe: ' + url.length);
const q = new URL(url).searchParams;
const b = q.get('body');
assert.ok(b.includes('DIAG:'), 'cabeça DIAG preservada');
assert.ok(b.includes('ID curto: TKT-') && b.includes('-completo.md'), 'resumo com ID curto liga completo local');
assert.ok(!b.includes('ticket cortado'), 'sem mentira de corte');
assert.ok(b.includes('neste aparelho'), 'log completo local nomeado');
assert.equal(verifyTicketIntegrity(q.get('title'), b).ok, true, 'hash confere');
// corpo curto não corta
const small = ticketIssueUrl({ title: '[problema] x', body: 'DIAG: v=1\ncurto' });
assert.ok(new URL(small).searchParams.get('body').includes('ID curto: TKT-'), 'curto tambem com ID');
// fiação: log completo guardado local no clique e no painel
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok((basico.match(/tradutor-ticket-completo/g) || []).length >= 2,
  'log completo guardado local nos dois caminhos');
console.log('ticket-url-curta-12155: ok url=' + url.length);
