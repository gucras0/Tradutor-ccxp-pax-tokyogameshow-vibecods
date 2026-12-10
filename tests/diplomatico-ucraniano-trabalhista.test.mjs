import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPrompt, qaTranslation, ukrainianLaborTerms, UKRAINIAN_LABOR_GLOSSARY, sourceRank } from '../assets/api.js?v=1.1.126';
import { diplomaticRows, layoutDiplomaticPages, buildPhysicalPlan, createDocument, DIPLOMATIC_PAGE, renderPdfDocument } from '../assets/layout.js?v=1.1.126';
import { cleanForm } from '../assets/basico.js?v=1.1.126';

// Espelho ONU: parágrafo alinhado, sobra de um lado não some.
assert.deepEqual(diplomaticRows('Київ.\n\nДругий.', 'Quieve.'), [
  { original: 'Київ.', translation: 'Quieve.' },
  { original: 'Другий.', translation: '' }]);
const page = { width: 400, height: 600,
  originalText: 'Працівник підписав трудовий договір у Києві.\n\n' + 'Довгий абзац про профспілку і страйк. '.repeat(60),
  blocks: [{ type: 'paragraph', text: 'O trabalhador assinou o contrato de trabalho em Quieve.' },
    { type: 'paragraph', text: 'Parágrafo longo sobre sindicato e greve. '.repeat(60) }] };
const layouts = layoutDiplomaticPages(page, (t, s) => t.length * s * 0.5, { language: 'português brasileiro' });
assert.ok(layouts.length >= 1);
const placed = layouts.flatMap(l => l.placed);
assert.ok(placed.some(l => l.type === 'vrule'), 'filete central');
assert.ok(placed.some(l => l.text === 'Original' && l.x === DIPLOMATIC_PAGE.margin));
assert.ok(placed.some(l => l.text === 'Tradução' && l.x > DIPLOMATIC_PAGE.width / 2));
const firstOrig = placed.find(l => l.side === 'original' && l.type === 'paragraph');
const firstTrad = placed.find(l => l.side === 'translation' && l.type === 'paragraph');
assert.equal(firstOrig.y, firstTrad.y, 'mesma linha de base');
assert.ok(placed.filter(l => l.type === 'paragraph').every(l => l.y <= DIPLOMATIC_PAGE.height - DIPLOMATIC_PAGE.margin), 'nada vaza da folha');
const built = buildPhysicalPlan(createDocument({ pages: [page] }), { diplomatic: true });
assert.equal(built.plan[0].page.width, DIPLOMATIC_PAGE.width, 'folha A4');
assert.ok(built.plan.every(e => !e.page.images.length), 'arte fora da folha de conferência');
// Sem a opção, plano normal intacto.
assert.equal(buildPhysicalPlan(createDocument({ pages: [page] }), {}).plan[0].page.width, 400);

// Glossário ucraniano trabalhista/Tito: proveniência, rank baixo, flexão.
assert.ok(UKRAINIAN_LABOR_GLOSSARY.length >= 35);
assert.ok(UKRAINIAN_LABOR_GLOSSARY.every(t => t.source.includes('referência incorporada') && sourceRank(t) === 45 && sourceRank(t) < 60));
const src = '<!-- página 1 --> Працівник підписав трудового договору [sic] у Києві; профспілка, Тіто і Югославія, самоврядування.';
const found = ukrainianLaborTerms(src).map(t => t.original);
assert.ok(found.includes('трудовий договір') && found.includes('працівник') && found.includes('Тіто'));
assert.ok(!found.includes('трудова книжка') && !found.includes('трудовий спір'), 'sem falso positivo de radical');
assert.equal(ukrainianLaborTerms(src, 'inglês').length, 0, 'equivalente é PT, não finge p/ outra língua');
const prompt = buildPrompt({ source: src, start: 1, end: 1 },
  [{ original: 'профспілка', translation: 'sindicato da categoria', source: 'carga do usuário', sourceType: 'glossario-usuario' }],
  { targetLanguage: 'português brasileiro', sworn: true });
assert.ok(prompt.includes('профспілка = sindicato da categoria'), 'usuário vence a referência');
assert.ok(!prompt.includes('профспілка = sindicato ['), 'referência não duplica termo do usuário');
assert.ok(prompt.includes('трудовий договір = contrato de trabalho') && !prompt.includes('[fonte:'), 'termo no prompt, proveniência local (1.1.82)');
assert.ok(prompt.includes('transliteração oficial'), 'ucraniano detectado pelo texto');
assert.ok(prompt.includes('[sic]'), '[sic] no prompt juramentado');
// QA: [sic] que some reprova; mantido passa nesse ponto.
assert.ok(qaTranslation({ source: src, translation: '<!-- página 1 --> O trabalhador assinou.', start: 1, end: 1 }, [])
  .issues.some(i => i.includes('[sic]')));
assert.ok(!qaTranslation({ source: src, translation: '<!-- página 1 --> O trabalhador assinou [sic].', start: 1, end: 1 }, [])
  .issues.some(i => i.includes('[sic]')));

// Opção na tela, guardada e chegando ao motor/auditoria.
const index = readFileSync('index.html', 'utf8');
const basico = readFileSync('assets/basico.js', 'utf8');
assert.ok(index.includes('id="diplomatico"') && index.includes('Espelho ONU'));
assert.equal(cleanForm({ diplomatic: true }).diplomatic, true);
assert.equal(cleanForm({}).diplomatic, false, 'padrão desligado');
assert.ok(basico.includes("diplomatic: $('diplomatico').checked"));
assert.ok(basico.includes('diplomatico:'));

// Render de verdade (pdf-lib falso gravando desenho): filete vertical,
// original à esquerda e tradução à direita na mesma folha A4.
{
  const pages = [];
  const fontOf = name => ({ widthOfTextAtSize: (t, sz) => t.length * sz * 0.5 });
  const lib = { StandardFonts: Object.fromEntries(['Helvetica','HelveticaBold','HelveticaOblique','HelveticaBoldOblique','Courier','CourierBold','CourierOblique','CourierBoldOblique','TimesRoman','TimesRomanBold','TimesRomanItalic','TimesRomanBoldItalic'].map(n => [n, n])),
    rgb: (r, g, b) => ({ r, g, b }), grayscale: v => ({ v }), degrees: d => d,
    PDFName: { of: n => n }, PDFString: { of: x => x },
    PDFDocument: { create: async () => ({ setTitle() {}, setAuthor() {}, setSubject() {}, setKeywords() {},
      setProducer() {}, setCreator() {}, setLanguage() {}, registerFontkit() {},
      embedFont: async n => fontOf(n), embedPng: async () => ({}), embedJpg: async () => ({}),
      addPage: ([w, h]) => { const pg = { width: w, height: h, texts: [], lines: [], ref: {},
        drawText: (text, o) => pg.texts.push({ text, ...o }), drawLine: o => pg.lines.push(o),
        drawRectangle() {}, drawImage() {}, node: { set() {}, Annots: () => null } };
        pages.push(pg); return pg; },
      context: { obj: v => v, flateStream: (x, d) => d, register: a => a, nextRef: () => ({}), assign() {} },
      catalog: { set() {} }, save: async () => new Uint8Array([37, 80, 68, 70]) }) } };
  const { report } = await renderPdfDocument(createDocument({ pages: [page] }), lib,
    { diplomatic: true, swornPageNumbers: true, language: 'português brasileiro' });
  assert.ok(pages.length >= 1 && Math.round(pages[0].width) === 595);
  assert.ok(pages[0].lines.some(l => l.start.x === l.end.x), 'filete vertical desenhado');
  assert.ok(pages[0].texts.some(t => t.text.includes('Original')));
  assert.ok(pages[0].texts.some(t => t.text.includes('Página 1 de')), 'numeração juramentada na folha espelhada');
  assert.ok(report.some(r => r.includes('diplomático espelhado')));
}
console.log('diplomatico-ucraniano-trabalhista ok');
