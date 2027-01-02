import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressoMangaFase } from '../assets/basico.js';

// Campo 23:02-23:09, 55 paginas: barra presa em 91% do desenho
// (p.3) ate empacotar; parcial final 94% apesar de pct=99.
// Causa: toda fase mapeava pagina/total*95 e weightedBar comprimia.
const seq = [
  ['visao', 36], ['visao', 55], ['desenhando', 3], ['desenhando', 10],
  ['desenhando', 28], ['desenhando', 55], ['qc-grade', 1],
  ['qc-grade', 28], ['qc-grade', 55], ['empacotando', 55],
].map(([f, p]) => progressoMangaFase(f, p, 55));
for (let i = 1; i < seq.length; i++)
  assert.ok(seq[i] > seq[i - 1], `progresso anda ${seq}`);
assert.ok(progressoMangaFase('visao', 55, 55) < 73, 'leitura nao invade desenho');
assert.ok(progressoMangaFase('desenhando', 3, 55) >= 73, 'desenho comeca na faixa dele');
assert.ok(progressoMangaFase('desenhando', 55, 55) < 90, 'desenho nao invade QC');
assert.ok(progressoMangaFase('qc-grade', 55, 55) < 96, 'QC nao invade empacotar');
assert.equal(progressoMangaFase('empacotando', 55, 55), 97);
assert.equal(progressoMangaFase('respiro-termico', 20, 55), null, 'respiro nao inventa %');
assert.equal(progressoMangaFase('desenhando', 1, 1), 73);
assert.ok(Number.isFinite(progressoMangaFase('visao', NaN, NaN)));

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes('progressoMangaFase(p.phase'), 'onProgress manga usa faixas');
assert.ok(basico.includes('barraDireta'), 'onStage aceita barra direta manga/final');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(manga.includes("progress('qc-grade'"), 'QC grade fase propria, nao visao');
console.log('progresso-manga-fases-p0-166 ok', seq.join('>'));
