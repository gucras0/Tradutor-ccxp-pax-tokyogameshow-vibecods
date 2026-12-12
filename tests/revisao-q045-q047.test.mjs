// Revisão externa Q-045..Q-047 (1.1.38)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
import { translateDom } from '../assets/idioma.js';

// Q-045: translateDom não atribui nodeValue idêntico (observer não gira a 60fps)
{
  globalThis.NodeFilter = { SHOW_TEXT: 4 };
  let sets = 0, value = 'Traduzir';
  const node = { parentElement: { closest: () => null },
    get nodeValue() { return value; }, set nodeValue(v) { sets++; value = v; } };
  const root = { ownerDocument: { createTreeWalker: () => {
      let done = false;
      return { currentNode: null, nextNode() { if (done) return false; done = true; this.currentNode = node; return true; } };
    } }, querySelectorAll: () => [] };
  translateDom(root, { Traduzir: 'Translate' });
  assert.equal(value, 'Translate'); assert.equal(sets, 1);
  translateDom(root, { Traduzir: 'Translate' });
  translateDom(root, { Traduzir: 'Translate' });
  assert.equal(sets, 1, 'sem atribuição idêntica: characterData não dispara de novo');
}

// Q-046: poolIndex viaja com a chave e a falha da reserva penaliza a reserva
{
  const own = api.providerCallOptions(
    { provider: 'groq', apiKey: 'a', poolIndex: 0, onKeyFailure: () => {} },
    { provider: 'deepseek', apiKey: 'b', poolIndex: 1 }, 'prompt');
  assert.equal(own.poolIndex, 1, 'providerCallOptions leva o índice da chave usada');

  const failures = [];
  let calls = 0;
  const fetchImpl = async () => { calls++;
    const status = calls === 1 ? 429 : 401;
    return { ok: false, status, headers: { get: () => 'application/json' },
      json: async () => ({ error: { message: 'x' } }) }; };
  const err = await api.translateWithProvider({
    provider: 'groq', apiKey: 'a', poolIndex: 0, prompt: 'oi', fetchImpl,
    alternates: [{ provider: 'deepseek', apiKey: 'b', poolIndex: 1 }],
    onKeyFailure: f => failures.push(f) }).then(() => null, e => e);
  assert.deepEqual(failures.map(f => [f.poolIndex, f.code]), [[0, 'rate-limit']],
    '429 penaliza a principal');
  assert.equal(err.failedPoolIndex, 1,
    '401 da reserva carrega failedPoolIndex=1 — worker não desabilita a principal saudável');
  const src = readFileSync('assets/api.js', 'utf8');
  assert.match(src, /error\?\.failedPoolIndex \?\? lease\?\.idx/, 'catch do worker usa quem falhou');
  assert.match(src, /alternates: \(\(\) => \{ const perProvider = \{\};[\s\S]{0,200}keyPool\.map\(\(e, i\) => \(\{ \.\.\.e, poolIndex: i \}\)\)/, 'checkout carimba reservas (circuit 1.1.232)');
}

// Q-047: prompt de pivô sem comentário de código dentro da string
{
  const prompt = api.buildPrompt(
    { source: '<!-- página 1 -->\nTexto de exemplo longo o bastante.' }, [],
    { targetLanguage: 'navajo (nav)', pivot: true });
  assert.ok(!prompt.includes('// Q-'), 'sem // Q-041 no prompt enviado à IA');
  assert.match(prompt, /PIVOTAMENTO ISO 639-3/);
}
console.log('revisao-q045-q047 ok');
