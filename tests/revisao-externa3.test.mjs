// Revisão externa 3: timeout de arte, separador de glossário,
// constructPath do pdf.js 4.x, temperature/max_tokens opcionais,
// seam sem falso positivo de cabeçalho, Wikipédia por idioma,
// SW allSettled/timeout/i18n, estimativa de custo em faixa e
// roteamento do loop com motivo/sobrescrita registrada.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseGlossary, constructPathBox, pageObjectWithTimeout, seamIssues,
  researchOnlineSources, translateWithProvider, estimateTokenRange,
  estimateCallCost, estimateLoopCost, verifyFixLoop } from '../assets/api.js';

// --- glossário: |---|---| nunca vira termo ---
const gloss = parseGlossary('| Original | Tradução |\n|---|---|\n| Wild Die | Dado Selvagem |\n| :--- | ---: |\n| Seasoned | Experiente |');
assert.deepEqual(gloss.map(g => g.original), ['Wild Die', 'Seasoned']);

// --- constructPath pdf.js 4.x: [ops, coords, minMax] ---
const OPS = { moveTo: 13, lineTo: 14, curveTo: 15, curveTo2: 16, curveTo3: 17, closePath: 18, rectangle: 19 };
const I = [1, 0, 0, 1, 0, 0];
// rectangle x=60 y=540 w=90 h=120: caixa é 60..150 × 540..660, não pares (x,y)
assert.deepEqual(constructPathBox([[19], [60, 540, 90, 120], [60, 540, 150, 660]], I, OPS),
  { x0: 60, x1: 150, y0: 540, y1: 660 }, 'minMax manda');
// sem minMax: consome coords por operação
assert.deepEqual(constructPathBox([[19], [60, 540, 90, 120]], I, OPS),
  { x0: 60, x1: 150, y0: 540, y1: 660 }, 'rectangle é x,y,largura,altura');
assert.deepEqual(constructPathBox([[13, 14, 18], [10, 20, 110, 220]], I, OPS),
  { x0: 10, x1: 110, y0: 20, y1: 220 }, 'moveTo/lineTo/closePath');
// matriz aplicada
assert.deepEqual(constructPathBox([[19], [0, 0, 10, 10], [0, 0, 10, 10]], [2, 0, 0, 3, 100, 200], OPS),
  { x0: 100, x1: 120, y0: 200, y1: 230 });
// formato novo DrawOPS intercalado
assert.deepEqual(constructPathBox([null, [new Float32Array([0, 5, 5, 1, 55, 65, 4])]], I, OPS),
  { x0: 5, x1: 55, y0: 5, y1: 65 });

// --- timeout de arte: imagem que nunca resolve não trava ---
const neverPage = { objs: { get: () => {} } };
assert.equal(await pageObjectWithTimeout(neverPage, 'img', 20), null);
const okPage = { objs: { get: (id, cb) => cb({ id }) } };
assert.deepEqual(await pageObjectWithTimeout(okPage, 'img', 1000), { id: 'img' });
const throwPage = { objs: { get: () => { throw new Error('x'); } } };
assert.equal(await pageObjectWithTimeout(throwPage, 'img', 1000), null);

// --- seam: cabeçalho repetido em >3 partes não acusa; duplicado real acusa ---
const header = 'Cabeçalho do livro repetido em toda página com texto longo o bastante para passar do filtro de oitenta caracteres.';
const body = n => `Texto único da parte ${n} com conteúdo próprio e longo o bastante para também passar do filtro de oitenta caracteres aqui.`;
const mk = (i, extra = '') => ({ start: i + 1, end: i + 1, translation: `<!-- página ${i + 1} -->\n\n${header}\n\n${body(i)}${extra}` });
const manyParts = { parts: [0, 1, 2, 3, 4].map(i => mk(i)) };
assert.ok(!seamIssues(manyParts).some(s => s.includes('duplicado')), 'cabeçalho em 5 partes não é duplicado');
const dupParts = { parts: [mk(0), mk(1, `\n\n${body(0)}`)] };
assert.ok(seamIssues(dupParts).some(s => s.includes('duplicado')), 'duplicado em 2 partes acusa');

// --- Wikipédia: pt falha, en continua ---
const fetchWiki = async url => {
  if (url.includes('pt.wikipedia')) throw new Error('fora do ar');
  if (url.includes('en.wikipedia')) return { json: async () => ({ query: { search: [{ title: 'Savage Worlds', snippet: 'jogo' }] } }) };
  throw new Error('outro');
};
const sources = await researchOnlineSources('Savage Worlds', { fetch: fetchWiki });
assert.ok(sources.some(s => s.url.includes('en.wikipedia.org')), 'en roda mesmo com pt falhando');

// --- temperature/max_tokens opcionais por provedor ---
const bodies = [];
const fetchOk = async (url, opts) => { bodies.push(JSON.parse(opts.body));
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }] }) }; };
await translateWithProvider({ provider: 'custom', apiKey: 'k', model: 'modelo-x', endpoint: 'https://x.example/v1', prompt: 'oi', fetchImpl: fetchOk, maxRetries: 0 });
assert.ok(!('temperature' in bodies.at(-1)) && !('max_tokens' in bodies.at(-1)), 'custom desconhecido não recebe temperature/max_tokens');
await translateWithProvider({ provider: 'nvidia', apiKey: 'k', prompt: 'oi', fetchImpl: fetchOk, maxRetries: 0 });
assert.equal(bodies.at(-1).temperature, 0.2); assert.equal(bodies.at(-1).max_tokens, 8192);
await translateWithProvider({ provider: 'chatgpt', apiKey: 'k', model: 'gpt-5-mini', prompt: 'oi', fetchImpl: fetchOk, maxRetries: 0 });
assert.ok(!('temperature' in bodies.at(-1)), 'gpt-5 não recebe temperature');

// --- estimativa em faixa, preço datado/desconhecido ---
const range = estimateTokenRange('x'.repeat(400));
assert.deepEqual([range.min, range.approx, range.max], [80, 100, 134]);
const unknown = estimateCallCost({ prompt: 'x'.repeat(400), provider: 'nvidia', model: 'meta/llama-3.3-70b-instruct' });
assert.equal(unknown.price.known, false); assert.equal(unknown.costRange, null);
assert.ok(unknown.price.asOf, 'tabela tem data mesmo sem preço');
const known = estimateCallCost({ prompt: 'x'.repeat(400), provider: 'custom', model: 'm',
  prices: { m: { inputPer1M: 1, outputPer1M: 2, asOf: '2026-12-01', currency: 'USD' } } });
assert.equal(known.price.known, true); assert.equal(known.price.asOf, '2026-12-01');
assert.ok(known.costRange.min < known.costRange.max, 'custo é faixa');

// --- loop: estimativa + motivo/sobrescrita registrados ---
const project = { glossary: [{ original: 'Wild Die', translation: 'Dado Selvagem', forbidden: ['Dado Curinga'] }],
  targetLanguage: 'português brasileiro',
  parts: [{ start: 1, end: 1, source: 'Wild Die', translation: '<!-- página 1 -->\n\nRole o Dado Curinga.' }] };
const est = estimateLoopCost(project, { provider: 'custom', model: 'm', maxFixRounds: 2 });
assert.deepEqual(est.calls, { min: 1, max: 2 });
assert.ok(est.tokens.max > est.tokens.min);
const fetchFix = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '<!-- página 1 -->\n\nRole o Dado Selvagem.' }, finish_reason: 'stop' }] }) });
const loop = await verifyFixLoop(structuredClone(project),
  { provider: 'custom', apiKey: 'aluna', model: 'm', endpoint: 'https://x.example/v1', fetchImpl: fetchFix, maxRetries: 0,
    teacher: { provider: 'nvidia', apiKey: 'prof', reason: 'professora forte só na correção' } });
assert.equal(loop.routing.fixer, 'professora');
assert.equal(loop.routing.override.provider, 'nvidia');
assert.equal(loop.routing.override.reason, 'professora forte só na correção');
assert.ok(loop.routing.override.at, 'sobrescrita registrada com data');
assert.ok(loop.estimate.tokens.approx > 0);

// --- SW: allSettled, i18n no pré-cache, timeout de fetch ---
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /Promise\.allSettled/);
assert.match(sw, /manifest\.webmanifest/);
assert.match(sw, /LANGUAGES\.map\(code => v\(`assets\/i18n\/\$\{code\}\.json`\)\)/);
assert.match(sw, /3500/, 'network-first com teto');
// stage não é código morto: é a skin visual novel (filme)
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /createFilm\(\{stage:\$\('stage'\),img:\$\('goat'\)\}\)/, 'stage/goat usados pela skin');

console.log('revisao-externa3 ok');
