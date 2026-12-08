// Adaptador de API no navegador + CSP (labs33).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translateWithProvider, textFromContent } from '../assets/api.js';

assert.equal(textFromContent('abc'), 'abc');
assert.equal(textFromContent([{ type: 'text', text: 'a' }, { text: 'b' }, 'c']), 'abc');
assert.equal(textFromContent(null), '');
// content em lista de partes vira texto, não quebra quem chama
const out = await translateWithProvider({ provider: 'groq', apiKey: 'k', prompt: 'oi', maxRetries: 0,
  fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: [{ type: 'text', text: 'olá ' }, { type: 'text', text: 'mundo' }] } }] }) }) });
assert.equal(out, 'olá mundo');
// LAN http a partir de página https: mensagem diz conteúdo misto
await assert.rejects(() => translateWithProvider({ provider: 'ollama', apiKey: '', endpoint: 'http://192.168.0.9:11434/v1/chat/completions', prompt: 'oi', maxRetries: 0,
  fetchImpl: async () => { throw new TypeError('Failed to fetch'); } }), /conteúdo misto/);
// CSP: WASM local (Tesseract/Transformers/Kokoro) e worker do CDN
// liberados; object/base/form continuam trancados.
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const need of ["'wasm-unsafe-eval'", "worker-src 'self' blob: https://cdn.jsdelivr.net", "object-src 'none'", "base-uri 'self'", "form-action 'self'", 'https://translate.googleapis.com'])
  assert.ok(index.includes(need), 'CSP sem ' + need);
// CI local existe e é o roteiro do workflow
const ci = readFileSync(new URL('../ci-local.mjs', import.meta.url), 'utf8');
assert.match(ci, /qualidade\.test\.mjs/);
console.log('adaptador-navegador: ok');
