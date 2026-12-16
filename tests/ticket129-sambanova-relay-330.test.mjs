// Ticket #129 (v1.1.328): SambaNova direto do navegador falhou
// CORS no reparo, parte 1/1 pronta guardada, DIAG code=NO_PROOF
// mesmo com errosCORS=2 medidos. Direto api.sambanova.ai bloqueia
// no navegador; a Sala já usa relay. Rota certa sem queimar
// tentativa direta: endpoint salvo oficial vira relay antes do
// fetch. Diagnóstico nomeia rede/CORS, nunca NO_PROOF com erro
// medido, e DIAG carrega cors=.
import assert from 'node:assert/strict';
import { AI_PROVIDERS } from '../assets/providers.js';
import { translateWithProvider } from '../assets/api.js';
import { diagLine, symptomCode } from '../assets/basico.js';

assert.match(AI_PROVIDERS.sambanova.endpoint,
  /sala-sambanova-relay\.guca0\.workers\.dev/,
  'SambaNova nasce na rota relay, não direta CORS');

const urls = [];
const fetchImpl = async url => { urls.push(String(url));
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ choices: [{ message: { content: 'olá' } }],
      usage: { prompt_tokens: 1, completion_tokens: 1 } }) }; };
// Guardado antigo com endpoint oficial direto: reescreve antes.
const out = await translateWithProvider({ provider: 'sambanova',
  apiKey: 'chave-teste', model: 'Meta-Llama-3.3-70B-Instruct',
  endpoint: 'https://api.sambanova.ai/v1/chat/completions',
  prompt: 'hi', fetchImpl, maxRetries: 0 });
assert.equal(out, 'olá');
assert.equal(urls.length, 1, 'uma tentativa só, sem queimar direta');
assert.match(urls[0], /sala-sambanova-relay\.guca0\.workers\.dev/,
  `fetch foi ao relay: ${urls[0]}`);

const erro = 'SambaNova não respondeu do navegador (conexão ou bloqueio CORS).';
assert.equal(symptomCode({ pages: 1, ready: 1, parts: 1 },
  { error: erro }), 'ERR_PROVIDER_NETWORK',
  'CORS medido nomeia causa, não NO_PROOF');
const diag = diagLine({ version: '1.1.330', error: erro,
  progress: { pages: 1, ready: 1, parts: 1 },
  signals: { tentativasTotais: 2, erros429: 0, erros5xx: 1,
    quotaExcedida: 0, errosCORS: 2 } });
assert.match(diag, /\|cors=2\|code=ERR_PROVIDER_NETWORK$/,
  `DIAG com cors e causa: ${diag}`);
console.log('ticket129-sambanova-relay-330 ok');
