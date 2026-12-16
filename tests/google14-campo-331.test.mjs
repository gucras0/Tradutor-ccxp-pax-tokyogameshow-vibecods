// Google SWARM-GOOGLE-14: metrica por pagina, versao com v,
// 503 com sleep injetado, CORS sem header exposto, guarani g~/puso.
import assert from 'node:assert/strict';
import { exactPageMetrics, exactLayoutDocumentScore,
  hyphenationPoints } from '../assets/layout.js';
import { fieldRunRecord } from '../assets/campo-frio.js';
import { verifyFixLoop, parseRateLimitHeaders, jitteredWaitMs }
  from '../assets/api.js';

// Troca entre paginas: totais iguais, pareamento errado reprova.
const pg = (imgs, boxes) => ({ width: 595, height: 842, columns: 2,
  originalColumns: 2, images: imgs,
  blocks: boxes.map((x, i) => ({ type: 'paragraph', text: 't' + i,
    box: { x, y: 100, width: 200, height: 80, fontSize: 14 } })) });
const expected = [pg([{ x: 1 }], [40, 320]), pg([], [40])];
const swapped = [pg([], [40]), pg([{ x: 1 }], [40, 320])];
const m = exactPageMetrics(expected, swapped);
assert.equal(m.imagesExpected, m.imagesCandidate);
assert.equal(m.textBoxesExpected, m.textBoxesCandidate);
assert.ok(m.pageMismatches >= 2, 'troca de pagina nomeada: ' + JSON.stringify(m));
const scored = exactLayoutDocumentScore({ pages: swapped }, {}, expected);
assert.ok(scored.divergences.some(d => d.includes('metrica igual')),
  'score reprova troca entre paginas');
const same = exactPageMetrics(expected, expected);
assert.equal(same.pageMismatches, 0);

// Rodape mostra v1.1.330, APP_VERSION e 1.1.330: mesmo campo.
const cold = fieldRunRecord({ versionExpected: '1.1.330',
  versionSeen: 'v1.1.330', restMinutes: 15, screenOff: true,
  charging: false, thermalReport: 'frio', oldTabsClosed: true });
assert.equal(cold.valid, true, JSON.stringify(cold.reasons));
assert.equal(fieldRunRecord({ ...cold.input, versionSeen: 'v1.1.329' })
  .valid, false);

// 503: sleep injetado instantaneo (virtual) nao pode matar a
// retomada por cooldown ainda nao expirado no relogio real.
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
let calls = 0;
const project = { parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' };
const out = await verifyFixLoop(project, { provider: 'gemini',
  apiKey: 'x', targetLanguage: 'português brasileiro',
  repairWaitMs: 60000, sleepImpl: async () => {},
  fetchImpl: async () => { calls++;
    if (calls === 1) return { ok: false, status: 503,
      json: async () => ({ error: { message: 'high demand' } }) };
    return { ok: true, status: 200, json: async () => ({
      candidates: [{ content: { parts: [{ text: `<!-- página 1 -->\n${good}` }] } }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }) }; } });
assert.equal(calls, 2, '503 espera (virtual) e retoma mesma correcao');
assert.match(project.parts[0].translation, /dragão antigo/);
assert.equal(out.aiCalls, 2);

// CORS sem Access-Control-Expose-Headers: header invisivel vira
// null (nunca numero inventado) e backoff nunca abaixo da base.
const hidden = { headers: { get: () => null } };
assert.deepEqual(parseRateLimitHeaders(hidden),
  { remainingRequests: null, remainingTokens: null, resetMs: null });
assert.ok(jitteredWaitMs(20000, () => 0) >= 20000);
assert.ok(jitteredWaitMs(20000, () => 0.999) > 20000);

// Guarani: g~ decomposto e puso saltillo nunca sao partidos.
for (const word of ['g̃uarani', 'avañe\u0303', 'mba\uA78Ce\uA78C']) {
  for (const point of hyphenationPoints(word, 'gn')) {
    assert.ok(!/[\u0300-\u036f]/.test(word[point] || ''),
      `nao parte marca combinante em ${word} @${point}`);
    assert.notEqual(word[point], '\uA78C', 'nao parte antes do puso');
    assert.notEqual(word[point - 1], '\uA78C', 'nao parte depois do puso');
  }
}
assert.deepEqual(hyphenationPoints('mba\uA78Ce', 'gn'), [],
  'puso saltillo nao separa');
console.log('google14-campo-331 ok');
