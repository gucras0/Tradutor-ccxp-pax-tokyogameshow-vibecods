// Comparação 16/12/2026 com OpenBookTranslation (Apache-2.0),
// bilingual_book_maker (MIT) e Dusk Translate (sem licença: só ideia
// geral, nenhum código copiado). Lacunas provadas no nosso código:
// stream sem fim confirmado virava pronto; fórmula repetida/placeholder
// inventado passava no QA; endpoint custom http/query escapava da guarda.
import assert from 'node:assert/strict';
import { maskLatex, readSseStream, structureIssues, translateWithProvider, unmaskLatex } from '../assets/api.js';

const sse = body => new Response(body, {
  status: 200,
  headers: { 'content-type': 'text/event-stream' }
});
const fetchSse = body => async () => sse(body);

// Conexão que fecha sem finish_reason e sem [DONE] é corte: metade
// não vira pronto. [DONE] explícito do servidor fecha (gateway que
// só manda [DONE] continua funcionando).
await assert.rejects(
  translateWithProvider({
    provider: 'custom', apiKey: 'k', model: 'm',
    endpoint: 'https://api.exemplo.com/v1/chat/completions',
    prompt: 'x', maxRetries: 0, onToken: () => {},
    fetchImpl: fetchSse('data: {"choices":[{"delta":{"content":"metade"}}]}\n\n')
  }),
  /sem fim confirmado|incomplet/i,
  'stream OpenAI cortado sem finish_reason nem [DONE] foi aceito'
);
assert.equal(
  await translateWithProvider({
    provider: 'custom', apiKey: 'k', model: 'm',
    endpoint: 'https://api.exemplo.com/v1/chat/completions',
    prompt: 'x', maxRetries: 0, onToken: () => {},
    fetchImpl: fetchSse('data: {"choices":[{"delta":{"content":"inteiro"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n')
  }),
  'inteiro'
);

// Anthropic: stop_reason sem message_stop é conexão caída no meio.
await assert.rejects(
  translateWithProvider({
    provider: 'claude', apiKey: 'k', prompt: 'x', maxRetries: 0, onToken: () => {},
    fetchImpl: fetchSse(
      'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"metade"}}\n\n' +
      'data: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}\n\n')
  }),
  /sem fim confirmado|incomplet/i,
  'stream Anthropic sem message_stop foi aceito como pronto'
);
assert.equal(
  await translateWithProvider({
    provider: 'claude', apiKey: 'k', prompt: 'x', maxRetries: 0, onToken: () => {},
    fetchImpl: fetchSse(
      'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"inteiro"}}\n\n' +
      'data: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}\n\n' +
      'data: {"type":"message_stop"}\n\n')
  }),
  'inteiro'
);

// Gemini: sem finishReason, idem.
await assert.rejects(
  translateWithProvider({
    provider: 'gemini', apiKey: 'k', prompt: 'x', maxRetries: 0, onToken: () => {},
    fetchImpl: fetchSse('data: {"candidates":[{"content":{"parts":[{"text":"metade"}]}}]}\n\n')
  }),
  /sem fim confirmado|incomplet/i,
  'stream Gemini sem finishReason foi aceito como pronto'
);
const geminiOk = await readSseStream(
  sse('data: {"candidates":[{"content":{"parts":[{"text":"inteiro"}]},"finishReason":"STOP"}]}\n\n'),
  'gemini', () => {}, null);
assert.equal(geminiOk.text, 'inteiro');
assert.equal(geminiOk.complete, true, 'readSseStream não expõe complete=true');

// Fórmula: contagem exata por ocorrência, não só presença.
const formula = '$\\frac{a}{b}$';
assert.ok(
  structureIssues({ source: `Um ${formula} e outro ${formula}.`, translation: `Um ${formula}.` })
    .some(i => /LaTeX|fórmula/i.test(i)),
  'segunda ocorrência da mesma fórmula sumiu sem acusação'
);
assert.ok(
  structureIssues({ source: `Um ${formula}.`, translation: `Um ${formula} e ${formula}.` })
    .some(i => /LaTeX|fórmula/i.test(i)),
  'fórmula duplicada pela IA passou sem acusação'
);
assert.ok(
  structureIssues({ source: 'Texto simples.', translation: 'Texto ⟦TX9⟧ simples.' })
    .some(i => /placeholder|marcador/i.test(i)),
  'placeholder inventado ⟦TX9⟧ passou sem acusação'
);
assert.deepEqual(
  structureIssues({ source: `Um ${formula}.`, translation: `Um ${formula}.` }),
  []
);

// Endpoint livre: guarda vale também fora do parse do campo de chave
// (guardado antigo/importado/alternate chamando a API direto).
for (const endpoint of [
  'http://api.exemplo.com/v1/chat/completions',
  'https://api.exemplo.com/v1/chat/completions?api-key=segredo',
  'https://api.exemplo.com/v1/chat/completions#frag'
]) {
  let fetched = false;
  await assert.rejects(
    translateWithProvider({
      provider: 'custom', apiKey: 'k', model: 'm', endpoint,
      prompt: 'x', maxRetries: 0,
      fetchImpl: async () => { fetched = true; throw new Error('não devia buscar'); }
    }),
    /endpoint/i,
    `endpoint livre inseguro aceito: ${endpoint}`
  );
  assert.equal(fetched, false, `fetch saiu para endpoint inseguro: ${endpoint}`);
}
// Localhost http continua valendo (LM Studio/Ollama na própria máquina).
assert.equal(
  await translateWithProvider({
    provider: 'custom', apiKey: 'k', model: 'm',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    prompt: 'x', maxRetries: 0,
    fetchImpl: async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'local ok' }, finish_reason: 'stop' }]
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }),
  'local ok'
);

console.log('comparacao-tradutores-livro: stream com fim confirmado, fórmula contada, endpoint livre guardado OK');

// Sem stream, mesma régua: fim que não é parada normal não é pronto.
const jsonFetch = body => async () => new Response(JSON.stringify(body),
  { status: 200, headers: { 'content-type': 'application/json' } });
await assert.rejects(translateWithProvider({
  provider: 'custom', apiKey: 'k', model: 'm',
  endpoint: 'https://api.exemplo.com/v1/chat/completions', prompt: 'x', maxRetries: 0,
  fetchImpl: jsonFetch({ choices: [{ message: { content: 'metade' }, finish_reason: 'tool_calls' }] })
}), /sem fim|incomplet|parou/i, 'finish_reason tool_calls aceito como pronto');
await assert.rejects(translateWithProvider({
  provider: 'gemini', apiKey: 'k', prompt: 'x', maxRetries: 0,
  fetchImpl: jsonFetch({ candidates: [{ content: { parts: [{ text: 'metade' }] }, finishReason: 'SAFETY' }] })
}), /SAFETY|parou|bloque/i, 'Gemini SAFETY com texto parcial aceito como pronto');
await assert.rejects(translateWithProvider({
  provider: 'claude', apiKey: 'k', prompt: 'x', maxRetries: 0,
  fetchImpl: jsonFetch({ content: [{ type: 'text', text: 'metade' }], stop_reason: 'refusal' })
}), /refusal|recus/i, 'Claude refusal aceito como pronto');
console.log('comparacao-tradutores-livro: fim anormal sem stream também barrado OK');

// Colisão de placeholder: livro que já imprime ⟦TX0⟧ literal não pode
// ter esse literal trocado pela fórmula na volta.
{
  const src = 'O marcador ⟦TX0⟧ é literal e a fórmula $\\frac{a}{b}$ traduz em volta.';
  const masked = maskLatex(src);
  assert.ok(masked.text.includes('⟦TX0⟧ é literal'), 'literal sumiu na máscara');
  assert.equal(unmaskLatex(masked.text, masked.spans), src,
    'literal ⟦TX0⟧ foi trocado pela fórmula (colisão de placeholder)');
  assert.equal(unmaskLatex(masked.text, src), src);
}
console.log('comparacao-tradutores-livro: placeholder sem colisão com literal OK');
