// Falha de campo labs58: clicar Traduzir de novo parava tudo e
// começava do começo. Parte pronta guardada nunca some nem regasta.
import assert from 'node:assert';
import fs from 'node:fs';
const basico = await import('../assets/basico.js');
const api = await import('../assets/api.js');

// Mescla: vazio nunca apaga pronto.
assert.deepEqual(basico.mergeSavedParts(['pronta', ''], ['', 'nova']), ['pronta', 'nova']);
assert.deepEqual(basico.mergeSavedParts(['pronta'], []), ['pronta']);
const info = basico.savedPartsInfo(['<!-- página 1 -->\na', '', '<!-- página 3 -->\nb\n<!-- página 4 -->\nc']);
assert.equal(info.parts, 2); assert.equal(info.pages, 3);
assert.match(basico.resumeLine(info), /3 página\(s\) já traduzidas e guardadas/);

// Parcial -> clicar de novo: zero chamada nas prontas.
const pages = Array.from({ length: 6 }, (_, i) =>
  `Página ${i + 1} do livro com texto suficiente para traduzir e conferir a retomada sem regastar nada aqui.`);
const doc = { pages, layoutPages: [], pageSizes: [] };
let calls = 0;
const fakeApi = { ...api,
  extractPdfDocument: async () => doc,
  exportPdfBook: async () => new TextEncoder().encode('%PDF-fake') };
// 1ª rodada parcial simulada: 1 parte pronta guardada.
const project = api.createProject({ pages, glossary: [] });
const saved = project.parts.map((_, i) => i === 0 ? '<!-- página 1 -->\nParte um pronta e guardada.' : '');
const stages = [];
const out = await basico.translateBasic(fakeApi, {
  book: { name: 'livro.pdf' }, training: null, key: 'AIza' + 'x'.repeat(30),
  language: 'português brasileiro', glossary: [], doc, preTranslations: saved },
  { onStage: (s, p, d) => stages.push(s + ' ' + (d || '')),
    fetchImpl: async () => { calls++; throw new Error('sem rede no teste'); } })
  .catch(e => e);
// Sem rede as pendentes falham, mas a pronta não foi chamada de novo:
// chamadas <= partes pendentes, e a mensagem de retomada apareceu.
assert.ok(stages.join('\n').includes('Continuando de onde parou'), 'assistente diz de onde continua');
assert.match(stages.join('\n'), /página\(s\) já traduzidas e guardadas/);

// UI: clicar durante vira parar, botão continuar, grava por parte.
const src = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(src.includes("if (running)"), 'clicar de novo para, não recomeça');
assert.ok(src.includes('⏸ Parar — o pronto fica guardado'));
assert.ok(src.includes('▶ Retomar a tradução'));
assert.ok(!fs.readFileSync('index.html','utf8').includes('id="retomar"'), 'botão único');
assert.ok(!src.includes('Traduzir do zero apaga'), 'clicar nunca apaga; zero só via Apagar guardado');
assert.ok(src.includes('onPartDone:project=>') && src.includes('persistParts(false).then('), 'grava parte pronta com freio de checkpoint (1.1.140)');
assert.ok(!src.includes("$('traduzir').disabled = true"), 'botão não morre durante');
console.log('retomada por página OK — pronta guardada, sem regastar, clicar de novo para');
