// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const mg = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
// Ordem print 00:00: lerLote (bloco upscale-seis) antes do rotulo visao
const iLer = mg.indexOf('if (!guardado) await lerLote(index);');
const iVisaoLabel = mg.indexOf("progress('visao', pageNumber, pages.length,\n              `visão da sua IA");
assert.ok(iLer > 0 && iVisaoLabel > iLer, 'bloco upscale antes do rotulo visao');
assert.doesNotMatch(mg, /if \(!secondChance && !fallbackHit\) await lerLote/, 'sem lerLote tardio');
// Ticket190: backend lento nao repete pagina a pagina
assert.match(mg, /upscale-lento-nao-repetido/, 'falha lenta nao repetida nomeada');
assert.match(mg, /options\._upscaleLentoBackend/, 'flag backend lento na rodada');
console.log('print-ordem-upscale-1325 ok');
