// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { qwenGgufPronto } from '../assets/modelo-local.js';
assert.equal(qwenGgufPronto(), false, 'sem residente nao baixa escondido');
const api = await readFile(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, /qwenFallbackResident/);
assert.match(api, /sem download oculto/);
assert.match(api, /qwen3-0\.6b-gguf-local-fallback/);
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /concurrency:2,aimdStart:1/);
assert.match(app, /timeoutMs:30000/);
assert.match(app, /qwen-fallback/);
console.log('patch-kiss-1230: ok');
