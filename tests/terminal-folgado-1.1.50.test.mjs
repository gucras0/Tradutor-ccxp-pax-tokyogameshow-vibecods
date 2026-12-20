// 1.1.50 — ETA real, barra honesta, log hacker pt/en, folgado v1.
import assert from 'node:assert';
import fs from 'node:fs';
import { createTracker, weightedBar, etaText, logEvent, sanitizeLogText,
  stageLabel, detailLabel, stageOf, parseFolgadoPlan, folgadoPrompt,
  parseKeysPaste, FOLGADO_EXAMPLES, STR } from '../assets/terminal.js';
import { translateWithProvider } from '../assets/api.js';
import { TUTORIALS } from '../assets/guia.js';
import { selfReferenceTerms } from '../assets/basico.js';
import * as api from '../assets/api.js';

// ETA: desconhecido antes da 1ª parte; faixa depois, ritmo real (EMA)
let now = 0;
const tr = createTracker({ now: () => now });
tr.setJob('a|inglês', { label: 'inglês', total: 10, weights: Array(10).fill(1000) });
assert.equal(tr.snapshot('a|inglês').eta, null);
assert.match(etaText('en', tr.snapshot('a|inglês')), /estimating/);
assert.match(etaText('pt', tr.snapshot('a|inglês')), /estimando/);
tr.startPart('a|inglês', 1); tr.startPart('a|inglês', 2);
now = 30000; tr.donePart('a|inglês', 1);
const snap = tr.snapshot('a|inglês');
assert.equal(snap.done, 1); assert.ok(snap.eta[0] < snap.eta[1], 'faixa honesta');
assert.ok(snap.eta[1] > 60 && snap.eta[1] < 600, 'ordem de grandeza: ' + snap.eta);
assert.match(etaText('pt', snap), /ETA ~/);
// peso: parte grande pronta move mais que parte pequena
const tr2 = createTracker({ now: () => 0 });
tr2.setJob('j', { total: 2, weights: [9000, 1000] });
tr2.markDone('j', [1]);
assert.ok(tr2.snapshot('j').frac > 0.85, 'peso por caracteres');
// global soma jobs (arquivo x língua), job sem medida declarado
tr.setJob('a|espanhol', { label: 'espanhol', total: 0 });
assert.ok(tr.global().unknownJobs >= 1);
// barra: timer não entra; só trabalho pesado; teto 99 até pronto
assert.equal(weightedBar({ extractFrac: 1, translateFrac: 0 }), 5);
assert.equal(weightedBar({ extractFrac: 1, translateFrac: 0.5 }), 48);
assert.equal(weightedBar({ extractFrac: 1, translateFrac: 1, qaFrac: 1 }), 96);
assert.equal(weightedBar({ done: true }), 100);
assert.equal(weightedBar({}), 0);
// log pt/en completo, sem português vazando no en (defeito screenshot)
const kinds = [['dispatch', { part: 3, total: 20, provider: 'gemini', model: 'x', poolIndex: 1 }],
  ['api-start', { part: 3, total: 20, provider: 'gemini', model: 'x', poolIndex: 0, promptTokens: 900 }],
  ['api-ttft', { part: 3, total: 20, ms: 800, provider: 'gemini' }],
  ['api-stream', { part: 3, total: 20, chunks: 40, tokens: 300, provider: 'gemini' }],
  ['api-retry', { part: 3, total: 20, status: 429, waitMs: 20000, attempt: 2, provider: 'gemini' }],
  ['api-done', { part: 3, total: 20, ms: 42000, tokens: 800, provider: 'gemini' }],
  ['api-error', { part: 3, total: 20, status: 401, code: 'auth', ms: 900, provider: 'gemini' }],
  ['qa-ok', { part: 3, total: 20 }], ['qa-problem', { part: 3, total: 20, issues: 2 }],
  ['repair', { part: 3, total: 20, issues: 2 }], ['audit', {}],
  ['checkpoint', { parts: 7 }], ['wait-limit', { waitMs: 20000, attempt: 1 }],
  ['waiting', { seconds: 169 }], ['done', { part: 3, total: 20, ms: 30000 }]];
for (const [kind, d] of kinds) {
  const en = logEvent('en', kind, d, 0), pt = logEvent('pt', kind, d, 0);
  assert.match(en, /^\[\d\d:\d\d:\d\d\]/, kind);
  assert.ok(!/esperando|parte|pronta|guardado|despachada|corrigindo|conferindo/.test(en),
    'en sem pt: ' + en);
  assert.ok(pt.length > 5, kind);
}
assert.match(logEvent('en', 'waiting', { seconds: 169 }, 0), /waiting for AI 169s/);
assert.equal(stageLabel('en', 'Traduzindo…'), 'Translating…');
assert.match(detailLabel('en', 'parte 3 de 20 · 4 em paralelo · esperando a sua IA responder'),
  /part 3 of 20 · 4 in parallel · waiting for your AI/);
assert.equal(stageOf('Carga 1 de 2: “x”'), 'carga');
assert.equal(stageOf('Extraindo o texto do livro…'), 'extraindo');
assert.equal(stageOf('Traduzindo…', 'parte 3 de 20'), 'traduzindo');
assert.equal(stageOf('Conferindo glossário e marcadores…'), 'qa');
assert.equal(stageOf('Colocando o texto de volta no lugar…'), 'montando');
assert.match(STR.en.waitingAi(169), /169s/);
// cópia sanitizada: chave/token fora
const dirty = sanitizeLogText('AIzaSyD1234567890abcdefghij sk-1234567890abcdef bearer abc.def gateway:https://x|modelo|CHAVESECRETA');
assert.ok(!dirty.includes('CHAVESECRETA') && !dirty.includes('AIzaSy') && !dirty.includes('sk-1234'), dirty);
// fetch log via api.js: start/ttft/stream/done, sem chave/texto
const events = [];
const sse = 'data: {"choices":[{"delta":{"content":"olá "}}]}\n\ndata: {"choices":[{"delta":{"content":"mundo"}}]}\n\ndata: [DONE]\n\n';
const fakeFetch = async () => new Response(sse,
  { status: 200, headers: { 'content-type': 'text/event-stream' } });
const out = await translateWithProvider({ provider: 'deepseek', apiKey: 'sk-segredo-teste',
  prompt: 'texto secreto do livro', fetchImpl: fakeFetch,
  onToken: () => {}, onApiEvent: e => events.push(e) });
assert.equal(out, 'olá mundo');
assert.deepEqual(events.map(e => e.kind), ['api-dispatch', 'api-start', 'api-ttft', 'api-stream', 'api-done']); // 1.1.56 dispatch antes do fetch
assert.ok(!JSON.stringify(events).includes('segredo'), 'log sem chave/texto');
// folgado: molde seguro aceita JSON, rejeita código/HTML/URL
const plan = parseFolgadoPlan('```json\n{"title":"Mar Morto","greeting":"Oi","help":"Passos","theme":"papel","order":["lingua","arquivo","traduzir","hack"],"glossary":[{"original":"shalom","translation":"paz"}]}\n```');
assert.equal(plan.theme, 'papel');
assert.deepEqual(plan.order, ['lingua', 'arquivo', 'traduzir']);
assert.equal(plan.glossary.length, 1);
assert.equal(parseFolgadoPlan('{"title":"<script>alert(1)</script>"}'), null);
assert.equal(parseFolgadoPlan('sem json'), null);
assert.equal(parseFolgadoPlan('{"greeting":"veja https://evil.example"}'), null);
assert.match(folgadoPrompt({ lang: 'pt', goal: 'boleto' }), /sem código/);
assert.match(folgadoPrompt({ lang: 'en', goal: 'bill' }), /no code/);
assert.equal(parseKeysPaste('a\nb\nc d,a').length, 4, 'chaves sem limite, dedupe');
assert.ok(FOLGADO_EXAMPLES.pt.join(' ').includes('Mar Morto'));
assert.ok(FOLGADO_EXAMPLES.pt.join(' ').includes('boleto'));
assert.ok(TUTORIALS.some(t => t.id === 'folgado' && t.pt.length && t.en.length));
assert.ok(TUTORIALS.some(t => t.id === 'log-eta'));
// fiação: index enxuto, terminal no SW, log textContent
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(Buffer.byteLength(index) < 12500, 'index cap'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
const term = fs.readFileSync(new URL('../assets/terminal.js', import.meta.url), 'utf8');
assert.ok(!term.includes('innerHTML'), 'log/folgado só textContent');
assert.ok(term.includes('log-hacker') && term.includes('botao-folgado'));
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.ok(sw.includes("'terminal'") && sw.includes('assets/terminal.js'), 'SW offline');
// auto-referência: termos do próprio original, procedência marcada
const self = selfReferenceTerms(api, ['Glossário\nStrength,Força\nAgility,Agilidade\n'], 'livro.pdf');
assert.ok(self.length >= 1, JSON.stringify(self));
assert.ok(self.every(t => t.source.startsWith('auto-referencia-original')));
const basicoSrc = fs.readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basicoSrc.includes("id = 'auto-referencia'"), 'toggle desligável');
assert.ok(basicoSrc.includes('saveProgress(languages, savedGlossary'), 'sem duplicar no guardado');
// Parar: stream travado e corpo JSON travado abortam na hora
for (const mode of ['sse', 'json']) {
  const ac = new AbortController();
  const stalled = async () => mode === 'sse'
    ? new Response(new ReadableStream({ start() {} }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } })
    : { ok: true, status: 200, headers: { get: () => 'application/json' },
        json: () => new Promise(() => {}) };
  const t0 = Date.now();
  const call = translateWithProvider({ provider: 'deepseek', apiKey: 'sk-x',
    prompt: 'oi', fetchImpl: stalled, signal: ac.signal,
    onToken: mode === 'sse' ? () => {} : undefined });
  setTimeout(() => ac.abort(), 50);
  await assert.rejects(call, e => e.code === 'aborted', mode);
  assert.ok(Date.now() - t0 < 2000, mode + ' destravou rápido');
}
assert.match(logEvent('en', 'watchdog', { part: 2, total: 9, seconds: 524, provider: 'gemini', poolIndex: 1 }, 0),
  /waiting 524s.*key #2.*Stop/);
assert.ok(basicoSrc.includes('stopNow') && basicoSrc.includes('⏸ Parar — o pronto fica guardado'),
  'parar visível e destrava');
// 1.1.133: sem diálogo de ticket; botão direto pro GitHub
assert.ok(basicoSrc.includes('Não funcionou? Clique aqui'));
assert.ok(basicoSrc.includes('Not working? Click here'));
assert.ok(!basicoSrc.includes('Me ajude'));
assert.ok(basicoSrc.includes('github-login-dialog') && basicoSrc.includes('X-Frame-Options'));
assert.ok(!basicoSrc.includes('ticket-dialog') && basicoSrc.includes('showModal'));
console.log('terminal-folgado-1.1.56 ok');
