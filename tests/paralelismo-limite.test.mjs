// Paralelismo no limite conferido: AIMD por chave, shadow context,
// fila de prioridade, ZIP em worker transferível. COOP/COEP NÃO
// entra: require-corp quebra o iframe do YouTube (música da banda)
// e CDN sem CORP, e SharedArrayBuffer não tem ganho medido aqui.
import assert from 'node:assert';
import fs from 'node:fs';
import { aimdOnSuccess, aimdOnRateLimit, shadowContext, priorityOrder, buildPrompt }
  from '../assets/api.js';
import { createZip, createZipAsync } from '../assets/zip.js';

// AIMD: sobe devagar, corta pela metade, piso 1, teto respeitado
assert.ok(aimdOnSuccess(2) > 2 && aimdOnSuccess(2) < 3, 'aumento aditivo');
assert.equal(aimdOnSuccess(4), 4, 'teto');
assert.equal(aimdOnRateLimit(4), 2, 'corte multiplicativo');
assert.equal(aimdOnRateLimit(1), 1, 'piso');
let l = 2; for (let i = 0; i < 20; i++) l = aimdOnSuccess(l);
assert.ok(l <= 4 && l > 3, 'converge sem estourar: ' + l);

// Shadow context: fim da parte anterior, teto, sem marcador
const parts = [{ source: '<!-- página 1 -->\n\nPrimeiro.\n\nO réu alegou legítima defesa e' },
  { source: '<!-- página 2 -->\n\nrequereu a juntada.' }];
assert.ok(shadowContext(parts, 1).includes('legítima defesa'), 'contexto anterior');
assert.equal(shadowContext(parts, 0), '', 'primeira parte sem contexto');
assert.ok(shadowContext([{ source: 'x'.repeat(5000) }, {}], 1).length <= 700, 'teto');
const prompt = buildPrompt(parts[1], [], { shadowContext: shadowContext(parts, 1) });
assert.ok(prompt.includes('<<<CONTEXTO>>>') && prompt.includes('NÃO traduza nem repita'),
  'contexto cercado, não traduzir');
assert.ok(!buildPrompt(parts[1], [], {}).includes('CONTEXTO'), 'sem contexto, prompt igual');

// Prioridade: foco e vizinhas primeiro, resto na ordem, sem foco igual
assert.deepEqual(priorityOrder([0, 1, 2, 3, 4, 5], 5), [4, 3, 5, 0, 1, 2]);
assert.deepEqual(priorityOrder([0, 1, 2], 0), [0, 1, 2]);
assert.deepEqual(priorityOrder([2, 3], 1), [2, 3], 'foco já pronto não reordena');

// ZIP async = ZIP síncrono byte a byte (fallback sem Worker no Node)
const files = [{ name: 'a.txt', data: 'olá' }, { name: 'b.bin', data: new Uint8Array([1, 2, 3]) }];
assert.deepEqual(await createZipAsync(files), createZip(files), 'mesmo ZIP');
const zipSrc = fs.readFileSync('assets/zip.js', 'utf8');
assert.ok(zipSrc.includes('cpu-worker.js') && zipSrc.includes('hardwareConcurrency'),
  'pool de worker dimensionado pelos núcleos');
assert.ok(zipSrc.includes('files.map(f => f.data)'), 'buffers transferíveis');
const workerSrc = fs.readFileSync('assets/cpu-worker.js', 'utf8');
assert.ok(workerSrc.includes('[buffer]'), 'volta transferível, zero cópia');
const sw = fs.readFileSync('sw.js', 'utf8');
assert.ok(sw.includes("'cpu-worker'"), 'worker no pré-cache offline');
// Decisao Gustavo 25/12/2026: COOP/COEP pelo service worker
// proprio, COEP credentialless (nao require-corp) para nao
// quebrar YouTube/CDN; ganho so medido no campo.
assert.ok(sw.includes('Cross-Origin-Embedder-Policy') &&
  sw.includes('credentialless') &&
  sw.includes('Cross-Origin-Opener-Policy'),
  'COOP/COEP credentialless pelo SW, ganho a medir');
const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('aimdOnRateLimit(keyStats[i].aimd)'), '429 corta AIMD no pool');
assert.ok(api.includes('shadowContext(parts, index)'), 'shadow ligado na tradução');
assert.ok(api.includes('createPartScheduler(pending, parts'), 'SLIW-LPT ligado (1.1.46; priorityOrder segue exportada)');
console.log('paralelismo-limite ok — AIMD, shadow, prioridade, ZIP worker, COOP/COEP credentialless a medir');
