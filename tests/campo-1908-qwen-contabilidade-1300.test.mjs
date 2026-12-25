// Campo 25/12 19:08 v1.2.62 (ZIP local, nunca publicado):
// Qwen timeout 45s em 1 onomatopeia matou o motor e os 5 grupos
// seguintes sairam erro=nenhum ms=0; contabilidade 339=321+7+11
// fechava mas contador_baloes 331 x regioes 328 nao era nomeado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarizeMangaAudit } from '../assets/manga.js';
const pipe = readFileSync(new URL('../assets/manga-page-pipeline.js', import.meta.url), 'utf8');
assert.match(pipe, /timeoutMs: 75000/, 'lote Qwen usa 75s da sequencia, nao 45s');
assert.doesNotMatch(pipe, /timeoutMs: 45000/, 'sem timeout curto que mata o motor');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /motor-morto-nao-chamado/, 'grupo apos morte nomeia erro, nunca nenhum');
assert.match(manga, /chamado=\$\{resultado\.stats\.chamadasLote/, 'grupo nomeia se chamou o motor');
const audit = summarizeMangaAudit({ stats: { pages: 1, outputPages: 1, bubbles: 4, visionRejected: 1 },
  pageBubbles: [[{ text: 'a', translation: 'b', redraw: 'paint' },
    { text: 'c', translation: 'c', redraw: 'preserve', untranslated: true },
    { text: 'd', translation: 'e', redraw: 'paint' }]] });
assert.equal(audit.metricas.contabilidadeFecha, false);
assert.match(audit.falhas.join(' '), /contador_baloes=4/);
assert.match(audit.falhas.join(' '), /divergencia_contador=1/);
console.log('campo-1908-qwen-contabilidade-1300 ok');
