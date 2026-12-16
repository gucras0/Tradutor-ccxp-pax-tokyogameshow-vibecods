// Revisão externa 2: imagem 1bpp empacotada, aviso de arte resumido,
// professora sem chave (keyless) e SW com waitUntil no cache.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pdfImagePixelsToRgba, providerCallOptions } from '../assets/api.js';
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

// --- GRAYSCALE_1BPP empacotado: 16x2, stride 2 bytes/linha ---
// linha 0: 10101010 00001111 ; linha 1: 11111111 10000000
const packed = pdfImagePixelsToRgba({ width: 16, height: 2, kind: 1,
  data: new Uint8ClampedArray([0b10101010, 0b00001111, 0xff, 0x80]) });
const gray = i => packed[i * 4];
assert.deepEqual([...Array(16)].map((_, i) => gray(i)),
  [255,0,255,0,255,0,255,0, 0,0,0,0,255,255,255,255], 'bits MSB primeiro, bit ligado = branco');
assert.deepEqual([...Array(16)].map((_, i) => gray(16 + i)),
  [255,255,255,255,255,255,255,255, 255,0,0,0,0,0,0,0], 'segunda linha usa o stride, não continua o byte');
// largura não múltipla de 8: 10x1, stride 2, padding ignorado
const pad = pdfImagePixelsToRgba({ width: 10, height: 1, kind: 1,
  data: new Uint8ClampedArray([0xff, 0b10000000]) });
assert.equal(pad[9 * 4], 0, 'pixel 9 vem do 2º bit do 2º byte');
// desempacotado continua valendo
const unpacked = pdfImagePixelsToRgba({ width: 3, height: 1, kind: 1,
  data: new Uint8ClampedArray([0, 128, 255]) });
assert.deepEqual([unpacked[0], unpacked[4], unpacked[8]], [0, 128, 255]);
// RGB/RGBA intactos
assert.deepEqual([...pdfImagePixelsToRgba({ width: 1, height: 1, kind: 2, data: new Uint8ClampedArray([9, 8, 7]) })], [9, 8, 7, 255]);
assert.deepEqual([...pdfImagePixelsToRgba({ width: 1, height: 1, kind: 3, data: new Uint8ClampedArray([9, 8, 7, 6]) })], [9, 8, 7, 6]);

// --- professora keyless não herda a aluna ---
const student = { provider: 'custom', apiKey: 'aluna', model: 'modelo-aluna', endpoint: 'https://aluna.example/v1', projectId: 'proj-aluna', timeoutMs: 5000 };
const keyless = providerCallOptions(student, { provider: 'local', endpoint: 'http://localhost:11434/v1' }, 'prompt');
assert.equal(keyless.provider, 'local', 'provider sem chave é respeitado');
assert.equal(keyless.apiKey, undefined, 'chave da aluna não vaza pra professora keyless');
assert.equal(keyless.model, undefined, 'modelo da aluna não vaza');
assert.equal(keyless.endpoint, 'http://localhost:11434/v1', 'endpoint próprio da professora');
assert.equal(keyless.projectId, undefined);
assert.equal(keyless.timeoutMs, 5000, 'config da chamada continua');
// sem professora declarada, continua a aluna
assert.equal(providerCallOptions(student, {}, 'p').provider, 'custom');
assert.equal(providerCallOptions(student, undefined, 'p').model, 'modelo-aluna');

// --- aviso de arte: resumo único, não um por página ---
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.ok(!api.includes('nenhuma arte embutida extraída.`);'), 'sem aviso por página');
assert.match(api, /pagesWithoutArt\.push\(number\)/);
assert.match(api, /páginas sem arte embutida extraída/);

// --- SW: put no cache dentro de waitUntil (CDN e mesma origem) ---
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.equal((sw.match(/e\.waitUntil\?\.\(caches\.open\(/g) || []).length, 2, 'dois puts com waitUntil');
console.log('revisao-externa2 OK');

// --- abertura: CSS antes do JS, import com catch, keydown aquece ---
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(index.includes('assets/basico.js'), 'módulo básico na abertura');
assert.ok(!index.includes('assets/app.js'), 'app gigante fora da abertura básica');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes("import('./api.js?v=" + V + "')"), 'motor carrega no clique');
assert.ok(basico.includes('Não deu: '), 'falha mostra mensagem, não tela morta');
console.log('abertura-css-catch-keydown OK');
