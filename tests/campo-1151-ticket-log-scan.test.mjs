// 1.1.51 — campo: ticket que não funcionava, log unificado,
// diálogo da carga escaneada simples, Avançado/Google explicado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTicket, sanitizeTicketText, openModalSafely,
  closeModalSafely, copyTextHonest, ticketIssueUrl } from '../assets/basico.js';
import { createUnifiedLog, unifiedLogText, unifiedLogLines,
  sanitizeLogText, sanitizeLogEntry, UNIFIED_LOG_CAP, logEvent,
  scannedTermsText, askScannedTerms } from '../assets/terminal.js';
import { TUTORIALS } from '../assets/guia.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const V = JSON.parse(read('package.json')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
const basico = read('assets/basico.js'), terminal = read('assets/terminal.js'),
  guia = read('assets/guia.js'), index = read('index.html');

// 1) Ticket: causa raiz reproduzida e corrigida.
// (a) diálogo com fundo/cor explícitos (texto claro no branco padrão
// do <dialog> = modal invisível); (b) abre ANTES de build/canvas;
// (c) showModal repetido não lança; (d) copiar honesto.
// 1.1.133: diálogo de ticket removido (direto pro GitHub); o de
// login GitHub mantém fundo/cor explícitos.
assert.ok(!basico.includes('ticket-dialog'));
assert.match(basico, /github-login-dialog'[\s\S]{0,400}background:#111827;color:#e8f5e9/);
assert.ok(basico.includes('ticketIssueUrl(build())'),
  '1.1.146: toque monta a issue e vai direto pro GitHub');
assert.ok(!basico.includes('showPreview(); paintHeat(); dlg.showModal()'),
  'ordem antiga (build+canvas antes do showModal) removida');
// DOM falso: abrir/fechar/submit-copy helpers
const fakeDlg = { open: false, attrs: {},
  showModal() { if (this.open) throw new Error('InvalidStateError'); this.open = true; },
  close() { this.open = false; },
  setAttribute(k, v) { this.attrs[k] = v; this.open = true; },
  removeAttribute() { this.open = false; } };
assert.equal(openModalSafely(fakeDlg), true); assert.equal(fakeDlg.open, true);
assert.equal(openModalSafely(fakeDlg), true, 'segundo toque não quebra');
closeModalSafely(fakeDlg); assert.equal(fakeDlg.open, false);
const brokenDlg = { open: false, showModal() { throw new Error('sem showModal'); },
  setAttribute(k) { if (k === 'open') this.open = true; } };
assert.equal(openModalSafely(brokenDlg), true); assert.equal(brokenDlg.open, true);
// copiar: clipboard ok / sem clipboard com fallback / falha honesta
let copied = '';
assert.equal(await copyTextHonest('ticket AIzaSEGREDO123456',
  { clipboard: { writeText: async t => { copied = t; } } }), true);
assert.ok(!copied.includes('SEGREDO'), 'cópia sanitizada');
assert.equal(await copyTextHonest('x', { clipboard: null, doc: null }), false,
  'sem clipboard e sem fallback = falha dita, não "copiado" falso');
const fakeDoc = { body: { append() {} }, createElement: () => ({
    style: {}, value: '', select() {}, remove() {} }),
  execCommand: () => true };
assert.equal(await copyTextHonest('x', { clipboard: null, doc: fakeDoc }), true);
// submit: URL com teto, sem segredo (1.1.133: sem prévia, direto)
const bigLog = Array.from({ length: 300 }, (_, i) =>
  `[12:00:00] progresso parte ${i} AIzaSEGREDO123456 meu-livro.pdf`).join('\n');
const t = buildTicket({ version: '1.1.57', unifiedLog: bigLog,
  events: Array.from({ length: 200 }, () => ({ t: 0, type: 'click', id: 'traduzir' })) });
assert.ok(t.body.includes('Log unificado'));
for (const s of ['SEGREDO', 'meu-livro']) assert.ok(!t.body.includes(s), 'ticket vazou ' + s);
const url = ticketIssueUrl(t, { previewed: true });
assert.ok(url.length < 9000, 'URL do GitHub com teto: ' + url.length);
assert.ok(ticketIssueUrl(t).includes('issues/new'), 'sem prévia: URL direta');
for (const gone of ["'ticket-copiar'", "'ticket-preview'", "'ticket-status'"])
  assert.ok(!basico.includes(gone), '1.1.146 sem ' + gone);

// 2) Log unificado: um buffer, allowlist, sanitizador, teto.
const buf = createUnifiedLog({ cap: 5 });
buf.push('progress', { what: '42% · Traduzindo meu-livro-secreto.pdf' });
buf.push('api-start', { part: 1, total: 9, provider: 'gemini', model: 'x',
  poolIndex: 0, promptTokens: 100, text: 'TEXTO DO LIVRO', apiKey: 'AIzaSEGREDO' });
buf.push('stage', { what: 'Extraindo https://x.example/?k=1 pessoa@exemplo.com' });
buf.push('error', { what: 'falhou gateway:https://h|modelo|CHAVESECRETA em scan.pdf' });
buf.push('waiting', { seconds: 10 }); buf.push('waiting', { seconds: 15 });
assert.equal(buf.size, 5, 'teto do buffer + waiting vivo único');
const txt = unifiedLogText(buf, 'pt');
for (const s of ['SEGREDO', 'meu-livro', 'TEXTO DO LIVRO', 'x.example',
  'pessoa@', 'scan.pdf', 'CHAVESECRETA'])
  assert.ok(!txt.includes(s), 'log vazou ' + s + ': ' + txt);
assert.match(txt, /progresso: 42%/); assert.match(txt, /fetch parte 1\/9/);
assert.match(txt, /etapa:/); assert.match(txt, /erro:/);
assert.match(unifiedLogText(buf, 'en'), /progress: 42%/);
assert.match(unifiedLogText(buf, 'en'), /error:/);
assert.ok(unifiedLogLines(buf, 'pt', { maxChars: 120 }).join('\n').length <= 240);
assert.equal(UNIFIED_LOG_CAP, 300);
assert.deepEqual(Object.keys(sanitizeLogEntry('api-start',
  { text: 'livro', prompt: 'p', apiKey: 'k', part: 2 }).data), ['part'],
  'allowlist: texto/prompt/chave não têm campo');
for (const dirty of ['AIzaSEGREDO123456', 'AQ.SEGREDO123456', 'sk-proj-SEGREDO123',
  'Bearer SEGREDO123', 'arquivo secreto.pdf', 'a@b.com', 'https://x.example/1'])
  assert.ok(!sanitizeLogText(dirty).includes('SEGREDO')
    && !sanitizeLogText(dirty).includes('secreto.pdf'), dirty);
assert.ok(!sanitizeTicketText('gateway:https://h|m|CHAVESECRETA').includes('CHAVESECRETA'));
assert.match(logEvent('pt', 'error', { what: 'boom' }, 0), /erro: boom/);
// fiação: todas as fontes no mesmo buffer, sem limpar a cada rodada
for (const need of ['createUnifiedLog({ seed: unifiedSeed })', 'logUnified(e.kind, e)',
  "logUnified('stage'", "logUnified('progress'", 'logError(', 'const log = unifiedText()',
  "addEventListener('unhandledrejection'"])
  assert.ok(basico.includes(need), 'fiação sem ' + need);
assert.ok(!basico.includes('logBox?.clear(); preview.showWaiting'),
  'rodada nova não apaga o log do defeito anterior');
assert.ok(terminal.includes('buffer: unified') && terminal.includes('unifiedLogText'));

// 3) Carga escaneada: linguagem simples, um botão principal, pt/en,
// detalhe recolhido, sem confirm() técnico no caminho principal.
const pt = scannedTermsText('pt', { count: 1, sworn: true });
assert.equal(pt.main, 'Continuar sem esses termos');
assert.match(pt.title, /foto de página/); assert.match(pt.body, /pode continuar sem/);
assert.ok(pt.details.join(' ').includes('juramentada'));
const en = scannedTermsText('en', { count: 2 });
assert.equal(en.main, 'Continue without these terms');
assert.match(en.title, /page photos/);
assert.ok(!JSON.stringify(pt).includes('camada de texto: 0 termos dela'));
assert.ok(basico.includes('term?.askScannedTerms'));
assert.ok(terminal.includes("details.id = 'carga-escaneada-detalhes'"));
assert.ok(!terminal.includes("details.open = true"), 'detalhe nasce recolhido');
// DOM falso mínimo p/ askScannedTerms: botão principal resolve true
class El { constructor(tag) { this.tag = tag; this.children = []; this.style = {};
    this.listeners = {}; this.className = ''; }
  append(...kids) { this.children.push(...kids); }
  addEventListener(k, fn) { this.listeners[k] = fn; }
  setAttribute() {} focus() {} remove() {} close() { this.open = false; }
  showModal() { this.open = true; } }
const fakeDoc2 = { body: new El('body'), createElement: tag => new El(tag) };
const asking = askScannedTerms({ lang: 'pt', count: 1, doc: fakeDoc2 });
const dlg = fakeDoc2.body.children[0];
assert.equal(dlg.open, true, 'modal abriu');
const mainBtn = dlg.children.find(c => c.id === 'carga-escaneada-continuar');
assert.equal(mainBtn.textContent, 'Continuar sem esses termos');
mainBtn.listeners.click();
assert.equal(await asking, true);

// 4) Avançado + Google: explicação simples e passo a passo pt/en.
const adv = TUTORIALS.find(x => x.id === 'avancado');
assert.ok(adv.pt.length >= 8 && adv.en.length >= 8);
assert.match(adv.pt.join(' '), /opcional/); assert.match(adv.en.join(' '), /optional/);
const chave = TUTORIALS.find(x => x.id === 'chave');
assert.match(chave.pt.join(' '), /aistudio\.google\.com/);
assert.match(chave.pt.join(' '), /sem cartão/);
assert.match(chave.pt.join(' '), /AIza ou AQ\./);
assert.match(chave.en.join(' '), /no card/); assert.match(chave.en.join(' '), /AIza or AQ\./);
const ticket = TUTORIALS.find(x => x.id === 'ticket');
assert.match(ticket.pt.join(' '), /um toque/); // 1.1.132: sem conta
assert.match(ticket.pt.join(' '), /sem conta/);
assert.match(ticket.en.join(' '), /one tap/);
assert.match(ticket.en.join(' '), /no account/);
for (const need of ["details('ajuda'", "'link-ai-studio'",
  "'link-github-signup'", 'https://aistudio.google.com/',
  'https://github.com/signup', 'Avançado, em palavras simples',
  'Advanced, in plain words'])
  assert.ok(guia.includes(need), 'guia sem ' + need);

assert.ok(index.includes('v' + V) && index.includes('?v=' + V));
assert.ok(Buffer.byteLength(index) < 12500, 'index enxuto'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
console.log('campo-1151 ticket+log-unificado+scan+avancado-google ok');
