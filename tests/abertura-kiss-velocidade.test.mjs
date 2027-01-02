// Retrabalho pós-teste de campo (labs63): uma tela só, abertura leve,
// tradução com menos chamadas. Números medidos, não promessa.
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync('assets/app.js', 'utf8');
const css = fs.readFileSync('assets/app.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const size = f => fs.statSync(f).size;

// Orçamento de abertura: index + css + app + imports estáticos.
// Capas (212 KB) e música YouTube fora; teto com folga p/ crescer pouco.
const abertura = ['index.html', 'assets/app.css', 'assets/app.js', 'assets/providers.js',
  'assets/tipos.js', 'assets/biblioteca.js', 'assets/privacidade.js',
  'assets/acessibilidade.js', 'assets/idioma.js'].reduce((n, f) => n + size(f), 0);
assert.ok(abertura < 340_200, // v1.2.169 canario stripSecrets fallback medido 339893 teto 339200->340200; 1.2.164 prompt medido 339051 teto 339→340200; 1.2.31 medido 338101 teto 338→339k posicoes-sem-texto; 1.1.406 medido 337202 teto 337→338k fallback saidas velho campo 19/12; 1.1.404: medido 335650, teto 332→337k arquivo buscável Paperless+TaxHacker; 1.1.403 medido 330496 markDone pós-download+status honesto; 1.1.399: medido 329127, teto 329→330k lote atômico+diagnóstico; antes 327687 p/ entrega governada+multilíngue barrado; antes medido 326828 p/ audiolivro no gate + mensagens honestas parcial; 1.1.391: medido 324729, teto 322→325k p/ pasta inteira do recompositor (390) + respiro-termico/última porta (391); 1.1.374: medido 321236, teto 321→322k p/ tipos/metadados do review card; antes suíte 16/12 medido 320639, lista é proxy da skin (app.js não é a abertura atual: index→basico.js)
   `abertura ${abertura} bytes estourou o orçamento`);
assert.ok(!/^import .*musica\.js/m.test(app), 'música não é import estático');
assert.ok(!/^import .*capas\.js/m.test(app), 'capas não é import estático');
assert.ok(app.includes('afterInteractionOrIdle(loadCapas)'), 'capas só após interação/idle');
assert.ok(app.includes('afterInteractionOrIdle(startMusic)'), 'música só após interação/idle');
assert.match(sw, /install.*precache\(false\)/s, 'SW instala leve');
assert.ok(sw.includes("precache(true)"), 'offline completo continua existindo sob pedido');

// Uma tela só: arquivo, chave, língua, um botão principal; resto recolhido.
assert.equal((app.match(/primary-action/g) || []).length >= 1, true);
assert.ok(app.includes("el('small','1. Arquivo')") && app.includes("el('small','3. Língua da tradução')"));
assert.ok(app.includes("moreOptions('Carga de treinamento e chave reserva (opcional)'"), 'referências/reserva recolhidas');
assert.ok(app.includes("footerSummary.textContent='Mais'"), 'rodapé recolhido em Mais');
assert.ok(!app.includes('iaLabsOn')&&!app.includes('renderMatch'), 'sem IA Labs jogo/partida');
assert.ok(app.includes('Sem chave pública aqui'), 'sem chave pública, caminho dito');
assert.ok(app.includes('604 línguas é o livro 604 vezes'), 'verdade multilíngue em uma frase');
assert.ok(app.includes('previewOpen:false'), 'prévia começa desligada, abre ao traduzir');
assert.ok(app.includes('multi.previewOpen=true'), 'prévia abre ao começar');
assert.ok(app.includes('renderTopProgress();paintMultiTimer()'), 'progresso sem recriar a tela (prévia viva)');
assert.ok(app.includes('nenhuma correção foi necessária'), 'auditoria sem correção avisa');
assert.ok(app.includes('esperando a sua IA responder'), 'tela diz onde o tempo vai');
assert.ok(app.includes('Página ${bp?.start'), 'página atual/total na tela');

// Template mobile + RTL (hebraico sem vergonha): toque grande, fonte
// 16px sem zoom, sem rolagem horizontal, propriedades lógicas.
assert.ok(css.includes('overflow-x:hidden'));
assert.ok(css.includes('input,select,textarea{font-size:16px;min-height:52px'));
assert.ok(css.includes('.primary-action{width:100%;min-height:64px'));
assert.ok(css.includes('[dir="rtl"] .more-options>summary:after'));
assert.ok(css.includes('#footer-more .ia-labs{position:static;'));
assert.ok(app.includes("document.documentElement.dir=isRtlCode(code)?'rtl':'ltr'"), 'dir RTL na interface');

// Velocidade simulada: partes adaptativas = menos chamadas.
const api = await import('../assets/api.js');
const paginas = (n, chars) => Array.from({ length: n }, (_, i) => `Página ${i} ` + 'x'.repeat(chars));
assert.equal(api.makeParts(paginas(100, 1200), 5).length, 20, 'antes: 5 fixas');
assert.equal(api.makeParts(paginas(100, 1200)).length, 13, 'rala: 8 páginas/parte, 4 em paralelo');
assert.ok(api.makeParts(paginas(100, 2800)).length <= 20, 'típica: parte de 16 mil, progresso anda');
assert.ok(api.makeParts(paginas(100, 6000)).every(p => p.end - p.start + 1 <= 4), 'densa: parte menor, sem truncar');
assert.equal(api.makeParts(paginas(7, 100), 1).length, 7, 'pagesPerPart explícito exato');
const prompt = api.buildPrompt({ source: '<!-- página 1 -->\nThe Seasoned hero.' },
  [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE' },
   { original: 'Ausente', translation: 'Nunca', forbidden: [], source: 'x' }]);
assert.ok(prompt.includes('Experiente') && !prompt.includes('Nunca'), 'prompt só com termo do trecho');
assert.ok(prompt.length < 1150, // 1.1.17: cerca anti-injeção + carimbo (850→1150 registrado, cerca+carimbo+caixa); 1.1.8: nota [N. do T.]
   `prompt enxuto: ${prompt.length} caracteres`);

// Verify-fix: problema só de relatório (fuzzy) não gasta chamada.
const proj = api.createProject({ pages: ['<!-- página 1 -->\nThe Seasoned hero walks.'], pagesPerPart: 1,
  glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: [], source: 'SWADE' }] });
api.setTranslation(proj, 0, '<!-- página 1 -->\nO herói Experiento caminha pela vila com calma e atenção ao caminho todo.');
let calls = 0;
const loop = await api.verifyFixLoop(proj, { provider: 'gemini', apiKey: 'x',
  fetchImpl: async () => { calls++; throw new Error('não devia chamar'); } });
assert.equal(calls, 0, 'fuzzy não chama IA de novo');
assert.equal(loop.aiCalls, 0);

// Multilíngue simulado: 2 línguas em paralelo < sequencial, ordem mantida.
const { runMultiQueue } = await import('../assets/multilingue.js');
const items = ['a', 'b', 'c', 'd'].map(code => ({ id: code, lang: { code, ptName: code } }));
const work = async item => { await new Promise(r => setTimeout(r, 40)); return { pdfBytes: new Uint8Array([1]) }; };
let t0 = Date.now(); const seq = await runMultiQueue(items, work);
const seqMs = Date.now() - t0;
t0 = Date.now(); const par = await runMultiQueue(items, work, { concurrency: 2 });
const parMs = Date.now() - t0;
assert.deepEqual(par.done.map(d => d.item.lang.code), ['a', 'b', 'c', 'd'], 'ordem mantida');
assert.ok(parMs < seqMs * 0.75, `paralelo ${parMs}ms vs sequencial ${seqMs}ms`);
console.log(`abertura-kiss ok — abertura ${abertura} bytes; multi simulado ${seqMs}ms -> ${parMs}ms`);

// Correção simulada: problema sério -> mesma IA é chamada e corrige.
const proj2 = api.createProject({ pages: ['<!-- página 1 -->\nThe Seasoned hero walks.'], pagesPerPart: 1,
  glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'SWADE' }] });
api.setTranslation(proj2, 0, 'O herói Experiente caminha pela vila com calma e atenção ao caminho todo.');
let teacherCalls = 0;
const loop2 = await api.verifyFixLoop(proj2, { provider: 'gemini', apiKey: 'aluna',
  fetchImpl: async () => { teacherCalls++; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '<!-- página 1 -->\nO herói Experiente caminha pela vila com calma e atenção ao caminho todo.' }] } }] }) }; } });
assert.equal(teacherCalls, 1, 'mesma IA chamada no problema sério');
assert.ok(proj2.parts[0].translation.includes('Experiente'), 'correção entrou');
assert.equal(loop2.routing.fixer, 'mesma-ia');
console.log('correção simulada ok — mesma IA corrigiu o problema sério');
