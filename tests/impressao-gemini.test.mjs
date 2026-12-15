// Impressão (revisão Gemini + perfis/booklet/guarani/preflight), tudo
// sintético com pdf-lib falso que grava cada desenho — nenhum dado real.
// Rodar: node tests/impressao-gemini.test.mjs
import assert from 'node:assert';
import {
  createDocument, parseMarkdownBlocks, parseInlineRuns, stripInline,
  layoutBookPage, layoutContinuationPage, renderPdfDocument,
  normalizePrintOptions, printPageGeometry, mirroredPageMargins,
  PDF_PROFILES, bookletImpositionOrder, buildPhysicalPlan,
  preflightDocument, preflightFromPlan, imagePixelSize, hyphenationPoints,
  langCode, wrapLines, wrapInlineRuns
} from '../assets/layout.js';
import { exportHtml, exportDocx, exportTxt, inlineHtml } from '../assets/exportar.js';

const measure = (t, size = 10, bold) => t.length * size * (bold ? 0.58 : 0.5);

// ---------- pdf-lib falso ----------
function fakePdfLib() {
  const state = { pages: [], outline: [], annots: [] };
  const fontOf = name => ({ name, widthOfTextAtSize: (t, s) => t.length * s * (/Bold/.test(name) ? 0.58 : 0.5) });
  const lib = {
    StandardFonts: Object.fromEntries(['Helvetica', 'HelveticaBold', 'HelveticaOblique',
      'HelveticaBoldOblique', 'Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique',
      'TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'].map(n => [n, n])),
    rgb: (r, g, b) => ({ type: 'rgb', r, g, b }),
    grayscale: v => ({ type: 'gray', v }),
    degrees: d => d,
    PDFName: { of: n => n }, PDFString: { of: s => s },
    PDFDocument: {
      create: async () => ({
        setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
        setProducer() {}, setCreator() {}, setLanguage() {}, registerFontkit() {},
        embedFont: async name => fontOf(String(name)),
        embedPng: async () => ({}), embedJpg: async () => ({}),
        addPage: ([w, h]) => {
          const page = { width: w, height: h, texts: [], lines: [], rects: [], images: [],
            boxes: {}, ref: { page: state.pages.length },
            drawText: (text, opts) => page.texts.push({ text, ...opts }),
            drawLine: opts => page.lines.push(opts),
            drawRectangle: opts => page.rects.push(opts),
            drawImage: (img, opts) => page.images.push(opts),
            node: { set: (k, v) => { page.boxes[k] = v; }, Annots: () => null } };
          state.pages.push(page);
          return page;
        },
        context: { obj: v => v, flateStream: (s, d) => d,
          register: annot => { state.annots.push(annot); return annot; },
          nextRef: () => ({}), assign: (ref, dict) => state.outline.push(dict) },
        catalog: { set() {} },
        save: async () => new Uint8Array([37, 80, 68, 70])
      })
    }
  };
  return { lib, state };
}
const pageOf = (md, extra = {}) => ({ width: 595, height: 842, columns: 2, images: [],
  blocks: parseMarkdownBlocks(md), ...extra });
const tokens = n => Array.from({ length: n }, (_, i) => `tok${String(i).padStart(4, '0')}`).join(' ');

// ---------- 1) reflow: fonte mínima + continuação sem perder linha ----------
{
  const page = pageOf(`# Capítulo\n\n${tokens(1600)}`);
  const layout = layoutBookPage(page, measure);
  assert.ok(layout.fontSize >= 8.5, `fonte ${layout.fontSize} abaixo do mínimo`);
  assert.ok(layout.overflowLines > 0, 'excedente esperado');
  assert.ok(layout.placed.filter(l => l.text).every(l => l.size >= 8.5));
  // Placed + overflow + continuações contêm cada token exatamente 1 vez.
  let rest = layout.overflow, all = [...layout.placed], guard = 0;
  while (rest.length && guard++ < 10) {
    const cont = layoutContinuationPage(page, rest, measure, { pageIndex: guard });
    all.push(...cont.placed); rest = cont.overflow;
  }
  assert.equal(rest.length, 0);
  const seen = all.map(l => (l.dropCap || '') + l.text).join(' ').match(/tok\d{4}/g) || []; // capitular conta
  assert.equal(seen.length, 1600);
  assert.equal(new Set(seen).size, 1600);
  // Quando cabe: página por página, sem overflow, fonte maior.
  const small = layoutBookPage(pageOf('# Título\n\nTexto curto que cabe.'), measure);
  assert.ok(small.fits && small.overflowLines === 0 && small.fontSize > 8.5);
  // Tabela/caixa também respeitam o mínimo efetivo.
  const dense = layoutBookPage(pageOf(`> ${tokens(200)}\n\n| A | B |\n|---|---|\n| ${tokens(60)} | ${tokens(60)} |`), measure);
  assert.ok([...dense.placed, ...dense.overflow].filter(l => l.text).every(l => l.size >= 8.5));
}

// ---------- render: reflow renumera, sumário/marcador apontam p/ física ----------
{
  const doc = createDocument({ title: 'Sintético', pages: [
    pageOf('Capítulo Um .... 2\n\nCapítulo Dois .... 3'),
    pageOf(`# Capítulo Um\n\n${tokens(1600)}`),
    pageOf('# Capítulo Dois\n\nFim do livro sintético. Veja a página 2.')
  ] });
  const { lib, state } = fakePdfLib();
  const { report, pageMap, preflight } = await renderPdfDocument(doc, lib, {});
  assert.ok(state.pages.length > 3, 'continuação inserida');
  assert.equal(pageMap.filter(p => p.kind === 'continuation').length, state.pages.length - 3);
  assert.ok(report.some(r => /refluído/.test(r) && /nenhuma linha perdida/.test(r)));
  assert.ok(report.some(r => /Sumário: "Capítulo Dois" apontava p\/ 3, recalculado p\/ página física \d+/.test(r)), report.join('\n'));
  const drawn = state.pages.flatMap(pg => pg.texts.map(t => t.text)).join(' ');
  assert.equal((drawn.replace('ok0000', 'tok0000').match(/tok\d{4}/g) || []).length, 1600, 'nenhum token perdido no PDF');
  // Fólios físicos sequenciais (sem repetir número do original).
  // 1.1.132: rodapé sempre "Página X de Y" físicas sequenciais.
  const folios = state.pages.map(pg => pg.texts.filter(t => /^Página \d+ de \d+$/.test(t.text) && t.y < 40).map(t => t.text));
  assert.deepEqual(folios.map(f => f[0]), state.pages.map((_, i) => `Página ${i + 1} de ${state.pages.length}`));
  // Marcador do Capítulo Dois aponta p/ a última página física.
  const dois = state.outline.find(d => d.Title === 'Capítulo Dois');
  assert.equal(dois.Dest[0].page, state.pages.length - 1);
  assert.equal(preflight.summary.continuations, state.pages.length - 3);
  assert.ok(preflight.checks.some(c => c.id === 'overflow' && c.level === 'erro'));
}

// ---------- 2) margem espelhada lombada par/ímpar ----------
{
  const recto = mirroredPageMargins({ width: 595, margin: 42, pageIndex: 0 });
  const verso = mirroredPageMargins({ width: 595, margin: 42, pageIndex: 1 });
  assert.ok(recto.left > recto.right && verso.right > verso.left);
  assert.equal(recto.left + recto.right, verso.left + verso.right, 'mancha mantém largura');
  const a = layoutBookPage(pageOf('Texto da página ímpar sintética.'), measure, { pageIndex: 0 });
  const b = layoutBookPage(pageOf('Texto da página par sintética.'), measure, { pageIndex: 1 });
  assert.ok(a.marginLeft > a.marginRight && b.marginRight > b.marginLeft);
  assert.equal(a.columnWidth, b.columnWidth);
  const off = layoutBookPage(pageOf('Texto sem espelhar.'), measure, { mirroredMargins: false });
  assert.equal(off.marginLeft, off.marginRight);
}

// ---------- 3) sangria/marcas/TrimBox opt-in ----------
{
  const page = pageOf('# Título\n\nTexto sintético.');
  const plain = printPageGeometry(page, {});
  assert.equal(plain.mediaWidth, plain.trimWidth, 'padrão não muda a folha');
  const bleed = printPageGeometry(page, { printMarks: true });
  assert.ok(Math.abs(bleed.bleedMm - 3) < 1e-9 && bleed.mediaWidth > bleed.trimWidth);
  assert.ok(bleed.trimBox[0] > bleed.bleedBox[0] && bleed.bleedBox[2] > bleed.trimBox[2]);
  const doc = createDocument({ pages: [pageOf('# Título\n\nTexto sintético com arte encostada.',
    { images: [{ x: 0, y: 0, width: 595, height: 200, bytes: new Uint8Array([1, 2]), format: 'png', name: 'arte' }] })] });
  const off = fakePdfLib();
  await renderPdfDocument(doc, off.lib, {});
  assert.equal(off.state.pages[0].width, 595);
  assert.equal(off.state.pages[0].boxes.TrimBox, undefined, 'sem TrimBox no padrão');
  const on = fakePdfLib();
  const { report } = await renderPdfDocument(doc, on.lib, { printMarks: true });
  assert.ok(on.state.pages[0].width > 595 && on.state.pages[0].boxes.TrimBox && on.state.pages[0].boxes.BleedBox);
  assert.ok(on.state.pages[0].lines.length >= 8, 'marcas de corte nos 4 cantos');
  assert.ok(on.state.pages[0].images[0].x < on.state.pages[0].boxes.TrimBox[0], 'arte estende até a sangria');
  assert.ok(report.some(r => /sangria 3mm \+ marcas/.test(r)));
}

// ---------- 4) negrito/itálico inline preservados ----------
{
  const blocks = parseMarkdownBlocks('Texto **forte aqui** e *leve* e ***ambos*** e `codigo` fim.');
  assert.ok(blocks[0].text.includes('**forte aqui**'), 'marcador fica no bloco');
  const runs = parseInlineRuns(blocks[0].text);
  assert.ok(runs.some(r => r.text === 'forte aqui' && r.bold && !r.italic));
  assert.ok(runs.some(r => r.text === 'leve' && r.italic && !r.bold));
  assert.ok(runs.some(r => r.text === 'ambos' && r.bold && r.italic));
  assert.equal(stripInline(blocks[0].text), 'Texto forte aqui e leve e ambos e codigo fim.');
  assert.equal(parseInlineRuns('2 * 3 = 6')[0].text, '2 * 3 = 6', 'asterisco solto é literal');
  const layout = layoutBookPage(pageOf('Texto **forte** e *leve* na coluna sintética do livro.'), measure);
  const line = layout.placed.find(l => l.text.includes('forte'));
  assert.ok(!line.text.includes('*') && line.runs.some(r => r.bold) && line.runs.some(r => r.italic));
  const doc = createDocument({ pages: [pageOf('Texto **forte** e *leve* e ***ambos*** sintético.')] });
  const { lib, state } = fakePdfLib();
  await renderPdfDocument(doc, lib, {});
  const fontsUsed = state.pages[0].texts.map(t => t.font.name);
  assert.ok(fontsUsed.includes('HelveticaBold') && fontsUsed.includes('HelveticaOblique')
    && fontsUsed.includes('HelveticaBoldOblique'), fontsUsed.join(','));
  // Exportadores: HTML/DOCX com marcação, TXT sem marcador cru.
  assert.ok(inlineHtml('a **b** *c*').includes('<strong>b</strong>'));
  assert.ok(exportHtml(doc).includes('<strong>forte</strong>') && exportHtml(doc).includes('<em>leve</em>'));
  const docx = new TextDecoder().decode(exportDocx(doc));
  assert.ok(docx.includes('<w:b/>') && docx.includes('<w:i/>') && !docx.includes('**forte**'));
  assert.ok(!exportTxt(doc).includes('**'));
}

// ---------- 5) preto puro no miolo ----------
{
  const doc = createDocument({ pages: [pageOf('# Título\n\nCorpo sintético do miolo.'),
    pageOf('Segunda página sintética.')] });
  const on = fakePdfLib();
  await renderPdfDocument(doc, on.lib, {});
  const body = on.state.pages[0].texts.find(t => t.text.includes('Corpo'));
  assert.deepEqual(body.color, { type: 'gray', v: 0 });
  const off = fakePdfLib();
  await renderPdfDocument(doc, off.lib, { pureBlack: false });
  assert.equal(off.state.pages[0].texts.find(t => t.text.includes('Corpo')).color.type, 'rgb');
}
{
  // pureBlack alcança título/capitular/filete/grade da tabela (não só o
  // corpo) e vence a headingColor detectada do original; desligado, a
  // cor detectada e os marrons decorativos voltam.
  const md = '# Capítulo Um\n\n' +
    'A tradução do livro precisa parecer livro de verdade, com capitular, filete e coluna justificada para não abrir buracos no miolo impresso da página.\n\n' +
    '| Nome | Valor |\n|---|---|\n| Alfa | 10 |\n| Beta | 20 |\n';
  const doc = createDocument({ pages: [pageOf(md, { headingColor: [0.6, 0.1, 0.1] })] });
  const gray0 = c => c?.type === 'gray' && c.v === 0;
  const on = fakePdfLib();
  await renderPdfDocument(doc, on.lib, {});
  const pg = on.state.pages[0];
  assert.ok(pg.texts.find(t => t.text.includes('Capítulo')), 'título desenhado');
  assert.ok(pg.texts.some(t => t.text === 'A' && t.size > 20), 'capitular desenhada');
  assert.ok(pg.lines.some(l => l.thickness === 0.8), 'filete do título desenhado');
  assert.ok(pg.rects.some(r => r.borderColor), 'grade da tabela desenhada');
  assert.ok(pg.texts.every(t => gray0(t.color)), 'todo texto em grayscale(0)');
  assert.ok(pg.lines.every(l => gray0(l.color)), 'filete/grade em grayscale(0)');
  assert.ok(pg.rects.every(r => gray0(r.borderColor)), 'borda da tabela em grayscale(0)');
  const off = fakePdfLib();
  await renderPdfDocument(doc, off.lib, { pureBlack: false });
  const og = off.state.pages[0];
  assert.deepEqual(og.texts.find(t => t.text.includes('Capítulo')).color,
    { type: 'rgb', r: 0.6, g: 0.1, b: 0.1 }, 'headingColor respeitada sem pureBlack');
  assert.equal(og.texts.find(t => t.text === 'A' && t.size > 20).color.type, 'rgb');
  assert.equal(og.lines.find(l => l.thickness === 0.8).color.type, 'rgb');
  assert.equal(og.rects.find(r => r.borderColor).borderColor.type, 'rgb');
}

// ---------- 6) sem rodapé de crédito (1.1.110: marca fora) ----------
{
  const doc = createDocument({ pages: [pageOf('Capa sintética.'), pageOf('Créditos sintéticos.'),
    pageOf('Miolo sintético.')] });
  const creditOn = async options => {
    const { lib, state } = fakePdfLib();
    await renderPdfDocument(doc, lib, { creditFooter: 'CRÉDITO TESTE', ...options });
    return state.pages.map(pg => pg.texts.some(t => t.text.includes('CREDITO') || t.text.includes('CRÉDITO')));
  };
  assert.deepEqual(await creditOn({}), [false, false, false], 'padrão: página nenhuma');
  assert.deepEqual(await creditOn({ showCreditFooter: false }), [false, false, false]);
  assert.deepEqual(await creditOn({ creditFooterMode: 'none' }), [false, false, false]);
  assert.deepEqual(await creditOn({ creditFooterMode: 'all' }), [false, false, false], 'all antigo ignorado');
  assert.deepEqual(await creditOn({ creditsPage: 2 }), [false, false, false]);
}

// ---------- perfis digital/caseira/gráfica/booklet ----------
{
  assert.equal(normalizePrintOptions({}).profile, null, 'sem perfil = padrão seguro');
  assert.equal(normalizePrintOptions({}).bleedMm, 0);
  const digital = normalizePrintOptions({ profile: 'digital' });
  assert.ok(!digital.mirroredMargins && !digital.bleedMm && !digital.cropMarks);
  const caseira = normalizePrintOptions({ profile: 'caseira' });
  assert.ok(caseira.mirroredMargins && !caseira.bleedMm && !caseira.cropMarks);
  const grafica = normalizePrintOptions({ profile: 'gráfica' });
  assert.ok(grafica.bleedMm === 3 && grafica.cropMarks && grafica.trimBox && grafica.bleedBox);
  const booklet = normalizePrintOptions({ profile: 'booklet' });
  assert.ok(booklet.mirroredMargins && booklet.imposition === 'booklet');
  assert.ok(normalizePrintOptions({ profile: 'grafica', bleedMm: 0 }).bleedMm === 0,
    'opção explícita vence o preset');
  assert.ok(PDF_PROFILES.digital.label && PDF_PROFILES.booklet.label);
  assert.deepEqual(bookletImpositionOrder(8).map(i => i + 1), [8, 1, 2, 7, 6, 3, 4, 5]);
  assert.deepEqual(bookletImpositionOrder(4).map(i => i + 1), [4, 1, 2, 3]);
}
{
  // Booklet: 6 páginas lógicas -> 8 físicas (2 brancas), ordem imposta,
  // fólio lógico preservado, branca sem número.
  const doc = createDocument({ title: 'Booklet', pages: Array.from({ length: 6 }, (_, i) =>
    pageOf(`# Capítulo ${i + 1}\n\nConteúdo sintético da página ${i + 1}.`)) });
  const built = buildPhysicalPlan(doc, { profile: 'booklet' });
  assert.equal(built.plan.length, 8);
  assert.equal(built.blankPages, 2);
  assert.deepEqual([...built.plan].sort((a, b) => a.outputIndex - b.outputIndex)
    .map(e => e.kind === 'blank' ? 'branca' : e.physicalIndex + 1),
    ['branca', 1, 2, 'branca', 6, 3, 4, 5]);
  const { lib, state } = fakePdfLib();
  const { pageMap, report, preflight } = await renderPdfDocument(doc, lib, { profile: 'booklet' });
  assert.equal(state.pages.length, 8);
  assert.ok(state.pages[1].texts.some(t => t.text.includes('Capítulo 1')), 'saída 2 = página lógica 1');
  assert.ok(!state.pages[0].texts.some(t => /^\d+$/.test(t.text)), 'branca sem fólio');
  const folioSaida2 = state.pages[1].texts.find(t => /^\d+$/.test(t.text) && t.y < 40);
  assert.equal(folioSaida2.text, '1', 'fólio lógico, não o de saída');
  assert.equal(pageMap.find(p => p.physicalPage === 1).outputPage, 2);
  assert.ok(report.some(r => /Booklet: imposição/.test(r)));
  assert.equal(preflight.summary.blankPages, 2);
  // Marcador aponta p/ a página de saída onde o capítulo foi impresso.
  const cap1 = state.outline.find(d => d.Title === 'Capítulo 1');
  assert.equal(cap1.Dest[0].page, 1);
  // Digital: sem margem espelhada no desenho.
  const dig = fakePdfLib();
  await renderPdfDocument(createDocument({ pages: [pageOf('Texto digital sintético.')] }),
    dig.lib, { profile: 'digital' });
  const x = Math.min(...dig.state.pages[0].texts.map(t => t.x));
  assert.ok(Math.abs(x - 595 * 0.07) < 1, `margem simétrica no digital, x=${x}`);
}

// ---------- hifenização guarani segura ----------
{
  assert.equal(langCode('guarani'), 'gn');
  assert.deepEqual(hyphenationPoints('avañeẽ', 'gn'), [3]); // ava-ñeẽ, nasal intacta
  assert.deepEqual(hyphenationPoints('mbohapy', 'guarani'), [3]); // mbo-hapy, mb intacto
  assert.deepEqual(hyphenationPoints("mba'e", 'gn'), []); // glotal não separa
  assert.deepEqual(hyphenationPoints('acheva', 'gn'), []); // ch não parte, resto curto
  for (const word of ['ñeẽrendá', 'porãite', 'jajapo', 'guaraní']) {
    for (const point of hyphenationPoints(word, 'gn')) {
      const head = word.slice(0, point), tail = word.slice(point);
      assert.ok(!/(c|m|n|r)$/i.test(head) || !/^(h|b|d|g|t|r)/i.test(tail),
        `dígrafo partido em ${word}@${point}`);
      assert.ok(!head.endsWith("'") && !tail.startsWith("'"), `glotal partida em ${word}`);
    }
  }
  const lines = wrapLines('avañeẽ mbohapy porãite jajapo ñeẽrendá', 60,
    t => t.length * 5, { language: 'guarani' });
  for (const line of lines) {
    assert.ok(!/(c|m|n)-$/.test(line) && !line.endsWith("'-"), `quebra insegura: ${line}`);
  }
  assert.ok(hyphenationPoints('tradução', 'pt').length >= 1, 'pt segue hifenizando');
}

// ---------- preflight visual ----------
{
  const png = (w, h) => {
    const b = new Uint8Array(33);
    b.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0);
    const v = new DataView(b.buffer);
    v.setUint32(16, w); v.setUint32(20, h);
    return b;
  };
  assert.deepEqual(imagePixelSize({ bytes: png(600, 400) }), { width: 600, height: 400 });
  const doc = createDocument({ pages: [
    pageOf('# Título\n\nTexto sintético.', { images: [
      { x: 40, y: 40, width: 300, height: 200, bytes: png(300, 200), format: 'png', name: 'baixa' },
      { x: 40, y: 300, width: 200, height: 100, bytes: null, format: 'png', name: 'sumida' },
      { x: 40, y: 450, width: 200, height: 100, bytes: png(2000, 1000), format: 'png', name: 'boa' }
    ] }),
    pageOf(tokens(1600))
  ] });
  const pre = preflightDocument(doc, { profile: 'grafica', measure });
  const byId = id => pre.checks.filter(c => c.id === id);
  assert.ok(byId('fonte-minima').some(c => c.level === 'ok'));
  assert.ok(byId('overflow').some(c => c.level === 'erro'));
  assert.ok(byId('paginas-extras').some(c => c.level === 'erro'));
  assert.ok(byId('sangria').some(c => c.level === 'ok' && /TrimBox presente/.test(c.message)));
  assert.ok(byId('preto').some(c => c.level === 'ok'));
  assert.ok(byId('margens').some(c => c.level === 'ok'));
  assert.ok(byId('imagens').some(c => /72 DPI|DPI efetivos/.test(c.message) && c.level === 'aviso'));
  assert.ok(byId('imagens').some(c => /sumida.*sem bytes/.test(c.message)));
  assert.equal(pre.summary.imagesMissing, 1);
  assert.equal(pre.summary.lowResImages, 1);
  assert.equal(pre.ok, false, 'LIC-274: continuação reprova, não é só aviso');
  assert.ok(pre.report.every(r => r.startsWith('Preflight ')));
  // Erros de verdade: reflow desligado com excedente, gráfica sem sangria.
  const bad = preflightDocument(doc, { profile: 'grafica', bleedMm: 0, cropMarks: false,
    reflow: false, pureBlack: false, measure });
  assert.ok(!bad.ok);
  assert.ok(bad.checks.some(c => c.id === 'overflow' && c.level === 'erro'));
  assert.ok(bad.checks.some(c => c.id === 'sangria' && c.level === 'erro'));
  assert.ok(bad.checks.some(c => c.id === 'preto' && c.level === 'aviso'));
  // Render devolve o mesmo preflight e ele entra no relatório.
  const { lib } = fakePdfLib();
  const rendered = await renderPdfDocument(doc, lib, { profile: 'caseira' });
  assert.ok(rendered.preflight.checks.length >= 6);
  assert.ok(rendered.report.some(r => r.startsWith('Preflight ')));
  assert.equal(rendered.print.profile, 'caseira');
}

// ---------- idioma desconhecido: sem hifenização de português ----------
{
  for (const lang of ['fr', 'français', 'de', 'deutsch', 'alemão', 'tupi', 'ja', 'japonês', '', null])
    assert.equal(langCode(lang), null, `langCode(${lang}) devia ser null`);
  assert.equal(langCode('português'), 'pt');
  assert.equal(langCode('english'), 'en');
  assert.equal(langCode('español'), 'es');
  assert.equal(langCode('hebraico'), 'he');
  assert.deepEqual(hyphenationPoints('tradução', null), []);
  assert.deepEqual(hyphenationPoints('tradução', 'fr'), []);
  assert.ok(hyphenationPoints('tradução', 'pt').length >= 1);
  const text = 'a tradução simultânea do livro inteiro continua';
  const measure5 = t => t.length * 5;
  assert.ok(wrapLines(text, 90, measure5, { language: 'português' }).some(l => l.endsWith('-')));
  for (const lang of ['français', 'deutsch', 'tupi', 'japonês']) {
    assert.ok(!wrapLines(text, 90, measure5, { language: lang }).some(l => l.endsWith('-')),
      `wrapLines não hifeniza em ${lang}`);
    const inline = wrapInlineRuns(parseInlineRuns(text), 90, t => t.length * 5, { language: lang });
    assert.ok(!inline.some(l => l.text.endsWith('-')), `wrapInlineRuns não hifeniza em ${lang}`);
  }
}

// ---------- preflight: borda inferior conta o tamanho da linha ----------
{
  const doc = createDocument({ pages: [pageOf('Texto sintético.')] });
  const planWith = line => ({ continuations: 0, blankPages: 0,
    print: normalizePrintOptions({}),
    plan: [{ page: doc.pages[0], index: 0, physicalIndex: 0, kind: 'original',
      layout: { placed: [line], overflow: [], overflowLines: 0, fits: true,
        innerMargin: 50, outerMargin: 40, marginLeft: 50, marginRight: 40 } }] });
  const margens = line => preflightFromPlan(doc, planWith(line), {})
    .checks.filter(c => c.id === 'margens');
  // y dentro da página mas y+size vazando do trim: erro.
  assert.ok(margens({ text: 'x', x: 50, y: 837, size: 10, width: 100 })
    .some(c => c.level === 'erro' && /fora do trim/.test(c.message)));
  // Encostada na borda (y+size = height, dentro da tolerância): ok.
  assert.ok(margens({ text: 'x', x: 50, y: 832, size: 10, width: 100 })
    .every(c => c.level === 'ok'));
  // Linha sem size não quebra a checagem.
  assert.ok(margens({ text: 'x', x: 50, y: 800, width: 100 }).every(c => c.level === 'ok'));
}

console.log('impressao-gemini.test.mjs OK — reflow/margem/sangria/bold-italic/preto/crédito/perfis/booklet/guarani/preflight sintéticos');
