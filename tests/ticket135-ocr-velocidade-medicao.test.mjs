// Ticket #135 (v1.1.338, CBZ 52 páginas): páginas 6/7/8 levaram
// ~9,8s/~30,7s/~20,5s e o ticket foi mandado na página 8. As linhas
// ocr-manga-pagina existiam no log, mas o corte de 6000 do ticket as
// apagou — reconhecerMs/segundaMs não chegaram. Correção: velocidade
// adaptativa depois de página lenta + medição preservada no ticket.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  mangaOcrAdaptiveWidth,
  planWeakBubbleRetries,
} from '../assets/manga.js';
import { buildTicket, ticketIssueUrl } from '../assets/basico.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');

// Largura adaptativa (ticket #136 baixou a base fraca para 1280):
// página rápida mantém; página lenta reduz de verdade nas próximas
// (1152, depois 1024), sem subir de novo por página em branco.
assert.equal(mangaOcrAdaptiveWidth(1280, 0), 1280);
assert.equal(mangaOcrAdaptiveWidth(1280, 9000), 1280);
assert.equal(mangaOcrAdaptiveWidth(1280, 15000), 1152);
assert.equal(mangaOcrAdaptiveWidth(1280, 30000), 1024);
assert.equal(mangaOcrAdaptiveWidth(1152, 1000), 1152, 'não oscila de volta');
assert.equal(mangaOcrAdaptiveWidth(2200, 30000), 2200, 'desktop forte não é punido');

// Segunda passada em página já lenta: orçamento curto, poucos balões.
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 16000 }),
  { count: 3, budgetMs: 20000, skipped: 6 });
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 26000 }),
  { count: 1, budgetMs: 20000, skipped: 8 });
assert.deepEqual(planWeakBubbleRetries({ weakCount: 9, elapsedMs: 41000 }),
  { count: 0, budgetMs: 20000, skipped: 9 });

// Fiação: redução é real (allowDownscale) e a largura da página entra
// na medição; página lenta ajusta a próxima.
assert.match(manga, /allowDownscale: true/);
assert.match(manga, /mangaOcrAdaptiveWidth\(/);
assert.match(manga, /largura: pre\.canvas\?\.width/);

// Medição sobrevive ao corte do ticket: corpo grande com log unificado
// cheio de ruído ainda carrega as últimas linhas ocr-manga-pagina.
{
  const noise = Array.from({ length: 160 }, (_, i) =>
    `2026-12-16T23:00:00Z stage ruido ${i} ${'x'.repeat(60)}`).join('\n');
  const ocr = [
    'ocr-manga-pagina p.6/52 fase=lida reconhecerMs=7000 segundaMs=2000 totalMs=9845 baloes=12 partes=3 largura=1440',
    'ocr-manga-pagina p.7/52 fase=lida reconhecerMs=22000 segundaMs=6000 totalMs=30654 baloes=15 partes=3 largura=1280',
    'ocr-manga-pagina p.8/52 fase=lida reconhecerMs=15000 segundaMs=3000 totalMs=20484 baloes=11 partes=2 largura=1152',
  ].join('\n');
  const ticket = buildTicket({
    version: '1.1.339', stage: 'Lendo os balões (OCR) — página 9 de 52…',
    unifiedLog: noise + '\n' + ocr + '\n' + noise,
  });
  assert.match(ticket.body, /reconhecerMs=22000/);
  const url = ticketIssueUrl(ticket);
  const body = decodeURIComponent(url.split('&body=')[1]);
  assert.ok(body.length <= 6100, `corpo cabe na URL: ${body.length}`);
  assert.match(body, /ocr-manga-pagina p\.7\/52/);
  assert.match(body, /reconhecerMs=22000 segundaMs=6000/);
  assert.match(body, /largura=1152/);
}
assert.match(basico, /ocr-manga-pagina/);

console.log('ticket135-ocr-velocidade-medicao ok');
