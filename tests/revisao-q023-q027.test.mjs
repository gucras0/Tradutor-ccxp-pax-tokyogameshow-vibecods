// Revisão externa Q-023..Q-027 (1.1.31)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripProviderHint } from '../assets/providers.js';
const basico = readFileSync('assets/basico.js', 'utf8');
const api = readFileSync('assets/api.js', 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
// Q-023 remover referência limpa glossário salvo
assert.match(basico, /trainingFiles\.splice\(trainingFiles\.indexOf\(file\), 1\); savedGlossary = \[\]/);
// Q-024 validar antes de apagar guardado
const handler = basico.slice(basico.indexOf("$('traduzir').addEventListener"));
assert.ok(!handler.includes('savedParts.clear()'), 'botão único nunca apaga guardado');
assert.ok(handler.indexOf('validateKeys(keys') < handler.indexOf('resumeMode = true'), 'validação antes de retomar');
// Q-025 mensagem F5 manda Retomar quando há partes
assert.match(basico, /savedParts\.size \? 'Aperta “Retomar a tradução”' : 'Aperta Traduzir'/);
// Q-026 hash sequencial; acima de 64MB calcula em blocos, sem motivo falso
assert.doesNotMatch(basico, /entradas: await Promise\.all\(files\.map/);
assert.doesNotMatch(basico, /saidas: await Promise\.all\(flat\.map/);
assert.match(basico, /for \(const f of files\) entradas\.push/);
assert.doesNotMatch(basico, /hash não calculado pra não estourar/);
// Q-027 models/ já removido; oci: extrai região
assert.match(api, /replace\(\/\^models\\\//);
const oci = stripProviderHint('oci:us-ashburn-1:sk-teste');
assert.equal(oci.provider, 'oracle'); assert.equal(oci.key, 'sk-teste');
assert.match(oci.endpoint, /us-ashburn-1/);
assert.equal(stripProviderHint('oci:sk-teste').key, 'sk-teste');
// menor: chave extra atualiza estimativa
assert.match(basico, /input\.addEventListener\('input', \(\) => \{ paintKeyCompany\(input, span\); persistKeys\(\); updateEstimate\(\); refresh\(\); \}\)/);
console.log('revisão Q-023..Q-027 ok');

// Travas extras 1.1.31
import { splitTruncatedSource } from '../assets/api.js';
import { translateWithProvider as twp } from '../assets/api.js';
// CSP: default/frame/object/base/form sem blob:/data:; script-src ganhou
// blob: na 1.1.46 (SRI: biblioteca CDN só executa de blob criado pela
// própria página DEPOIS de conferir sha384; unsafe-inline já estava lá,
// data: continua fora) — img/font/worker podem, precisam.
const idx = readFileSync('index.html', 'utf8');
const csp = idx.match(/Content-Security-Policy" content="([^"]+)"/)[1];
const directive = name => csp.split(';').find(d => d.trim().startsWith(name)) || '';
for (const d of ['default-src', 'frame-src', 'object-src', 'base-uri', 'form-action'])
  assert.doesNotMatch(directive(d), /\b(blob|data):/, d + ' sem blob/data');
assert.match(directive('script-src'), /\bblob:/, 'script blob: SRI fetch->hash->blob->import (1.1.46)');
assert.doesNotMatch(directive('script-src'), /\bdata:/, 'script sem data:');
assert.doesNotMatch(directive('script-src'), /'unsafe-eval'/, 'sem unsafe-eval (só wasm-unsafe-eval)');
assert.match(directive('connect-src'), /blob:/, 'connect blob: PDF.js lê File em faixas (campo 1.1.33)'); assert.doesNotMatch(directive('connect-src'), /\bdata:/);
assert.match(directive('worker-src'), /blob:/, 'worker blob continua (zip/OCR)');
assert.match(directive('img-src'), /blob:/); assert.match(directive('img-src'), /data:/);
// 5xx gira pra reserva (sem dormir retry na mesma chave)
let calls = [];
const fetch5xx = async url => { calls.push(url);
  if (calls.length === 1) return { ok: false, status: 503, headers: { get: () => 'application/json' },
    json: async () => ({ error: { message: 'indisponível' } }) };
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: async () => ({ choices: [{ message: { content: 'reserva traduziu' }, finish_reason: 'stop' }] }) }; };
assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
  endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl: fetch5xx,
  alternates: [{ provider: 'custom', apiKey: 'k2', model: 'm', endpoint: 'https://b.exemplo.com/v1/chat/completions' }] }),
  'reserva traduziu');
assert.equal(calls.length, 2); assert.match(calls[1], /b\.exemplo/);
// sem reserva, 5xx continua retry na mesma (fetchWithRetry)
calls = [];
assert.equal(await twp({ provider: 'custom', apiKey: 'k1', model: 'm',
  endpoint: 'https://a.exemplo.com/v1/chat/completions', prompt: 'x', fetchImpl: fetch5xx,
  retryDelayMs: 1, sleepImpl: async () => {} }), 'reserva traduziu');
// MAX_TOKENS: split em \n\n e em \n simples, perto do meio, sem perder texto
assert.deepEqual(splitTruncatedSource('aaa\n\nbbb'), { a: 'aaa', b: 'bbb', sep: '\n\n' });
assert.deepEqual(splitTruncatedSource('linha um\nlinha dois\nlinha três'),
  { a: 'linha um\nlinha dois', b: 'linha três', sep: '\n' });
assert.equal(splitTruncatedSource('sem quebra nenhuma'), null);
const joined = splitTruncatedSource('a\nb\nc\nd');
assert.equal(joined.a + joined.sep + joined.b, 'a\nb\nc\nd');
// imports versão única
for (const f of ['index.html', 'assets/api.js', 'assets/basico.js'])
  for (const m of readFileSync(f, 'utf8').matchAll(/\?v=([0-9][0-9.]*)/g))
    assert.equal(m[1], V, f + ' ?v=' + m[1]);
console.log('travas CSP/5xx/MAX_TOKENS ok');
// Integração: MAX_TOKENS em parágrafo único com \n simples fatia e conclui
import { createProject, automateTranslation } from '../assets/api.js';
let nCalls = 0;
const fetchTrunc = async () => { nCalls++;
  const first = nCalls === 1;
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: async () => ({ candidates: [{ finishReason: first ? 'MAX_TOKENS' : 'STOP',
      content: { parts: [{ text: first ? 'cortado' : `metade ${nCalls} traduzida com texto suficiente` }] } }] }) }; };
const proj2 = createProject({ pages: ['Primeira linha do parágrafo único aqui.\nSegunda linha do mesmo parágrafo aqui.'], glossary: [] });
await automateTranslation(proj2, { provider: 'gemini', apiKey: 'x', fetchImpl: fetchTrunc,
  targetLanguage: 'português brasileiro', concurrency: 1, maxFixRounds: 0 });
assert.ok(nCalls >= 3, 'cortou, fatiou no \\n e chamou as metades: ' + nCalls);
assert.match(proj2.parts[0].translation, /metade/);
console.log('integração MAX_TOKENS split \\n ok');
