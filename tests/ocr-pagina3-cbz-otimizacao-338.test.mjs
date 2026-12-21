// Campo CBZ 52 páginas: a página 3 (1350×1920, três faixas/painéis,
// maior e com mais texto) ficou dezenas de segundos no OCR. A correção
// não espera outro ticket: divide só em calhas horizontais reais,
// reduz a ampliação no aparelho fraco e põe orçamento total na
// segunda passada, sem apagar balão fraco nem perder o pronto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  mangaOcrTargetWidth,
  planMangaOcrTiles,
  planWeakBubbleRetries,
  weakBubbleRetryTargetWidth,
} from '../assets/manga.js';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');

// Aparelho fraco: 1350px nativos não viram 1600px (+40% de pixels).
assert.equal(mangaOcrTargetWidth('Mozilla/5.0 (Linux; Android 14)', 4), 1152);
assert.equal(mangaOcrTargetWidth('Mozilla/5.0 (X11; Linux x86_64)', 4), 1152);
assert.ok(mangaOcrTargetWidth('Mozilla/5.0 (X11; Linux x86_64)', 8) <= 2200);

// Perfil medido da página 3: tinta contínua em 0–640, 655–1375 e
// 1390–1920, com calhas claras entre os painéis. A amostra de linhas
// usa fração escura por linha; calha é quase zero por alguns pixels.
{
  const height = 1920;
  const rowInk = Array.from({ length: height }, (_, y) =>
    (y < 640 || (y >= 655 && y < 1375) || y >= 1390) ? 0.24 : 0);
  const tiles = planMangaOcrTiles({ width: 1350, height, rowInk });
  assert.equal(tiles.length, 3, 'três painéis viram três partes OCR');
  assert.deepEqual(tiles.map(t => [t.y0, t.y1]), [
    [0, 654], [641, 1389], [1376, 1920],
  ], 'calhas são cortadas com pequena sobreposição, sem perder borda');
}

// Arte contínua/full-bleed não é fatiada: sem calha real, página inteira.
{
  const rowInk = Array.from({ length: 1920 }, () => 0.18);
  assert.deepEqual(planMangaOcrTiles({ width: 1350, height: 1920, rowInk }),
    [{ y0: 0, y1: 1920 }]);
}
// Calha fina demais ou perto da borda não cria parte minúscula.
{
  const rowInk = Array.from({ length: 1920 }, (_, y) => y >= 80 && y < 92 ? 0 : 0.2);
  assert.equal(planMangaOcrTiles({ width: 1350, height: 1920, rowInk }).length, 1);
}

// Segunda passada tem orçamento da página, não 6 × 25s depois do OCR.
// Ticket #135 apertou: orçamento 20s e tetos mais cedo (página de
// 20-30s no campo não ganha segunda passada longa depois).
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 5000 }),
  { count: 5, budgetMs: 20000, skipped: 4 });
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 34000 }),
  { count: 1, budgetMs: 20000, skipped: 8 },
  'página que já levou 34s não ganha seis segundas passadas');
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 50000 }),
  { count: 0, budgetMs: 20000, skipped: 9 });
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 60000 }),
  { count: 0, budgetMs: 15000, skipped: 9 },
  'no limite principal, balão fraco fica para conferir e a página anda');
assert.deepEqual(planWeakBubbleRetries({ weakCount: 2, elapsedMs: 72000 }),
  { count: 0, budgetMs: 3000, skipped: 2 });

// Recorte fraco não amplia sem teto: balão grande não vira 1250px.
assert.equal(weakBubbleRetryTargetWidth(100), 560);
assert.equal(weakBubbleRetryTargetWidth(300), 600);
assert.equal(weakBubbleRetryTargetWidth(500), 760);
assert.equal(weakBubbleRetryTargetWidth(900), 760);

// Fiação no caminho real: partes com progresso, timeout por parte,
// variante invertida só quando a normal não resolveu, parâmetros uma
// vez por lote e cache provisório antes da segunda passada.
assert.match(manga, /planMangaOcrTiles\(/);
assert.match(manga, /parte \$\{tileIndex \+ 1\} de \$\{tiles\.length\}/);
assert.match(manga, /session\.recognize\(tileCanvas, tileTimeoutMs\)/);
assert.match(manga, /planWeakBubbleRetries\(/);
assert.match(manga, /best\.confidence >= 75/);
assert.match(manga, /manageParameters: false/);
assert.match(manga, /guardarBaloes\(bubbles\)/);
assert.match(manga, /segundaPassadaPulada/);

// Ticket continua só com números: partes e pulados sobrevivem ao log.
{
  const clean = sanitizeLogEntry('ocr-manga-pagina', {
    page: 3, total: 52, fase: 'lida', reconhecerMs: 18000,
    segundaMs: 7000, totalMs: 26000, baloes: 15, fracos: 8,
    segundaPassada: 3, segundaPassadaPulada: 5, partes: 3,
    partesFalhas: 0, largura: 1440, texto: 'SEGREDO',
  });
  const line = logEvent('pt', clean.kind, clean.data, 0);
  assert.match(line, /partes=3 partesFalhas=0/);
  assert.match(line, /segundaPassada=3 segundaPassadaPulada=5/);
  assert.doesNotMatch(line + JSON.stringify(clean.data), /SEGREDO/);
}

console.log('ocr-pagina3-cbz-otimizacao-338 ok');
