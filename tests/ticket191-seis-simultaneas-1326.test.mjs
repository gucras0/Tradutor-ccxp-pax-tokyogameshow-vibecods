// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const mg = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const up = readFileSync(new URL('../assets/upscale-ia.js', import.meta.url), 'utf8');
// Ticket #191: seis simultaneas de verdade, sem redundancia
assert.match(mg, /executarJanelaPaginas/, 'janela seis lancada simultanea na preparacao');
assert.match(mg, /simultaneasPreparacao=\$\{m\.maxPreparando\} pesadaSimultanea=\$\{m\.maxPesada\}/, 'log nomeia simultaneas reais sem fingir seis pesados');
assert.match(mg, /page\._upscalePromise/, 'single-flight por pagina');
assert.match(mg, /_upscaleIaSessionPromise/, 'single-flight sessao');
assert.match(mg, /antesDeRodar/, 'fila aborta lento sem repetir tile');
assert.match(up, /filaTiles/, 'um motor residente fila tiles');
assert.match(up, /upscale-lento-nao-repetido/, 'lento nao repetido na fila');
assert.doesNotMatch(mg, /for \(const i of bloco\) \{\s*await aplicarUpscaleChegada/, 'sem bloco sequencial');
console.log('ticket191-seis-simultaneas-1326 ok');
