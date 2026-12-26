// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { planoUpscaleRapido } from '../assets/upscale-ia.js';
const up=readFileSync(new URL('../assets/upscale-ia.js',import.meta.url),'utf8');
// Print campo 26/12 01:29 v1.2.83: entrada-reduzida 626x900->313x450
// jogava detalhe fora; aquecimento webgpu ms=1165 provado no print.
const p=planoUpscaleRapido(626,900);
assert.equal(p.entradaW,626); assert.equal(p.entradaH,900);
assert.equal(p.escalaFinal,4); assert.equal(p.saidaW,2504); assert.equal(p.saidaH,3600);
assert.match(up,/entrada-original .* sem-downscale/);
assert.doesNotMatch(up,/entrada-reduzida/);
assert.match(up,/aquecimento backend=/);
console.log('print-downscale-1330 ok');
