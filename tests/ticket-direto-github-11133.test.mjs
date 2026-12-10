// 1.1.133: "Não funcionou? Clique aqui" vai DIRETO pro GitHub,
// issue pré-preenchida saneada. Sem diálogo/prévia/copiar/heatmap
// na tela; DIAG/heatmap por trás no corpo. Integridade: só ticket
// inalterado vale (linha sha256 truncada confere ou é inválido).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildTicket, ticketIssueUrl, ticketSha256,
  ticketIntegrityHash, verifyTicketIntegrity } from '../assets/basico.js';

// SHA-256 síncrono confere com o do Node (vazio, curto, unicode, longo)
for (const t of ['', 'abc', 'tradução · página 83 · ₴', 'x'.repeat(5000)])
  assert.equal(ticketSha256(t),
    createHash('sha256').update(t).digest('hex'), 'sha256 ' + t.length);

// ticket sujo: chave/e-mail/arquivo nunca chegam na URL
const t = buildTicket({ version: '1.1.133', browser: 'Mozilla Android Chrome',
  stage: 'PDF pronto', error: 'falhou sk-proj-SEGREDO123 em meu-livro.pdf',
  happened: 'contato pessoa@exemplo.com', heatmap: Array(96).fill(1),
  events: [{ t: 0, type: 'click', id: 'traduzir', label: 'Traduzir' }],
  unifiedLog: '🧭 order-proof pages=83 ready=11/11 firstPage=81' });
const url = ticketIssueUrl(t);
assert.ok(url.startsWith(
  'https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/new?template=bug.yml&title='));
const q = new URL(url).searchParams;
const title = q.get('title'), body = q.get('body');
for (const bad of ['SEGREDO', 'meu-livro', 'pessoa@exemplo'])
  assert.ok(!url.includes(bad) && !decodeURIComponent(url).includes(bad),
    'URL sem ' + bad);
// DIAG + heatmap invisíveis na tela, presentes no corpo
assert.ok(body.includes('DIAG: v=1.1.133'), 'DIAG no corpo');
assert.ok(body.includes('Mapa de calor de cliques'), 'heatmap no corpo');
// integridade: linha final confere; qualquer alteração invalida
assert.match(body, /\n\nIntegridade: sha256:[a-f0-9]{16}$/);
assert.equal(verifyTicketIntegrity(title, body).ok, true, 'inalterado aceito');
assert.equal(verifyTicketIntegrity(title, body.replace('83', '84')).ok, false,
  'corpo alterado = inválido');
assert.equal(verifyTicketIntegrity(title + ' x', body).ok, false,
  'título alterado = inválido');
assert.equal(verifyTicketIntegrity(title,
  body.replace(/\n\nIntegridade: sha256:[a-f0-9]{16}$/, '')).ok, false,
  'sem linha = inválido');
assert.equal(ticketIntegrityHash(title, body),
  body.match(/sha256:([a-f0-9]{16})$/)[1]);
// corpo gigante: corte preserva DIAG/cauda e hash continua conferindo
const big = ticketIssueUrl({ title: '[problema] x',
  body: 'DIAG: v=1.1.133|code=NO_PROOF\n' + 'linha\n'.repeat(3000) + 'fim' });
const bq = new URL(big).searchParams;
assert.ok(big.length < 9000, 'URL cabe: ' + big.length);
assert.equal(verifyTicketIntegrity(bq.get('title'), bq.get('body')).ok, true,
  'hash confere após corte');

// fiação: link direto, sem diálogo/prévia/copiar/relay na tela
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /foot\.id = 'relatar-problema'/);
assert.match(basico, /ticketIssueUrl\(build\(\)\)/);
assert.match(basico, /Não funcionou\? Clique aqui/);
assert.match(basico, /bannerLink\.id = 'ticket-direto-github'/);
for (const gone of ['ticket-dialog', 'ticket-preview', 'ticket-copiar',
    'ticket-github-manual', 'sendAuto', 'ticket-relay', 'ticket-status',
    'ticket-heatmap', 'Copiar ticket', 'Enviar agora (sem conta)'])
  assert.ok(!basico.includes(gone), 'sem ' + gone + ' na tela');
// bloqueios: corpo só DIAG seguro, nada sai sem toque (link, sem fetch)
assert.match(basico, /missionOn \|\| !recordingOn\(\)/);
assert.match(basico, /ia-labs-restrito/);
assert.match(basico, /events: blocked \? \[\] : recorder\.list\(\)/);
assert.match(basico, /heatmap: blocked \? null : heatmap\.grid\(\)/);
assert.ok(!basico.includes('GITHUB_TICKET_TOKEN'), 'token nunca no navegador');
// ferramenta de leitura existe e usa a mesma conferência
const tool = readFileSync('tools/verificar-ticket.mjs', 'utf8');
assert.match(tool, /verifyTicketIntegrity/);
console.log('ticket-direto-github-11133: ok');
