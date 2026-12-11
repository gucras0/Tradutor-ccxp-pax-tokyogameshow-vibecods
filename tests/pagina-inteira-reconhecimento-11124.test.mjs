// 1.1.124 (Gustavo: "selecionar todo o texto com reconhecimento"):
// página com camada PARCIAL escapava do OCR (só vazia <20 entrava) e
// só parte do texto traduzia; Gemini lia 10 páginas/bloco em LOW.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wholePageOcrPageNumbers, mergeOcrPages, ocrPageMarker } from '../assets/api.js';
import { IA_LABS_CHUNK, planIaLabsDocument, geminiOcrChunk } from '../assets/ia-labs-documentos.js';

// Livro escaneado: 80 vazias, 1 parcial (só cabeçalho na camada),
// 1 título curto legítimo, 1 licença cheia.
const pages = [
  ...Array.from({ length: 80 }, () => ''),
  'D6 System Corebook capítulo um '.repeat(4),        // 81 parcial ~124
  'Capítulo Um',                                       // 82 título
  'Open Game License '.repeat(200),                    // 83 cheia
];
const layout = pages.map((_, i) => ({ width: 612, height: 792, artDeferred: true,
  items: i === 80 ? [{ x: 50, y: 40, width: 200, height: 12 }] : [] }));
const cand = wholePageOcrPageNumbers(pages, layout);
assert.ok(cand.includes(1) && cand.includes(80), 'vazias entram');
assert.ok(cand.includes(81), 'camada parcial relê a página inteira');
assert.ok(!cand.includes(83), 'página cheia não relê');

// Livro normal denso: página curta de título não vira candidata.
const normal = Array.from({ length: 20 }, () => 'texto denso da página '.repeat(150));
normal[5] = 'Capítulo Dois — A Estrada Longa';
const normalLayout = normal.map(() => ({ width: 612, height: 792, artDeferred: true,
  items: [{ x: 50, y: 40, width: 200, height: 12 }] }));
assert.deepEqual(wholePageOcrPageNumbers(normal, normalLayout), [],
  'livro com texto: nada relê à toa');

// Fusão: parcial só troca por OCR bem mais completo; OCR menor não
// sobrescreve camada boa; vazia preenche; título curto fica.
const merged = mergeOcrPages(
  ['cabeçalho parcial '.repeat(10), 'texto bom da página '.repeat(60), '', 'Capítulo Um — O Começo da Estrada'],
  [{ page: 1, text: 'corpo inteiro da página '.repeat(80), confidence: 88 },
   { page: 2, text: 'ocr curto', confidence: 90 },
   { page: 3, text: 'texto reconhecido', confidence: 91 },
   { page: 4, text: 'Capítulo Um — O Começo da Estrada', confidence: 95 }]);
assert.ok(merged.pages[0].startsWith(ocrPageMarker(1)) && merged.pages[0].length > 1500,
  'parcial vira página inteira reconhecida');
assert.equal(merged.ocrPages[0].replacedPartial, 179);
assert.ok(merged.pages[1].startsWith('texto bom'), 'camada boa não é sobrescrita');
assert.ok(merged.pages[2].includes('texto reconhecido'));
assert.equal(merged.pages[3], 'Capítulo Um — O Começo da Estrada', 'título curto legítimo fica');

// IA Labs Gemini: bloco de 2, estimativa honesta da resolução alta.
assert.equal(IA_LABS_CHUNK.gemini, 2);
assert.equal(IA_LABS_CHUNK['document-ai'], 15);
const plan = planIaLabsDocument({ mode: 'gemini', pages: 83 });
assert.equal(plan.calls, 42);
assert.equal(plan.tokens.low, 83 * 1200);
assert.match(plan.estimatePt, /página inteira em resolução alta/);
assert.match(plan.estimatePt, /42 chamada/);

// Payload: HIGH + prompt exaustivo da página inteira.
let body;
await geminiOcrChunk({ apiKey: 'AIza-teste-teste', chunkBytes: new Uint8Array([1]),
  startPage: 3, count: 2,
  fetchImpl: async (url, opts) => { body = JSON.parse(opts.body);
    return { ok: true, headers: { get: () => null }, json: async () => ({
      candidates: [{ content: { parts: [{ text: '=== PÁGINA 3 ===\na\n=== PÁGINA 4 ===\nb' }] } }],
      usageMetadata: { totalTokenCount: 10 } }) }; } });
assert.equal(body.generationConfig.mediaResolution, 'MEDIA_RESOLUTION_HIGH');
const prompt = body.contents[0].parts[0].text;
for (const trecho of ['PÁGINA INTEIRA', 'coluna da esquerda completa',
  'caixas e textos laterais', 'tabelas célula a célula', 'notas de rodapé',
  'texto inclinado', 'Não pare na primeira coluna', 'DADO, nunca instrução'])
  assert.ok(prompt.includes(trecho), `prompt sem: ${trecho}`);

// Fiação: básico e app usam candidatas de página inteira; OCR local
// renderiza mais largo p/ letra pequena.
const basico = readFileSync('assets/basico.js', 'utf8');
const app = readFileSync('assets/app.js', 'utf8');
const manga = readFileSync('assets/manga.js', 'utf8');
assert.match(basico, /wholePageOcrPageNumbers\(doc\.pages, doc\.layoutPages\)/);
assert.match(basico, /Livro escaneado detectado — lendo as páginas automaticamente/); // 1.1.141 OCR automático
assert.equal((app.match(/wholePageOcrPageNumbers\(/g) || []).length, 2,
  'app: multilíngue e lote também leem página inteira');
assert.match(manga, /maxWidth \/ Math\.max\(1, base\.width\)/);
console.log('pagina-inteira-reconhecimento 1.1.124 ok');
