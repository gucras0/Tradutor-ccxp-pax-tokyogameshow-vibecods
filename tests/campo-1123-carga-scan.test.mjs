// Campo 09/12/2026 01:45 (1.1.23, juramentada marcada): carga PT
// escaneada lida 228 páginas -> 0 termos calado, barra parada em 5%,
// UI English misturada com dinâmico em pt, dois botões de parar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as basico from '../assets/basico.js';
import * as api from '../assets/api.js';

// Scan sem texto: para cedo (25 págs), marca scanned, 0 termos dito.
let read = 0, readCount = 0;
const scanApi = { parseGlossary: api.parseGlossary,
  extractPdfDocument: async (file, o) => {
    for (const n of (o.pageNumbers || Array.from({length:228},(_,i)=>i+1))) { read = n; readCount++;
      if (o.onPage('', n, 228) === false) break;
      o.onProgress({ page: n, total: 228 }); }
    return { pages: [] }; } };
const stages = [];
const terms = await basico.glossaryFromTraining(scanApi,
  new File(['x'], 'o-mundo-das-trevas.pdf'), (s, frac) => stages.push([s, frac]));
assert.equal(terms.length, 0);
assert.ok(readCount <= 25 + 42, 'scan sem texto para cedo + amostra meio/fim, não lê 228: ' + readCount);
assert.equal(terms.trainingScan.scanned, true);
assert.equal(terms.trainingScan.totalPages, 228);
assert.equal(terms.trainingScan.stoppedEarly, true);
assert.ok(stages.some(([, f]) => f > 0 && f < 1), 'progresso da carga anda proporcional');

// Com OCR local opt-in: OCR só nas últimas 40 páginas, termo sai marcado.
const ocrTerms = await basico.glossaryFromTraining(scanApi,
  new File(['x'], 'o-mundo-das-trevas.pdf'), () => {},
  { ocrLocal: true, ocrFn: async (file, { pageNumbers }) => {
      assert.equal(pageNumbers.length, 40);
      assert.equal(pageNumbers[0], 189);
      return [{ page: 228, text: 'Glossário\nVampire,Vampiro\nWerewolf,Lobisomem' }]; } });
assert.deepEqual(ocrTerms.map(t => t.original), ['Vampire', 'Werewolf']);
assert.match(ocrTerms[0].source, /OCR da carga escaneada/);
assert.equal(ocrTerms.trainingScan.ocrPages, 40);

// Livro com texto não é scan e não para cedo.
const textApi = { parseGlossary: api.parseGlossary,
  extractPdfDocument: async (file, o) => {
    for (let n = 1; n <= 60; n++)
      o.onPage('Texto corrido da página com bastante conteúdo pra contar como texto de verdade aqui.', n, 60);
    return { pages: [] }; } };
const t2 = await basico.glossaryFromTraining(textApi, new File(['x'], 'livro.pdf'));
assert.equal(t2.trainingScan.scanned, false);
assert.equal(t2.trainingScan.pages, 60);

// Tela: confirmação juramentada sem termos, um parar só, barra visível.
const basicoSrc = readFileSync('assets/basico.js', 'utf8');
const index = readFileSync('index.html', 'utf8');
// 1.1.51: diálogo simples no lugar do confirm() técnico (campo)
assert.match(basicoSrc, /tradução juramentada ligada, termo exato costuma vir do glossário/);
assert.match(basicoSrc, /askScannedTerms/);
assert.match(readFileSync('assets/terminal.js','utf8'), /Continuar sem esses termos/);
assert.match(readFileSync('assets/terminal.js','utf8'), /esperando .* há/); // 1.1.50 heartbeat bilíngue no terminal
assert.ok(index.includes('accent-color:#2ea043'), 'barra de progresso visível');
assert.ok(!index.includes('id="parar"') && index.includes('id="traduzir"'), 'um botão só Começar/Parar/Retomar');
assert.ok(!index.includes('<summary>Dúvida?</summary>'), '1.1.106 KISS: dúvida duplicada fora; ajuda única no guia');

// i18n dinâmico do screenshot tem chave pt+en (padrões com {0}).
const keys = JSON.parse(readFileSync('assets/i18n/keys.json', 'utf8'));
const en = JSON.parse(readFileSync('assets/i18n/en.json', 'utf8'));
const byPt = Object.fromEntries(Object.entries(keys).map(([k, v]) => [v, en[k]]));
for (const pt of ['Adicione o arquivo para ver quanto gasta.', 'progresso',
  'Carga {0} de {1} lida: {2} termo(s) de “{3}”',
  'Arquivo {0} de {1}: {2} → {3}', 'Tradução juramentada (termo exato)'])
  assert.ok(byPt[pt] && byPt[pt] !== pt, `sem tradução en: ${pt}`);
console.log('campo 1.1.23: carga scan para cedo/diz/OCR opt-in, juramentada confirma, progresso anda, i18n dinâmico OK');

// Auditoria juramentada (comunidade): QA sworn de verdade.
const mk = translation => ({ source: '<!-- página 1 -->\n' + 'Texto original com [carimbo: cartório] e conteúdo suficiente. '.repeat(12),
  translation, start: 1, end: 1 });
const okQa = api.qaTranslation(mk('<!-- página 1 -->\n' + 'Texto traduzido com [carimbo: cartório] e conteúdo suficiente. '.repeat(12)), [], { sworn: true });
assert.equal(okQa.ok, true, okQa.issues.join('; '));
for (const [bad, re] of [
  ['<!-- página 1 -->\nCurto [carimbo: x].', /suspeita de omissão/],
  ['<!-- página 1 -->\n' + 'Texto traduzido sem marca nenhuma aqui dentro mesmo. '.repeat(12), /Marca do documento sumiu/],
  ['<!-- página 1 -->\n' + 'Texto traduzido [sic] com [carimbo: x] e conteúdo. '.repeat(12), /\[sic\] na tradução sem/],
  ['<!-- página 1 -->\n' + 'Texto [N. do T. sem fechar com [carimbo: x] aqui. '.repeat(12), /malformada/],
]) {
  const qa = api.qaTranslation(mk(bad), [], { sworn: true });
  assert.ok(qa.issues.some(i => re.test(i)), `QA juramentada não pegou: ${re} (${qa.issues})`);
  const plain = api.qaTranslation(mk(bad), [], {});
  assert.ok(!plain.issues.some(i => re.test(i)), 'QA comum não devia aplicar regra juramentada');
}
const layoutSrc = readFileSync('assets/layout.js', 'utf8');
assert.ok(!layoutSrc.includes('sem fe publica de TPIC'), 'sem disclaimer de rodapé no PDF (1.1.110)');
assert.match(basicoSrc, /Juramentada sem glossário/, 'juramentada sem glossário confirma antes de gastar');
assert.match(basicoSrc, /juramentadoDetalhe/, 'auditoria leva glossário/QA/notas');
assert.match(readFileSync('assets/legendas.js', 'utf8'), /options\.sworn/, 'legenda recebe juramentada');
assert.match(readFileSync('assets/manga.js', 'utf8'), /options\.sworn/, 'mangá recebe juramentada');
console.log('juramentada auditada: QA sworn, sem disclaimer no PDF, sem-glossário confirma, legenda/mangá OK');
