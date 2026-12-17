// Campo 10/12 22:08 (print Android): rodapé v1.1.152 e
// "Failed to fetch dynamically imported module basico.js?v=1.1.304".
// Skew: página velha em memória, SW novo já apagou o cache velho no
// activate, rede falhou — módulo versionado não tinha fallback.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../assets/boot.js', import.meta.url), 'utf8');
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump

// 1) ticket #31 intacto: versionado nunca casa outra versão
assert.ok(sw.includes('(versioned ? null : await caches.match(e.request, { ignoreSearch: true }))'), 'sem ignoreSearch no versionado');
assert.ok(sw.includes('catch { return cached || Response.error(); }'), 'fallback é match exato guardado');
// rede continua mandando no versionado (ticket #31: nada de servir
// velho na corrida quando a rede responde)
assert.ok(sw.includes("const fresh = versioned || e.request.mode === 'navigate'"), 'navegação também é fresca (rodapé 338 na 339)');
assert.ok(sw.includes("fetch(e.request, fresh ? { cache: 'no-store' } : undefined)"), 'fresco no-store');
assert.ok(sw.includes('try { return await network; } catch { return cached'), 'rede primeiro, cache só na falha');
// 2) activate guarda a versão anterior, apaga só as mais antigas
assert.ok(sw.includes(".at(-1)"), 'guarda cache anterior');
assert.ok(sw.includes('old.filter(k => !keep.has(k))'), 'apaga só fora do keep');
// 3) loader do index: retry na MESMA versão (1.1.213 Passo 3,
// sem timestamp que misturava versão) + recarrega uma vez só
assert.ok(index.includes('assets/boot.js?v=' + V) && index.includes("import('./basico.js?v=' + version"), 'import versionado atual');
assert.ok(index.includes("'&retry=' + n"), 'retry cache-bust mesma versão');
assert.ok(!index.includes('Date.now()'), 'sem timestamp no loader');
assert.ok(index.includes("tradutor-reload-once"), 'reload uma vez, sem loop');
assert.ok(index.includes('Confira a internet e recarregue'), 'erro simples');
console.log('sw-skew-campo-11154 ok');
