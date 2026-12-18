// Paquistão (ChatGPT-34/35/36 auditados): scripts, línguas, RTL,
// shaping, dígitos/negação, NLLB, arquivos nomeados, ZIP ArrayBuffer.
import assert from 'node:assert';
import { scriptNeeds, hasScriptFontSupport } from '../assets/cdn.js';
import { gatePart } from '../assets/gate.js';
import { WORLD_LANGUAGES, searchLanguages } from '../assets/multilingue.js';
import { exportHtml, exportEpub, exportDocx, exportDocument, mobiLanguageCode } from '../assets/exportar.js';
import { printLang, printHtml } from '../assets/leitura.js';
import { createZip } from '../assets/zip.js';
import { isRtlLanguage, shapeArabic, toVisualOrder, classifyPage } from '../assets/layout.js';
import { ocrLanguageFor, resolveDirection } from '../assets/manga.js';
import { translationQualityGate } from '../assets/translation-quality-gate.js';
import { nllbCode } from '../assets/local-ia.js';
import fs from 'node:fs';

assert.equal(scriptNeeds('\u08A0'), 'arabic');
assert.equal(scriptNeeds('\uFB50'), 'arabic');
assert.equal(scriptNeeds('\uFE70'), 'arabic');
assert.equal(scriptNeeds('\u0A01'), 'gurmukhi');
assert.equal(hasScriptFontSupport('gurmukhi'), false);
assert.equal(hasScriptFontSupport('arabic'), true);

const gPashto = gatePart({ source: 'A porta azul está aberta.', translation: 'The blue door is open and the house is large with water.', targetLanguage: 'pashto' });
const gPanjabi = gatePart({ source: 'A porta azul está aberta.', translation: 'The blue door is open and the house is large with water.', targetLanguage: 'panjabi' });
assert.ok(gPashto.reasons.length && gPanjabi.reasons.length);
const gPt = gatePart({ source: 'A porta azul está aberta.', translation: 'The blue door is open and the house is large with water.', targetLanguage: 'pt-BR' });
assert.ok(gPt.reasons.length, 'pt-BR resíduo inglês barra');
const gEn = gatePart({ source: 'A porta azul está aberta e a casa é grande com água.', translation: 'The blue door is open and the house is large with water.', targetLanguage: 'en-US' });
assert.equal(gEn.verdict, 'ACEITA', 'en-US inglês é o alvo');
const gZh = gatePart({ source: 'A porta azul está aberta.', translation: 'The blue door is open and the house is large with water.', targetLanguage: 'zh-CN' });
assert.ok(gZh.reasons.length, 'zh-CN resíduo inglês barra');

for (const code of ['skr', 'pnb', 'brh', 'hnd', 'khw', 'bft', 'scl'])
  assert.ok(WORLD_LANGUAGES.some(l => l.code === code), code);
assert.equal(WORLD_LANGUAGES.length, 604);
assert.ok(searchLanguages('saraiki').some(l => l.code === 'skr'));
for (const code of ['ur', 'ps', 'sd', 'skr', 'pnb', 'brh', 'hnd', 'khw', 'bft', 'scl', 'bal'])
  assert.equal(isRtlLanguage(code), true, code + ' rtl');
assert.equal(isRtlLanguage('balochi'), true);

const doc = { title: 'Doc', pages: [{ number: 1, blocks: [{ type: 'paragraph', text: 'اردو متن' }, { type: 'list', text: 'ایک' }], footerNotes: [] }] };
const html = exportHtml(doc, { language: 'ur' });
assert.match(html, /dir="rtl"/);
assert.match(html, /<p dir="auto">/);
assert.match(html, /<li dir="auto">/);
assert.match(html, /unicode-bidi:isolate/);
const epub = new TextDecoder().decode(exportEpub(doc, { language: 'ps' }));
assert.match(epub, /dir="rtl"/);
assert.match(epub, /dir="auto"/);
assert.match(epub, /unicode-bidi:isolate/);
const docx = new TextDecoder().decode(exportDocx(doc, { language: 'ur' }));
assert.match(docx, /<w:bidi\/>/);
assert.match(docx, /<w:rtl\/>/);
const docxViaDoc = new TextDecoder().decode(exportDocument(doc, 'docx', { language: 'ur', diagnostic: true }).data);
assert.match(docxViaDoc, /<w:bidi\/>/);
assert.equal(mobiLanguageCode('urdu'), 'ur');
assert.equal(mobiLanguageCode('pashto'), 'ps');
assert.equal(mobiLanguageCode('sindhi'), 'sd');
assert.equal(mobiLanguageCode('saraiki'), 'skr');

assert.equal(printLang('urdu'), 'ur');
assert.equal(printLang('pashto'), 'ps');
assert.equal(printLang('saraiki'), 'skr');
const print = printHtml({ title: 'Doc', chapters: [{ title: 'C1', text: 'اردو متن' }], lang: 'urdu' });
assert.match(print, /<html lang="ur" dir="rtl">/);
assert.match(print, /<p dir="auto">/);

const arquivos = fs.readFileSync(new URL('../assets/arquivos.js', import.meta.url), 'utf8');
for (const ext of ['docx', 'odt', 'rtf', 'tiff', 'heic', 'avif', 'pages'])
  assert.ok(arquivos.includes(ext), ext);
assert.match(arquivos, /ainda não traduzo/);

const zip1 = createZip([{ name: 'a.txt', data: new TextEncoder().encode('ola').buffer }]);
const zip3 = createZip([{ name: 'a.txt', data: 'ola' }]);
assert.ok(new TextDecoder().decode(zip1).includes('ola'));
assert.equal(zip1.length, zip3.length);

assert.equal(ocrLanguageFor('urdu'), 'urd');
assert.equal(ocrLanguageFor('pashto'), 'pus');
assert.equal(ocrLanguageFor('sindhi'), 'snd');
assert.equal(ocrLanguageFor('panjabi'), 'pan');
assert.equal(ocrLanguageFor('saraiki'), 'urd');
assert.equal(resolveDirection('auto', 'urdu'), 'rtl');
assert.equal(resolveDirection('auto', 'sindhi'), 'rtl');

assert.equal(shapeArabic('لا'), '\uFEFB');
assert.ok(/[\uFE70-\uFEFF]/.test(shapeArabic('سلام')));
assert.ok(toVisualOrder('سلام').length >= 3);
const gNum = translationQualityGate({ source: 'São 12 páginas em 2026.', translation: 'یہ ۱۲ صفحات ہیں ۲۰۲۶ میں۔', targetLanguage: 'urdu' });
assert.notEqual(gNum.reason, 'numbers-mismatch');
const gNumBad = translationQualityGate({ source: 'São 12 páginas.', translation: 'یہ ۱۳ صفحات ہیں۔', targetLanguage: 'urdu' });
assert.equal(gNumBad.reason, 'numbers-mismatch');
const gNeg = translationQualityGate({ source: 'A porta não está aberta.', translation: 'دروازہ کھلا ہے۔', targetLanguage: 'urdu' });
assert.equal(gNeg.reason, 'negation-missing');
assert.equal(nllbCode('urdu'), 'urd_Arab');
assert.equal(nllbCode('pashto'), 'pbt_Arab');
assert.equal(nllbCode('sindhi'), 'snd_Arab');
assert.equal(nllbCode('panjabi'), 'pan_Guru');
assert.equal(nllbCode('shahmukhi'), 'pnb_Arab');
assert.equal(nllbCode('dari'), 'prs_Arab');
import { entityIssues, negationIssues, numberValues, normalizeDigits, countArabicScriptNegations } from '../assets/api.js';
assert.deepEqual(numberValues('۱۲'), ['12']);
assert.equal(entityIssues('São 12 páginas.', 'یہ ۱۲ صفحات ہیں۔').length, 0);
assert.ok(entityIssues('São 12 páginas.', 'یہ ۱۳ صفحات ہیں۔').length >= 1);
assert.equal(negationIssues('A porta não está aberta.', 'دروازہ نہیں کھلا ہے۔', { sourceLanguage: 'português', targetLanguage: 'urdu' }).length, 0);
assert.ok(negationIssues('A porta não está aberta.', 'دروازہ کھلا ہے۔', { sourceLanguage: 'português', targetLanguage: 'urdu' }).length >= 1);
assert.equal(normalizeDigits('۱۲٫۵٪'), '12.5%');
assert.equal(normalizeDigits('۱٬۰۰۰'), '1,000');
assert.equal(countArabicScriptNegations('دروازہ نہیں کھلا'), 1);
assert.equal(countArabicScriptNegations('نہیں'), 1);
import { normalizeSavedStage } from '../assets/sensores-ticket.js';
let recursiva = 'tradução interrompida; aperte Retomar.';
for (let i = 0; i < 30; i++) recursiva = `última etapa registrada foi "${recursiva}"; aperte Retomar.`;
assert.equal(normalizeSavedStage(recursiva), 'tradução interrompida');
assert.equal(classifyPage({ textChars: 900 }), 'TEXT');
assert.equal(classifyPage({ textChars: 0, imageCount: 1, imageAreaRatio: 0.95 }), 'SCANNED');
assert.equal(classifyPage({ textChars: 400, imageCount: 2, imageAreaRatio: 0.6 }), 'MIXED');
assert.equal(classifyPage({ textChars: 0, imageCount: 0, ocrChars: 0 }), 'EMPTY');
assert.equal(classifyPage({}), 'UNKNOWN');
console.log('paquistao-circuito-393 ok');
