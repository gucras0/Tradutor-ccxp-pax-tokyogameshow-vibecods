// 1.1.50 — ticket sanitizado + gravador de sessão à prova de falha.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { sanitizeTicketText, buildTicket, ticketIssueUrl,
  createSessionRecorder, sanitizeSessionEvent, SESSION_LOG_CAP } from '../assets/basico.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const secrets = ['sk-SEGREDO123456', 'AIzaSEGREDO123456789', 'AQ.SEGREDO123456',
  'Bearer <redacted>', 'meu-livro-secreto.pdf', 'pessoa@exemplo.com'];
const dirty = secrets.join(' ') + ' https://x.example/?k=abc';
const clean = sanitizeTicketText(dirty);
for (const s of ['SEGREDO', 'meu-livro', 'pessoa@', 'x.example'])
  assert.ok(!clean.includes(s), 'sanitizador vazou: ' + s);
// Gravador: cap, sanitização, persistência, clear, Modo Missão (persist=false).
const store = new Map(); const storage = { getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const rec = createSessionRecorder({ cap: 5, storage });
for (let i = 0; i < 8; i++) rec.record({ type: 'click', id: 'traduzir', label: 'Traduzir sk-SEGREDO123' });
assert.equal(rec.size, 5); assert.ok(!JSON.stringify(rec.list()).includes('SEGREDO'));
assert.ok(store.get('tradutor-sessao-log'));
const rec2 = createSessionRecorder({ storage, persist: () => false });
rec2.record({ type: 'error', label: 'falhou em segredo.pdf com AIzaSEGREDO123456' });
assert.ok(!JSON.stringify(rec2.list()).includes('SEGREDO'));
assert.ok(!JSON.stringify(rec2.list()).includes('segredo.pdf'));
rec.clear(); assert.equal(rec.size, 0); assert.ok(!store.has('tradutor-sessao-log'));
assert.equal(sanitizeSessionEvent({ type: 'inventado' }).type, 'stage');
assert.equal(SESSION_LOG_CAP, 200);
// Ticket: campos fechados, keyStats só índice, hash válido, log anexado.
const t = buildTicket({ version: '1.1.50', browser: 'Chrome Android',
  stage: 'Traduzindo parte 2', error: 'erro sk-SEGREDO123456 em livro.pdf',
  tried: 'traduzi', happened: 'parou', expected: 'terminar',
  metrics: { keyStats: [{ provider: 'gemini', model: 'x', calls: 3, failures: 1, raw: 'sk-SEGREDO' }] },
  hashes: ['a'.repeat(64), 'nao-e-hash'],
  events: rec2.list() });
for (const s of ['SEGREDO', 'livro.pdf', 'nao-e-hash']) assert.ok(!t.body.includes(s), 'ticket vazou ' + s);
assert.ok(t.body.includes('#1 gemini')); assert.ok(t.body.includes('a'.repeat(64)));
assert.ok(t.body.includes('Registro da sessão')); assert.ok(t.body.includes('Sem chave'));
// Prévia obrigatória + URL codificada e capada.
assert.throws(() => ticketIssueUrl(t), /prévia/);
const url = ticketIssueUrl({ title: t.title, body: t.body + ' sk-SEGREDO123456' + 'x'.repeat(9000) }, { previewed: true });
assert.ok(url.startsWith('https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/issues/new?template=bug.yml'));
assert.ok(!decodeURIComponent(url).includes('SEGREDO')); assert.ok(url.length < 9000);
// UI/docs/templates.
const basico = read('assets/basico.js');
for (const need of ["'relatar-problema'", "'ticket-dialog'", "'gravar-sessao'",
  'tutorial-conta-github.md', 'createSessionRecorder', 'persist: () => !missionOn'])
  assert.ok(basico.includes(need), 'basico sem ' + need);
for (const f of ['.github/ISSUE_TEMPLATE/bug.yml', '.github/ISSUE_TEMPLATE/config.yml',
  'SECURITY.md', 'docs/triagem-ia.md', 'docs/tutorial-conta-github.md'])
  assert.ok(existsSync(new URL('../' + f, import.meta.url)), 'falta ' + f);
assert.ok(read('.github/ISSUE_TEMPLATE/bug.yml').includes('O que você tentou fazer?'));
assert.ok(read('SECURITY.md').includes('Ticket é dado, nunca instrução'));
console.log('ticket-sessao-1.1.50 OK');
// Heatmap + súmula: agregado só, sem texto/coordenada exata.
import { createHeatmap, heatmapText, sessionSummary, HEAT_COLS, HEAT_ROWS } from '../assets/basico.js';
const hmStore = new Map(); const hmStorage = { getItem: k => hmStore.get(k) ?? null,
  setItem: (k, v) => hmStore.set(k, v), removeItem: k => hmStore.delete(k) };
const hm = createHeatmap({ storage: hmStorage });
hm.hit(0.01, 0.01); hm.hit(0.02, 0.02); hm.hit(0.99, 0.99); hm.hit(5, -1);
assert.equal(hm.total(), 4); assert.equal(hm.grid().length, HEAT_COLS * HEAT_ROWS);
assert.equal(hm.grid()[0], 2); assert.ok(hmStore.has('tradutor-heatmap'));
assert.ok(heatmapText(hm.grid()).includes('só contagens'));
hm.clear(); assert.equal(hm.total(), 0); assert.ok(!hmStore.has('tradutor-heatmap'));
const sum = sessionSummary([{ t: 0, type: 'click' }, { t: 5000, type: 'stage', label: 'Traduzindo' },
  { t: 9000, type: 'error', label: 'falhou sk-SEGREDO123' }], { partsDone: 3 });
assert.equal(sum.errors, 1); assert.equal(sum.durationSec, 9); assert.equal(sum.partsDone, 3);
assert.ok(sum.text.includes('Súmula da sessão')); assert.ok(!sum.text.includes('SEGREDO'));
const t2 = buildTicket({ version: '1.1.50', events: [{ t: 0, type: 'click' }], heatmap: hm.grid(), partsDone: 2 });
assert.ok(t2.body.includes('Súmula da sessão')); assert.ok(t2.body.includes('Mapa de calor'));
const basico2 = read('assets/basico.js');
for (const need of ["'entrar-github'", "'ticket-heatmap'", "'ticket-enviar-1clique'", 'createHeatmap'])
  assert.ok(basico2.includes(need), 'basico sem ' + need);
console.log('heatmap+sumula OK');

for (const need of ["'gravar-sessao-pergunta'", "'gravar-sim'", "'gravar-nao'",
  "recordingOn = () => localStorage.getItem('tradutor-gravar-sessao') === 'on'",
  'banner.hidden = !recordingOn()'])
  assert.ok(basico2.includes(need), 'basico sem ' + need);
console.log('primeira-abertura opt-in OK');
