// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { saidaDegenerada, planoTilesUpscale } from '../assets/upscale-ia.js';
const up = readFileSync(new URL('../assets/upscale-ia.js', import.meta.url), 'utf8');
// Log campo 23:39 v1.2.78: tile 9-13s. ort.min.mjs nao tem WebGPU.
assert.match(up, /ort\.webgpu\.min\.mjs/, 'bundle webgpu real');
assert.match(up, /executionProviders: \['webgpu'\]/, 'webgpu forcado, sem fingir');
assert.doesNotMatch(up, /webgpu-ou-wasm/, 'backend nomeado de verdade');
assert.match(up, /backend=\$\{epUsado\}/, 'backend no log do tile');
assert.match(up, /upscale-lento-backend/, 'projecao lenta aborta nomeado');
assert.match(up, /saida-degenerada/, 'webgpu degenerado cai nomeado');
// 626x900: webgpu tile384 = 6 tiles (antes 15 de 256)
assert.equal(planoTilesUpscale(626, 900, 384, 16).length, 6);
assert.equal(planoTilesUpscale(626, 900, 256, 16).length, 15);
const entrada = new Float32Array(300).fill(0.5);
assert.equal(saidaDegenerada(new Float32Array(1200).fill(0), entrada), true, 'zeros degenerado');
assert.equal(saidaDegenerada(new Float32Array(1200).fill(0.5), entrada), false, 'normal passa');
assert.equal(saidaDegenerada(new Float32Array([NaN]), entrada), true, 'NaN degenerado');
console.log('upscale-tile-lento-1323 ok');
