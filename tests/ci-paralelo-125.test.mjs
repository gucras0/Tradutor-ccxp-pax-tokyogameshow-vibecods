import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ci = readFileSync(new URL('../ci-local.mjs', import.meta.url), 'utf8');
// CI GitHub falhou ci-local 5m22: 727 testes sequenciais, um processo
// por vez. Multi-threading com teto de consumo: pool limitado por
// nucleos (CI_CONCURRENCY ajusta), falhas coletadas todas.
assert.match(ci, /availableParallelism/);
assert.match(ci, /CI_CONCURRENCY/);
assert.match(ci, /async function pool/);
assert.doesNotMatch(ci, /for \(const f of readdirSync\('tests'\)[\s\S]{0,300}execFileSync/);
console.log('ci-paralelo-125 ok');
