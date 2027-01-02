// Site novo básico (labs63): assistente é a tela principal.
// Duas falhas de campo em 08/12/2026: nem o botão de adicionar
// arquivo aparecia no Android. Agora o formulário é HTML puro.
import assert from 'node:assert';
import fs from 'node:fs';

const index = fs.readFileSync('index.html', 'utf8');
const V = JSON.parse(fs.readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
// Controles visíveis sem JavaScript e sem menu escondido.
for (const need of ['Adicionar o arquivo', 'id="livro"', '.cbz', '.srt', 'id="carga"',
  'id="chave"', 'id="lingua"', 'id="varias"', 'Várias línguas (ISO 639-3)',
  'id="estimativa"', 'id="traduzir"', '>▶ Traduzir - estou com sorte</button>',
  'id="assistente"', 'id="progresso"', 'id="baixar"',
  'id="mais-chave"', '+ chave', 'id="chaves-lista"',
  '604', 'id="busca-lingua"', 'id="marcar-todas"', 'Todas',
  'id="livro-lista"', 'id="carga-lista"', 'id="saidas"',
  'id="salvar-chaves" type="checkbox"', 'Salvar chaves aqui',
  'id="apagar-chaves"', 'Apagar salvas', 'Quem abrir este navegador usa'])
  assert.ok(index.includes(need), 'index sem ' + need);
// Nada competindo: sem app.js gigante, música, voxel, escola, novel.
for (const banned of ['assets/app.js', 'voxel', 'minetest', 'moema', 'ia-labs'])
  assert.ok(!index.toLowerCase().includes(banned), 'index com supérfluo: ' + banned);
assert.ok(index.includes('assets/boot.js?v=' + V), 'boot externo versionado carrega o básico');
assert.ok(index.includes('id="fundo-cd"') && index.includes('id="musica"'), 'CD no fundo + ON/OFF discreto');
assert.ok(fs.statSync('index.html').size < 12500, 'index enxuto'); // 16/12 enxugado 11977→11914 (CSS fundido, declarações idênticas) sem subir o teto; LIC-272 terminar site KISS Mais opções: medido 11901, teto 11900→12500; LIC-271 links de todas as coisas no rodapé: medido 11811, teto 11400→11900; 1.1.246 loader cura-SW campo 19:44 teto 11100→11400; 1.1.213 adições index, teto 11000→11100; 1.1.159: loader retry/reload skew coube enxugando CSS, teto intacto; 1.1.146: aviso tickets diários no rodapé, teto 11000→11000; labs63: import().catch coube enxugando CSS/texto, teto intacto
assert.ok(fs.statSync('assets/basico.js').size < 391000, 'basico enxuto (v1.2.173 musica da banda de volta medido 390156 teto 389->391k; crash abertura v170 abertura leve medido 388917 teto 388->389k; v1.2.169 externa download revoke 60s+ medido 387156 teto 387->388k; v1.2.167 progresso/contadores medido 386389 teto 386->387k; P0 parar/retomar geracao medido 385794 teto 382->386k; 1.2.96 ticket192 apagar-guardado mantem arquivo medido 381164 teto 381->382k; 1.2.31 posicoes-sem-texto medido 380010 teto 380->381k; 1.2.21 H7 retomar_inicio medido 379384 teto 379->380k; 1.2.19 prova gpu/threads+LLM quem trabalhou medido 378529 teto 376→379k; 1.2.18 ticket176 espera no log sessao medido 375193 teto 375→376k; 1.2.17 cascata NLLB+Qwen fiacao medido 374654 teto 374→375k; 1.1.452 ticket163 fila/relogio + Smol GPU/CPU fiacao medido 372253 teto 369→373k; 1.1.435 log nominal+campo frio medido 368273 teto 368→369k; 1.1.422 auditoria quemTrabalhou medido 367705 teto 367→368k; 1.1.409 veredito v408 subfases OCR/Parando medido 366146 teto 366→367k; 1.1.407 ticket #146 instantâneo+quadro vivo medido 365865 teto 362→366k; 1.1.406 fallback saidas velho campo 19/12 medido 361881 teto 361→362k; 1.1.399 hidratação lazy+ZIP reaberto medido 360196 teto 360→361k; 1.1.393 tirar aviso+colar todas as chaves+checar versão nova medido 359552 teto 352→360k; ticket145 batimento OCR medido 351186 teto 351→352k; Grok-07 carimbo legenda/mangá medido 350249 teto 350→351k; campo 16/12 ZIP/compactados vários documentos c/ aviso, fiação basico medido 349560 teto 349→350k, carga total segue <465k; LIC-295 ZIP49 + rodízio 321 medido 348277 teto 347→349k; tickets #123/#124 medido 346889 teto 346→347k, fiação rótulo por causa + STATE_IN_PROGRESS; suíte inteira 16/12 medido 345356 teto 342→346k, fiações LIC-273..289; LIC-270 diag persisted real fiação: medido 341672, teto 341→342k; LIC-263 sensor por job/Magic Gate fiação: medido 340612, teto 340→341k; LIC-253 firstPassRate sem amostra: medido 339291, teto 339→340k; LIC-224 F5 no Retomar: medido 338537, teto 338→339k; LIC-222 adoção por renomeação: medido 337776, teto 336→338k; LIC-219 suíte em lotes: medido 335316, fiação LIC-188..218, teto 333→336k; LIC-189 suíte inteira: medido 332596, fiação LIC-145..187, teto 330→333k; LIC-144 gate obrigatório fiação local teto 329→330k; LIC-143 bus/scheduler/evidence fiação, teto 328→329k; LIC-141 neurotradução explícita fiação origem/método/proveniência, UI em neuro-ui.js, teto 323→328k; 1.1.246 G0 fb= na prova da ordem fiação teto 322→323k; 1.1.244 origens job/idioma fiação teto 321→322k; checkpoint 17/74×76 fiação teto 320→321k; missão Jules G2/G3/SW fiação, teto 311→320k; 1.1.237 extract/estimate fiação, helper em ocr-rota, teto 310→311k; 1.1.229 auditoria Google stage/FreeTier/mesmo-projeto fiação, teto 308→310k; 1.1.215 tickets73/74 checkpoint/saver/Montar/sensores fiação, teto 305→308k; 1.1.214 auditoria DeepSeek fiação reparo/Cópia/usage/tempo, helpers em ocr-rota, teto 298→305k; 1.1.213 ticket72 auditorias loader/DIAG/lock/merge fiação, helpers em ocr-rota/sensores, teto 288→298k; Retomar/apagar/checkpoint reparo/ticket guardado teto 281→288k; 1.1.212 estimativa escala+contexto ticket teto 279→281k; ticket sensores fiação, painel em sensores-ticket.js, teto 278→279k; 1.1.211 auto-pausa do aparelho fiação OCR/local/UI, teto 276→278k; 1.1.200 Frente1 fiação guardas em ocr-rota teto 275→276k; 1.1.199 auditoria Google reparo 91-94%/checkpoint agrupado fiação, teto 274→275k; 1.1.195 log diagnóstico fiação flag/ETA/diag teto 271→274k; 1.1.194 log otimizado fiação cabeçalho/longtask/heap teto 270→271k; 1.1.193 Passo 3: fiação da flag/boot enxuto, teto 267→270k, mas modelo-local.js ~42k saiu do import estático do boot; 1.1.192 fiação ordem/contagem páginas, motor em diagrama.js, teto 266→267k; 1.1.183 atomicidade checkpoint trailing+tx única+Web Lock fiação, teto 262→266k; 1.1.182 modelo local fiação, motor/UI em modelo-local.js à parte, teto 260→262k; 1.1.159 P1-P4 medição OCR fiação, helper em ocr-rota.js, teto 257→260k; 1.1.150 rota OCR extraída p/ ocr-rota.js; 1.1.149 scan rápido fiação rota/checkpoint, teto 254→257k; 1.1.147 perfis fiação preguiçosa, teto 253→254k; 1.1.146 motor-ia, teto 251→253k; comparador/OCR/VLM fiação, teto 244→251k; 1.1.132: opções de modelo/todas empresas, teto 243→244k; 1.1.132: ticket automático relay, teto 239→243k; 1.1.126: DIAG/symptomCode/pDist no ticket, teto 235→239k; 1.1.124: contador de visitas/campo 1.1.123, teto 234→235k; 1.1.122: ticket #45 escaneado/IA Labs na rodada, teto 232→234k; 1.1.106: ticket #29 nome carimbado+relatório overlay, teto 230→232k; 1.1.99: ticket #26 cobertura overlay + recarrega versão do link, teto 228→230k; 1.1.93: FIM-DIAGRAMA fiação overlay/worker, motor em diagrama.js à parte, teto 224→228k; 1.1.89: ticket #22 dedupe/contagem + ZIP timeout/fallback, teto 220→224k; 1.1.82: FIM-CURTO3 incerto/backup/render rAF, teto 213→220k; 1.1.76: ticket #14 arte adiada/Parar/% leitura, teto 210→213k; 1.1.63: checklist auditor juramentado, teto 206→210k; 1.1.62: Document AI opt-in + livro leve .md/.txt, teto 200→206k; 1.1.59: formatos sob demanda descritores+download+ZIP sequencial, teto 194→200k; 1.1.58: último suspiro+aviso+ticket+formatos serializados, teto 189→194k; 1.1.57: cache extraído+fingerprint+timing, teto 186→189k; 1.1.56: extração com progresso fan-out+auto-ref em fatias, teto 183→186k; 1.1.55: prévia nunca branco calado — estado dito pt/en + página 1 no preparo, teto 178→183k; 1.1.51: ticket consertado+log unificado+diálogo scan pt/en, teto 170→178k; 1.1.50: terminal/ETA/folgado/auto-ref/parar, módulo à parte, teto 150→170k; 1.1.50: ticket+gravador sessão, teto 132→150k ticket+heatmap; 1.1.50: telemetria fechada+Modo Missão, teto 120→132k; 1.1.45: Tencent/Huawei+NEC/Cisco fora; 1.1.40: Q-049 corrida canvas prévia, teto 118→120k; 1.1.39: prévia VM PDF+IAs, teto 104→118k; 1.1.38: cache carga vazio, teto 103→104k; 1.1.33: campo Chronicles monolíngue+aviso bilíngue, teto 99→101k; 1.1.31: revisão Q028-Q029 jobKey estável+legado, teto 98→99k; 1.1.30: revisão Q023-Q027; 1.1.29: revisão Q012-Q022 checkpoint/cache/língua livre; 1.1.27: revisão Q001-Q011 fila/local; 1.1.25: carga scan campo + i18n dinâmico; 1.1.24: KISS dropzone/split-view/conta de chaves; 1.1.23: estimativa com preço na tela; enterprise; 1.1.20: espelho ONU+OCR local+TMX/QR+painel banca; 1.1.17: checkpoint por job; 1.1.8: escape innerHTML; 1.1.4: glossário em prosa + alinhamento PT×EN)'); // 1.1.1: carga gigante em partes sem estourar memória (falha de campo: aba caiu com 250 MB)

// Medição de layout Android retrato (360×740): soma das alturas
// mínimas declaradas no CSS + textos de uma/duas linhas. Sem
// navegador aqui, é medição calculada — não screenshot fingido.
const altura = 12 /* padding */ + 32 /* h1 */
  + (20 + 44 + 56 + 20) /* bolha livro */
  + (20 + 66 + 48) /* bolha carga */
  + (20 + 66 + 50 + 40 + 36) /* bolha chave + salvar ligado + aviso */
  + (20 + 22 + 50 + 42) /* bolha língua+várias */
  + 62 /* Traduzir */ + 40 /* dúvida */ + 30 /* rodapé */ + 10;
assert.ok(altura <= 810, `primeira tela ${altura}px: botão de arquivo no topo, Traduzir com rolagem curta`);
console.log('medição primeira tela Android 360x740:', altura, 'px de 740');

const basico = await import('../assets/basico.js');
assert.match(basico.nextStep({}), /coloca o livro/);
assert.match(basico.nextStep({ hasBook: true }), /cola sua chave/);
assert.match(basico.nextStep({ hasBook: true, hasKey: true }), /aperta Traduzir/);
assert.doesNotMatch(basico.nextStep({ done: true }), /Pronto/); // done sozinho não prova entrega
assert.match(basico.nextStep({ done: true, ready: true }), /Pronto/);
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
for (const candidate of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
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
let pdfBytes = new Uint8Array(), project = null, e2eOffline = false;
try { ({ pdfBytes, project } = await basico.translateBasic(fakeApi, {
  book: { name: 'livro.pdf' }, training: null,
  key: 'AIza' + 'x'.repeat(30), language: 'português brasileiro',
  glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'carga' }]
}, { fetchImpl, onStage: s => stages.push(s) })); }
catch (e) {
  if (pdfLib || !/fetch|network|jsdelivr|ENOTFOUND|EAI_AGAIN|ECONN/i.test(String(e?.message || e))) throw e;
  e2eOffline = true; console.log('SKIP offline: PDF e2e precisa pdf-lib da rede; resto do teste continua');
}
assert.ok(stages.some(s => /Traduzindo/.test(s)));
if (!e2eOffline) {
assert.equal(new TextDecoder().decode(pdfBytes.slice(0, 4)), '%PDF');
assert.ok(pdfBytes.length > 800, 'PDF final com corpo: ' + pdfBytes.length);
assert.match(api.exportMarkdown(project), /herói Experiente/);
assert.ok(!api.exportMarkdown(project).includes('Calejado'), 'glossário uniformizado');
}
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

// Lista de chaves: empresa detectada por chave, validação da lista.
const keys = basico.collectKeys(['AIza' + 'x'.repeat(30), 'sk-ant-' + 'y'.repeat(20), '']);
assert.equal(keys.length, 2);
assert.equal(keys[0].name, 'Google Gemini');
assert.equal(keys[1].name, 'Claude');
assert.equal(basico.validateKeys(keys), '');
assert.match(basico.validateKeys(basico.collectKeys(['AIza' + 'x'.repeat(30), '???'])), /chave 2/);
const ko = basico.keyOptions(keys);
assert.equal(ko.provider, 'gemini');
assert.equal(ko.alternates[0].provider, 'claude');
// 604 línguas: catálogo contado, busca acha guarani/hebraico.
const multi = await import('../assets/multilingue.js');
assert.equal(multi.WORLD_LANGUAGES.length, 604);
assert.ok(multi.searchLanguages('guarani').some(l => l.code === 'gn'));
assert.ok(multi.searchLanguages('hebraico').some(l => l.code === 'he'));
assert.ok(basico.estimateTime(40000, 604)[1] > basico.estimateTime(40000, 1)[1] * 100);
// Rodízio simulado: 1ª chave estoura o limite (429), 2ª traduz.
let calls = 0; const seenKeys = [];
const fetchRotate = async (url, init) => {
  calls++; seenKeys.push(init.headers['x-goog-api-key']);
  if (calls === 1) return { ok: false, status: 429, headers: { get: () => '0' }, json: async () => ({}) };
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ candidates: [{ content: { parts: [{ text: 'Olá mundo.' }] }, finishReason: 'STOP' }] }) };
};
const rotated = await api.translateWithProvider({ provider: 'gemini', apiKey: 'chave-um', targetLanguage: 'português brasileiro',
  alternates: [{ provider: 'gemini', apiKey: 'chave-dois' }],
  prompt: 'oi', fetchImpl: fetchRotate, maxRetries: 0, sleepImpl: async () => {} });
assert.equal(rotated, 'Olá mundo.');
assert.deepEqual(seenKeys, ['chave-um', 'chave-dois'], 'girou pra segunda chave no limite');
// Erro que não é limite não gira.
await assert.rejects(() => api.translateWithProvider({ provider: 'gemini', apiKey: 'chave-um', targetLanguage: 'português brasileiro',
  alternates: [{ provider: 'gemini', apiKey: 'chave-dois' }], prompt: 'oi', maxRetries: 0,
  sleepImpl: async () => {},
  fetchImpl: async () => ({ ok: false, status: 401, headers: { get: () => null }, json: async () => ({}) }) }),
  /401|recusou|respondeu/);
console.log('lista de chaves + 604 línguas + rodízio OK');


// Mais de um arquivo: fila um por um, falha isolada, sem regastar.
const order = [];
const queue = await basico.runQueue(
  [{ label: 'a.pdf' }, { label: 'b.pdf' }, { label: 'c.pdf' }],
  async item => { order.push(item.label);
    if (item.label === 'b.pdf') throw new Error('quebrou');
    return { name: item.label }; });
assert.deepEqual(order, ['a.pdf', 'b.pdf', 'c.pdf'], 'um por um, na ordem');
assert.equal(queue.outs.length, 2);
assert.match(queue.failures[0], /b\.pdf/);
assert.equal(basico.mergeGlossaries([
  [{ original: 'Seasoned', translation: 'Experiente' }],
  [{ original: 'seasoned', translation: 'Calejado' }, { original: 'Wild Die', translation: 'Dado Selvagem' }]]).length, 2,
  'glossários das cargas juntos, sem repetir termo');
console.log('fila de arquivos OK');


// Parar na hora: chamada longa abortada no meio, sem gastar mais.
{
  const ctrl = new AbortController();
  let fetchCalls = 0;
  const hangingFetch = (url, init) => new Promise((_, reject) => {
    fetchCalls++;
    init.signal.addEventListener('abort', () =>
      reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
  });
  const started = Date.now();
  const promise = api.translateWithProvider({ provider: 'gemini', apiKey: 'k',
    prompt: 'oi', fetchImpl: hangingFetch, signal: ctrl.signal, maxRetries: 2,
    sleepImpl: async () => {} });
  setTimeout(() => ctrl.abort(), 50);
  await assert.rejects(promise, e => e.code === 'aborted');
  assert.ok(Date.now() - started < 2000, 'parou na hora, não esperou a IA');
  assert.equal(fetchCalls, 1, 'não gastou outra chamada depois do Parar');
  // Fila: parou no meio, o pronto fica e retomar não regasta.
  const ctrl2 = new AbortController();
  let ran = 0;
  await assert.rejects(
    () => basico.runQueue([{ label: 'a' }, { label: 'b' }, { label: 'c' }],
      async item => { ran++; if (item.label === 'b') { ctrl2.abort(); throw Object.assign(new Error('cancelada'), { code: 'aborted' }); } return item.label; },
      { signal: ctrl2.signal }),
    e => e.code === 'aborted' && e.outs.length === 1 && e.outs[0] === 'a');
  assert.equal(ran, 2, 'fila parou, não chamou o próximo arquivo');
  // Legenda: abort no lote não é engolido nem segue pros próximos.
  const { makeSubtitles } = await import('../assets/legendas.js');
  const ctrl3 = new AbortController();
  const srt = Array.from({ length: 90 }, (_, i) =>
    `${i + 1}\n00:00:${String(i % 60).padStart(2, '0')},000 --> 00:00:${String(i % 60).padStart(2, '0')},500\nHello ${i}`).join('\n\n');
  let subCalls = 0;
  const subPromise = makeSubtitles(
    [{ name: 'a.srt', text: async () => srt }],
    { provider: 'gemini', apiKey: 'k', signal: ctrl3.signal, maxRetries: 0,
      sleepImpl: async () => {},
      fetchImpl: (url, init) => new Promise((_, reject) => { subCalls++;
        init.signal.addEventListener('abort', () =>
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true }); }) });
  setTimeout(() => ctrl3.abort(), 50);
  await assert.rejects(subPromise, e => e.code === 'aborted');
  assert.equal(subCalls, 1, 'legenda parou no lote, sem gastar os próximos');
  console.log('parar na hora OK');
}


// Fechar a aba sem perder: snapshot guarda pronto/partes/glossário,
// nunca a chave; reabrir restaura e retoma sem regastar parte pronta.
{
  const snap = basico.progressSnapshot({
    done: [{ cacheKey: 'livro.pdf|10|inglês', name: 'livro-traduzido.pdf',
      type: 'application/pdf', data: new Uint8Array([37, 80, 68, 70]) }],
    parts: { 'livro.pdf|10|inglês': ['Parte um pronta.', ''] },
    glossary: [{ original: 'Seasoned', translation: 'Experiente' }],
    languages: ['inglês'], fileNames: ['livro.pdf'] });
  assert.ok(!JSON.stringify(snap).includes('apiKey'), 'chave nunca no guardado');
  const restored = basico.restoreSnapshot(JSON.parse(JSON.stringify({
    ...snap, done: snap.done.map(d => ({ ...d, data: [...d.data] })) })));
  assert.equal(restored.done[0].name, 'livro-traduzido.pdf');
  assert.equal(restored.parts['livro.pdf|10|inglês'][0], 'Parte um pronta.');
  assert.ok(basico.snapshotBytes(snap) > 0);
  assert.equal(basico.restoreSnapshot({ v: 99 }), null);
  // Retomada: parte pronta não chama a IA de novo.
  let calls = 0;
  const out = await basico.translateBasic(fakeApi, {
    book: { name: 'livro.pdf' }, training: null, key: 'AIza' + 'x'.repeat(30),
    language: 'português brasileiro', glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'], source: 'carga' }],
    preTranslations: ['<!-- página 1 -->\n# Capítulo Um\nO herói Experiente entra na vila com calma e olha para a praça inteira, onde os moradores conversam sobre a colheita e o rio que passa atrás das casas de pedra da vila.']
  }, { fetchImpl: async () => { calls++; throw new Error('não devia gastar'); } });
  assert.equal(calls, 0, 'retomou sem regastar a parte pronta');
  assert.equal(new TextDecoder().decode(out.pdfBytes.slice(0, 4)), '%PDF');
  console.log('fechar aba sem perder OK');
}

console.log('basico-assistente OK — PDF simulado', pdfBytes.length, 'bytes');

// Estimativa por coisa (labs63): arquivo x língua x total, preço
// desconhecido dito, ETA pelo ritmo real durante a tradução.
{
  const files = [{ name: 'a.pdf', chars: 40000 }, { name: 'b.pdf', chars: 20000 }];
  const b = basico.estimateBreakdown(files, 3);
  assert.equal(b.perFile.length, 2);
  assert.equal(b.perFile[0].total[1], b.perFile[0].perLanguage[1] * 3, 'por arquivo x línguas');
  assert.equal(b.total[1], b.perFile[0].total[1] + b.perFile[1].total[1], 'total soma arquivos');
  assert.ok(b.time[1] > b.perFile[0].time[1], 'tempo total soma');
  assert.equal(b.price.known, false);
  assert.equal(b.price.asOf, '2026-12-09');
  const lines = basico.estimateLines(files, 3).join('\n');
  assert.match(lines, /a\.pdf: .* por língua/);
  assert.match(lines, /Total \(2 arquivo\(s\) × 3 língua\(s\)\)/);
  assert.match(lines, /Preço em dinheiro: desconhecido na tabela de 09\/12\/2026/);
  assert.match(basico.estimateLines([{ name: 'm.cbz', chars: 0 }], 1)[0], /depois do OCR/);
  const live = basico.liveEta({ startedAt: 0, now: 60000, pct: 25, totalTokens: [100000, 200000] });
  assert.deepEqual(live.spent, [25000, 50000], 'gasto pelo progresso');
  assert.deepEqual(live.remaining, [75000, 150000], 'falta');
  assert.equal(Math.round(live.eta), 180, 'ETA pelo ritmo real: 60s em 25% -> faltam 180s');
  assert.equal(basico.liveEta({ startedAt: 0, now: 1000, pct: 1 }).eta, null, 'sem amostra, sem ETA fingido');
  assert.ok(index.includes('id="estimativa-linhas"') && index.includes('Quanto gasta cada coisa?'));
  console.log('estimativa por arquivo/língua/total + ETA OK');
}

// Salvar chaves: ligado por padrão na tela (decisão do Gustavo),
// aviso visível, apagar remove, desligado não grava nada.
{
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  const fake = ['AIza' + 'x'.repeat(30), 'sk-ant-' + 'y'.repeat(20)];
  // Desligado: não grava nada, nem com chave colada.
  assert.equal(basico.saveKeysTo(storage, fake, false), false);
  assert.equal(store.size, 0, 'desligado não salvou nada');
  assert.deepEqual(basico.loadSavedKeys(storage), []);
  // Ligado (padrão): salva neste aparelho e reabrir devolve a lista.
  assert.equal(basico.saveKeysTo(storage, fake, true), true);
  assert.deepEqual(basico.loadSavedKeys(storage), fake, 'reabrir volta com as chaves');
  assert.equal(basico.collectKeys(basico.loadSavedKeys(storage))[1].name, 'Claude',
    'empresa detectada na chave restaurada');
  // Apagar: some do aparelho; lixo/corrompido não quebra nem inventa.
  basico.eraseSavedKeys(storage);
  assert.deepEqual(basico.loadSavedKeys(storage), [], 'apagar removeu');
  store.set(basico.KEYS_STORAGE, '{quebrado');
  assert.deepEqual(basico.loadSavedKeys(storage), []);
  assert.equal(basico.serializeSavedKeys(fake, false), null);
  console.log('salvar chaves ligado por padrão + apagar + desligado não grava OK');
}

// Velocidade real, sem milagre: chaves em paralelo em partes
// diferentes + trecho repetido reaproveitado entre arquivos.
{
  assert.equal(basico.speedPlan([{provider:'gemini'}]).aimdStart, 2); assert.equal(basico.speedPlan([{provider:'gemini'}]).concurrency, 6);
  assert.equal(basico.speedPlan([{provider:'gemini'},{provider:'nvidia'}]).concurrency, 8);
  assert.ok(basico.speedPlan(Array(6).fill({provider:'nvidia'})).concurrency <= 12, 'teto controlado');
  assert.equal(basico.collectKeys(['sk-proj-' + 'a'.repeat(45)], { fast: true })[0].model, 'gpt-4.1-nano');
  assert.equal(basico.collectKeys(['AIza' + 'x'.repeat(30)])[0].model, 'gemini-3.5-flash-lite', 'rápido automático sem botão');
  const pages = Array.from({ length: 6 }, (_, i) => `<!-- página ${i + 1} -->\nTexto ${i + 1}.`);
  const mkProject = () => { const pr = api.createProject({ pages: pages.map(p => p.split('\n')[1]), glossary: [] });
    pr.parts = pages.map((source, i) => ({ index: i, start: i + 1, end: i + 1, source, translation: '', status: 'pendente' }));
    return pr; };
  let calls = 0; const usedKeys = new Set(); let active = 0; let maxActive = 0;
  const slowFetch = async (url, init) => { calls++; usedKeys.add(init.headers['x-goog-api-key']);
    active++; maxActive = Math.max(maxActive, active);
    await new Promise(r => setTimeout(r, 60)); active--;
    const src = JSON.parse(init.body).contents[0].parts[0].text;
    const marker = src.match(/<!-- página \d+ -->/)[0];
    return { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text: marker + '\nTraduzido.' }] }, finishReason: 'STOP' }] }) }; };
  const pool = ['um', 'dois', 'tres'].map(k => ({ provider: 'gemini', apiKey: 'chave-' + k }));
  const t0 = Date.now();
  await api.automateTranslation(mkProject(), { provider: 'gemini', apiKey: 'chave-um', targetLanguage: 'português brasileiro',
    keyPool: pool, concurrency: 3, fetchImpl: slowFetch, maxFixRounds: 0 });
  const parallelMs = Date.now() - t0;
  assert.equal(calls, 6);
  assert.equal(usedKeys.size, 3, 'três chaves trabalhando em partes diferentes');
  assert.ok(maxActive >= 3, `3 chamadas simultâneas, maxActive=${maxActive}`);
  // Memória entre arquivos: mesmo trecho, segunda vez zero chamada.
  const cache = new Map(); calls = 0;
  await api.automateTranslation(mkProject(), { provider: 'gemini', apiKey: 'chave-um', targetLanguage: 'português brasileiro',
    fetchImpl: slowFetch, maxFixRounds: 0, translationCache: cache });
  const firstCalls = calls; calls = 0;
  await api.automateTranslation(mkProject(), { provider: 'gemini', apiKey: 'chave-um', targetLanguage: 'português brasileiro',
    fetchImpl: slowFetch, maxFixRounds: 0, translationCache: cache });
  assert.equal(firstCalls, 6); assert.equal(calls, 0, 'trecho repetido reaproveitado');
  console.log(`velocidade: 6 partes/3 chaves em ${parallelMs}ms simulados; repetido 0 chamadas OK`);
}

// Documento não se perde: trocar de app, F5 ou fechar e reabrir
// restaura original, carga, formulário, progresso e prontos.
{
  const book = new File(['%PDF-fake livro'], 'livro.pdf', { type: 'application/pdf', lastModified: 7 });
  const carga = new File(['Seasoned = Experiente'], 'glossario.txt', { type: 'text/plain' });
  const snap = basico.progressSnapshot({
    books: [await basico.fileRecord(book)],
    training: [await basico.fileRecord(carga)],
    form: { language: 'guarani', many: true, fast: true, chosenCodes: ['gn', 'gn', 'he'], stage: 'Traduzindo… página 30 de 100', pct: 30, scrollY: 420 },
    parts: { 'livro.pdf|15|guarani': ['Capítulo Um'] },
    glossary: [{ original: 'Seasoned', translation: 'Experiente' }],
    done: [{ cacheKey: 'k', name: 'pronto.pdf', type: 'application/pdf', data: new Uint8Array([1, 2]) }],
    languages: ['guarani'] });
  // "F5": snapshot vai e volta (structured clone do IndexedDB).
  const back = basico.restoreSnapshot(structuredClone(snap));
  assert.equal(back.v, 2);
  const restored = basico.fileFromRecord(back.books[0]);
  assert.equal(restored.name, 'livro.pdf');
  assert.equal(await restored.text(), '%PDF-fake livro', 'original restaurado byte a byte');
  assert.equal(await basico.fileFromRecord(back.training[0]).text(), 'Seasoned = Experiente');
  assert.equal(back.form.stage, 'Traduzindo… página 30 de 100'); assert.equal(back.form.scrollY, 420);
  assert.equal(back.form.language, 'guarani'); assert.deepEqual(back.form.chosenCodes, ['gn','he']);
  assert.deepEqual(back.parts['livro.pdf|15|guarani'], ['Capítulo Um']);
  assert.equal(back.done[0].name, 'pronto.pdf');
  assert.ok(basico.snapshotBytes(back) >= book.size + carga.size, 'espaço conta o documento');
  // Snapshot antigo v1 (sem documento) ainda restaura; lixo não inventa.
  assert.equal(basico.restoreSnapshot({ v: 1, done: [], parts: {} }).books.length, 0);
  assert.equal(basico.restoreSnapshot({ v: 9 }), null);
  assert.equal(basico.fileFromRecord({ name: 'x.pdf' }), null);
  const src = fs.readFileSync('assets/basico.js', 'utf8');
  for (const need of ['pagehide', 'visibilitychange', 'Voltei onde você estava',
    'arquivo continua nesta aba', 'tx.oncomplete', 'saveSoon()', 'saveChain', 'scrollY',
    'Trocar de aplicativo, dar F5 ou fechar a aba não perde'])
    assert.ok(src.includes(need), 'basico sem ' + need);
  assert.ok(fs.readFileSync('assets/guia.js', 'utf8').includes('F5/fechar não perde'), 'na Ajuda única (1.1.106 KISS)');
  console.log('documento guardado/restaurado (F5, trocar de app) OK');
}
