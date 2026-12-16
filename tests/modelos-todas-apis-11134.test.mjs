import assert from 'node:assert/strict';
import { AI_PROVIDERS, MODEL_OPTIONS, FREE_KEY_LINKS, detectProvider, stripProviderHint } from '../assets/providers.js?v=1.1.304';
import { keyEntry, setModelChoice } from '../assets/basico.js?v=1.1.304';
// Meta/Muse primeiro: grupos que servem Llama abrem o seletor,
// Llama é a primeira opção dentro de cada uma dessas APIs.
const order = Object.keys(MODEL_OPTIONS);
assert.deepEqual(order.slice(0, 11), ['together','groq','sambanova','cerebras','openrouter','github','huggingface','nvidia','oracle','cloudflare','ollama']);
// #130: SambaNova via relay nao serve Llama na lista atual
// (campo v1.1.331 tomou 400); abre com gpt-oss-120b do relay.
for (const p of order.slice(0, 11)) {
  if (p === 'sambanova') assert.equal(MODEL_OPTIONS[p][0], 'gpt-oss-120b');
  else assert.match(MODEL_OPTIONS[p][0], /llama/i, p + ' abre com Llama');
}
assert.match(FREE_KEY_LINKS[0][0], /Meta Llama/);
// Todas as APIs têm suas IAs atreladas (várias por empresa)
for (const [p, ms] of Object.entries(MODEL_OPTIONS)) {
  assert.ok(AI_PROVIDERS[p], 'provedor existe: ' + p);
  assert.ok(ms.length >= 1 && new Set(ms).size === ms.length, p + ' sem duplicado');
}
for (const p of ['together','groq','cerebras','openrouter','github','cloudflare','bedrock']) // sambanova: 4 do relay (#130)
  assert.ok(MODEL_OPTIONS[p].length >= 8, p + ' catálogo amplo: ' + MODEL_OPTIONS[p].length);
const total = Object.values(MODEL_OPTIONS).reduce((a, ms) => a + ms.length, 0);
assert.ok(total >= 130, 'total de opções: ' + total);
// Kimi/Moonshot virou API de verdade (antes era só nome cru)
assert.equal(detectProvider('kimi:abc123'), 'kimi');
assert.equal(detectProvider('moonshot:abc123'), 'kimi');
assert.match(AI_PROVIDERS.kimi.endpoint, /api\.moonshot\.ai/);
// Padrão de uso continua como está: sem escolha, rápido automático
setModelChoice(null);
assert.equal(keyEntry('gsk_1234567890').model, 'llama-3.1-8b-instant');
// Escolha opcional vale só pra chave da mesma empresa (ex.: Freud
// testando outra IA na mesma API, sem trocar o padrão de ninguém)
setModelChoice({ provider: 'together', model: 'deepseek-ai/DeepSeek-R1' });
assert.equal(keyEntry('together:abc123').model, 'deepseek-ai/DeepSeek-R1');
assert.equal(keyEntry('gsk_1234567890').model, 'llama-3.1-8b-instant');
setModelChoice(null);
// Modo documento também: livro e documento passam pelo mesmo
// collectKeys/keyEntry/translateBasic — a escolha vale pros dois.
import fs from 'node:fs';
const basicoSrc = fs.readFileSync('assets/basico.js', 'utf8');
assert.match(basicoSrc, /collectKeys\(allKeyRaws\(\)\)/);
assert.match(fs.readFileSync('index.html', 'utf8'), /Modelo \(livro e documento\)/);
console.log('modelos-todas-apis-11134 ok (' + total + ' opções, Meta primeiro)');
