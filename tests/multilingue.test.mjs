// Menu multilíngue labs45: catálogo amplo contado (não só as 37),
// busca, todas/nenhuma, língua livre, estimativa por língua e total
// ao vivo, escola por língua, fila sequencial com falha isolada,
// parar/retomar, ZIP com PDF por língua + relatório estimativa ×
// gasto, timer/ETA em faixa, log e prévia simulados.
import assert from 'node:assert';
import fs from 'node:fs';
import {
  PROJECT_LANGUAGES, WORLD_LANGUAGES, CATALOG_SOURCE, searchLanguages,
  freeLanguage, promptLanguageName, pdfFileName, schoolExtraEstimate,
  languageEstimate, totalEstimate, runMultiQueue, multiReport,
  buildMultiZip, actualFromChars, formatElapsed, estimateEta,
  multiLogLine, pageTextFromTranslation
} from '../assets/multilingue.js';
import { createProject, estimateBookTranslation } from '../assets/api.js';
import { LANGUAGES } from '../assets/idioma.js';

// Catálogo: 37 do projeto no topo, na ordem da interface (pt, gn, en
// primeiro; tup, sux, ms no fim das 37), e mundo bem além das 37.
assert.equal(PROJECT_LANGUAGES.length, 37);
assert.deepEqual(PROJECT_LANGUAGES.map(l => l.code), LANGUAGES.map(l => l.code));
assert.deepEqual(WORLD_LANGUAGES.slice(0, 3).map(l => l.code), ['pt-BR', 'gn', 'en']);
assert.deepEqual(WORLD_LANGUAGES.slice(34, 37).map(l => l.code), ['tup', 'sux', 'ms']);
assert.equal(WORLD_LANGUAGES.length, 386, `catálogo selecionável contado: ${WORLD_LANGUAGES.length}`);
assert.ok(WORLD_LANGUAGES.length > 37 * 10, 'não apenas 37');
assert.equal(new Set(WORLD_LANGUAGES.map(l => l.code)).size, WORLD_LANGUAGES.length, 'sem código duplicado');
assert.match(CATALOG_SOURCE, /ISO 639/);
for (const code of ['qu', 'ay', 'nah', 'yua', 'arn', 'yrl', 'yue', 'ckb', 'bzs', 'tlh', 'akk', 'pt'])
  assert.ok(WORLD_LANGUAGES.some(l => l.code === code), `catálogo tem ${code}`);

// Busca por nome/código, sem acento; código exato primeiro.
assert.equal(searchLanguages('qu')[0].code, 'qu');
assert.ok(searchLanguages('guarani').some(l => l.code === 'gn'));
assert.ok(searchLanguages('cantones').some(l => l.code === 'yue'));
assert.ok(searchLanguages('CANTONÊS').some(l => l.code === 'yue'));
assert.ok(searchLanguages('mapudungun').some(l => l.code === 'arn'));
assert.equal(searchLanguages('').length, WORLD_LANGUAGES.length);
assert.equal(searchLanguages('lingua-que-nao-existe-zzz').length, 0);

// Todas/nenhuma é seleção sobre o catálogo inteiro (lógica da tela).
const selected = new Set(WORLD_LANGUAGES.map(l => l.code));
assert.equal(selected.size, 386);
selected.clear();
assert.equal(selected.size, 0);

// Campo livre: qualquer língua, inclusive indígena pouco conhecida;
// código entre parênteses vira âncora; existente não duplica.
const yanomami = freeLanguage('yanomami');
assert.equal(yanomami.free, true);
assert.equal(yanomami.code, 'yanomami');
const povoX = freeLanguage('língua do povo X (xyz)');
assert.deepEqual([povoX.code, povoX.free], ['xyz', true]);
assert.equal(freeLanguage('guarani').code, 'gn');
assert.equal(freeLanguage('gn').free, false);
assert.equal(freeLanguage('  '), null);
assert.match(promptLanguageName(povoX), /xyz/);
assert.equal(pdfFileName('Meu Livro RPG.pdf', { code: 'gn' }), 'meu-livro-rpg-gn.pdf');
assert.equal(pdfFileName('livro.pdf', povoX), 'livro-xyz.pdf');

// Estimativa: base do estimador existente; escola é faixa 0–teto e
// aumenta o total; preço desconhecido dito, nunca inventado.
const project = createProject({
  pages: ['# Knight\n\n' + 'The seasoned knight rolled a Wild Die. '.repeat(40),
          '## Village\n\n' + 'The bell rang twice at dawn. '.repeat(40)],
  pdfName: 'livro.pdf', glossary: [], pagesPerPart: 1
});
const base = estimateBookTranslation(project, { provider: 'groq', targetLanguage: '' });
assert.ok(base.tokens.total.max > base.tokens.total.min > 0);
assert.equal(base.costRange, null, 'preço desconhecido na tabela datada');
const school = schoolExtraEstimate({ parts: project.parts, provider: 'groq' });
assert.equal(school.tokens.total.min, 0, 'escola pode custar zero extra');
assert.ok(school.tokens.total.max > 0);
assert.deepEqual(school.calls, { min: 0, max: project.parts.length * 2 });
assert.equal(school.costRange, null);
const semEscola = languageEstimate(base, null);
const comEscola = languageEstimate(base, school);
assert.ok(comEscola.tokens.total.max > semEscola.tokens.total.max);
assert.equal(comEscola.tokens.total.min, semEscola.tokens.total.min, 'mínimo não finge gasto da escola');
const total2 = totalEstimate([semEscola, comEscola]);
assert.equal(total2.languages, 2);
assert.equal(total2.tokens.total.max, semEscola.tokens.total.max + comEscola.tokens.total.max);
assert.equal(total2.costRange, null);
assert.equal(totalEstimate([]).languages, 0);
// Com preço conhecido injetado, custo aparece em faixa datada.
const prices = { groq: { inputPer1M: 1, outputPer1M: 2, asOf: '2026-12-07' } };
const basePriced = estimateBookTranslation(project, { provider: 'groq', prices });
const schoolPriced = schoolExtraEstimate({ parts: project.parts, provider: 'groq', prices });
assert.ok(languageEstimate(basePriced, schoolPriced).costRange.max > basePriced.costRange.max);

// Gasto registrado por caracteres, mesma faixa do estimador.
const actual = actualFromChars({ inputChars: 4000, outputChars: 4000, calls: 3 });
assert.equal(actual.calls, 3);
assert.ok(actual.tokens.total.max > actual.tokens.total.min > 0);

// Fila sequencial simulada: falha isolada, ordem, progresso.
const items = ['gn', 'qu', 'xyz'].map(code => ({
  id: `id-${code}`, lang: { code, ptName: code }, school: code === 'qu',
  estimate: semEscola
}));
const progress = [];
const queue = await runMultiQueue(items, async item => {
  if (item.lang.code === 'qu') throw new Error('429 limite da IA');
  return { pdfBytes: new Uint8Array([37, 80, 68, 70]), actual };
}, { onProgress: e => progress.push(e.phase) });
assert.deepEqual(queue.done.map(d => d.item.lang.code), ['gn', 'xyz']);
assert.equal(queue.failed.length, 1);
assert.match(queue.failed[0].reason, /429/);
assert.ok(progress.includes('pronta') && progress.includes('falhou'));

// Parar: prontas ficam, resto é faltante com motivo; retomar pula
// as prontas (doneIds) e só traduz o que falta.
const ctrl = new AbortController();
let calls = 0;
const stopped = await runMultiQueue(items, async item => {
  calls++;
  if (item.lang.code === 'qu') ctrl.abort();
  return { pdfBytes: new Uint8Array([37, 80, 68, 70]), actual };
}, { signal: ctrl.signal });
assert.equal(stopped.stopped, true);
assert.ok(stopped.done.length >= 1);
assert.ok(stopped.failed.some(f => f.reason === 'parado pela pessoa'));
const resumed = await runMultiQueue(items, async () => ({ pdfBytes: new Uint8Array([37, 80, 68, 70]), actual }),
  { doneIds: new Set(['id-gn', 'id-qu']) });
assert.deepEqual(resumed.skipped.map(i => i.lang.code), ['gn', 'qu']);
assert.deepEqual(resumed.done.map(d => d.item.lang.code), ['xyz']);

// ZIP final: um PDF por língua pronta, nome com código, relatório
// com estimativa × gasto e faltante com motivo.
const rows = items.map(item => {
  const done = queue.done.find(d => d.item.id === item.id);
  const failed = queue.failed.find(f => f.item.id === item.id);
  return {
    lang: item.lang, school: item.school, estimate: item.estimate,
    status: done ? 'pronta' : 'faltante', reason: failed?.reason || '',
    file: done ? pdfFileName('livro.pdf', item.lang) : '',
    actual: done?.result.actual || null
  };
});
const report = multiReport({ bookName: 'livro.pdf', rows });
assert.match(report, /Estimativa antes:/);
assert.match(report, /Gasto registrado:/);
assert.match(report, /429 limite da IA/);
assert.match(report, /experimental/);
assert.match(report, /preço desconhecido/);
const { zipBytes, files } = buildMultiZip({ bookName: 'livro.pdf', done: queue.done, report });
assert.deepEqual(files, ['livro-gn.pdf', 'livro-xyz.pdf', 'relatorio-varias-linguas.md']);
assert.equal(new TextDecoder().decode(zipBytes.slice(0, 2)), 'PK');
assert.ok(new TextDecoder().decode(zipBytes).includes('relatorio-varias-linguas.md'));

// Timer/ETA: decorrido real, ETA só com amostra e em faixa.
assert.equal(formatElapsed(0), '00:00');
assert.equal(formatElapsed(61234), '01:01');
assert.equal(formatElapsed(3723000), '1:02:03');
assert.equal(estimateEta({ startedAt: 1000, now: 2000, doneUnits: 1, totalUnits: 10 }).etaMs, null, 'sem amostra, estimando');
const eta = estimateEta({ startedAt: 1000, now: 61000, doneUnits: 4, totalUnits: 10 });
assert.equal(eta.elapsedMs, 60000);
assert.ok(eta.etaMinMs < eta.etaMs < eta.etaMaxMs, 'ETA em faixa, sem precisão fingida');
assert.equal(multiLogLine(61000, 'gn: parte 1 pronta'), '[01:01] gn: parte 1 pronta');
assert.equal(pageTextFromTranslation('<!-- página 1 -->\nOi\n<!-- página 2 -->\nTchau', 2), 'Tchau');
assert.equal(pageTextFromTranslation('sem marcador', 1), '');

// UI: menu em Mais opções, sem botão novo competindo; escola por
// língua, todas/nenhuma, campo livre, terminal/timer/prévia, parar.
const app = fs.readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(app, /Traduzir em várias línguas — um ZIP com um PDF por língua/);
assert.match(app, /moreOptions\('Mais opções: prévia, estimativa, testar chave, só diagramar, tipo e exemplo',renderPdfTools\(\),renderMultiMenu\(\)/);
assert.match(app, /Todas as línguas/);
assert.match(app, /Escola em todas/);
assert.match(app, /Escola em nenhuma/);
assert.match(app, /Adicionar língua/);
assert.match(app, /Qualidade varia por língua e pela IA da sua chave/);
assert.match(app, /Sem livro, sem estimativa fingida/);
assert.match(app, /Falta sua chave de API no item 3/);
assert.match(app, /runMultiQueue/);
assert.match(app, /queueStore\.doneIds\('multilingue'\)/);
assert.match(app, /buildMultiZip/);
assert.match(app, /IA trabalhando ao vivo/);
assert.match(app, /Terminal local: logs reais/);
assert.match(app, /ETA total:/);
assert.match(app, /Fechar a prévia não para a tradução/);
assert.match(app, /Parar \(as prontas ficam e o ZIP parcial baixa\)/);
assert.ok(sw.includes("'multilingue'"), 'SW pré-cacheia o menu multilíngue offline');
assert.match(css, /\.multi-terminal\{[^}]*background:#0a0f0a/);
assert.match(css, /\.multi-total\{[^}]*position:sticky/);
// Revisão da Grok (08/12/2026): número do catálogo vem da fonte
// única, ZIP completo libera os PDFs da memória, ETA sem condição morta.
assert.match(app, /multi\.mod\?\.WORLD_LANGUAGES\?\.length \?\? 386/);
assert.doesNotMatch(app, /Catálogo com \$\{386\}/);
assert.match(app, /download\(zipName,zipBytes,'application\/zip'\);[\s\S]{0,400}multi\.donePdfs\.clear\(\);/);
assert.equal(estimateEta({ startedAt: 0, now: 60000, doneUnits: 4, totalUnits: 10 }).etaMs, null, 'sem início, estimando');
console.log(`multilingue ok — ${WORLD_LANGUAGES.length} línguas selecionáveis (37 do projeto no topo + mundo ISO 639), busca/livre/todas, estimativa/total/escola, fila parar/retomar, ZIP+relatório, timer/ETA/log/prévia`);
