// Auditoria Qwen (22:39) lote 1: hedging ocioso/cancelado, ticket sem
// vazar prefixo novo e sem apagar SHA, buildTicket determinístico,
// corpus kind de máquina reprova, ordem.html sem reload/veredito falso.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeTicketText, buildTicket, ticketIssueUrl } from '../assets/basico.js';
import { validateCorpus } from '../tools/corpus-v2-validate.mjs';
import { createProject, automateTranslation } from '../assets/api.js';

// ticket: prefixos que teleName já barrava também saem do texto livre
for (const k of ['nvapi-abcdef123456','gsk_abcdef123456','hf_abcdef123456',
  'xai-abcdef123456','cskb-abcdef123456','github_pat_abcdef123456'])
  assert.ok(!sanitizeTicketText('erro com ' + k).includes('abcdef'), k + ' vazou');
// SHA-256 sobrevive à re-sanitização da URL (hash público, não segredo)
const sha = 'a'.repeat(64);
const t = buildTicket({ version: '1.1.74', hashes: [sha],
  lastBreath: { step: 'extract', idx: '6/287', heapMB: 120, vis: 'visible', ts: 1000, v: '1.1.74' },
  now: 61000 });
assert.ok(t.body.includes(sha), 'hash no corpo');
assert.ok(decodeURIComponent(ticketIssueUrl(t, { previewed: true })).includes(sha), 'hash na URL');
assert.ok(t.body.includes('ageSec=60'), 'now injetável: determinístico');
assert.equal(buildTicket({ lastBreath: t && { step: 'extract', idx: '6/287', heapMB: 120, vis: 'visible', ts: 1000, v: '1' }, now: 61000 }).body,
  buildTicket({ lastBreath: { step: 'extract', idx: '6/287', heapMB: 120, vis: 'visible', ts: 1000, v: '1' }, now: 61000 }).body);

// corpus: kind de máquina, original==tradução, duplicata, data falsa
const good = JSON.parse(readFileSync('corpus-v2/pairs.json', 'utf8'));
assert.equal(good.v, 2); assert.deepEqual(validateCorpus(good), []);
const ia = structuredClone(good); ia.pairs[0].provenance.kind = 'ia';
assert.ok(validateCorpus(ia).some(x => x.includes('allowlist')), 'kind=ia reprova');
const same = structuredClone(good); same.pairs[0].translation = same.pairs[0].original;
assert.ok(validateCorpus(same).length, 'original==tradução reprova');
const dup = structuredClone(good); dup.pairs[1].original = dup.pairs[0].original;
dup.pairs[1].sourceLang = dup.pairs[0].sourceLang; dup.pairs[1].targetLang = dup.pairs[0].targetLang;
assert.ok(validateCorpus(dup).some(x => x.includes('duplicado')), 'duplicata reprova');
const fake = structuredClone(good); fake.pairs[0].provenance.checkedAt = '2026-99-99';
assert.ok(validateCorpus(fake).length, 'data falsa reprova');

// ordem.html
import { existsSync } from 'node:fs';
assert.ok(!existsSync('ordem.html'), 'console reconstruído removido de vez');

// hedging: primária rápida vence antes do delay -> reserva nunca chama
async function run(hedgeDelayMs, slowPrimary) {
  let calls = 0;
  const fetchImpl = async (url, init) => { calls++;
    const slow = String(url).includes('generativelanguage');
    await new Promise(r => setTimeout(r, slowPrimary ? 40 : 1));
    const body = JSON.parse(init.body);
    const text = body.contents?.[0]?.parts?.[0]?.text || body.messages?.[0]?.content || '';
    const n = text.match(/Pagina (\d+)/)[1];
    const out = `<!-- página ${n} -->\nTraduzido ` + 'texto '.repeat(80);
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => slow
      ? { candidates: [{ content: { parts: [{ text: out }] } }] }
      : { choices: [{ message: { content: out } }] } }; };
  const book = Array.from({ length: 20 }, (_, i) =>
    `Pagina ${i + 1} texto simples para traduzir conferir bem. `.repeat(300));
  const r = await automateTranslation(createProject({ pages: book, glossary: [] }),
    { provider: 'gemini', apiKey: 'x', targetLanguage: 'português brasileiro',
      concurrency: 1, fetchImpl, maxFixRounds: 0, hedge: true, hedgeDelayMs,
      keyPool: [{ provider: 'gemini', apiKey: 'lenta' }, { provider: 'groq', apiKey: 'rapida' }] });
  await new Promise(r2 => setTimeout(r2, 120));
  return { calls, hedges: r.metrics.hedges };
}
const fast = await run(50, false);
assert.equal(fast.calls, 20, 'primária rápida: reserva cancelada, calls=' + fast.calls);
assert.equal(fast.hedges, 0, 'hedge que não saiu não conta');
const slow = await run(0, true);
assert.ok(slow.hedges >= 1 && slow.calls === 20 + slow.hedges, 'hedge real conta 1x');
console.log('auditoria-qwen-1170: ok', { fast, slow });

// lote 2 (auditoria completa): RTL por código, estimador sem alocar,
// estatística respeita só-local, SVG sanitizado, SW sem re-precache.
import { isRtlLanguage } from '../assets/layout.js';
import { actualFromChars } from '../assets/multilingue.js';
for (const c of ['ar','fa','ur','he','ar-EG','ps']) assert.ok(isRtlLanguage(c), c + ' RTL');
for (const c of ['pt-BR','en','es']) assert.ok(!isRtlLanguage(c), c + ' LTR');
assert.equal(actualFromChars({ inputChars: 1e9 }).tokens.input.approx, 250000000);
const app = readFileSync('assets/app.js', 'utf8');
assert.ok(app.includes('state?.localOnly'), 'stats barra só-local');
assert.ok(app.includes("querySelectorAll('script,foreignObject"), 'SVG sanitizado');
assert.ok(app.includes('event.origin!==location.origin'), 'postMessage mesma origem');
const sw = readFileSync('sw.js', 'utf8');
assert.ok(sw.includes('precacheFlight') && sw.includes('missing'), 'SW single-flight + só faltantes');
assert.ok(!sw.includes("res.type === 'opaque'"), 'SW não cacheia opaco');
console.log('auditoria lote2: ok');

// lote 3 (frentes de leitura): egress do pool, endpoint estranho,
// eco de chave, SRI fail-closed, sanitizador do log.
import { entryDestination, extractPdfDocumentAi, translateWithProvider } from '../assets/api.js';
import { verifySri } from '../assets/cdn.js';
import { sanitizeLogText } from '../assets/terminal.js';
assert.equal(entryDestination({ provider: 'ollama' }), 'local');
assert.equal(entryDestination({ provider: 'ollama', endpoint: 'https://remoto.example/v1' }), 'network');
assert.equal(entryDestination({ provider: 'chatgpt' }), 'network');
// livro restrito + provider local + pool nuvem: nenhum fetch
let fetches = 0;
const book = ['Pagina 1 texto simples para traduzir conferir bem. '.repeat(300)];
await assert.rejects(automateTranslation(
  createProject({ pages: book, glossary: [], restricted: true }),
  { provider: 'ollama', targetLanguage: 'português brasileiro', concurrency: 1,
    fetchImpl: async () => { fetches++; throw new Error('não devia chamar'); },
    keyPool: [{ provider: 'chatgpt', apiKey: 'x' }] }), /restrito/);
assert.equal(fetches, 0, 'pool nuvem não fura livro restrito');
// Document AI restrito/chunkPages inválido: sem fetch
await assert.rejects(extractPdfDocumentAi(new Uint8Array([1]),
  { config: 'docai:projeto1/us/proc1:tok', restricted: true,
    fetchImpl: async () => { fetches++; } }), /restrito/);
await assert.rejects(extractPdfDocumentAi(new Uint8Array([1]),
  { config: 'docai:projeto1/us/proc1:tok', chunkPages: 0 }), /chunkPages/);
assert.equal(fetches, 0);
// chave de provedor nomeado não vai para host estranho nem http público
for (const endpoint of ['https://evil.example/v1/chat/completions', 'http://api.openai.com/v1/chat/completions'])
  await assert.rejects(translateWithProvider({ provider: 'chatgpt', apiKey: 'sk-teste123456',
    endpoint, prompt: 'oi', fetchImpl: async () => { fetches++; } }), /host|http/);
assert.equal(fetches, 0);
// erro do provedor ecoando a chave sai redigido
const eco = await translateWithProvider({ provider: 'chatgpt', apiKey: 'sk-SEGREDO123456',
  prompt: 'oi', maxRetries: 0,
  fetchImpl: async () => ({ ok: false, status: 401, headers: { get: () => null },
    json: async () => ({ error: { message: 'Incorrect API key provided: sk-SEGREDO123456' } }) }) })
  .catch(e => e);
assert.ok(!String(eco.message).includes('SEGREDO'), 'eco de chave redigido');
// SRI sem integridade reprova; log sanitiza prefixos novos e docai
assert.equal(await verifySri(new Uint8Array([1]), ''), false);
for (const k of ['gsk_abcdef123456','docai:p/us/proc:TOKEN123','api_key=abc123456','mistral:chave123456'])
  assert.ok(!sanitizeLogText('erro ' + k).includes('abcdef') &&
    !sanitizeLogText('erro ' + k).includes('TOKEN123') &&
    !sanitizeLogText('erro ' + k).includes('abc123456') &&
    !sanitizeLogText('erro ' + k).includes('chave123456'), k);
console.log('auditoria lote3: ok');

// velocidade (JSON da Qwen cortou na hipótese 1; o utilizável inteiro:
// termPattern recompilava RegExp no caminho quente) — memoizado.
import { termPattern, containsTerm } from '../assets/api.js';
assert.equal(termPattern('Espada Longa'), termPattern('Espada Longa'), 'mesma regex do cache');
assert.ok(containsTerm('a espada longa brilha', 'Espada Longa'));
assert.ok(containsTerm("mba’e", "mba'e"), 'apóstrofo tipográfico');
const t0 = performance.now();
for (let i = 0; i < 2000; i++) containsTerm('texto da parte com Espada Longa e outro termo', 'Espada Longa');
console.log('bench sintético containsTerm 2000x ms=', Math.round(performance.now() - t0));
import { createLongTaskWatch } from '../assets/terminal.js';
class FakeObs { constructor(cb) { this.cb = cb; } observe() {
  this.cb({ getEntries: () => [{ duration: 30 }, { duration: 80 }, { duration: 120 }] }); }
  disconnect() {} }
const watch = createLongTaskWatch({ Observer: FakeObs });
assert.deepEqual(watch.stats(), { count: 2, totalMs: 200, maxMs: 120 });
assert.equal(createLongTaskWatch({ Observer: class { constructor() { throw 0; } } }).supported, false);
console.log('longtask watch: ok');
