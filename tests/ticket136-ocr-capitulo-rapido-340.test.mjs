// Ticket #136 (campo v1.1.339): CBZ de 52 páginas chegou à página 13,
// mas o capítulo inteiro ainda não cabe numa sentada no Moto G15.
// Medição local com o CBZ padrão (páginas 3/6/7/8/13, só números):
// saída padrão do Tesseract.js (hOCR+TSV+blocos) a 1280px = 25,0s;
// só blocos+texto = 18,6s; + sem inverter + dpi 300 = 14,5s, com
// caracteres/kana iguais ou melhores. Segunda passada de capítulo
// grande também precisa de teto curto, senão ela devolve o ganho.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaOcrTargetWidth, mangaOcrAdaptiveWidth,
  planWeakBubbleRetries, makeOcrSlotRecognizer } from '../assets/manga.js';
import { buildTicket, ticketIssueUrl } from '../assets/basico.js';

// Aparelho fraco começa já em 1280px, sem esperar página lenta para
// descobrir que 1440px é pesado; desktop forte mantém 2200px.
assert.equal(mangaOcrTargetWidth('Android', 4), 1280);
assert.equal(mangaOcrTargetWidth('Linux', 4), 1280);
assert.equal(mangaOcrTargetWidth('Linux', 8), 2200);

// Página lenta reduz de verdade e nunca volta a subir.
assert.equal(mangaOcrAdaptiveWidth(1280, 12000), 1152);
assert.equal(mangaOcrAdaptiveWidth(1280, 20000), 1024);
assert.equal(mangaOcrAdaptiveWidth(1152, 20000), 1024);
assert.equal(mangaOcrAdaptiveWidth(1024, 30000), 1024);
assert.equal(mangaOcrAdaptiveWidth(1280, 5000), 1280);
assert.equal(mangaOcrAdaptiveWidth(2200, 30000), 2200);

// Capítulo grande em aparelho fraco: segunda passada curta por página.
const capitulo = planWeakBubbleRetries({ weakCount: 20, elapsedMs: 5000,
  chapterPages: 52, weakDevice: true });
assert.ok(capitulo.count <= 2, 'capítulo grande: no máximo 2 balões refeitos');
assert.ok(capitulo.budgetMs <= 8000, 'capítulo grande: orçamento curto');
assert.equal(capitulo.skipped, 20 - capitulo.count);
// Capítulo pequeno mantém o comportamento anterior.
const pequeno = planWeakBubbleRetries({ weakCount: 20, elapsedMs: 5000,
  chapterPages: 5, weakDevice: true });
assert.ok(pequeno.count > capitulo.count, 'capítulo pequeno refaz mais');
assert.ok(pequeno.budgetMs > capitulo.budgetMs);

// O reconhecedor pede só o que o site usa: blocos (linhas) e texto.
// hOCR/TSV padrão custavam ~26% do tempo medido e ninguém lia.
let seenArgs = null;
const workers = [{ recognize: async (...args) => {
  seenArgs = args; return { data: { text: 'x', lines: [] } };
} }];
const recognize = makeOcrSlotRecognizer({ workers, makeWorker: async () => workers[0] });
await recognize({ width: 10 });
assert.deepEqual(seenArgs[2], { blocks: true, text: true, hocr: false, tsv: false },
  'recognize sem hOCR/TSV');

// Parâmetros medidos na sessão de mangá: sem tentar inverter a página
// inteira (a variante invertida do balão é manual) e dpi nomeado.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /tessedit_do_invert: '0'/);
assert.match(manga, /user_defined_dpi: '300'/);

// Medição do ticket sem duplicar: a seção própria já preserva as
// linhas; o log unificado e o corte da URL não repetem a mesma linha.
const linha = 'ocr-manga-pagina pagina=13 total=52 fase=lida totalMs=9000 baloes=12';
const unifiedLog = Array.from({ length: 30 }, (_, i) =>
  `linha comum ${i} ${'x'.repeat(80)}`).join('\n') + '\n' + linha;
const ticket = buildTicket({ version: '1.1.340', stage: 'Lendo os balões (OCR)',
  unifiedLog });
assert.equal(ticket.body.split(linha).length - 1, 1,
  'linha de medição uma vez só no corpo');
const url = ticketIssueUrl(ticket);
const body = decodeURIComponent(url.split('&body=')[1]);
assert.equal(body.split(linha).length - 1, 1,
  'linha de medição uma vez só na URL');

console.log('ticket136-ocr-capitulo-rapido-340 ok');
