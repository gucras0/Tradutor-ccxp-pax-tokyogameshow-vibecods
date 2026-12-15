import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { createProject, buildFixPrompt, repairWorthy, verifyFixLoop, antonymIssues } from '../assets/api.js';

// ZIP36 v1.1.301: OCR colou "isopen"/"isclosad"; azul aberta virou
// oñemboty (fechada), verde fechada também, gateComplete=1.
const src = '<!-- página 1 -->\nHello world. The blue door isopen. The green door isclosad. Translate this page. Keepthe image, the twocolumnsand the page size.';
const bad = "<!-- página 1 -->\nTereẽ yvy ape ári. Pe rokẽ hovy oñemboty. Pe rokẽ hovyũ oñemboty. Emongue'ẽ ko tapicha. Emongorova ta'ãnga, mokõi coluna ha pe tapicha tuichakue.";
const good = "<!-- página 1 -->\nTereẽ yvy ape ári. Pe rokẽ hovy ojepe'a. Pe rokẽ hovyũ oñemboty. Emongue'ẽ ko tapicha. Emongorova ta'ãnga, mokõi coluna ha pe tapicha tuichakue.";
const gn = (s, t) => semanticContrastCheck({ source: s, translation: t, sourceLanguage: '', targetLanguage: 'guarani' });

assert.ok(gn(src, bad).some(i => /antônimo/.test(i)), gn(src, bad));
assert.ok(antonymIssues(src, bad).some(i => /antônimo/.test(i)), antonymIssues(src, bad));
assert.deepEqual(gn(src, good), []);
assert.deepEqual(antonymIssues(src, good), []);
// Invertido ao contrário também reprova; caso certo não acusa.
assert.ok(gn('The door isclosed.', "Pe rokẽ ojepe'a.").some(i => /antônimo/.test(i)));
assert.deepEqual(gn('The door isclosed.', 'Pe rokẽ oñemboty.'), []);
assert.deepEqual(gn('The door is open.', "Pe rokẽ ojepe'a."), []);

assert.equal(repairWorthy(['antônimo / sentido oposto (open → oñemboty) — conferir sentido']), true);
const prompt = buildFixPrompt({ source: src, translation: bad },
  ['antônimo / sentido oposto (open → oñemboty) — conferir sentido'], [], { targetLanguage: 'guarani' });
assert.match(prompt, /open.*ojepe|ojepe.*open/i);
assert.match(prompt, /closed.*oñemboty|oñemboty.*closed/i);

const reply = text => async (url, init) => {
  reply.prompt = JSON.parse(init.body).contents?.[0]?.parts?.[0]?.text || '';
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
};
const mk = () => { const p = createProject({ pages: [src], pagesPerPart: 1 });
  p.parts[0].translation = bad; p.targetLanguage = 'guarani'; return p; };
{
  const p = mk();
  const loop = await verifyFixLoop(p, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'guarani', fetchImpl: reply(good) });
  assert.equal(loop.aiCalls, 1, loop);
  assert.equal(p.parts[0].translation, good);
  assert.deepEqual(p.pendingRepair, []);
  assert.deepEqual(p.suspectParts, []);
}
{
  const p = mk(); const events = [];
  const loop = await verifyFixLoop(p, { provider: 'gemini', apiKey: 'x',
    targetLanguage: 'guarani', maxFixRounds: 3, fetchImpl: reply(bad),
    onProgress: e => events.push(e) });
  assert.equal(loop.aiCalls, 1, loop);
  assert.equal(loop.ok, false);
  assert.deepEqual(p.pendingRepair, [1]);
  assert.ok(events.some(e => e.phase === 'reparo-tentativa' && e.aceito === 0 && e.motivo), events);
}
console.log('antonimo-aberto-fechado-303 ok');
