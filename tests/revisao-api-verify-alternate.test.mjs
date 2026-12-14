// Revisão do api.js: Parar no loop, reserva sem vazamento,
// calibração sem NaN, rodízio por índice e glossário completo.
import assert from 'node:assert';
import { createProject, verifyFixLoop, automateTranslation,
  applyCalibration, estimateCallCost, estimateBookTranslation, estimateLoopCost,
  translateWithRotation, handleApiMessage, providerCallOptions } from '../assets/api.js';

const geminiReply = text => async () => ({ ok: true, status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });

// 1) Parar tradução (aborted) atravessa o verifyFixLoop, não é engolido.
{
  const project = createProject({ pages: ['The Seasoned hero rolls 2d6+2 with the weapon and the armor in this long page of rules text for the table.'],
    glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'] }], pagesPerPart: 1 });
  project.parts[0].translation = 'O herói rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro sem marcador.';
  const ctrl = new AbortController(); ctrl.abort();
  await assert.rejects(
    () => verifyFixLoop(project, { provider: 'gemini', apiKey: 'x', signal: ctrl.signal,
      fetchImpl: async () => { throw new Error('não devia chamar'); } }),
    e => e.code === 'aborted');
}

// 2) Reserva (alternate) não herda model/endpoint/projectId da principal.
{
  const call = providerCallOptions(
    { provider: 'watson', apiKey: 'k1', model: 'm-watson', endpoint: 'https://exemplo.invalid', projectId: 'proj-1', alternate: { provider: 'gemini', apiKey: 'k2' } },
    { provider: 'gemini', apiKey: 'k2' }, 'prompt');
  assert.equal(call.provider, 'gemini');
  assert.equal(call.apiKey, 'k2');
  assert.equal(call.model, undefined);
  assert.equal(call.endpoint, undefined);
  assert.equal(call.projectId, undefined);
  assert.equal(call.alternate, undefined);
  // E no fluxo real: 429 na principal gira pra reserva isolada.
  const project = createProject({ pages: ['Hello world, this is a long enough page of text for the table.'], pagesPerPart: 1 });
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url: String(url), headers: init.headers });
    if (String(url).includes('generativelanguage') && seen.length === 1)
      return { ok: false, status: 429, headers: { get: () => '0' }, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Olá mundo.' }] } }] }) };
  };
  const out = await automateTranslation(project, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'k1', model: 'modelo-principal',
    endpoint: 'https://exemplo.invalid', projectId: 'proj-1',
    alternate: { provider: 'gemini', apiKey: 'k2' }, fetchImpl, maxRetries: 0, sleepImpl: async () => {} });
  assert.equal(project.parts[0].translation, 'Olá mundo.');
  assert.ok(!seen[1].url.includes('modelo-principal'), 'reserva não usa modelo da principal');
  assert.equal(seen[1].headers['x-goog-api-key'], 'k2');
  assert.ok(out.loop);
}

// 3) Calibração nos dois formatos, sem NaN e sem apagar campos.
{
  const call = applyCalibration(estimateCallCost({ prompt: 'x'.repeat(400) }), 1.5);
  for (const k of ['input', 'output', 'total']) {
    assert.ok(Number.isFinite(call.tokens[k].min) && Number.isFinite(call.tokens[k].max), k);
    assert.ok(call.tokens[k].approx != null, k + '.approx');
  }
  const book = applyCalibration(estimateBookTranslation(
    createProject({ pages: ['Hello world. '.repeat(50)], pagesPerPart: 1 }), {}), 2);
  assert.ok(Number.isFinite(book.tokens.total.min) && book.tokens.total.min > 0);
  const loop = applyCalibration({ tokens: { min: 100, approx: 150, max: 200 } }, 1.5);
  assert.deepEqual(loop.tokens, { min: 150, approx: 225, max: 300 });
  assert.equal(applyCalibration({}, 2).tokens, undefined);
  assert.ok(estimateLoopCost(createProject({ pages: ['Hi.'], pagesPerPart: 1 }), {}).tokens);
}

// 4) Rodízio: duas chaves da mesma empresa são tentativas distintas;
// failures de fora manda quem já falhou pro fim.
{
  const tried = [];
  const r = await translateWithRotation(
    [{ provider: 'gemini', apiKey: 'k1' }, { provider: 'gemini', apiKey: 'k2' }],
    async a => { tried.push(a.apiKey); if (a.apiKey === 'k1') throw new Error('429 limite'); return 'ok'; });
  assert.deepEqual(tried, ['k1', 'k2']);
  assert.equal(r.result, 'ok');
  assert.equal(r.failures.gemini, 1);
  const order = [];
  await translateWithRotation([{ provider: 'a' }, { provider: 'b' }],
    async a => { order.push(a.provider); return 'ok'; }, { a: 3 });
  assert.deepEqual(order, ['b']);
}

// 5) buildGlossaryPrompt via postMessage leva fontes e língua-alvo.
{
  const res = await handleApiMessage({ id: 1, method: 'buildGlossaryPrompt', params: {
    originalText: 'Wild Die', officialText: 'Dado Selvagem',
    onlineSources: [{ title: 'Fonte X', url: 'https://exemplo.invalid/x' }],
    targetLanguage: 'guarani' } });
  assert.equal(res.ok, true);
  assert.match(res.result, /Fonte X/);
  assert.match(res.result, /guarani/);
}
console.log('revisao-api-verify-alternate ok');
