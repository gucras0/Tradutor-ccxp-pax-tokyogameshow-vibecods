// Gemini dez/2026: chave nova AQ. detectada, modelo padrão novo.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, detectProvider, stripProviderHint } from '../assets/providers.js';

// AQ. = chave de autorização do AI Studio (desde 28/05/2026);
// AIza = chave antiga, continua valendo. Detecção local, sem sondar.
assert.equal(detectProvider('AQ.' + 'Ab8RN6IxkvazkDr16g5K'.repeat(2)), 'gemini');
assert.equal(detectProvider('AIza' + 'x'.repeat(35)), 'gemini');
assert.equal(detectProvider('AQ.curta'), null, 'AQ. curta demais não chuta empresa');
assert.equal(detectProvider('gemini:qualquercoisa'), 'gemini', 'prefixo força a empresa');
assert.deepEqual(stripProviderHint('gemini:AQ.' + 'x'.repeat(30)),
  { provider: 'gemini', key: 'AQ.' + 'x'.repeat(30) }, 'hint sai, chave fica inteira');

// 01/12/2026: gemini-2.5-flash/pro roteiam pra modelos novos cobrando
// o preço deles; o padrão já pede o modelo certo pelo nome.
assert.equal(AI_PROVIDERS.gemini.defaultModel, 'gemini-3.5-flash-lite');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.ok(api.includes("'x-goog-api-key': apiKey"),
  'chave AQ. vai no cabeçalho x-goog-api-key, nunca Bearer nem na URL');
assert.ok(!api.includes('key=${'), 'chave nunca vai na query string');
console.log('revisao-gemini-aq-modelos OK');
