// Tickets/cálculos 1.1.244: hash não pode parar em 64 MB nem
// depender de Web Crypto; reparo não aceita crítico pior; stream
// que cala depois do 1º token não espera para sempre.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { conformitySheet, createProject, estimateLoopCost, translateWithProvider, verifyFixLoop } from '../assets/api.js';
import { sha256Hex } from '../assets/basico.js';

const expected = bytes => createHash('sha256').update(bytes).digest('hex');
const chunked = new Uint8Array(1024 * 1024 + 123);
for (let i = 0; i < chunked.length; i++) chunked[i] = i % 251;
assert.equal(await sha256Hex(chunked), expected(chunked), 'hash em blocos bate com Node');
assert.equal(await sha256Hex(new Blob([chunked])), expected(chunked), 'Blob/File sem ler inteiro de uma vez');

const project = createProject({ pages: ['Hello world.'], glossary: [], pagesPerPart: 1 });
project.parts[0].translation = 'Olá, mundo.';
const sheet = await conformitySheet({ project, generatedAt: '2026-12-13', subtle: null });
assert.match(sheet, /SHA-256 do texto original extraído: [a-f0-9]{64}/,
  'sem Web Crypto, folha calcula hash local');
assert.ok(!sheet.includes('não calculado'), 'nenhum hash da folha fica sem calcular');

// E: QA total cai, mas crítico sobe. Candidato não entra.
{
  const glossary = [
    { original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'] },
    { original: 'Weapon', translation: 'Arma', forbidden: ['Espada'] },
  ];
  const p = createProject({
    pages: ['The Seasoned hero rolls 2d6+2 with the Weapon and the armor in this long page of rules text for the table.'],
    glossary, pagesPerPart: 1,
  });
  const before = 'O herói Experiente rola the and with nesta página longa de regras para a mesa de jogo inteiro sem marcador algum aqui.';
  p.parts[0].translation = before;
  const events = [];
  await verifyFixLoop(p, {
    provider: 'gemini', apiKey: 'x',
    fetchImpl: async () => ({ ok: true, status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ candidates: [{ content: { parts: [{
        text: 'O herói Experiente Calejado Arma Espada rola 2d6+2 nesta página longa de regras para a mesa de jogo inteiro.',
      }] } }] }) }),
    onProgress: e => events.push(e),
  });
  const t = events.find(e => e.phase === 'reparo-tentativa');
  assert.equal(t.aceito, 0, 'crítico pior não é aceito');
  assert.equal(t.motivo, 'criticos_subiram');
  assert.equal(p.parts[0].translation, before, 'texto anterior preservado');
}

// Stream: primeiro token chega, depois silêncio. Tem que abortar
// pelo silêncio, não ficar esperando o Parar manual.
{
  const enc = new TextEncoder();
  let sent = false;
  const body = new ReadableStream({
    pull(controller) {
      if (sent) return; // nunca mais entrega nem fecha
      sent = true;
      controller.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"Olá"}}]}\n\n'));
    },
  });
  const events = [];
  await assert.rejects(translateWithProvider({
    provider: 'deepseek', apiKey: 'sk-x', prompt: 'oi',
    fetchImpl: async () => ({ ok: true, status: 200,
      headers: { get: () => 'text/event-stream' }, body }),
    onToken: () => {}, onApiEvent: e => events.push(e),
    ttftTimeoutMs: 1000, streamSilenceTimeoutMs: 40, heartbeatMs: 10,
    timeoutMs: 1000, maxRetries: 0,
  }), e => e.code === 'timeout' && /silêncio|sem token/i.test(e.message));
  assert.ok(events.some(e => e.kind === 'api-timeout' && /silêncio|sem token/i.test(e.what || '')),
    'timeout de silêncio aparece no log');
}

// Estimativa do reparo respeita o teto total de 12 aiCalls:
// 20 partes ruins × 3 rodadas não vira 36 chamadas estimadas.
{
  const parts = Array.from({ length: 20 }, (_, i) => ({
    start: i + 1, end: i + 1,
    source: 'The hero opens the blue door and walks into the long dark hall of the old castle.',
    translation: 'The hero opens the blue door and walks into the long dark hall of the old castle.',
  }));
  const est = estimateLoopCost({ parts, glossary: [] },
    { provider: 'gemini', maxFixRounds: 3 });
  assert.deepEqual(est.calls, { min: 12, max: 12 },
    'estimativa não passa do teto total do reparo');
}

console.log('tickets-calculo-11244 ok');
