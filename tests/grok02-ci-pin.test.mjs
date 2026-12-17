// Grok-02: workflow do Tradutor com permissions mínimas e actions
// pinadas por SHA completo; ci-local já coleta todas as falhas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const wf = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
assert.match(wf, /permissions:\s*\n\s+contents: read/, 'workflow sem permissions contents: read');
assert.match(wf, /actions\/checkout@[0-9a-f]{40}/, 'checkout sem pin SHA');
assert.match(wf, /actions\/setup-node@[0-9a-f]{40}/, 'setup-node sem pin SHA');
assert.match(wf, /cache: npm/, 'workflow sem cache npm');
assert.match(wf, /npm ci --ignore-scripts --no-audit --no-fund/, 'workflow sem npm ci');
const ci = readFileSync(new URL('../ci-local.mjs', import.meta.url), 'utf8');
assert.match(ci, /maxBuffer/, 'ci-local sem maxBuffer');
console.log('grok02-ci-pin ok');
