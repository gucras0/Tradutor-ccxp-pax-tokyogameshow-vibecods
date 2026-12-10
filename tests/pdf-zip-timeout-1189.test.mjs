// PDF/ZIP preso: arte sem timeout por página segurava tudo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { materializeSequentially } from '../assets/basico.js';
import * as api from '../assets/api.js';
await assert.rejects(api.raceTimeout(new Promise(()=>{}), 20, 'arte'), /passou de/);
assert.equal(await api.raceTimeout(Promise.resolve(7), 1000), 7);
const files = await materializeSequentially([
  { name: 'livro.pdf', make: () => new Promise(()=>{}) },
  { name: 'livro.epub', make: async () => new Uint8Array([1]) },
], { timeoutMs: 30, yieldFn: async () => {} });
assert.deepEqual(files.map(f=>f.name), ['livro.epub'], 'ZIP entrega o resto');
assert.equal(files.failures.length, 1); assert.match(files.failures[0], /livro\.pdf/);
const apiSrc = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const basicoSrc = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(apiSrc, /pageTimeoutMs = 20000/);
assert.match(apiSrc, /Arte da página .* pulada/);
assert.match(basicoSrc, /diagramado-sempre/); // 1.1.105: sem arte original no PDF traduzido
console.log('pdf-zip-timeout: página travada pula, ZIP entrega o resto');
