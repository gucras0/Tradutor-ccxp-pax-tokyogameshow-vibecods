// Campo 13/12/2026 19:44-19:45 (prints Android): rodapé já
// v1.1.244, mas "Failed to fetch dynamically imported module
// basico.js?v=1.1.304&retry=1" repetiu após recarregar. Asset
// Causa encontrada: assets/hash.js existia só local (untracked,
// nunca publicado); basico/api importam ./hash.js e o 404 no
// Pages derrubava o import dinâmico inteiro.
// Correção 1.1.245: loader tenta, retry, registra/atualiza o SW
// da versão nova (sem skipWaiting: livro ativo em outra aba não
// é interrompido; install pré-cacheia o CORE exato), espera a
// instalação com teto, tenta de novo; sucesso limpa o reload-once.
// SW: pré-cache versionado no-store e 1 retry de rede no pedido
// versionado. Nada apaga dados/guardado/chaves/IndexedDB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../assets/boot.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(index.includes("register('sw.js?v=' + version, { updateViaCache: 'none' })"), 'loader registra SW novo sem HTTP cache');
assert.ok(!index.includes('skipWaiting'), 'loader nunca força ativação (livro ativo)');
assert.ok(!index.includes('unregister') && !index.includes('caches.delete'), 'loader não apaga SW/cache/dados');
assert.ok(index.includes('imp(0).catch(() => imp(1))'), 'tentativa + retry antes da cura');
assert.ok(index.includes('return imp(2)'), 'nova tentativa depois da cura SW');
assert.ok(index.includes("sessionStorage.removeItem('tradutor-reload-once')"), 'sucesso limpa reload-once');
assert.ok(sw.includes("url.includes('://') ? undefined : { cache: 'no-store' }"), 'pré-cache do site (versionado e index) no-store');
assert.ok(sw.includes("fetch(e.request, { cache: 'reload' })"), 'retry de rede no versionado');
assert.ok(sw.includes('(versioned ? null : await caches.match(e.request, { ignoreSearch: true }))'), 'ticket #31 intacto: sem misturar versão');
console.log('modulo-loader-cura-sw-11245 ok');
