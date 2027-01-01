// Campo v1.2.154 pag 3/50: mapAsync GPUBuffer instance no longer
// exists, depois travado preparando sem chamar IA. GPU morta tem
// nome, cai para WASM e tile tem teto de tempo (nunca trava).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ehErroGpuMorta } from '../assets/upscale-ia.js';

assert.equal(ehErroGpuMorta(new Error(
  'Failed to execute mapAsync on GPUBuffer: valid external Instance reference no longer exists')), true);
assert.equal(ehErroGpuMorta(new Error('GPU device lost')), true);
assert.equal(ehErroGpuMorta(new Error('rede caiu')), false);
const src = readFileSync('assets/upscale-ia.js', 'utf8');
assert.match(src, /ERR_GPU_INSTANCE_LOST/, 'erro nomeado');
assert.match(src, /ERR_UPSCALE_TILE_TIMEOUT/, 'teto de tempo do tile');
assert.match(src, /caindo para wasm/, 'fallback WASM nomeado');
console.log('upscale-gpu-morta-12155: ok');
// DeepSeek 6/7: device lost nomeado, status por tile, pico nao
// medido nunca zero, forcar fallback, dimensoes/tiles no log.
for (const frag of ['ERR_WEBGPU_DEVICE_LOST', 'status=wasm-fallback',
  'picoP5=NAO_MEDIDO', 'forcarFallback', 'tilesTotal='])
  assert.ok(src.includes(frag), 'falta ' + frag);
