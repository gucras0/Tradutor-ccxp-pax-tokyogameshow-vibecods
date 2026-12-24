// SPDX-License-Identifier: AGPL-3.0-only
// Print v1.2.27: modelo-local pagina1 balao10/48 mas tela 95%
// partes30/30 ETA pronto, preparando nenhuma chamada IA.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { saidaQwenValida } from '../assets/modelo-local.js';
assert.equal(saidaQwenValida('こんにちは','hello','Japanese'), true, 'destino japones nao e residuo');
assert.equal(saidaQwenValida('你好世界','hello','Chinese'), true);
assert.equal(saidaQwenValida('こんにちは','hello','Brazilian Portuguese'), false);
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /doneUpTo\(jobKey,Math\.max\(0,p\.page-1\),p\.total\)/, 'pagina atual nao conta pronta');
assert.match(basico, /motor local trabalhando neste aparelho/, 'heartbeat nao diz nenhuma chamada durante motor local');
const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /ms\/balao media=/, 'log ms por balao');
assert.match(manga, /ultimoBalaoMs/, 'tempo ultimo balao medido');
console.log('progresso-balao-1229: ok');
