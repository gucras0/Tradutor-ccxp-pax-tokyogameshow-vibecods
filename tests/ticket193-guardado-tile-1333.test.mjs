import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { symptomCode } from '../assets/basico.js';
// Ticket #193 (v1.2.80): upscale pagina 1/36 entrada-original
// 626x900, tile 1/15 backend=webgpu ms=12106; reabrir mostrou
// "Guardado (nao esta rodando)... aperte Retomar" mas o DIAG veio
// ERR_SUDDEN_DEATH progresso 0. Correcao: Guardado/Retomar e estado
// nomeado proprio, e projecao lenta (>120s/pagina) aborta nomeada ja
// no 1o tile, sem cozinhar o aparelho ate o 2o.
assert.equal(symptomCode({}, { version: '1.2.84',
  lastBreath: { step: 'upscale-chegada' },
  stage: 'Guardado (não está rodando): última etapa registrada foi [trecho]; aperte Retomar.' }),
  'STATE_GUARDADO_RETOMAR');
const upscale = await readFile(new URL('../assets/upscale-ia.js', import.meta.url), 'utf8');
assert.match(upscale, /k <= 1 && msTile \* tiles\.length > 120000/);
assert.match(upscale, /upscale-lento-backend/);
console.log(JSON.stringify({ guardadoNomeado: true, projecaoTile1: true }));
