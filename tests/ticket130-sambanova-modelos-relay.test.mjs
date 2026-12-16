// Ticket #130 (v1.1.331, campo): Tradutor pediu
// Meta-Llama-3.3-70B-Instruct e o relay respondeu 400 "modelo
// fora da lista atual da SambaNova neste relay" nas 2 partes.
// Causa: padrao/lista do Tradutor antigos, relay com lista nova
// (gpt-oss-120b, gemma-4-31B-it, MiniMax-M3.1-Flash, GLM-5.3).
// Correcao: padrao, perfil rapido e seletor alinhados ao relay;
// modelo salvo antigo migra para o padrao antes do fetch, sem
// queimar tentativa em 400.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, MODEL_OPTIONS, providerFastProfile }
  from '../assets/providers.js';
import { translateWithProvider } from '../assets/api.js';

const relay = readFileSync(new URL(
  '../../../../../sala-agentes/relay/sambanova-worker.mjs',
  import.meta.url), 'utf8');
const bloco = relay.match(/const MODELOS = new Set\(\[([\s\S]*?)\]\);/);
assert.ok(bloco, 'relay declara MODELOS');
const modelosRelay = [...bloco[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
assert.ok(modelosRelay.length >= 1, 'relay tem modelo');

assert.ok(modelosRelay.includes(AI_PROVIDERS.sambanova.defaultModel),
  `padrao ${AI_PROVIDERS.sambanova.defaultModel} esta no relay`);
assert.ok(modelosRelay.includes(providerFastProfile('sambanova').model),
  'perfil rapido esta no relay');
assert.deepEqual([...MODEL_OPTIONS.sambanova].sort(),
  [...modelosRelay].sort(),
  'seletor do Tradutor = lista do relay, sem modelo morto');

// Guardado antigo com modelo fora da lista: migra antes do fetch.
const corpos = [];
const fetchImpl = async (url, init) => { corpos.push(JSON.parse(init.body));
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ choices: [{ message: { content: 'ola' } }],
      usage: { prompt_tokens: 1, completion_tokens: 1 } }) }; };
const out = await translateWithProvider({ provider: 'sambanova',
  apiKey: 'chave-teste', model: 'Meta-Llama-3.3-70B-Instruct',
  prompt: 'hi', fetchImpl, maxRetries: 0 });
assert.equal(out, 'ola');
assert.equal(corpos.length, 1, 'uma tentativa so');
assert.equal(corpos[0].model, AI_PROVIDERS.sambanova.defaultModel,
  'modelo antigo virou o padrao atual antes de sair');
console.log('ticket130-sambanova-modelos-relay ok');
