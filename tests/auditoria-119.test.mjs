import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { detectProvider } from '../assets/providers.js';
import { exportDocument, EXPORT_FORMATS } from '../assets/exportar.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const api = read('assets/api.js'), basico = read('assets/basico.js'), sw = read('sw.js');
// 1. providerError existe (declaração hoisted) — achado não procedia
assert.match(api, /function providerError\(/, 'providerError definido');
// 2. SW registra sem esperar load (import dinâmico pode chegar depois)
assert.ok(!basico.includes("addEventListener('load', () => navigator.serviceWorker.register"), 'SW não espera load');
assert.ok(basico.includes("navigator.serviceWorker.register('sw.js?v='+APP_VERSION"), 'SW registrado na entrada, fonte única');
// 3. SW atende navegação sem barra final
assert.ok(sw.includes("e.request.mode !== 'navigate'"), 'navegação sem barra entra no SW');
// 4. Qwen sk- pelado não vira ChatGPT por chute; com prefixo resolve
assert.equal(detectProvider('sk-' + 'a'.repeat(48)), null, 'sk- longo pelado ambíguo');
assert.equal(detectProvider('qwen:sk-' + 'a'.repeat(48)), 'qwen');
assert.equal(detectProvider('sk-proj-' + 'a'.repeat(40)), 'chatgpt', 'sk-proj continua ChatGPT');
// 5. exportDocument pdf coerente: formato marcado externo, erro diz onde sai
assert.equal(EXPORT_FORMATS.find(f => f.id === 'pdf').external, true);
assert.throws(() => exportDocument({ pages: [] }, 'pdf'), /exportPdfBook/, 'pdf aponta pro api.js');
// 6. botão música tem listener — achado não procedia
assert.match(basico, /musicBtn\.addEventListener\('click'/, 'música com listener');
console.log('auditoria-119 OK');
