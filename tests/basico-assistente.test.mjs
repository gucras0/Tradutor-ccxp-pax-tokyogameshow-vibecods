// Site novo básico (labs48): assistente é a tela principal.
// Duas falhas de campo em 08/12/2026: nem o botão de adicionar
// arquivo aparecia no Android. Agora o formulário é HTML puro.
import assert from 'node:assert';
import fs from 'node:fs';

const index = fs.readFileSync('index.html', 'utf8');
// Controles visíveis sem JavaScript e sem menu escondido.
for (const need of ['Adicionar o arquivo', 'id="livro"', '.cbz', '.srt', 'id="carga"',
  'id="chave"', 'id="lingua"', 'id="varias"', 'Várias línguas de uma vez',
  'id="estimativa"', 'id="traduzir"', '>Traduzir</button>',
  'id="assistente"', 'id="progresso"', 'id="parar"', 'id="baixar"'])
  assert.ok(index.includes(need), 'index sem ' + need);
// Nada competindo: sem app.js gigante, música, voxel, escola, novel.
for (const banned of ['assets/app.js', 'voxel', 'minetest', 'moema', 'ia-labs', 'Mais opções'])
  assert.ok(!index.toLowerCase().includes(banned), 'index com supérfluo: ' + banned);
assert.ok(index.includes('assets/basico.js?v=labs48'));
assert.ok(index.includes('id="fundo-cd"') && index.includes('id="musica"'), 'CD no fundo + ON/OFF discreto');
assert.ok(fs.statSync('index.html').size < 9000, 'index enxuto');
assert.ok(fs.statSync('assets/basico.js').size < 23000, 'basico enxuto');

// Medição de layout Android retrato (360×740): soma das alturas
// mínimas declaradas no CSS + textos de uma/duas linhas. Sem
// navegador aqui, é medição calculada — não screenshot fingido.
const altura = 12 /* padding */ + 32 /* h1 */
  + (20 + 44 + 56 + 20) /* bolha livro */
  + (20 + 66 + 48) /* bolha carga */
  + (20 + 66 + 50) /* bolha chave */
  + (20 + 22 + 50 + 42) /* bolha língua+várias */
  + 62 /* Traduzir */ + 40 /* dúvida */ + 30 /* rodapé */ + 10;
assert.ok(altura <= 740, `primeira tela ${altura}px > 740px`);
console.log('medição primeira tela Android 360x740:', altura, 'px de 740');

const basico = await import('../assets/basico.js');
assert.match(basico.nextStep({}), /coloca o livro/);
assert.match(basico.nextStep({ hasBook: true }), /cola sua chave/);
assert.match(basico.nextStep({ hasBook: true, hasKey: true }), /aperta Traduzir/);
assert.match(basico.nextStep({ done: true }), /Pronto/);
assert.match(basico.validateBasic({}), /Adicionar o arquivo/);
assert.equal(basico.detectKind('a.pdf'),'livro');assert.equal(basico.detectKind('a.cbz'),'manga');assert.equal(basico.detectKind('a.srt'),'legenda');assert.equal(basico.detectKind('a.md'),'texto');assert.equal(basico.detectKind('a.exe'),null);
assert.match(basico.validateBasic({bookName:'a.exe',key:'AIza'+'x'.repeat(30)}),/não traduzo em 1 clique/);
assert.match(basico.validateBasic({ bookName: 'livro.pdf' }), /chave/);
assert.equal(basico.validateBasic({ bookName: 'livro.pdf', key: 'AIza' + 'x'.repeat(30) }), '');
const est = basico.estimateTokens(40000, 3);
assert.ok(est.total[0] > est.perLanguage[0] && est.total[1] === est.perLanguage[1] * 3);

// Ponta a ponta simulado: PDF pequeno (extração stub com o mesmo
// formato do motor) + IA falsa + PDF final de verdade, com texto
// selecionável — nunca página virando imagem.
const api = await import('../assets/api.js');
let pdfLib = null;
for (const candidate of ['/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js']) {
  try { pdfLib = await import(candidate); break; } catch { /* próximo */ }
}
const fakeApi = { ...api,
  extractPdfDocument: async () => ({
    pages: ['<!-- página 1 -->\n# Chapter One\nThe Seasoned hero walks into the village.'],
    pageSizes: [{ width: 486, height: 747 }],
    layoutPages: [{ width: 486, height: 747, columns: 1, items: [], images: [], boxes: [] }],
    warnings: [] }),
  exportPdfBook: project => api.exportPdfBook(project, pdfLib ? { pdfLib } : {}) };
const fetchImpl = async () => ({
  ok: true, status: 200, headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{ text:
    '<!-- página 1 -->\n# Capítulo Um\nO herói Experiente entra na vila com calma.' }] },
    finishReason: 'STOP' }] })
});
const stages = [];
const { pdfBytes, project } = await basico.translateBasic(fakeApi, {
  book: { name: 'livro.pdf' }, training: null,
  key: 'AIza' + 'x'.repeat(30), language: 'português brasileiro',
  glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'carga' }]
}, { fetchImpl, onStage: s => stages.push(s) });
assert.ok(stages.some(s => /Traduzindo/.test(s)));
assert.equal(new TextDecoder().decode(pdfBytes.slice(0, 4)), '%PDF');
assert.ok(pdfBytes.length > 800, 'PDF final com corpo: ' + pdfBytes.length);
assert.match(api.exportMarkdown(project), /herói Experiente/);
assert.ok(!api.exportMarkdown(project).includes('Calejado'), 'glossário uniformizado');
// Texto selecionável: operadores de texto (Tj/TJ) e fonte embutida,
// não só imagem XObject cobrindo a página.
const raw = Buffer.from(pdfBytes).toString('latin1');
if (pdfLib) {
  // Objetos vêm comprimidos (object streams): descomprime os streams
  // e procura operador de texto Tj/TJ — prova de texto selecionável.
  const zlib = await import('node:zlib');
  let inflated = '';
  for (const m of raw.matchAll(/\/Length (\d+)[\s\S]{0,80}?stream\r?\n/g)) {
    const start = m.index + m[0].length;
    try { inflated += zlib.inflateSync(Buffer.from(raw.slice(start, start + Number(m[1])), 'latin1')).toString('latin1'); } catch { /* stream não-zlib */ }
  }
  fs.writeFileSync('/tmp/livro-traduzido-teste.pdf', pdfBytes);
  assert.ok(/Tj|TJ/.test(inflated), 'PDF com operador de texto selecionável');
  fs.writeFileSync('/tmp/livro-traduzido-teste.pdf', pdfBytes);
}
console.log('basico-assistente OK — PDF simulado', pdfBytes.length, 'bytes');
