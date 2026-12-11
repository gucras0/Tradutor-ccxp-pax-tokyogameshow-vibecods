// tests/ticket-contract.mjs — Node, sem navegador, sem rede, sem token.
// Proposta Qwen (leu 1.1.63), verificada contra código real 1.1.66:
// exports buildTicket/ticketIssueUrl/sanitizeSessionEvent (basico.js) e
// createUnifiedLog/unifiedLogText (terminal.js) existem com essas assinaturas;
// import headless resolve mesmo com ?v= nos imports internos (Node aceita).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildTicket, ticketIssueUrl, sanitizeSessionEvent } from '../assets/basico.js';
import { createUnifiedLog, unifiedLogText } from '../assets/terminal.js';

const T0 = 1765324800000; // relógio congelado
let fails = 0;
const ok = (name, cond) => { console.log((cond ? 'ok    ' : 'FALHA ') + name); if (!cond) fails++; };
globalThis.fetch = () => { throw new Error('fetch real chamado: harness deve ser offline'); };

const seedDefeito = [
  { kind: 'api-dispatch', data: { part: 1, total: 3, provider: 'gemini', model: 'gemini-3.5-flash-lite', poolIndex: 0, chars: 1200 }, ts: T0 },
  { kind: 'api-error', data: { part: 1, total: 3, status: 429, ms: 900, code: 'rate-limit', what: 'AIzaSyExemploNaoReal123456 colada por engano' }, ts: T0 + 900 },
  { kind: 'error', data: { what: 'livro-pessoal.pdf nao abriu' }, ts: T0 + 1200 }
];
const seedLimpa = [
  { kind: 'api-dispatch', data: { part: 1, total: 1, provider: 'gemini', poolIndex: 0 }, ts: T0 },
  { kind: 'api-done', data: { part: 1, total: 1, ms: 800 }, ts: T0 + 800 }
];
const render = seed => {
  const log = createUnifiedLog({ seed, now: () => T0 });
  const events = [sanitizeSessionEvent({ t: T0, type: 'open', label: 'v1.1.66' })];
  return buildTicket({
    version: '1.1.66', browser: 'Node/harness', stage: 'traduzindo',
    error: '', tried: 'traduzir', happened: 'esperou', expected: 'traduzir',
    events, unifiedLog: unifiedLogText(log, 'pt'), lang: 'pt',
    lastBreath: null, heatmap: null, metrics: null, hashes: []
  });
};
const a = render(seedDefeito), b = render(seedDefeito);
ok('determinismo: mesma seed = mesmo title+body', a.body === b.body && a.title === b.title);
const KEY = /AIza[\w.-]{6,}|AQ\.[\w.-]{6,}|sk-[\w.-]{6,}|bearer\s+[\w.-]+|nvapi-|gsk_|hf_|xai-|cskb?-|github_pat_/i;
ok('sem chave no corpo', !KEY.test(a.body));
ok('sem nome de arquivo', !/[\w-]+\.(pdf|epub|mobi|cbz|zip|txt|md|docx|srt|vtt|ass|png|jpe?g|webp|csv|tsv|tmx|tbx|xlf|xliff)/i.test(a.body));
ok('sem URL no corpo', !/https?:\/\//i.test(a.body));
ok('teto do corpo <= 8000', a.body.length <= 8000);
ok('teto do titulo <= 120', a.title.length <= 120);
// 1.1.133: sem prévia/gate — toque vai direto; integridade no corpo
ok('URL direta monta', ticketIssueUrl(a).startsWith('https://github.com/'));
ok('linha de integridade no corpo', /Integridade: sha256:[a-f0-9]{16}/.test(decodeURIComponent(ticketIssueUrl(a))));
const limpo = render(seedLimpa);
ok('seed limpa nao traz linha de erro', !/api-error|✗/.test(limpo.body));
ok('seed com defeito traz o defeito', /429|rate-limit|erro/i.test(a.body));
const golden = new URL('./ticket.golden.txt', import.meta.url);
// 1.1.156: relógio do log é hora local da pessoa; golden não pode depender
// do fuso da máquina que roda o CI (falhava em America/Sao_Paulo).
const normClock = s => s.replace(/\b\d{2}:\d{2}:\d{2}\b/g, 'HH:MM:SS');
const text = normClock(a.title + '\n' + a.body);
const sha = createHash('sha256').update(text).digest('hex');
if (!existsSync(golden)) { writeFileSync(golden, text); console.log('golden CRIADO ' + sha + ' — leia e versione a mao'); }
else ok('golden bate byte a byte', normClock(readFileSync(golden, 'utf8')) === text);
console.log('sha256(title+body)=' + sha);
console.log(fails ? 'FALHOU: ' + fails + ' invariante(s)' : 'contrato ok');
process.exit(fails ? 1 : 0);
