import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ci=readFileSync(new URL('../ci-local.mjs',import.meta.url),'utf8');
for(const f of ['parcial21-433','parcial26-436','ping-local-183','qwen-contexto-1235'])
  assert.match(ci,new RegExp(f+'\\.test\\.mjs'),'serial '+f);
assert.match(ci,/linhas\.slice\(0,5\)/,'assert nomeado inicio');
assert.doesNotMatch(ci,/slice\(-4\)/,'sem cortar assert');
const up=readFileSync(new URL('../assets/upscale-ia.js',import.meta.url),'utf8');
assert.match(up,/webgpu.*wasm/); assert.match(up,/crossOriginIsolated/);
assert.match(up,/upscale-lento-tile/); assert.match(up,/etaTilesMs/);
console.log('ci-asserts-upscale-1322 ok');
const mg=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.ok(mg.indexOf('upscale-chegada ANTES')<mg.indexOf('visão da sua IA lendo'),'upscale 0% antes visao');
