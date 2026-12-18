import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { applyGoogleFallback, removeGoogleFallback } from '../assets/idioma.js';
import { printHtml, printLang } from '../assets/leitura.js';
import {
  structureIssues, englishResidueIssues, qaTranslation,
  buildBookDocument, DEFAULT_PAGE_SIZE, extractPageArt, exportBookFormats,
} from '../assets/api.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// ---------- 1) Google widget: voltar às 37 desliga/remove ----------
// DOM falso mínimo: só o que removeGoogleFallback/applyGoogleFallback usam.
function fakePage({ translated = false, cookie = '', junk = [], hash = '' } = {}) {
  const classes = new Set(translated ? ['translated-ltr'] : []);
  const removed = [];
  const cookiesSet = [];
  const doc = {
    documentElement: { classList: {
      contains: c => classes.has(c),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
    } },
    body: { style: { top: '40px', removeProperty(k) { if (k === 'top') this.top = ''; } },
            append(node) { this.children.push(node); }, children: [] },
    defaultView: {},
    querySelectorAll: () => junk.map(id => ({ id, remove: () => removed.push(id) })),
    createElement: tag => ({ tag, style: {} }),
  };
  Object.defineProperty(doc, 'cookie', {
    get: () => cookie, set: v => cookiesSet.push(v),
  });
  const loc = { hash, pathname: '/', search: '?lang=gn', hostname: 'exemplo.test',
                reloads: 0, reload() { this.reloads++; } };
  doc.defaultView.history = { replaceState: (a, b, url) => { loc.replaced = url; } };
  return { doc, loc, classes, removed, cookiesSet };
}

// Nada ligado: não mexe, não recarrega.
{
  const { doc, loc } = fakePage();
  assert.deepEqual(removeGoogleFallback({ doc, loc }),
    { removed: false, reloaded: false, wasTranslated: false });
  assert.equal(loc.reloads, 0);
}
// Widget carregado mas sem traduzir: remove tudo, sem recarregar.
{
  const page = fakePage({ junk: ['google_translate_element', 'google-translate-script'] });
  page.doc.defaultView.googleTranslateElementInit = () => {};
  const result = removeGoogleFallback(page);
  assert.deepEqual(result, { removed: true, reloaded: false, wasTranslated: false });
  assert.deepEqual(page.removed, ['google_translate_element', 'google-translate-script']);
  assert.equal(page.doc.defaultView.googleTranslateElementInit, undefined);
  assert.equal(page.loc.reloads, 0);
  assert.ok(page.cookiesSet.some(c => c.startsWith('googtrans=; expires=Thu, 01 Jan 1970')));
  assert.ok(page.cookiesSet.some(c => c.includes('domain=.exemplo.test')));
}
// Já traduziu (DOM reescrito): limpa classe/cookie/hash e recarrega 1 vez.
{
  const page = fakePage({ translated: true, cookie: 'googtrans=/pt/ca',
                          junk: ['banner'], hash: '#googtrans(pt|ca)' });
  const result = removeGoogleFallback(page);
  assert.deepEqual(result, { removed: true, reloaded: true, wasTranslated: true });
  assert.equal(page.loc.reloads, 1);
  assert.equal(page.classes.has('translated-ltr'), false);
  assert.equal(page.doc.body.style.top, '');
  assert.equal(page.loc.replaced, '/?lang=gn');
}
// applyGoogleFallback numa das 37 desliga o que estava ligado; fora, liga.
{
  const page = fakePage({ translated: true, cookie: 'googtrans=/pt/ca' });
  assert.equal(applyGoogleFallback('gn', page), false);
  assert.equal(page.loc.reloads, 1);
  const fresh = fakePage();
  assert.equal(applyGoogleFallback('ca', fresh), true);
  assert.equal(fresh.loc.hash, 'googtrans(pt|ca)');
  const script = fresh.doc.body.children.find(n => n.tag === 'script');
  assert.equal(script.id, 'google-translate-script');
  assert.match(script.src, /translate\.google\.com/);
}
// app.js: volta às 37 desliga antes de pintar; escolha já guardada.
assert.match(read('assets/app.js'), /if\(removeGoogleFallback\(\)\.reloaded\)return;/);

// ---------- 2) notranslate no livro + printHtml lang dinâmico ----------
const app = read('assets/app.js');
for (const pattern of [
  /const pairsBox=noTranslate\(el\('div'\)\)/,
  /const mount=noTranslate\(el\('div'\)\)/,          // foliate
  /const v=noTranslate\(el\('div',null,'verbete'\)\)/, // dicionário
  /noTranslate\(el\('small',`Original/,               // exemplos tocar
  /const original=noTranslate\(el\('div',null,'cat-original'\)\)/,
  /lang:project\.targetLanguage\|\|state\.target/,    // printHtml
]) assert.match(app, pattern);

assert.equal(printLang('en'), 'en');
assert.equal(printLang('English'), 'en');
assert.equal(printLang('guarani'), 'gn');
assert.equal(printLang('português brasileiro'), 'pt-BR');
assert.equal(printLang('x"><script>'), 'pt-BR');
assert.equal(printLang(''), 'pt-BR');
const printed = printHtml({ title: 'Book', lang: 'English',
  chapters: [{ title: 'One', text: 'Hello.' }] });
assert.match(printed, /<html lang="en" dir="ltr">/);
assert.match(printed, /<section class="chapter notranslate" translate="no">/);
assert.match(printed, /<h1 class="notranslate" translate="no">Book<\/h1>/);
assert.match(printHtml({ chapters: [] }), /<html lang="pt-BR" dir="ltr">/);

// ---------- 3) index.html: font shorthand não reseta o peso ----------
const index = read('index.html');
const buttonRule = index.match(/button\{[^}]*\}/)[0];
assert.ok(buttonRule.indexOf('font:inherit') < buttonRule.indexOf('font-weight:800'),
  'font-weight tem que vir depois do shorthand font:inherit');

// ---------- 4+5) extractPageArt: rotação (hypot) e cor alinhada ----------
const OPS = { save: 1, restore: 2, transform: 3, setFillRGBColor: 4, showText: 5,
  showSpacedText: 6, paintImageXObject: 7, paintInlineImageXObject: 8 };
const glyphs = text => [text.split('').map(unicode => ({ unicode }))];
{
  const page = {
    getOperatorList: async () => ({
      fnArray: [OPS.setFillRGBColor, OPS.showText, OPS.setFillRGBColor, OPS.showText,
                OPS.transform, OPS.paintImageXObject],
      argsArray: [[1, 0, 0], glyphs('   '), [0, 0, 1], glyphs('Hero'),
                  [0, 100, -50, 0, 200, 300], ['img1']],
    }),
    objs: { get: (name, cb) => cb(null) },
  };
  const { images, textColors } = await extractPageArt({ OPS }, page, { width: 600, height: 800 });
  // showText só de espaços não entra: cor do item filtrado não desloca.
  assert.deepEqual(textColors, [[0, 0, 1]]);
  // Rotacionada 90°: hypot dá 100x50 (matrix[0]/[3] dariam 0x0).
  assert.equal(images.length, 1);
  assert.equal(images[0].width, 100);
  assert.equal(images[0].height, 50);
  assert.equal(images[0].x, 150);
  assert.equal(images[0].y, 400);
}
// api.js só atribui cor com contagens iguais (nunca cor deslocada).
assert.match(read('assets/api.js'), /if \(textColors\.length === items\.length\)/);

// ---------- 6) buildBookDocument: tamanho padrão seguro ----------
{
  const project = { pdfName: 'livro.pdf', pages: ['um', 'dois'],
    parts: [{ start: 1, end: 2,
      translation: '<!-- página 1 -->\nUm.\n<!-- página 2 -->\nDois.' }] };
  const doc = buildBookDocument(project);
  assert.equal(doc.pages.length, 2);
  for (const page of doc.pages) {
    assert.equal(page.width, DEFAULT_PAGE_SIZE.width);
    assert.equal(page.height, DEFAULT_PAGE_SIZE.height);
  }
  // Página sem geometria herda o tamanho do livro, não undefined.
  const mixed = buildBookDocument({ ...project, pageSizes: [{ width: 400, height: 600 }, {}] });
  assert.equal(mixed.pages[1].width, 400);
  assert.equal(mixed.pages[1].height, 600);
  const broken = buildBookDocument({ ...project, pageSizes: [{ width: NaN, height: -5 }] });
  assert.ok(Number.isFinite(broken.pages[0].width) && broken.pages[0].width > 0);
  assert.ok(Number.isFinite(broken.pages[0].height) && broken.pages[0].height > 0);
}

// ---------- 7) exportBookFormats monta documento só p/ não-PDF; PDF remonta do projeto (LIC-180) ----------
{
  const api = read('assets/api.js');
  const formatsFn = api.slice(api.indexOf('export async function exportBookFormats'));
  assert.equal((formatsFn.slice(0, formatsFn.indexOf('\n}\n'))
    .match(/buildBookDocument\(/g) || []).length, 1);
  assert.match(api, /exportPdfBook\(project, \{ \.\.\.options \}\)/); // LIC-180 opções repassadas, documento remonta do projeto
  assert.match(api, /const built = buildBookDocument\(project\);/); // LIC-180 documento externo ignorado
  // Sem PDF (CDN), os demais formatos seguem saindo do mesmo documento.
  const files = await exportBookFormats(
    { pages: ['um'], verifyFix: { ok: true }, parts: [{ start: 1, end: 1, translation: '<!-- página 1 -->\nUm.' }] },
    ['txt']);
  assert.equal(files.length, 1);
  assert.match(new TextDecoder().decode(files[0].data), /Um/);
}

// ---------- 8) QA números locale ----------
{
  const issues = structureIssues({
    source: 'Custa 2.5 e 1,000 moedas; dano 3.5; peso 1,000.50 kg.',
    translation: 'Custa 2,5 e 1.000 moedas; dano 3,6; peso 1.000,50 kg.',
  });
  const missing = issues.find(i => i.startsWith('Números'));
  assert.ok(missing, 'número realmente diferente (3.5) continua acusado');
  assert.match(missing, /3\.5/);
  assert.doesNotMatch(missing, /2\.5|1,000|1,000\.50/);
  assert.deepEqual(structureIssues({ source: 'vale 2.5', translation: 'vale 2,5' }), []);
  assert.deepEqual(structureIssues({ source: 'vale 1,000', translation: 'vale 1.000' }), []);
  assert.equal(structureIssues({ source: 'vale 2,5', translation: 'vale 2,6' }).length, 1);
}

// ---------- 9) resíduo em inglês conforme língua alvo ----------
assert.deepEqual(englishResidueIssues('the hero and the weapon are not for you', 'English'), []);
assert.deepEqual(englishResidueIssues('the hero', 'en-US'), []);
assert.deepEqual(englishResidueIssues('se for assim, tudo bem', 'português brasileiro'), []);
assert.deepEqual(englishResidueIssues('det er for dig', 'Dansk'), []);
assert.deepEqual(englishResidueIssues('die Not ist groß', 'Deutsch'), []);
assert.match(englishResidueIssues('the damage', 'português brasileiro')[0], /the, damage/);
assert.match(englishResidueIssues('for the hero', 'Dansk')[0], /the/);
assert.doesNotMatch(englishResidueIssues('for the hero', 'Dansk')[0], /\bfor\b/);
assert.match(englishResidueIssues('for you')[0], /for/); // sem alvo: comportamento antigo
{
  const part = { start: 1, end: 1, source: 'The hero fights.',
    translation: '<!-- página 1 -->\nThe hero and the weapon are not for you; ' +
      'this damage is from that armor, with your name written on it for all to see.' };
  const en = qaTranslation(part, [], { targetLanguage: 'English' });
  assert.ok(!en.issues.some(i => i.includes('resíduo')), 'alvo inglês não acusa resíduo');
  const pt = qaTranslation(part, [], { targetLanguage: 'português brasileiro' });
  assert.ok(pt.issues.some(i => i.includes('resíduo')), 'alvo português acusa resíduo');
}

console.log('revisao-gemini ok — Google, notranslate, CSS, arte/cor, tamanho, exportação, QA');
