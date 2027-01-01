// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { UPSCALE_IA, planoTilesUpscale, planoUpscaleRapido } from '../assets/upscale-ia.js';
assert.equal(UPSCALE_IA.bytes, 2491196);
assert.match(UPSCALE_IA.sha256, /^[0-9a-f]{64}$/);
assert.match(UPSCALE_IA.licenca, /BSD-3/);
const plano = planoUpscaleRapido(626, 900);
assert.equal(plano.entradaW, 626); assert.equal(plano.entradaH, 900);
assert.ok(plano.escalaFinal > 1 && plano.saidaW > 626, 'scale nunca vira downscale');
const tiles = planoTilesUpscale(626, 900, 256, 16);
const areaCore = tiles.reduce((s,t)=>s+t.coreW*t.coreH,0);
assert.equal(areaCore, 626*900, 'nucleo de cada tile uma vez, sem buraco nem duplicar');
const forja = readFileSync(new URL('../forja.html', import.meta.url), 'utf8');
for (const trecho of ['Mesa Livre multi-jogador','PERGUNTAS EVOLUINDO'])
  assert.ok(forja.includes(trecho), 'forja: '+trecho);
assert.doesNotMatch(forja, /upscale na chegada em seis paginas[^<]*\(atual\)/, 'upscale respondida saiu');
assert.match(forja, /1\. Mesa Livre multi-jogador: RESPONDIDA/, 'mesa respondida aguardando campo');
console.log('upscale-pergunta-1370 ok tiles='+tiles.length);
