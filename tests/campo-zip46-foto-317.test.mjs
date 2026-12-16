// Campo ZIP46 (livro com foto, v1.1.316): retomada/checkpoint
// entregou PDF pelado de 1.509 bytes — foto/faixa/colunas sumiram,
// rodapé inventado, gateComplete=1, fetches=0. Causas: página já
// traduzida pulava o OCR (geometria nunca voltava), cache OCR só
// guardava texto (ocrLines se perdiam entre sessões), scan sem
// ocrLines não contava arte esperada (validador não acusava) e o
// texto do Tesseract intercalava as duas colunas linha a linha.
import assert from 'node:assert/strict';
import { buildBookDocument } from '../assets/api.js';
import { layoutBookPage, diagramacaoOriginalCheck, reconstructBoxes }
  from '../assets/layout.js';
import * as manga from '../assets/manga.js';
import * as rota from '../assets/ocr-rota.js';

const measure = (t, s) => String(t).length * s * 0.5;
// Geometria da fixture: título em faixa, foto à esquerda com
// legenda, texto ao lado da foto, duas colunas embaixo.
const L = (text, x, y, width) =>
  ({ text, x, y, width, height: 0.02, confidence: 90 });
const title = L('CHAPTER ONE', 0.08, 0.04, 0.84);
const side = [L('The mountains keep', 0.56, 0.18, 0.36),
  L('the old road open', 0.56, 0.215, 0.36),
  L('under the sun.', 0.56, 0.25, 0.30)];
const caption = L('Figure 1: the green field.', 0.08, 0.42, 0.40);
const maria = [L('Maria opened the blue', 0.08, 0.52, 0.38),
  L('door and saw the green', 0.08, 0.555, 0.38),
  L('field beyond the old wall.', 0.08, 0.59, 0.38)];
const vila = [L('The village slept', 0.54, 0.52, 0.38),
  L('under a calm sky while', 0.54, 0.555, 0.38),
  L('the river sang below.', 0.54, 0.59, 0.38)];
// Ordem crua do Tesseract: colunas intercaladas linha a linha.
const interleaved = [title, ...side, caption,
  maria[0], vila[0], maria[1], vila[1], maria[2], vila[2]];
const scanImg = { x: 0, y: 0, width: 595.2, height: 841.92,
  bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), format: 'jpg' };
const translated = 'CAPÍTULO UM\n\nAs montanhas mantêm a estrada ' +
  'antiga aberta sob o sol.\n\nFigura 1: o campo verde.\n\n' +
  'Maria abriu a porta azul e viu o campo verde além do antigo ' +
  'muro de pedra.\n\nA vila dormia sob um céu calmo enquanto o ' +
  'rio cantava abaixo.';
const projectWith = ocrLines => ({
  pdfName: 'fixture-livro-com-foto.pdf',
  targetLanguage: 'português brasileiro',
  pages: [interleaved.map(l => l.text).join('\n')],
  parts: [{ start: 1, end: 1, translation: translated }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [scanImg], boxes: [], ocrLines }],
});

// C. Gate honesto: scan de folha inteira sem ocrLines (retomada sem
// geometria) declara arte esperada e o validador reprova nomeando
// arte/fundo perdido — PDF pelado não sai como conferido.
{
  const page = buildBookDocument(projectWith([])).pages[0];
  assert.equal(page.background, null, 'sem linhas não reconstrói fundo');
  assert.equal(page.originalArtCount, 1,
    'scan sem ocrLines conta arte/fundo esperado');
  const chk = diagramacaoOriginalCheck(page,
    layoutBookPage(page, measure, {}), 0);
  assert.equal(chk.ok, false, 'PDF pelado não sai conferido');
  assert.ok(chk.divergences.some(d => /arte perdida/.test(d)
    && /fundo/.test(d)), JSON.stringify(chk.divergences));
  // Ticket #31: scan em faixas (nenhuma >55%) não cobra arte.
  const strips = projectWith([]);
  strips.layoutPages[0].images = [0, 1, 2].map(i => ({
    x: 0, y: i * 280.64, width: 595.2, height: 280.64,
    bytes: new Uint8Array([0xff, 0xd8]), format: 'jpg' }));
  assert.equal(buildBookDocument(strips).pages[0].originalArtCount, 0,
    'scan em faixas segue sem cobrar arte (ticket #31)');
  // Página só texto: nenhuma arte cobrada.
  const textOnly = projectWith([]);
  textOnly.layoutPages[0].images = [];
  assert.equal(buildBookDocument(textOnly).pages[0].originalArtCount, 0,
    'página só texto não cobra arte');
  // Tickets #31/#32: imagem de folha inteira COM camada de texto —
  // imagem original nunca volta (inglês impresso), PDF de texto é a
  // rota certa e não cobra arte descartada na montagem.
  const comCamada = projectWith([]);
  comCamada.layoutPages[0].items =
    [{ text: 'CHAPTER ONE', x: 50, y: 50, width: 200, height: 12 }];
  assert.equal(buildBookDocument(comCamada).pages[0].originalArtCount, 0,
    'scan com camada de texto segue rota #31/#32 sem cobrar');
  // Com geometria, reconstrói: fundo volta e validador não acusa arte.
  const okPage = buildBookDocument(projectWith(interleaved)).pages[0];
  assert.ok(okPage.background?.bytes?.length, 'com linhas o fundo volta');
  assert.equal(okPage.originalArtCount, 1);
}

// D. Ordem de leitura por blocos/colunas: Maria inteira antes de
// "The village slept"; título, texto ao lado e legenda na ordem.
{
  assert.equal(typeof manga.ocrTextFromLines, 'function',
    'ocrTextFromLines pura exportada');
  const text = manga.ocrTextFromLines(interleaved, 'cru intercalado');
  const at = s => text.indexOf(s);
  assert.ok(at('CHAPTER ONE') < at('The mountains keep'), text);
  assert.ok(at('under the sun.') < at('Figure 1'), text);
  assert.ok(at('Figure 1') < at('Maria opened'), text);
  assert.ok(at('field beyond the old wall.') < at('The village slept'),
    `coluna esquerda inteira antes da direita:\n${text}`);
  assert.equal(manga.ocrTextFromLines([], 'texto cru do motor'),
    'texto cru do motor', 'sem linhas cai para data.text');
  assert.equal(manga.ocrTextFromLines(null, ''), '');
  // Caixas de reconstrução na mesma ordem de leitura (não intercala).
  const boxes = reconstructBoxes(interleaved, 595.2, 841.92,
    interleaved.length);
  const xs = boxes.map(b => b.x / 595.2 < 0.3 ? 'E' : 'D');
  assert.deepEqual(xs, ['E', 'D', 'D', 'D', 'E',
    'E', 'E', 'E', 'D', 'D', 'D'],
    `caixas título→lado→legenda→coluna esq→dir: ${JSON.stringify(xs)}`);
}

// A. Cache OCR guarda texto + ocrLines; hit devolve as linhas.
// Cache antigo só-texto e OCR_EMPTY_CACHE seguem legíveis.
{
  const store = new Map();
  const cache = { get: async p => store.get(p) ?? null,
    set: async (p, v) => store.set(p, v) };
  const bbox = l => ({ x0: l.x * 1240, y0: l.y * 1754,
    x1: (l.x + l.width) * 1240, y1: (l.y + l.height) * 1754 });
  let recognized = 0;
  const recognize = async () => { recognized++;
    return { text: interleaved.map(l => l.text).join('\n'),
      confidence: 90,
      lines: interleaved.map(l => ({ text: l.text, bbox: bbox(l),
        confidence: 90 })) }; };
  const renderPage = async () =>
    ({ width: 1240, height: 1754, ocrDensity: 0.1 });
  const first = await manga.ocrPagesWith([1],
    { renderPage, recognize, ocrCache: cache, autoPause: false });
  assert.equal(recognized, 1);
  assert.ok(first[0].text.indexOf('field beyond')
    < first[0].text.indexOf('The village slept'),
    `texto OCR já nasce em ordem de leitura:\n${first[0].text}`);
  assert.equal(first[0].ocrLines.length, interleaved.length);
  assert.notEqual(store.get(1), first[0].text,
    'cache novo não é só texto: leva a geometria junto');
  const second = await manga.ocrPagesWith([1],
    { renderPage, recognize, ocrCache: cache, autoPause: false });
  assert.equal(recognized, 1, 'hit de cache não reconhece de novo');
  assert.equal(second[0].cached, true);
  assert.equal(second[0].ocrLines?.length, interleaved.length,
    'hit de cache devolve ocrLines (geometria sobrevive à sessão)');
  assert.equal(second[0].text, first[0].text);
  // Cache antigo só-texto: legível sem linhas; exigindo geometria,
  // reconhece uma vez e regrava no formato novo.
  store.set(2, 'texto antigo guardado sem geometria nenhuma aqui');
  const old = await manga.ocrPagesWith([2],
    { renderPage, recognize, ocrCache: cache, autoPause: false });
  assert.equal(old[0].text,
    'texto antigo guardado sem geometria nenhuma aqui');
  assert.equal(recognized, 1, 'cache antigo legível sem regastar');
  const upgraded = await manga.ocrPagesWith([2],
    { renderPage, recognize, ocrCache: cache, autoPause: false,
      requireOcrLines: true });
  assert.equal(recognized, 2,
    'geometria exigida + cache só-texto = relê uma vez');
  assert.equal(upgraded[0].ocrLines?.length, interleaved.length);
  const third = await manga.ocrPagesWith([2],
    { renderPage, recognize, ocrCache: cache, autoPause: false,
      requireOcrLines: true });
  assert.equal(recognized, 2, 'cache regravado com linhas é hit local');
  assert.equal(third[0].cached, true);
  assert.equal(third[0].ocrLines?.length, interleaved.length);
  // Sentinela de página sem texto segue valendo.
  store.set(3, manga.OCR_EMPTY_CACHE + ':ilustracao_ou_baixa_confianca');
  const empty = await manga.ocrPagesWith([3],
    { renderPage, recognize, ocrCache: cache, autoPause: false,
      requireOcrLines: true });
  assert.equal(recognized, 2, 'página sem texto não re-OCR');
  assert.equal(empty[0].classificacao, 'ilustracao_ou_baixa_confianca');
  assert.equal(empty[0].text, '');
}

// B. Retomada: página escaneada sem ocrLines entra no OCR de
// geometria mesmo com a parte já traduzida (inclusive onlyRepair);
// com ocrLines no layout, onlyRepair segue sem OCR (livro grande).
{
  assert.equal(typeof rota.ocrCandidatesForResume, 'function',
    'decisão pura de candidatas exportada');
  const parts = [{ start: 1, end: 1, translation: translated }];
  const semLinhas = [{ width: 595.2, height: 841.92, images: [],
    artDeferred: true, ocrLines: [] }];
  const comLinhas = [{ ...semLinhas[0], ocrLines: interleaved }];
  assert.deepEqual(
    rota.ocrCandidatesForResume([1], parts, semLinhas, true), [1],
    'onlyRepair + escaneada sem geometria = OCR (cache primeiro)');
  assert.deepEqual(
    rota.ocrCandidatesForResume([1], parts, semLinhas, false), [1],
    'parte pronta não pula geometria fora do onlyRepair');
  assert.deepEqual(
    rota.ocrCandidatesForResume([1], parts, comLinhas, true), [],
    'onlyRepair com geometria segue sem OCR');
  assert.deepEqual(
    rota.ocrCandidatesForResume([1], parts, [], true), [],
    'sem layout conhecido (mock 301p) onlyRepair não volta OCR');
  assert.deepEqual(
    rota.ocrCandidatesForResume([1, 2],
      [{ start: 1, end: 2, translation: '' }], comLinhas, false),
    [1, 2], 'parte faltando segue candidata pelo texto');
  // Fiação no translateBasic: usa a decisão e exige linhas do cache.
  const { readFileSync } = await import('node:fs');
  const basico = readFileSync(
    new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(basico, /ocrCandidatesForResume\(rawOcrCandidates/,
    'translateBasic usa a decisão de retomada/geometria');
  assert.match(basico, /requireOcrLines:\s*true/,
    'OCR do livro exige geometria do cache');
}
console.log('campo-zip46-foto-317 ok');
